"""从真机 DOM 审计结果生成 docs/DOM_API_MATRIX.md。"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "docs" / "_audit_raw.json"
OUT = ROOT / "docs" / "DOM_API_MATRIX.md"

TARGETS = {
    "Application": "app",
    "Preferences": "prefs",
    "MeasurementLog": "measurement",
    "Document": "document",
    "ArtLayer": "layer",
    "LayerSet": "layer",
    "TextItem": "textitem",
    "Selection": "selection",
    "Channel": "channel",
    "PathItem": "path",
    "LayerComp": "comp",
    "Guide": "guide",
    "ColorSampler": "sampler",
    "DocumentInfo": "info",
    "XMPMetadata": "xmp",
    "HistoryState": "history",
    "PhotoshopSaveOptions": "document",
}

DEDICATED = {
    "Application": "ps_status / ps_launch / ps_dom_call",
    "Preferences": "ps_prefs / ps_dom_call",
    "Document": "ps_doc_* / ps_doc_extra / ps_dom_call",
    "ArtLayer": "ps_layer_* / ps_layer_extra / ps_dom_call",
    "LayerSet": "ps_layer_group / ps_layer_extra / ps_dom_call",
    "TextItem": "ps_text_* / ps_text_extra / ps_dom_call",
    "Selection": "ps_select_* / ps_select_extra / ps_dom_call",
    "Channel": "ps_channel / ps_dom_call",
    "PathItem": "ps_path / ps_dom_call",
    "LayerComp": "ps_layer_comp / ps_dom_call",
    "Guide": "ps_guide / ps_dom_call",
    "ColorSampler": "ps_sampler / ps_dom_call",
    "DocumentInfo": "ps_meta / ps_dom_call",
    "XMPMetadata": "ps_meta / ps_dom_call",
    "MeasurementLog": "ps_dom_call",
    "HistoryState": "ps_history / ps_undo / ps_dom_call",
}


def main() -> None:
    raw = json.loads(AUDIT.read_text(encoding="utf-8"))
    data = raw.get("data", raw)
    rows = sorted(data.items(), key=lambda kv: (-len(kv[1].get("methods", [])), kv[0]))

    lines = [
        "# Photoshop DOM API 覆盖矩阵",
        "",
        "本文件由 `scripts/gen_dom_matrix.py` 从真机 `obj.reflect` 审计结果生成，对应 "
        "Photoshop 27.3.1。**每一个方法都可以通过 `ps_dom_call` 直接调用**；表格里的"
        "“专用工具”只是把高频操作包装成了稳定参数。",
        "",
        "> 通用调用格式：`ps_dom_call(target=\"<target>\", method=\"<方法名>\", args=[...])`。"
        "属性读取用 `get=\"属性名\"`，写入用 `set={\"属性名\": 值}`。"
        "复杂参数用类型包装（`$px`/`$pt`/`$unit`/`$enum`/`$color`/`$file`/`$arr`）。",
        "",
        "## 覆盖总览",
        "",
        "| 类 | 方法数 | 属性数 | ps_dom_call target | 专用工具 |",
        "| --- | ---: | ---: | --- | --- |",
    ]

    for name, info in rows:
        methods = info.get("methods", [])
        props = info.get("properties", [])
        lines.append(
            f"| {name} | {len(methods)} | {len(props)} | `{TARGETS.get(name, '—')}` | {DEDICATED.get(name, 'ps_dom_call')} |"
        )

    total_methods = sum(len(i.get("methods", [])) for _, i in rows)
    total_props = sum(len(i.get("properties", [])) for _, i in rows)
    lines += [
        "",
        f"合计：**{len(rows)} 个类 / {total_methods} 个方法 / {total_props} 个属性**。",
        "",
        "## 逐类明细",
        "",
    ]

    for name, info in rows:
        lines.append(f"### {name}")
        lines.append("")
        lines.append(f"- target：`{TARGETS.get(name, '—')}`")
        lines.append(f"- 专用入口：{DEDICATED.get(name, 'ps_dom_call')}")
        lines.append("")
        if info.get("methods"):
            lines.append("**方法**")
            lines.append("")
            lines.append("| 方法 | 参数 |")
            lines.append("| --- | --- |")
            for m in info["methods"]:
                text = str(m)
                if "(" in text and text.endswith(")"):
                    name_part, rest = text.split("(", 1)
                    args = rest[:-1].strip()
                else:
                    name_part, args = text, ""
                lines.append(f"| `{name_part}` | {args or '—'} |")
            lines.append("")
        if info.get("properties"):
            lines.append("**属性**：" + "、".join(f"`{p}`" for p in info["properties"]))
            lines.append("")

    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"written: {OUT} ({len(lines)} lines)")


if __name__ == "__main__":
    main()
