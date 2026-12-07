"""JSX 脚本装载：bootstrap + common + 具体域，拼成一次 DoJavaScript 调用。"""

from __future__ import annotations

import json
import threading
from pathlib import Path

from .errors import ConfigError

JSX_DIR = Path(__file__).resolve().parent / "jsx"

DOMAIN_FILES = {
    "doc": "doc.jsx",
    "layer": "layer.jsx",
    "text": "text.jsx",
    "draw": "draw.jsx",
    "select": "select.jsx",
    "adjust": "adjust.jsx",
    "filter": "filter.jsx",
    "transform": "transform.jsx",
    "export": "export.jsx",
    "system": "system.jsx",
    "dom": "gateway.jsx",
    "am": "gateway.jsx",
    "menu": "gateway.jsx",
    "channel": "assets.jsx",
    "path": "assets.jsx",
    "guide": "assets.jsx",
    "snapshot": "assets.jsx",
    "sampler": "assets.jsx",
    "style": "styles.jsx",
    "comp": "styles.jsx",
    "docx": "extra.jsx",
    "layerx": "extra.jsx",
    "textx": "extra.jsx",
    "selectx": "extra.jsx",
    "meta": "meta.jsx",
    "prefs": "meta.jsx",
    "notifier": "meta.jsx",
    "automate": "meta.jsx",
}

_REQUIRED = ("bootstrap.jsx", "common.jsx", *DOMAIN_FILES.values())


class JsxRuntime:
    def __init__(self, jsx_dir: Path | None = None):
        self.jsx_dir = Path(jsx_dir or JSX_DIR)
        self._cache: dict[str, tuple[float, str]] = {}
        self._lock = threading.Lock()
        self._validate()

    def _validate(self) -> None:
        missing = [name for name in _REQUIRED if not (self.jsx_dir / name).is_file()]
        if missing:
            raise ConfigError(
                f"JSX 运行时文件缺失: {', '.join(missing)}",
                hint=f"请确认安装目录完整：{self.jsx_dir}",
            )

    def load(self, name: str) -> str:
        path = self.jsx_dir / name
        mtime = path.stat().st_mtime
        with self._lock:
            cached = self._cache.get(name)
            if cached and cached[0] == mtime:
                return cached[1]
            text = path.read_text(encoding="utf-8")
            self._cache[name] = (mtime, text)
            return text

    def _base(self) -> str:
        # gateway.jsx 提供 PS.gw（枚举、引用、序列化）——各域共用，放在基础层
        return self.load("bootstrap.jsx") + "\n" + self.load("common.jsx") + "\n" + self.load("gateway.jsx")

    def build(self, domain: str, op: str, args: dict) -> str:
        if domain not in DOMAIN_FILES:
            raise ConfigError(f"未知的 JSX 域: {domain}")
        if not op.isidentifier():
            raise ConfigError(f"非法的操作名: {op}")
        domain_src = "" if domain in ("dom", "am", "menu") else self.load(DOMAIN_FILES[domain])
        args_json = json.dumps(args, ensure_ascii=False, default=str)
        domain_lit = json.dumps(domain)
        op_lit = json.dumps(op)
        return (
            f"{self._base()}\n{domain_src}\n"
            "(function () {\n"
            f"    var __fn = PS.domains[{domain_lit}][{op_lit}];\n"
            "    if (typeof __fn !== \"function\") {\n"
            f"        return PS.json({{ ok: false, error: \"未知操作: \" + {domain_lit} + \".\" + {op_lit} }});\n"
            "    }\n"
            f"    return PS.run(__fn, {args_json});\n"
            "})();"
        )

    def build_raw(self, code: str) -> str:
        code_literal = json.dumps(code, ensure_ascii=False)
        return (
            f"{self._base()}\n"
            "(function () {\n"
            "    try {\n"
            f"        var __value = eval({code_literal});\n"
            "        return PS.json({ ok: true, data: __value === undefined ? null : __value });\n"
            "    } catch (error) {\n"
            "        return PS.json({ ok: false, error: String(error && error.message ? error.message : error), line: error && error.line ? error.line : 0 });\n"
            "    }\n"
            "})();"
        )

    def build_probe(self) -> str:
        """一次性探测当前 Photoshop 支持的脚本能力，用于自检。"""
        return f"{self._base()}\n{self.load('probe.jsx')}"
