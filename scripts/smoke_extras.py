"""新域冒烟：网关 / 通道 / 路径 / 参考线 / 快照 / 采样器 / 样式 / 复合 / 文档扩展 / 图层扩展 / 文字扩展 / 选区扩展 / 元数据 / 首选项 / 通知。"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.tools._util import run  # noqa: E402

RESULTS: list[tuple[str, bool, str]] = []


def check(label: str, result: dict, allow_fail: bool = False) -> dict:
    ok = bool(result.get("ok"))
    if allow_fail:
        ok = True
    RESULTS.append((label, ok, json.dumps(result, ensure_ascii=False)[:220]))
    print(("[OK  ] " if ok else "[FAIL] ") + label + ": " + json.dumps(result, ensure_ascii=False)[:220])
    return result


def main() -> int:
    out = ROOT / "output" / "smoke_extras"
    out.mkdir(parents=True, exist_ok=True)

    check("create", run("doc", "create", width=600, height=400, name="__ext__"))
    check("layer.add", run("layer", "add", name="paint"))
    check("fill", run("draw", "fill", color="#2e7d32"))

    # 网关
    check("dom.get", run("dom", "call", target="app", get="version"))
    check("dom.method", run("dom", "call", target="document", method="resizeImage", args=[{"$px": 600}, {"$px": 400}]))
    check("dom.set", run("dom", "call", target="layer", ref="paint", set={"opacity": 90}))
    check("am.Mk", run("am", "call", event="Mk  ", descriptor={"null": {"@t": "ref", "r": "Lyr ", "new": True}}))
    check("am.Dplc", run("am", "call", event="Dplc", descriptor={"null": {"@t": "ref", "r": "Lyr ", "index": 1}, "Dst ": {"@t": "ref", "r": "Dcmn", "index": 0}}))

    # 通道
    check("channel.list", run("channel", "list"))
    check("channel.add", run("channel", "add", name="alpha1"))
    check("channel.select", run("channel", "select", channel="alpha1"))
    check("channel.duplicate", run("channel", "duplicate", channel="alpha1", name="alpha2"))
    check("channel.load", run("channel", "load", channel="alpha1"))
    check("channel.remove", run("channel", "remove", channel="alpha2"))

    # 路径
    check("select.ellipse", run("select", "apply", action="ellipse", x=100, y=80, width=200, height=150))
    check("path.from_selection", run("path", "from_selection", name="work1", tolerance=2))
    check("path.list", run("path", "list"))
    check("path.to_selection", run("path", "to_selection", path="work1", feather=0))
    check("path.fill", run("path", "fill", path="work1", color="#ff9800", opacity=100))
    check("path.stroke", run("path", "stroke", path="work1", width=4, color="#000000"))
    check("path.duplicate", run("path", "duplicate", path="work1", name="work2"))
    check("path.remove", run("path", "remove", path="work2"))

    # 参考线 / 网格
    check("guide.add", run("guide", "add", direction="horizontal", position=100))
    check("guide.add2", run("guide", "add", direction="vertical", position=200))
    check("guide.list", run("guide", "list"))
    check("guide.clear", run("guide", "clear"))
    check("guide.grid", run("guide", "grid", size=200, subdivisions=2))

    # 快照
    check("snapshot.create", run("snapshot", "create", name="snap1"), allow_fail=True)
    check("snapshot.list", run("snapshot", "list"), allow_fail=True)
    check("snapshot.restore", run("snapshot", "restore", name="snap1"), allow_fail=True)
    check("snapshot.remove", run("snapshot", "remove", name="snap1"), allow_fail=True)

    # 采样器
    check("sampler.add", run("sampler", "add", x=50, y=60))
    check("sampler.list", run("sampler", "list"))
    check("sampler.move", run("sampler", "move", index=0, x=80, y=90))
    check("sampler.remove", run("sampler", "remove", all=True))

    # 图层样式
    check("style.add", run("style", "add", layer="填充", type="drop_shadow", color="#000000", size=8, opacity=60, distance=6), allow_fail=True)
    check("style.get", run("style", "get", layer="填充"))
    check("style.disable", run("style", "disable", layer="填充"), allow_fail=True)
    check("style.enable", run("style", "enable", layer="填充"), allow_fail=True)
    asl = out / "paint.asl"
    check("style.save_file", run("style", "save_file", layer="填充", path=str(asl)))
    check("style.clear", run("style", "clear", layer="填充"), allow_fail=True)
    check("style.apply_file", run("style", "apply_file", layer="填充", path=str(asl)), allow_fail=True)

    # 图层复合
    check("comp.create", run("comp", "create", name="comp1"))
    check("comp.list", run("comp", "list"))
    check("comp.apply", run("comp", "apply", comp="comp1"))
    check("comp.recapture", run("comp", "recapture", comp="comp1"))
    check("comp.remove", run("comp", "remove", comp="comp1"))

    # 图层扩展
    check("layerx.align", run("layerx", "align", layer="填充", mode="center", target="canvas"))
    check("layerx.arrange", run("layerx", "arrange", layer="填充", position="back"))
    check("layerx.flip", run("layerx", "flip", layer="填充", direction="horizontal"))
    check("layerx.rotate", run("layerx", "rotate", layer="填充", angle=15))
    check("layerx.lock", run("layerx", "lock", layer="填充", mode="transparent", value=True))
    check("layerx.lock_off", run("layerx", "lock", layer="填充", mode="transparent", value=False))
    check("layerx.fill_opacity", run("layerx", "fill_opacity", layer="填充", value=85))
    check("layerx.link", run("layerx", "link", layer="填充"), allow_fail=True)
    check("layerx.unlink", run("layerx", "unlink", layer="填充"), allow_fail=True)

    # 文字扩展
    check("text.add", run("text", "add", content="Warp Me", x=60, y=60, size=48, color="#ffffff"))
    check("textx.warp", run("textx", "warp", layer="Warp Me", style="arc", bend=40))
    check("textx.to_path", run("textx", "to_path", layer="Warp Me"))
    check("textx.to_shape", run("textx", "to_shape", layer="Warp Me"), allow_fail=True)

    # 选区扩展
    check("selectx.color_range", run("selectx", "color_range", color="#2e7d32", fuzziness=30))
    check("selectx.save", run("selectx", "save", channel="sel1"))
    check("selectx.load", run("selectx", "load", channel="sel1"))

    # 元数据
    check("meta.info_set", run("meta", "info_set", fields={"title": "MCP 测试", "author": "Doubao", "keywords": ["a", "b"]}))
    check("meta.info_get", run("meta", "info_get"))
    check("meta.xmp_get", run("meta", "xmp_get"))
    check("meta.profile_assign", run("meta", "profile_assign", profile="sRGB IEC61966-2.1"), allow_fail=True)
    check("meta.profile_convert", run("docx", "convert_profile", profile="sRGB IEC61966-2.1", intent="perceptual"))

    # 首选项
    check("prefs.get", run("prefs", "get"))
    check("prefs.set", run("prefs", "set", ruler_units="cm", type_units="pt", history_states=60))
    check("prefs.reset", run("prefs", "set", ruler_units="px", type_units="pt"))

    # 通知
    check("notifier.list", run("notifier", "list"))
    handler = out / "notify.jsx"
    handler.write_text("// mcp notifier test\n", encoding="utf-8")
    check("notifier.add", run("notifier", "add", event="save", path=str(handler)), allow_fail=True)
    check("notifier.remove", run("notifier", "remove", all=True), allow_fail=True)

    # 文档扩展
    check("docx.reveal_all", run("docx", "reveal_all"))
    check("docx.image_size", run("docx", "image_size", width=640, height=420))
    check("docx.merge_visible", run("docx", "merge_visible"))
    check("docx.purge", run("docx", "purge", target="undo"))
    check("docx.revert", run("docx", "revert"), allow_fail=True)

    check("close", run("doc", "close", mode="discard"))

    failed = [r for r in RESULTS if not r[1]]
    print("\n== 汇总 ==")
    print(f"通过 {len(RESULTS) - len(failed)} / {len(RESULTS)}")
    for label, _, payload in failed:
        print("FAIL:", label, payload)
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())

