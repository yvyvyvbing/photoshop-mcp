"""开发期连通性检查：不经过 MCP，直接验证 COM 桥接与 JSX 运行时。"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from psmcp.bridge import get_bridge  # noqa: E402


def show(title: str, data) -> None:
    print(f"\n=== {title} ===")
    print(json.dumps(data, ensure_ascii=False, indent=2)[:4000])


def main() -> int:
    bridge = get_bridge()
    show("status", bridge.status())
    show("create", bridge.call("doc", "create", {
        "width": 900,
        "height": 600,
        "resolution": 72,
        "name": "MCP 测试",
        "background": "white",
    }))
    show("layer.add", bridge.call("layer", "add", {"name": "背景形状"}))
    show("draw.shape", bridge.call("draw", "shape", {
        "shape": "ellipse",
        "x": 80,
        "y": 80,
        "width": 360,
        "height": 360,
        "fill": "#2F6BFF",
        "stroke_width": 8,
        "stroke": "#0B2A6F",
        "new_layer": False,
    }))
    show("text.add", bridge.call("text", "add", {
        "content": "Photoshop MCP",
        "x": 480,
        "y": 220,
        "size": 72,
        "color": "#111111",
        "font": "Arial-BoldMT",
        "bold": True,
    }))
    show("preview", bridge.call("export", "preview", {
        "path": str(Path(__file__).resolve().parents[1] / "output" / "dev_preview.png"),
        "max_size": 900,
    }))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
