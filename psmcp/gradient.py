"""用纯标准库渲染渐变 PNG。

Photoshop 2026 的 `Grdn` 动作事件已经不可用（调用会报“程序错误”），
所以渐变改为：Python 渲染 PNG → 置入 Photoshop → 缩放到目标矩形。
好处是不依赖任何第三方库、颜色平滑、支持线性/径向/角度/反射/菱形。
"""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

MAX_PIXELS = 1_600_000


def _hex_to_rgb(value: str) -> tuple[int, int, int]:
    s = str(value or "").strip().lstrip("#")
    if len(s) == 3:
        s = s[0] * 2 + s[1] * 2 + s[2] * 2
    if len(s) != 6:
        raise ValueError(f"颜色格式无效：{value}")
    try:
        return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)
    except ValueError as exc:
        raise ValueError(f"颜色格式无效：{value}") from exc


def _write_png(path: Path, width: int, height: int, rows: list[bytearray]) -> None:
    raw = b"".join(b"\x00" + bytes(row) for row in rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    payload = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 6))
        + chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(payload)


def render_gradient(
    path: str | Path,
    width: float,
    height: float,
    color_from: str = "#000000",
    color_to: str = "#FFFFFF",
    kind: str = "linear",
    angle: float = 90.0,
) -> dict:
    """渲染一张渐变 PNG，返回实际像素尺寸与缩放比例。"""
    w = max(1, int(round(float(width))))
    h = max(1, int(round(float(height))))
    scale = 1.0
    if w * h > MAX_PIXELS:
        scale = math.sqrt(MAX_PIXELS / float(w * h))
        w = max(1, int(round(w * scale)))
        h = max(1, int(round(h * scale)))

    r1, g1, b1 = _hex_to_rgb(color_from)
    r2, g2, b2 = _hex_to_rgb(color_to)
    dr, dg, db = r2 - r1, g2 - g1, b2 - b1

    kind = (kind or "linear").lower()
    theta = math.radians(float(angle or 0))
    dx, dy = math.cos(theta), -math.sin(theta)
    cx, cy = (w - 1) / 2.0, (h - 1) / 2.0
    half = (abs(w * dx) + abs(h * dy)) / 2.0 or 1.0
    max_dist = math.hypot(cx, cy) or 1.0

    rows: list[bytearray] = []
    for y in range(h):
        py = y - cy
        row = bytearray(w * 4)
        for x in range(w):
            px = x - cx
            if kind == "radial":
                t = math.hypot(px, py) / max_dist
            elif kind == "diamond":
                t = (abs(px) / (cx or 1.0) + abs(py) / (cy or 1.0)) / 2.0
            elif kind == "angle":
                deg = math.degrees(math.atan2(-py, px))
                t = ((deg - float(angle or 0)) % 360.0) / 360.0
            elif kind == "reflected":
                t = abs((px * dx + py * dy) / half)
            else:  # linear
                t = 0.5 + 0.5 * ((px * dx + py * dy) / half)
            if t < 0.0:
                t = 0.0
            elif t > 1.0:
                t = 1.0
            idx = x * 4
            row[idx] = int(r1 + dr * t)
            row[idx + 1] = int(g1 + dg * t)
            row[idx + 2] = int(b1 + db * t)
            row[idx + 3] = 255
        rows.append(row)

    out = Path(path)
    _write_png(out, w, h, rows)
    return {
        "path": str(out),
        "width": w,
        "height": h,
        "scale": round(scale, 4),
        "type": kind,
        "from": "#" + color_from.strip().lstrip("#").upper(),
        "to": "#" + color_to.strip().lstrip("#").upper(),
        "angle": float(angle or 0),
    }
