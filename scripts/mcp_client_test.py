"""MCP 端到端测试：以 stdio 客户端身份连接本服务，跑一遍真实绘图流程。"""

from __future__ import annotations

import asyncio
import json
import os
import sys
import threading
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]
PYTHON = str(ROOT / ".venv" / "Scripts" / "python.exe")


def _hard_exit(seconds: int) -> None:
    timer = threading.Timer(seconds, lambda: os._exit(2))
    timer.daemon = True
    timer.start()


def summarize(result) -> str:
    parts = []
    for item in result.content:
        kind = getattr(item, "type", item.__class__.__name__)
        if kind == "text":
            parts.append(f"[text] {item.text[:600]}")
        elif kind == "image":
            data = getattr(item, "data", "")
            parts.append(f"[image] mime={getattr(item, 'mime_type', '?')} base64_len={len(data)}")
        else:
            parts.append(f"[{kind}] {str(item)[:200]}")
    return " | ".join(parts)


async def main() -> None:
    params = StdioServerParameters(
        command=PYTHON,
        args=["-m", "psmcp"],
        cwd=str(ROOT),
        env={**os.environ, "PYTHONIOENCODING": "utf-8"},
    )
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write, read_timeout_seconds=300) as session:
            info = await session.initialize()
            print("initialize:", info.server_info.name, info.server_info.version)

            tools = await session.list_tools()
            names = [tool.name for tool in tools.tools]
            print(f"tools: {len(names)}")
            print("sample:", ", ".join(names[:8]), "...")

            status = await session.call_tool("ps_status", {})
            print("\nstatus:", summarize(status))

            created = await session.call_tool("ps_doc_create", {
                "width": 1000,
                "height": 700,
                "name": "MCP 联调",
                "background": "#F7F3EA",
            })
            print("\ncreate:", summarize(created))

            shape = await session.call_tool("ps_draw_shape", {
                "shape": "ellipse",
                "x": 90,
                "y": 120,
                "width": 380,
                "height": 380,
                "fill": "#2F6BFF",
                "stroke": "#0B2A6F",
                "stroke_width": 12,
                "new_layer": True,
                "name": "圆",
            })
            print("\nshape:", summarize(shape))

            text = await session.call_tool("ps_text_add", {
                "content": "Photoshop MCP",
                "x": 520,
                "y": 250,
                "size": 64,
                "font": "Arial-BoldMT",
                "color": "#121212",
                "bold": True,
            })
            print("\ntext:", summarize(text))

            preview = await session.call_tool("ps_preview", {"max_size": 1000})
            print("\npreview:", summarize(preview))

            exported = await session.call_tool("ps_doc_export", {
                "path": str(ROOT / "output" / "mcp_client_export.png"),
                "format": "png",
            })
            print("\nexport:", summarize(exported))

            closed = await session.call_tool("ps_doc_close", {"mode": "discard"})
            print("\nclose:", summarize(closed))


if __name__ == "__main__":
    _hard_exit(280)
    asyncio.run(main())
    os._exit(0)
