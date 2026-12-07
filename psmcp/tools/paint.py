"""绘制与文字工具：填充 / 渐变 / 形状 / 线条 / 文字 / 取色。"""

from __future__ import annotations

import time
from pathlib import Path

from mcp.server.mcpserver import MCPServer

from ..gradient import render_gradient
from ._util import output_dir, run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_fill",
        description=(
            "用纯色填充当前选区或整个图层。new_layer=True 会新建图层再填充（推荐，避免破坏原图）。"
            "也可传 x/y/width/height 直接填充指定矩形区域。"
        ),
    )
    def ps_fill(
        color: str,
        opacity: float = 100,
        blend: str = "normal",
        preserve_transparency: bool = False,
        new_layer: bool = True,
        layer_name: str | None = None,
        x: float | None = None,
        y: float | None = None,
        width: float | None = None,
        height: float | None = None,
        feather: float = 0,
        deselect: bool = False,
        document: str | None = None,
    ) -> dict:
        return run(
            "draw",
            "fill",
            color=color,
            opacity=opacity,
            blend=blend,
            preserve_transparency=preserve_transparency,
            new_layer=new_layer,
            name=layer_name,
            x=x,
            y=y,
            width=width,
            height=height,
            feather=feather,
            deselect=deselect,
            document=document,
        )

    @mcp.tool(
        name="ps_gradient",
        description=(
            "创建线性/径向/角度/反射/菱形渐变，总会新建一个图层。默认铺满画布；"
            "有选区时只作用于选区内；也可用 x/y/width/height 限定矩形区域。"
            "angle 为角度（0=从左到右，90=从下到上）。"
        ),
    )
    def ps_gradient(
        color_from: str,
        color_to: str,
        angle: float = 90,
        type: str = "linear",
        opacity: float = 100,
        blend: str = "normal",
        layer_name: str | None = None,
        x: float | None = None,
        y: float | None = None,
        width: float | None = None,
        height: float | None = None,
        deselect: bool = False,
        document: str | None = None,
    ) -> dict:
        if x is not None and width is not None and height is not None:
            rect = {"left": float(x), "top": float(y or 0), "width": float(width), "height": float(height)}
        else:
            info = run("select", "info", document=document)
            if info.get("ok") and info.get("hasSelection") and info.get("bounds"):
                rect = info["bounds"]
            else:
                doc = run("doc", "info", document=document)
                if not doc.get("ok"):
                    return doc
                rect = {"left": 0, "top": 0, "width": doc["width"], "height": doc["height"]}

        stamp = time.strftime("%Y%m%d_%H%M%S")
        path = Path(output_dir()) / "tmp" / f"gradient_{stamp}_{int(time.time() * 1000) % 1000:03d}.png"
        meta = render_gradient(path, rect["width"], rect["height"], color_from, color_to, type, angle)

        result = run(
            "draw",
            "gradient_image",
            path=meta["path"],
            rect=rect,
            type=type,
            angle=angle,
            color_from=color_from,
            color_to=color_to,
            opacity=opacity,
            blend=blend,
            name=layer_name,
            deselect=deselect,
            document=document,
        )
        if result.get("ok"):
            result["image"] = {
                "path": meta["path"],
                "width": meta["width"],
                "height": meta["height"],
                "scale": meta["scale"],
            }
        return result

    @mcp.tool(
        name="ps_draw_shape",
        description=(
            "绘制矩形/椭圆/多边形。坐标单位像素，原点左上角。fill 传 'none' 可只描边；"
            "stroke_width 为描边宽度，stroke_location 可选 outside/inside/center。"
            "polygon 需传 points（[[x,y],...]）。默认新建图层并保持选区。"
        ),
    )
    def ps_draw_shape(
        shape: str = "rect",
        x: float = 0,
        y: float = 0,
        width: float = 100,
        height: float = 100,
        points: list[list[float]] | None = None,
        fill: str | None = "#000000",
        stroke: str | None = None,
        stroke_width: float = 0,
        stroke_location: str = "outside",
        opacity: float = 100,
        blend: str = "normal",
        feather: float = 0,
        new_layer: bool = True,
        name: str | None = None,
        deselect: bool = True,
        document: str | None = None,
    ) -> dict:
        return run(
            "draw",
            "shape",
            shape=shape,
            x=x,
            y=y,
            width=width,
            height=height,
            points=points,
            fill=fill,
            stroke=stroke,
            stroke_width=stroke_width,
            stroke_location=stroke_location,
            opacity=opacity,
            blend=blend,
            feather=feather,
            new_layer=new_layer,
            name=name,
            deselect=deselect,
            document=document,
        )

    @mcp.tool(
        name="ps_draw_line",
        description="画直线（圆头笔刷效果）。x1/y1 起点，x2/y2 终点，width 为线宽（像素），color 为色值。",
    )
    def ps_draw_line(
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        width: float = 6,
        color: str = "#000000",
        opacity: float = 100,
        blend: str = "normal",
        new_layer: bool = True,
        name: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run(
            "draw",
            "line",
            x1=x1,
            y1=y1,
            x2=x2,
            y2=y2,
            width=width,
            color=color,
            opacity=opacity,
            blend=blend,
            new_layer=new_layer,
            name=name,
            document=document,
        )

    @mcp.tool(
        name="ps_draw_polyline",
        description=(
            "沿折线画一笔（圆头、圆角连接），适合手绘线条、签名、轮廓、简笔画。"
            "points 为 [[x,y],...]；closed=True 会首尾相连并填充成多边形。"
        ),
    )
    def ps_draw_polyline(
        points: list[list[float]],
        width: float = 6,
        color: str = "#000000",
        opacity: float = 100,
        blend: str = "normal",
        closed: bool = False,
        new_layer: bool = True,
        name: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run(
            "draw",
            "polyline",
            points=points,
            width=width,
            color=color,
            opacity=opacity,
            blend=blend,
            closed=closed,
            new_layer=new_layer,
            name=name,
            document=document,
        )

    @mcp.tool(
        name="ps_stroke_selection",
        description="给当前选区描边（必须已有选区）。location=outside/inside/center；width 为像素。适合给抠图/文字描边。",
    )
    def ps_stroke_selection(
        width: float = 4,
        color: str = "#000000",
        location: str = "outside",
        opacity: float = 100,
        blend: str = "normal",
        document: str | None = None,
    ) -> dict:
        return run(
            "draw",
            "stroke",
            width=width,
            color=color,
            location=location,
            opacity=opacity,
            blend=blend,
            document=document,
        )

    @mcp.tool(
        name="ps_clear",
        description="清除当前图层选区内的像素；没有选区时 all=True 会清空整个图层（需为普通像素图层）。",
    )
    def ps_clear(all: bool = True, document: str | None = None) -> dict:
        return run("draw", "clear", all=all, document=document)

    @mcp.tool(
        name="ps_eyedropper",
        description="读取画布上指定坐标的像素颜色，返回 #RRGGBB 与 RGB 值。常用于配色取样。",
    )
    def ps_eyedropper(x: float, y: float, document: str | None = None) -> dict:
        return run("draw", "eyedropper", x=x, y=y, document=document)

    @mcp.tool(
        name="ps_color_set",
        description="设置 Photoshop 前景色（target=foreground）或背景色（target=background）。",
    )
    def ps_color_set(color: str, target: str = "foreground") -> dict:
        return run("draw", "set_color", color=color, target=target)

    @mcp.tool(
        name="ps_color_get",
        description="读取当前前景色与背景色。",
    )
    def ps_color_get() -> dict:
        return run("draw", "get_color")

    @mcp.tool(
        name="ps_text_add",
        description=(
            "新建文字图层。x/y 为文本左上角（像素）；size_unit=px 时 size 按像素换算（推荐），也可传 pt。"
            "font 传 PostScript 名（如 Arial-BoldMT、SourceHanSansCN-Bold），可用 ps_fonts 查询。"
            "box_width/box_height 同时提供时创建段落文本框。"
        ),
    )
    def ps_text_add(
        content: str,
        x: float = 0,
        y: float = 0,
        font: str | None = None,
        size: float = 48,
        size_unit: str = "px",
        color: str = "#000000",
        justification: str = "left",
        tracking: int | None = None,
        leading: float | None = None,
        auto_leading: bool = True,
        bold: bool = False,
        italic: bool = False,
        underline: bool = False,
        vertical: bool = False,
        box_width: float | None = None,
        box_height: float | None = None,
        opacity: float = 100,
        blend: str | None = None,
        name: str | None = None,
        rotation: float = 0,
        document: str | None = None,
    ) -> dict:
        return run(
            "text",
            "add",
            content=content,
            x=x,
            y=y,
            font=font,
            size=size,
            size_unit=size_unit,
            color=color,
            justification=justification,
            tracking=tracking,
            leading=leading,
            auto_leading=auto_leading,
            bold=bold,
            italic=italic,
            underline=underline,
            vertical=vertical,
            box_width=box_width,
            box_height=box_height,
            opacity=opacity,
            blend=blend,
            name=name,
            rotation=rotation,
            document=document,
        )

    @mcp.tool(
        name="ps_text_update",
        description="修改已有文字图层的内容、字体、字号、颜色、对齐、字距、行距、位置等。layer 留空表示当前图层。",
    )
    def ps_text_update(
        layer: str = "active",
        content: str | None = None,
        font: str | None = None,
        size: float | None = None,
        size_unit: str = "px",
        color: str | None = None,
        justification: str | None = None,
        tracking: int | None = None,
        leading: float | None = None,
        auto_leading: bool | None = None,
        bold: bool | None = None,
        italic: bool | None = None,
        underline: bool | None = None,
        x: float | None = None,
        y: float | None = None,
        opacity: float | None = None,
        blend: str | None = None,
        name: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run(
            "text",
            "update",
            layer=layer,
            content=content,
            font=font,
            size=size,
            size_unit=size_unit,
            color=color,
            justification=justification,
            tracking=tracking,
            leading=leading,
            auto_leading=auto_leading,
            bold=bold,
            italic=italic,
            underline=underline,
            x=x,
            y=y,
            opacity=opacity,
            blend=blend,
            name=name,
            document=document,
        )

    @mcp.tool(
        name="ps_fonts",
        description="搜索已安装字体，返回 family、style 与 PostScript 名（ps_text_add 的 font 参数用）。keyword 支持中英文，如 '思源'、'Arial'、'黑体'。",
    )
    def ps_fonts(keyword: str | None = None, limit: int = 40) -> dict:
        return run("text", "fonts", keyword=keyword, limit=limit)
