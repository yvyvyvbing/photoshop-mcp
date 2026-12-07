"""Photoshop COM 桥接层。

设计要点：
- Photoshop 的 COM 自动化是单线程公寓模型，所有调用串行化到一个固定工作线程；
- 单次调用有超时保护，但超时后底层 COM 调用仍可能继续执行（Photoshop 弹模态框时尤其常见）；
- 连接优先复用已运行的 Photoshop，找不到时按配置自动启动。
"""

from __future__ import annotations

import concurrent.futures
import json
import logging
import os
import subprocess
import threading
import time
from pathlib import Path

from .config import PSConfig
from .errors import (
    PhotoshopComError,
    PhotoshopNotRunning,
    PhotoshopTimeout,
    PSMCPError,
)
from .jsx_runtime import JsxRuntime

logger = logging.getLogger("psmcp.bridge")

PROGID = "Photoshop.Application"


def dismiss_photoshop_dialogs(limit: int = 3, errors_only: bool = False) -> list[str]:
    """关闭 Photoshop 弹出的模态对话框（按“确定”），返回被关闭对话框的文本。

    有些告警（例如“磁盘拷贝已更改”）不受 displayDialogs=NO 控制，
    一旦弹出就会把 COM 彻底堵死。这里作为兜底：超时/忙碌时点掉它。
    ``errors_only=True`` 只关闭错误提示框，避免误杀进度条或正常确认框。
    """
    if os.name != "nt":
        return []
    try:
        import ctypes
        from ctypes import wintypes
    except Exception:  # pragma: no cover
        return []

    user32 = ctypes.WinDLL("user32", use_last_error=True)
    found: list[tuple[int, str]] = []

    WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def _text(hwnd) -> str:
        buf = ctypes.create_unicode_buffer(512)
        user32.GetWindowTextW(hwnd, buf, 512)
        return buf.value

    def _class(hwnd) -> str:
        buf = ctypes.create_unicode_buffer(128)
        user32.GetClassNameW(hwnd, buf, 128)
        return buf.value

    def _enum_top(hwnd, _lparam):
        if user32.IsWindowVisible(hwnd) and _class(hwnd) == "PSDialogBox":
            found.append((hwnd, _text(hwnd)))
        return True

    user32.EnumWindows(WNDENUMPROC(_enum_top), 0)

    error_words = ("不可用", "错误", "无法", "失败", "取消操作", "error", "unable", "failed")

    def _child_texts(hwnd) -> list[str]:
        texts: list[str] = []

        def _cb(child, _lparam):
            if _class(child) == "Static":
                t = _text(child)
                if t:
                    texts.append(t)
            return True

        user32.EnumChildWindows(hwnd, WNDENUMPROC(_cb), 0)
        return texts

    closed: list[str] = []
    for hwnd, title in found[:limit]:
        if errors_only:
            joined = " ".join(_child_texts(hwnd)).lower()
            if not any(word in joined for word in error_words):
                continue
        target = ctypes.c_void_p(0)

        def _enum_child(child, _lparam, _hwnd=hwnd):
            nonlocal target
            if user32.GetDlgCtrlID(child) == 10 and _class(child) == "Button":
                target = ctypes.c_void_p(child)
                return False
            return True

        user32.EnumChildWindows(hwnd, WNDENUMPROC(_enum_child), 0)
        if target.value:
            user32.PostMessageW(target, 0x00F5, 0, 0)  # BM_CLICK
            closed.append(title or "(无标题)")
            time.sleep(0.3)
    if closed:
        logger.warning("已自动关闭 Photoshop 对话框: %s", closed)
    return closed


def _com_init() -> None:
    try:
        import pythoncom

        pythoncom.CoInitialize()
    except Exception:  # pragma: no cover - 非 Windows 环境
        pass


def _com_uninit() -> None:
    try:
        import pythoncom

        pythoncom.CoUninitialize()
    except Exception:  # pragma: no cover
        pass


def _com_error_message(exc: BaseException) -> str:
    """从 pywintypes.com_error 里榨出可读信息。"""
    text = str(exc)
    excepinfo = getattr(exc, "excepinfo", None)
    if excepinfo:
        parts = [str(part) for part in excepinfo if part]
        if parts:
            text = " | ".join(parts)
    args = getattr(exc, "args", None)
    if args and len(args) >= 3 and isinstance(args[2], tuple):
        detail = " ".join(str(x) for x in args[2] if x)
        if detail:
            text = detail
    return text.strip() or exc.__class__.__name__


class PhotoshopBridge:
    def __init__(self, config: PSConfig):
        self.config = config
        self.jsx = JsxRuntime()
        self._executor = concurrent.futures.ThreadPoolExecutor(
            max_workers=1,
            thread_name_prefix="psmcp-com",
            initializer=_com_init,
        )
        self._app = None
        self._launch_lock = threading.Lock()
        self._last_error: str | None = None

    # ------------------------------------------------------------------ 基础
    def _import_com(self):
        try:
            import win32com.client  # noqa: PLC0415

            return win32com.client
        except ImportError as exc:  # pragma: no cover
            raise PSMCPError(
                "缺少 pywin32，无法连接 Photoshop",
                hint="在项目目录执行: .venv\\Scripts\\python.exe -m pip install pywin32",
            ) from exc

    def _app_alive(self) -> bool:
        if self._app is None:
            return False
        try:
            _ = self._app.Name
            return True
        except Exception:
            self._app = None
            return False

    def _ensure_app(self, launch: bool = True):
        win32com = self._import_com()
        if self._app_alive():
            return self._app

        try:
            self._app = win32com.GetActiveObject(PROGID)
            return self._app
        except Exception:
            self._app = None

        if not launch:
            raise PhotoshopNotRunning(
                "Photoshop 未运行",
                hint=f"请先打开 Photoshop，或调用 ps_launch（程序路径：{self.config.photoshop_exe or '未配置'}）",
            )

        self._start_process()
        deadline = time.time() + self.config.launch_timeout
        last_error = None
        while time.time() < deadline:
            try:
                self._app = win32com.GetActiveObject(PROGID)
                logger.info("已连接 Photoshop: %s", self.config.photoshop_exe)
                return self._app
            except Exception as exc:
                last_error = exc
                time.sleep(2)

        try:
            self._app = win32com.Dispatch(PROGID)
            return self._app
        except Exception as exc:
            raise PhotoshopTimeout(
                f"Photoshop 启动超时（{int(self.config.launch_timeout)} 秒）",
                hint=f"最后一次错误：{_com_error_message(last_error or exc)}",
            ) from exc

    def _start_process(self) -> None:
        with self._launch_lock:
            exe = self.config.photoshop_exe
            if not exe or not Path(exe).is_file():
                raise PhotoshopNotRunning(
                    "找不到 Photoshop.exe",
                    hint="请在 config.json 里把 photoshop_exe 指向 Photoshop.exe 的完整路径",
                )
            logger.info("正在启动 Photoshop: %s", exe)
            subprocess.Popen(  # noqa: S603
                [exe],
                cwd=str(Path(exe).parent),
                close_fds=True,
            )

    # ------------------------------------------------------------------ 调用
    def _submit(self, func, timeout: float):
        future = self._executor.submit(func)
        deadline = time.time() + timeout
        closed_all: list[str] = []
        while True:
            remaining = deadline - time.time()
            if remaining <= 0:
                closed = dismiss_photoshop_dialogs()
                closed_all.extend(closed)
                hint = "通常是 Photoshop 弹出了模态对话框、正在处理大文件，或脚本死循环。请切到 Photoshop 界面检查。"
                if closed_all:
                    hint = f"检测到并已尝试关闭模态对话框：{'、'.join(dict.fromkeys(closed_all))}。请确认 Photoshop 当前状态后重试。"
                raise PhotoshopTimeout(
                    f"Photoshop 调用超时（{int(timeout)} 秒）",
                    hint=hint,
                )
            try:
                return future.result(timeout=min(2.0, remaining))
            except concurrent.futures.TimeoutError:
                # 脚本执行期间只清错误提示框，避免误杀进度条/正常确认框
                closed_all.extend(dismiss_photoshop_dialogs(errors_only=True))
                continue

    def _do_script(self, script: str):
        app = self._ensure_app(launch=True)
        try:
            return app.DoJavaScript(script)
        except Exception as exc:
            busy = "使用中" in str(exc) or "busy" in str(exc).lower()
            if busy:
                dismiss_photoshop_dialogs()
            self._app = None
            raise PhotoshopComError(
                f"Photoshop 脚本执行失败：{_com_error_message(exc)}",
                hint="检查参数是否合法；如 Photoshop 弹窗请先关闭弹窗。",
            ) from exc

    def _parse(self, raw) -> dict:
        if raw is None:
            return {"ok": True, "data": None}
        text = str(raw).strip()
        if not text:
            return {"ok": True, "data": None}
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError:
            return {"ok": True, "data": text}
        if not isinstance(parsed, dict):
            return {"ok": True, "data": parsed}
        return parsed

    def call(self, domain: str, op: str, args: dict | None = None, timeout: float | None = None) -> dict:
        script = self.jsx.build(domain, op, args or {})
        raw = self._submit(lambda: self._do_script(script), timeout or self.config.call_timeout)
        result = self._parse(raw)
        if not result.get("ok"):
            self._last_error = str(result.get("error"))
        return result

    def run_raw(self, code: str, timeout: float | None = None) -> dict:
        if not self.config.allow_raw_jsx:
            raise PSMCPError(
                "已禁用原始 JSX 执行",
                hint="在 config.json 中把 allow_raw_jsx 设为 true 后重启服务",
            )
        script = self.jsx.build_raw(code)
        raw = self._submit(lambda: self._do_script(script), timeout or self.config.call_timeout)
        return self._parse(raw)

    # ------------------------------------------------------------------ 状态
    def _do_status(self) -> dict:
        try:
            app = self._ensure_app(launch=False)
        except PhotoshopNotRunning:
            return {
                "connected": False,
                "running": False,
                "config": self.config.public_dict(),
            }
        try:
            raw = app.DoJavaScript(self.jsx.build("system", "status", {}))
            parsed = self._parse(raw)
            data = parsed.get("data") if parsed.get("ok") else None
            return {
                "connected": True,
                "running": True,
                "photoshop": data,
                "config": self.config.public_dict(),
                "lastError": self._last_error,
            }
        except Exception as exc:
            return {
                "connected": False,
                "running": True,
                "error": _com_error_message(exc),
                "config": self.config.public_dict(),
            }

    def status(self) -> dict:
        return self._submit(self._do_status, timeout=20)

    def launch(self) -> dict:
        def _launch():
            self._start_process()
            self._ensure_app(launch=True)
            return {"launched": True, "photoshop_exe": self.config.photoshop_exe}

        return self._submit(_launch, timeout=self.config.launch_timeout + 30)

    def close(self) -> None:
        try:
            self._executor.submit(_com_uninit)
        finally:
            self._executor.shutdown(wait=False, cancel_futures=True)


_bridge: PhotoshopBridge | None = None
_lock = threading.Lock()


def get_bridge() -> PhotoshopBridge:
    global _bridge
    with _lock:
        if _bridge is None:
            from .config import load_config

            _bridge = PhotoshopBridge(load_config())
        return _bridge
