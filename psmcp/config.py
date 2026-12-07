"""配置加载：优先级 环境变量 > config.json > 自动探测。"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from pathlib import Path

from .errors import ConfigError

PACKAGE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = PACKAGE_DIR.parent
DEFAULT_CONFIG_PATH = PROJECT_DIR / "config.json"

DEFAULT_PS_PATHS = [
    r"D:\PS\Adobe Photoshop 2026\Photoshop.exe",
    r"C:\Program Files\Adobe\Adobe Photoshop 2026\Photoshop.exe",
    r"C:\Program Files\Adobe\Adobe Photoshop 2025\Photoshop.exe",
    r"D:\Adobe\Adobe Photoshop 2026\Photoshop.exe",
]


def _detect_photoshop() -> str | None:
    """按 常见路径 -> 目录扫描 -> 注册表 的顺序找 Photoshop.exe。"""
    for candidate in DEFAULT_PS_PATHS:
        if Path(candidate).is_file():
            return candidate

    scan_roots = [
        Path(r"D:\PS"),
        Path(r"D:\Adobe"),
        Path(r"C:\Program Files\Adobe"),
        Path(r"C:\Program Files (x86)\Adobe"),
        Path(r"E:\Adobe"),
    ]
    found: list[Path] = []
    for root in scan_roots:
        if not root.is_dir():
            continue
        for pattern in ("Adobe Photoshop */Photoshop.exe", "Photoshop */Photoshop.exe"):
            found.extend(root.glob(pattern))
    if found:
        found.sort(key=lambda p: p.stat().st_mtime, reverse=True)
        return str(found[0])

    try:
        import winreg

        key = winreg.OpenKey(
            winreg.HKEY_LOCAL_MACHINE,
            r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Photoshop.exe",
        )
        value, _ = winreg.QueryValueEx(key, None)
        winreg.CloseKey(key)
        if value and Path(value).is_file():
            return value
    except OSError:
        pass
    return None


def _env(name: str, default=None):
    value = os.environ.get(name)
    return value if value not in (None, "") else default


def _as_bool(value, default: bool) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() not in ("0", "false", "no", "off", "")


@dataclass
class PSConfig:
    photoshop_exe: str = ""
    auto_launch: bool = True
    launch_timeout: float = 180.0
    call_timeout: float = 180.0
    output_dir: str = ""
    preview_dir: str = ""
    preview_max_size: int = 1400
    allow_raw_jsx: bool = True
    log_dir: str = ""
    host: str = "127.0.0.1"
    port: int = 8765
    extra: dict = field(default_factory=dict)

    def ensure_dirs(self) -> None:
        for path in (self.output_dir, self.preview_dir, self.log_dir):
            if path:
                Path(path).mkdir(parents=True, exist_ok=True)

    @property
    def exe_exists(self) -> bool:
        return bool(self.photoshop_exe) and Path(self.photoshop_exe).is_file()

    def public_dict(self) -> dict:
        return {
            "photoshop_exe": self.photoshop_exe,
            "photoshop_exe_exists": self.exe_exists,
            "auto_launch": self.auto_launch,
            "call_timeout": self.call_timeout,
            "output_dir": self.output_dir,
            "preview_max_size": self.preview_max_size,
            "allow_raw_jsx": self.allow_raw_jsx,
        }


def _config_candidates() -> list[Path]:
    """config.json 的搜索顺序：项目目录 -> 当前工作目录 -> 用户目录。"""
    return [
        DEFAULT_CONFIG_PATH,
        Path.cwd() / "config.json",
        Path.home() / ".photoshop-mcp" / "config.json",
    ]


def _resolve_path(value: str, base: Path) -> str:
    """配置里的相对路径按配置文件所在目录解析，避免依赖启动时的工作目录。"""
    path = Path(value).expanduser()
    if not path.is_absolute():
        path = base / path
    return str(path)


def load_config(path: str | os.PathLike | None = None) -> PSConfig:
    if path is not None:
        config_path = Path(path)
        if not config_path.is_file():
            raise ConfigError(f"配置文件不存在: {config_path}")
    elif _env("PSMCP_CONFIG"):
        config_path = Path(_env("PSMCP_CONFIG"))
    else:
        config_path = next((p for p in _config_candidates() if p.is_file()), DEFAULT_CONFIG_PATH)

    raw: dict = {}
    if config_path.is_file():
        try:
            raw = json.loads(config_path.read_text(encoding="utf-8-sig"))
        except json.JSONDecodeError as exc:
            raise ConfigError(f"config.json 解析失败: {exc}", hint="检查 JSON 是否有多余逗号或注释") from exc

    base = config_path.parent
    output_dir = _env("PSMCP_OUTPUT_DIR", raw.get("output_dir")) or str(PROJECT_DIR / "output")
    preview_dir = raw.get("preview_dir") or str(Path("output") / "previews")
    log_dir = raw.get("log_dir") or str(PROJECT_DIR / "logs")
    output_dir = _resolve_path(str(output_dir), base)
    preview_dir = _resolve_path(str(preview_dir), base)
    log_dir = _resolve_path(str(log_dir), base)

    exe = _env("PSMCP_PS_EXE", raw.get("photoshop_exe")) or _detect_photoshop() or ""

    cfg = PSConfig(
        photoshop_exe=str(exe),
        auto_launch=_as_bool(_env("PSMCP_AUTO_LAUNCH", raw.get("auto_launch")), True),
        launch_timeout=float(_env("PSMCP_LAUNCH_TIMEOUT", raw.get("launch_timeout", 180))),
        call_timeout=float(_env("PSMCP_CALL_TIMEOUT", raw.get("call_timeout", 180))),
        output_dir=str(output_dir),
        preview_dir=str(preview_dir),
        preview_max_size=int(raw.get("preview_max_size", 1400)),
        allow_raw_jsx=_as_bool(_env("PSMCP_ALLOW_JSX", raw.get("allow_raw_jsx")), True),
        log_dir=str(log_dir),
        host=str(raw.get("host", "127.0.0.1")),
        port=int(_env("PSMCP_PORT", raw.get("port", 8765))),
        extra={k: v for k, v in raw.items() if k not in {
            "photoshop_exe", "auto_launch", "launch_timeout", "call_timeout",
            "output_dir", "preview_dir", "preview_max_size", "allow_raw_jsx",
            "log_dir", "host", "port",
        }},
    )
    cfg.ensure_dirs()
    return cfg


def write_default_config(path: str | os.PathLike | None = None, *, force: bool = False) -> Path:
    target = Path(path or DEFAULT_CONFIG_PATH)
    if target.exists() and not force:
        return target
    exe = _detect_photoshop() or ""
    payload = {
        "photoshop_exe": exe,
        "auto_launch": True,
        "launch_timeout": 180,
        "call_timeout": 180,
        "output_dir": str(PROJECT_DIR / "output"),
        "preview_dir": str(PROJECT_DIR / "output" / "previews"),
        "preview_max_size": 1400,
        "allow_raw_jsx": True,
        "host": "127.0.0.1",
        "port": 8765,
    }
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    return target
