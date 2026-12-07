"""全量冒烟测试：覆盖 doc / layer / text / draw / select / adjust / filter / transform / export / system。"""

from __future__ import annotations

import json
import os
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.bridge import get_bridge  # noqa: E402

OUT = ROOT / "output" / "smoke"
OUT.mkdir(parents=True, exist_ok=True)
LOG: list[dict] = []
FAIL: list[str] = []


def call(domain: str, op: str, **kwargs) -> dict:
    payload = {k: v for k, v in kwargs.items() if v is not None}
    try:
        result = get_bridge().call(domain, op, payload)
    except Exception as exc:  # noqa: BLE001
        result = {"ok": False, "error": f"{exc.__class__.__name__}: {exc}"}
    ok = bool(result.get("ok"))
    brief = result.get("error") if not ok else ""
    print(f"{'OK  ' if ok else 'FAIL'} {domain}.{op} {('- ' + str(brief)) if brief else ''}", flush=True)
    if not ok:
        FAIL.append(f"{domain}.{op}: {brief}")
    LOG.append({"op": f"{domain}.{op}", "args": payload, "result": result})
    return result


def main() -> None:
    call("system", "status")
    call("doc", "create", width=800, height=600, name="__smoke__", background="#FFFFFF")

    call("layer", "add", name="渐变底")
    call("draw", "gradient", color_from="#F7C948", color_to="#E23B3B", angle=90, type="linear", new_layer=False)

    call("layer", "add", name="矩形")
    call("draw", "shape", shape="rect", x=80, y=80, width=240, height=160,
         fill="#2F6BFF", stroke="#0B2A6F", stroke_width=8, new_layer=False, name="矩形")

    call("layer", "add", name="线条")
    call("draw", "line", x1=80, y1=300, x2=420, y2=340, width=10, color="#111111", new_layer=False)
    call("draw", "polyline", points=[[100, 420], [200, 380], [300, 460], [400, 400]], width=8,
         color="#0B8F4B", closed=False, new_layer=False)
    call("draw", "polyline", points=[[480, 380], [580, 380], [580, 460], [480, 460]], width=4,
         color="#FF7A00", closed=True, new_layer=False)

    call("layer", "add", name="填充块")
    call("draw", "fill", x=620, y=80, width=120, height=120, color="#8E44AD", opacity=80, new_layer=False)

    # --- 选区 ---
    call("select", "apply", action="rect", x=100, y=100, width=200, height=120, feather=0)
    call("select", "info")
    call("select", "modify", action="feather", amount=6)
    call("select", "transform", dx=10, dy=10, scale_x=1.1, scale_y=1.1)
    call("layer", "add", name="选区描边")
    call("draw", "stroke", location="inside", width=5, color="#FFFFFF", new_layer=False)
    call("select", "apply", action="inverse")
    call("select", "apply", action="none")
    call("select", "apply", action="all")
    call("select", "apply", action="none")
    subj = call("select", "apply", action="subject")
    if subj.get("ok"):
        call("select", "apply", action="none")

    # --- 调色 ---
    call("adjust", "apply", type="brightness_contrast", brightness=12, contrast=18, layer="矩形")
    call("adjust", "apply", type="levels", input_start=10, input_end=240, gamma=1.1, layer="矩形")
    call("adjust", "apply", type="curves", points=[[0, 0], [128, 140], [255, 255]], layer="矩形")
    call("adjust", "apply", type="hue_saturation", hue=10, saturation=20, layer="矩形")
    call("adjust", "apply", type="color_balance", shadows=[-10, 0, 10], midtones=[5, 0, -5], highlights=[0, 0, 0], layer="矩形")
    call("adjust", "apply", type="invert", layer="填充块")
    call("adjust", "apply", type="desaturate", layer="填充块")
    call("adjust", "apply", type="posterize", levels=5, layer="填充块")
    call("adjust", "apply", type="threshold", level=128, layer="填充块")
    call("adjust", "apply", type="auto_contrast", layer="渐变底")

    call("adjust", "layer_add", type="brightness_contrast", brightness=5, contrast=5, name="亮度调整")
    call("adjust", "layer_add", type="hue_saturation", saturation=10, name="饱和度调整")
    call("adjust", "layer_add", type="levels", input_start=0, input_end=250, name="色阶调整")
    call("adjust", "layer_add", type="curves", points=[[0, 0], [200, 220], [255, 255]], name="曲线调整")
    call("adjust", "layer_add", type="vibrance", vibrance=15, name="自然饱和度")
    call("adjust", "layer_add", type="solid_color", color="#FFD166", name="纯色层", opacity=35)

    # --- 滤镜 ---
    call("layer", "add", name="滤镜测试")
    call("draw", "fill", x=520, y=300, width=200, height=200, color="#1ABC9C", new_layer=False)
    call("filter", "apply", type="gaussian_blur", radius=3, layer="滤镜测试")
    call("filter", "apply", type="unsharp_mask", amount=80, radius=1.2, threshold=2, layer="滤镜测试")
    call("filter", "apply", type="add_noise", amount=6, distribution="gaussian", monochromatic=True, layer="滤镜测试")
    call("filter", "apply", type="motion_blur", angle=30, distance=12, layer="滤镜测试")
    call("filter", "apply", type="radial_blur", amount=6, method="zoom", layer="滤镜测试")
    call("filter", "apply", type="sharpen", layer="滤镜测试")

    # --- 变换 ---
    call("transform", "layer", layer="矩形", rotate=8, scale_x=0.95, scale_y=0.95, dx=5, dy=-5, anchor="center")
    call("transform", "fit_rect", layer="填充块", x=620, y=80, width=100, height=100)
    call("transform", "canvas_flip", direction="horizontal")
    call("transform", "canvas_rotate", angle=90)
    call("transform", "canvas_rotate", angle=-90)

    # --- 图层管理 ---
    call("layer", "list")
    call("layer", "get", layer="矩形")
    call("layer", "update", layer="线条", name="线条改", opacity=70, blend="multiply")
    call("layer", "duplicate", layer="线条改", name="线条副本")
    call("layer", "group", layers=["线条改", "线条副本"], name="线条组")
    call("layer", "ungroup", layer="线条组")
    call("layer", "move", layer="线条副本", to_top=True)
    call("layer", "mask", layer="线条副本", action="reveal_all")
    call("layer", "select", layer="矩形")
    call("select", "apply", action="rect", x=120, y=120, width=100, height=80)
    call("layer", "add", name="蒙版测试")
    call("layer", "mask", layer="蒙版测试", action="from_selection")
    call("select", "apply", action="none")
    call("layer", "smart_object", layer="蒙版测试")
    call("layer", "rasterize", layer="蒙版测试")
    call("layer", "clip", layer="线条副本", enable=True)
    call("layer", "merge_down", layer="线条副本")

    # 文本图层 + 非像素图层的错误路径
    call("text", "add", content="Smoke Test", x=60, y=520, size=40, font="Arial-BoldMT", color="#222222")
    call("adjust", "apply", type="brightness_contrast", brightness=10)
    call("filter", "apply", type="gaussian_blur", radius=2)

    call("export", "preview", path=str(OUT / "smoke_preview.png"), max_size=1000)
    call("export", "layers", output_dir=str(OUT / "layers"), limit=8, trim=True)
    call("doc", "export", path=str(OUT / "smoke_export.jpg"), format="jpg", quality=10)
    call("doc", "export", path=str(OUT / "smoke_export.png"), format="png")
    call("doc", "save", path=str(OUT / "smoke_doc.psd"))

    call("system", "history")
    call("system", "undo", steps=2)
    call("system", "redo", steps=1)
    call("system", "list_actions")

    call("doc", "info")
    call("doc", "duplicate")
    call("doc", "flatten")
    call("doc", "close", mode="discard")
    call("doc", "close", mode="discard")

    call("doc", "open", str(OUT / "smoke_doc.psd"))
    call("doc", "close", mode="discard")

    (ROOT / "output" / "smoke_all.json").write_text(
        json.dumps(LOG, ensure_ascii=False, indent=2, default=str), encoding="utf-8"
    )
    print(f"\n===== {len(LOG)} calls, {len(FAIL)} failed =====")
    for item in FAIL:
        print(" -", item)


if __name__ == "__main__":
    timer = threading.Timer(600, lambda: os._exit(3))
    timer.daemon = True
    timer.start()
    main()
    os._exit(0)
