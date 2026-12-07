"""从 MCP 服务器导出工具手册（docs/TOOLS.md）。"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.server import create_server  # noqa: E402

CATEGORIES = [
    ("系统", ["ps_status", "ps_launch"]),
    ("文档", []),      # 前缀匹配
    ("图层", []),
    ("选区", []),
    ("绘制", []),
    ("文字", []),
    ("调色与变换", []),
    ("输出与脚本", []),
]

PREFIX_RULES = [
    ("文档", ("ps_doc_",)),
    ("图层", ("ps_layer_",)),
    ("选区", ("ps_select",)),
    ("绘制", ("ps_fill", "ps_gradient", "ps_draw_", "ps_stroke_selection", "ps_clear", "ps_eyedropper", "ps_color_")),
    ("文字", ("ps_text_", "ps_fonts")),
    ("调色与变换", ("ps_adjust", "ps_filter", "ps_transform", "ps_canvas_")),
    ("输出与脚本", ("ps_preview", "ps_export_layers", "ps_history", "ps_undo", "ps_redo", "ps_list_actions", "ps_run_action", "ps_run_jsx")),
]

ORDER = ["系统", "文档", "图层", "选区", "绘制", "文字", "调色与变换", "输出与脚本"]


def category_of(name: str) -> str:
    for cat, prefixes in PREFIX_RULES:
        if name.startswith(prefixes):
            return cat
    return "系统"


def type_name(schema: dict) -> str:
    if not schema:
        return "any"
    if "anyOf" in schema:
        parts = [type_name(item) for item in schema["anyOf"] if item.get("type") != "null"]
        return " | ".join(parts) if parts else "any"
    if "$ref" in schema:
        return "any"
    t = schema.get("type", "any")
    if t == "array":
        item = schema.get("items", {})
        return f"{type_name(item)}[]"
    if t == "null":
        return "null"
    return str(t)


def render() -> str:
    server = create_server()
    tools = asyncio.run(server.list_tools())
    grouped: dict[str, list] = {cat: [] for cat in ORDER}
    for tool in tools:
        grouped.setdefault(category_of(tool.name), []).append(tool)

    lines = [
        "# Photoshop MCP 工具手册",
        "",
        f"共 **{len(tools)}** 个工具。所有坐标/尺寸单位都是 **像素**，原点在画布左上角。",
        "图层参数支持：图层名、数字 id、`组名/图层名` 路径，或 `active`（当前图层）。",
        "",
    ]
    for cat in ORDER:
        items = sorted(grouped.get(cat, []), key=lambda t: t.name)
        if not items:
            continue
        lines.append(f"## {cat}（{len(items)}）")
        lines.append("")
        for tool in items:
            schema = getattr(tool, "inputSchema", None) or getattr(tool, "input_schema", {}) or {}
            props = schema.get("properties", {}) or {}
            required = set(schema.get("required", []) or [])
            desc = (tool.description or "").strip().replace("\n", " ")
            lines.append(f"### `{tool.name}`")
            lines.append("")
            lines.append(desc)
            lines.append("")
            if props:
                lines.append("| 参数 | 类型 | 必填 | 默认 | 说明 |")
                lines.append("| --- | --- | --- | --- | --- |")
                for pname, pschema in props.items():
                    default = pschema.get("default", "")
                    if default is None or default == "":
                        default = ""
                    note = pschema.get("description") or ""
                    lines.append(
                        f"| `{pname}` | {type_name(pschema)} | {'是' if pname in required else ''} | "
                        f"{'' if default == '' else f'`{default}`'} | "
                        f"{str(note).replace(chr(10), ' ')} |"
                    )
                lines.append("")
            else:
                lines.append("_无参数_")
                lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    target = ROOT / "docs" / "TOOLS.md"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(render(), encoding="utf-8")
    print("written:", target)
