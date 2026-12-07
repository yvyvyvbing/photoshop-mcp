"""分组冒烟测试：每次只跑一组，避免一处卡死拖垮全部。

用法：python scripts/smoke_group.py <group>
group: doc / draw / select / adjust / adjust_layer / filter / transform / layer / text / export / system
"""

from __future__ import annotations

import json
import os
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.bridge import get_bridge  # noqa: E402

OUT = ROOT / "output" / "smoke"
OUT.mkdir(parents=True, exist_ok=True)
DOC = "__smoke__"
FAIL: list[str] = []
COUNT = 0


def call(domain: str, op: str, **kwargs) -> dict:
    global COUNT
    COUNT += 1
    payload = {k: v for k, v in kwargs.items() if v is not None}
    try:
        result = get_bridge().call(domain, op, payload, timeout=30)
    except Exception as exc:  # noqa: BLE001
        result = {"ok": False, "error": f"{exc.__class__.__name__}: {exc}"}
    ok = bool(result.get("ok"))
    print(f"{'OK  ' if ok else 'FAIL'} {domain}.{op} {'' if ok else '- ' + str(result.get('error'))}", flush=True)
    if not ok:
        FAIL.append(f"{domain}.{op}: {result.get('error')}")
    return result


def ensure_doc() -> None:
    bridge = get_bridge()
    data = bridge.call("doc", "list", {}, timeout=30).get("data") or {}
    names = [d.get("name") for d in data.get("documents", [])]
    if DOC in names:
        bridge.call("doc", "close", {"document": DOC, "mode": "discard"}, timeout=30)
    call("doc", "create", width=800, height=600, name=DOC, background="#FFFFFF")


def main(group: str) -> None:
    if group == "doc":
        ensure_doc()
        call("doc", "info", document=DOC)
        call("doc", "duplicate", document=DOC)
        call("doc", "close", mode="discard")
        call("doc", "resize", width=700, height=500, document=DOC)
        call("doc", "canvas_resize", width=900, height=700, anchor="center", document=DOC)
        call("doc", "crop", x=50, y=50, width=600, height=400, document=DOC)
        call("doc", "trim", transparent=False, document=DOC)
        call("doc", "mode", mode="gray", document=DOC)
        call("doc", "mode", mode="rgb", document=DOC)
        call("doc", "export_doc", path=str(OUT / "doc_export.png"), format="png", document=DOC)
        call("doc", "export_doc", path=str(OUT / "doc_export.jpg"), format="jpg", quality=10, document=DOC)
        call("doc", "export_doc", path=str(OUT / "doc_export.tif"), format="tif", document=DOC)
        call("doc", "export_doc", path=str(OUT / "doc_thumb.png"), format="png", max_size=200, document=DOC)
        call("doc", "flatten", document=DOC)
        saved = call("doc", "save", path=str(OUT / "doc_save.psd"), document=DOC)
        print("saved name:", (saved.get("data") or {}).get("name"))
        call("doc", "close", mode="discard")
        import shutil

        reopen = OUT / "doc_reopen.psd"
        shutil.copyfile(OUT / "doc_save.psd", reopen)
        call("doc", "open", path=str(reopen))
        call("doc", "close", mode="discard")

    elif group == "draw":
        ensure_doc()
        call("layer", "add", name="底", document=DOC)
        call("draw", "shape", shape="rect", x=60, y=60, width=200, height=120, fill="#2F6BFF",
             stroke="#0B2A6F", stroke_width=8, new_layer=True, name="矩形")
        call("draw", "shape", shape="ellipse", x=300, y=60, width=160, height=160, fill="none",
             stroke="#FFFFFF", stroke_width=6, stroke_location="inside", new_layer=True, name="圆")
        call("draw", "shape", shape="polygon", points=[[520, 60], [640, 120], [560, 220]], fill="#8E44AD",
             new_layer=True, name="三角")
        call("draw", "line", x1=60, y1=280, x2=400, y2=320, width=12, color="#111111", new_layer=True, name="线")
        call("draw", "polyline", points=[[80, 400], [180, 360], [280, 440], [380, 380]], width=8,
             color="#0B8F4B", new_layer=True, name="折线")
        call("draw", "polyline", points=[[450, 360], [550, 360], [550, 440], [450, 440]], width=4,
             color="#FF7A00", closed=True, new_layer=True, name="闭合")
        call("draw", "fill", x=600, y=380, width=120, height=100, color="#1ABC9C", opacity=70,
             new_layer=True, name="填充")
        call("draw", "eyedropper", x=100, y=100)
        call("draw", "set_color", color="#123456", target="foreground")
        call("draw", "get_color")
        call("draw", "clear", all=True, document=DOC)

    elif group == "select":
        ensure_doc()
        call("select", "apply", action="all", document=DOC)
        call("select", "info", document=DOC)
        call("select", "apply", action="none", document=DOC)
        call("select", "apply", action="rect", x=100, y=100, width=200, height=120, document=DOC)
        call("select", "info", document=DOC)
        call("select", "modify", action="feather", amount=6, document=DOC)
        call("select", "modify", action="expand", amount=5, document=DOC)
        call("select", "modify", action="contract", amount=3, document=DOC)
        call("select", "modify", action="smooth", amount=4, document=DOC)
        call("select", "modify", action="border", amount=8, document=DOC)
        call("select", "modify", action="grow", amount=2, document=DOC)
        call("select", "modify", action="similar", amount=8, document=DOC)
        call("select", "transform", dx=10, dy=10, scale_x=1.1, scale_y=1.1, document=DOC)
        call("select", "apply", action="polygon", points=[[100, 300], [200, 280], [220, 380], [120, 420]], document=DOC)
        call("layer", "add", name="选区描边")
        call("draw", "stroke", location="inside", width=5, color="#FF0000", new_layer=False)
        call("select", "apply", action="inverse", document=DOC)
        call("select", "apply", action="none", document=DOC)
        call("select", "apply", action="ellipse", x=300, y=300, width=150, height=100, document=DOC)
        call("select", "apply", action="none", document=DOC)
        call("select", "apply", action="subject", document=DOC)

    elif group == "adjust":
        ensure_doc()
        call("layer", "add", name="调色", document=DOC)
        call("draw", "fill", x=100, y=100, width=300, height=200, color="#4A90D9", new_layer=False)
        call("draw", "shape", shape="rect", x=420, y=100, width=120, height=120, fill="#E23B3B", new_layer=False, stroke_width=0)
        call("draw", "shape", shape="rect", x=560, y=100, width=120, height=120, fill="#F7C948", new_layer=False, stroke_width=0)
        call("draw", "shape", shape="rect", x=420, y=240, width=260, height=120, fill="#1ABC9C", new_layer=False, stroke_width=0)
        cases = [
            ("brightness_contrast", {"brightness": 12, "contrast": 18}),
            ("levels", {"input_start": 10, "input_end": 240, "gamma": 1.1}),
            ("curves", {"points": [[0, 0], [128, 140], [255, 255]]}),
            ("hue_saturation", {"hue": 10, "saturation": 20}),
            ("color_balance", {"shadows": [-10, 0, 10], "midtones": [5, 0, -5], "highlights": [0, 0, 0]}),
            ("invert", {}),
            ("desaturate", {}),
            ("posterize", {"levels": 5}),
            ("threshold", {"level": 128}),
            ("equalize", {}),
            ("auto_contrast", {}),
            ("auto_levels", {}),
        ]
        for name, params in cases:
            call("adjust", "apply", type=name, layer="调色", document=DOC, **params)
        call("adjust", "apply", type="brightness_contrast", brightness=5)

    elif group == "adjust_layer":
        ensure_doc()
        call("layer", "add", name="底图", document=DOC)
        call("draw", "fill", color="#4A90D9", new_layer=False)
        for params in [
            {"type": "brightness_contrast", "brightness": 5, "contrast": 5, "name": "亮度"},
            {"type": "hue_saturation", "saturation": 10, "name": "饱和度"},
            {"type": "levels", "input_start": 0, "input_end": 250, "name": "色阶"},
            {"type": "curves", "points": [[0, 0], [200, 220], [255, 255]], "name": "曲线"},
            {"type": "vibrance", "vibrance": 15, "name": "自然饱和度"},
            {"type": "solid_color", "color": "#FFD166", "name": "纯色", "opacity": 35},
        ]:
            call("adjust", "layer_add", document=DOC, **params)

    elif group == "filter":
        ensure_doc()
        call("layer", "add", name="滤镜", document=DOC)
        call("draw", "fill", x=100, y=100, width=300, height=250, color="#1ABC9C", new_layer=False)
        cases = [
            ("gaussian_blur", {"radius": 3}),
            ("unsharp_mask", {"amount": 80, "radius": 1.2, "threshold": 2}),
            ("add_noise", {"amount": 6, "distribution": "gaussian", "monochromatic": True}),
            ("motion_blur", {"angle": 30, "distance": 12}),
            ("radial_blur", {"amount": 6, "method": "zoom"}),
            ("sharpen", {}),
            ("sharpen_edges", {}),
            ("smart_blur", {"radius": 3, "threshold": 20}),
            ("median", {"radius": 2}),
            ("dust_scratches", {"radius": 2, "threshold": 0}),
            ("high_pass", {"radius": 8}),
            ("maximum", {"radius": 2}),
            ("minimum", {"radius": 2}),
            ("offset", {"dx": 10, "dy": 10}),
            ("twirl", {"angle": 30}),
            ("pinch", {"amount": 20}),
            ("spherize", {"amount": 20}),
            ("zigzag", {"amount": 10, "ridges": 4}),
            ("clouds", {}),
        ]
        for name, params in cases:
            call("filter", "apply", type=name, layer="滤镜", document=DOC, **params)
        call("filter", "apply", type="gaussian_blur", radius=2)

    elif group == "transform":
        ensure_doc()
        call("layer", "add", name="变换", document=DOC)
        call("draw", "shape", shape="rect", x=100, y=100, width=200, height=120, fill="#2F6BFF",
             new_layer=False, stroke="#000000", stroke_width=4)
        call("transform", "layer", rotate=10, anchor="center", document=DOC)
        call("transform", "layer", scale_x=0.9, scale_y=0.9, anchor="center", document=DOC)
        call("transform", "layer", dx=20, dy=15, document=DOC)
        call("transform", "layer", flip_h=True, document=DOC)
        call("transform", "layer", flip_v=True, document=DOC)
        call("transform", "fit_rect", x=400, y=300, width=160, height=100, document=DOC)
        call("transform", "canvas_flip", direction="horizontal", document=DOC)
        call("transform", "canvas_rotate", angle=90, document=DOC)
        call("transform", "canvas_rotate", angle=-90, document=DOC)

    elif group == "layer":
        ensure_doc()
        call("layer", "add", name="A", document=DOC)
        call("draw", "fill", x=50, y=50, width=100, height=100, color="#FF0000", new_layer=False)
        call("layer", "add", name="B", document=DOC)
        call("draw", "fill", x=180, y=50, width=100, height=100, color="#00FF00", new_layer=False)
        call("layer", "add", name="C", document=DOC)
        call("draw", "fill", x=310, y=50, width=100, height=100, color="#0000FF", new_layer=False)
        call("layer", "list", document=DOC)
        call("layer", "get", layer="A", document=DOC)
        call("layer", "update", layer="A", opacity=60, blend="multiply", document=DOC)
        call("layer", "update", layer="A", name="A2", document=DOC)
        call("layer", "duplicate", layer="A2", name="A3", document=DOC)
        call("layer", "move", layer="A3", to_top=True, document=DOC)
        call("layer", "move", layer="A3", below="B", document=DOC)
        call("layer", "group", layers=["A2", "A3"], name="组1", document=DOC)
        call("layer", "list", document=DOC)
        call("layer", "ungroup", layer="组1", document=DOC)
        call("layer", "mask", layer="B", action="reveal_all", document=DOC)
        call("select", "apply", action="rect", x=200, y=60, width=60, height=60, document=DOC)
        call("layer", "mask", layer="C", action="from_selection", document=DOC)
        call("select", "apply", action="none", document=DOC)
        call("layer", "clip", layer="C", enable=True, document=DOC)
        call("layer", "clip", layer="C", enable=False, document=DOC)
        call("layer", "smart_object", layer="C", document=DOC)
        call("layer", "rasterize", layer="C", document=DOC)
        call("layer", "merge_down", layer="C", document=DOC)
        call("layer", "remove", layer="A2", document=DOC)

    elif group == "text":
        ensure_doc()
        call("text", "add", content="Photoshop MCP 测试", x=80, y=80, size=48, font="Arial-BoldMT",
             color="#111111", document=DOC)
        call("text", "fonts", keyword="Arial", document=DOC)
        call("text", "update", content="改过的文字", size=36, color="#E23B3B", document=DOC)
        call("layer", "rasterize", layer="改过的文字", document=DOC)
        call("adjust", "apply", type="brightness_contrast", brightness=10, document=DOC)

    elif group == "export":
        ensure_doc()
        call("layer", "add", name="红", document=DOC)
        call("draw", "shape", shape="rect", x=50, y=50, width=150, height=150, fill="#FF0000", new_layer=False)
        call("layer", "add", name="绿", document=DOC)
        call("draw", "shape", shape="ellipse", x=250, y=50, width=150, height=150, fill="#00AA00", new_layer=False)
        call("export", "preview", path=str(OUT / "export_preview.png"), max_size=600, document=DOC)
        call("export", "layers", output_dir=str(OUT / "layers"), limit=5, trim=True)
        call("export", "layers", output_dir=str(OUT / "layers_scale"), limit=5, scale=0.5, trim=False)

    elif group == "system":
        ensure_doc()
        call("system", "history", document=DOC)
        call("system", "undo", steps=1, document=DOC)
        call("system", "redo", steps=1, document=DOC)
        call("system", "list_actions")
        call("system", "status")

    else:
        raise SystemExit(f"未知分组：{group}")

    print(f"\n== {group}: {COUNT} calls, {len(FAIL)} failed ==")
    for item in FAIL:
        print(" -", item)


if __name__ == "__main__":
    timer = threading.Timer(240, lambda: os._exit(3))
    timer.daemon = True
    timer.start()
    main(sys.argv[1])
    os._exit(0)
