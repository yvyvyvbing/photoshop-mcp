"""MCP 工具公共工具函数。"""

from __future__ import annotations

import json
import time
from typing import Any

from mcp.server.mcpserver import Image
from mcp.types import TextContent

from ..bridge import get_bridge
from ..config import load_config
from ..errors import PSMCPError


def run(domain: str, op: str, /, **kwargs: Any) -> dict:
    """调用 Photoshop，并把错误统一转成 Agent 能读懂的结构。"""
    args = {key: value for key, value in kwargs.items() if value is not None}
    try:
        result = get_bridge().call(domain, op, args)
    except PSMCPError as exc:
        return exc.to_dict()
    except Exception as exc:  # noqa: BLE001 - 兜底，避免 Agent 拿到堆栈
        return {"ok": False, "error": f"{exc.__class__.__name__}: {exc}", "code": "internal_error"}

    if not result.get("ok"):
        payload = {
            "ok": False,
            "error": result.get("error") or "Photoshop 返回了未知错误",
            "code": "photoshop_error",
        }
        if result.get("line"):
            payload["line"] = result["line"]
        if result.get("hint"):
            payload["hint"] = result["hint"]
        return payload

    data = result.get("data")
    if isinstance(data, dict):
        data.setdefault("ok", True)
        if result.get("notes"):
            data["notes"] = result["notes"]
        return data
    payload = {"ok": True, "data": data}
    if result.get("notes"):
        payload["notes"] = result["notes"]
    return payload


def preview_path(prefix: str = "preview") -> str:
    cfg = load_config()
    stamp = time.strftime("%Y%m%d_%H%M%S")
    return str((__import__("pathlib").Path(cfg.preview_dir)) / f"{prefix}_{stamp}.png")


def image_result(meta: dict, path: str) -> list[TextContent | Image]:
    """同时返回文字元信息与图片内容，方便多模态 Agent 直接看到画布。"""
    text = json.dumps(meta, ensure_ascii=False, indent=2)
    return [TextContent(type="text", text=text), Image(path=path)]


def output_dir() -> str:
    return load_config().output_dir
