"""回归测试此前未单独覆盖的工具：文字更新、色彩模式切换、置入、run_jsx。"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.bridge import get_bridge  # noqa: E402
from psmcp.tools._util import run  # noqa: E402

OUT = ROOT / "output" / "tmp"
OUT.mkdir(parents=True, exist_ok=True)


def bridge_run_raw(code: str) -> dict:
    return get_bridge().run_raw(code)


def check(label: str, result: dict) -> dict:
    status = "OK " if result.get("ok") else "FAIL"
    print(f"[{status}] {label}: {json.dumps(result, ensure_ascii=False)[:220]}")
    if not result.get("ok"):
        raise SystemExit(1)
    return result


def main() -> int:
    check("doc.create", run("doc", "create", width=600, height=400, name="__regress__"))
    check("text.add", run("text", "add", content="Hello MCP", x=40, y=60, size=48, color="#1e88e5"))
    check("text.update", run("text", "update", layer="Hello MCP", content="Updated by MCP", size=56, color="#e53935"))

    check("doc.mode gray", run("doc", "mode", mode="gray"))
    check("doc.mode rgb", run("doc", "mode", mode="rgb"))

    src = OUT / "place_src.png"
    check("doc.export_doc", run("doc", "export_doc", path=str(src), format="png"))
    check("layer.place", run("layer", "place", path=str(src), name="placed"))

    jsx = check(
        "system.run_jsx",
        bridge_run_raw("app.activeDocument.name + '|' + app.activeDocument.layers.length"),
    )
    print("    run_jsx 返回:", jsx.get("data"))

    check("doc.close", run("doc", "close", mode="discard"))
    print("全部通过")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
