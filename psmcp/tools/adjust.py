"""调色、滤镜与变换工具。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ._util import run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_adjust",
        description=(
            "对像素图层做破坏性调色。type 可选：brightness_contrast、levels、curves、hue_saturation、"
            "color_balance、invert、desaturate、equalize、posterize、threshold、auto_contrast、auto_levels。"
            "参数按 type 取用：brightness/contrast(-100~100)、input_start/input_end/gamma、points=[[x,y],...]、"
            "hue(-180~180)/saturation(-100~100)/lightness(-100~100)、shadows/midtones/highlights=[c,m,y]、levels、level。"
        ),
    )
    def ps_adjust(
        type: str,
        brightness: float = 0,
        contrast: float = 0,
        input_start: float = 0,
        input_end: float = 255,
        gamma: float = 1,
        output_start: float = 0,
        output_end: float = 255,
        points: list[list[float]] | None = None,
        hue: float = 0,
        saturation: float = 0,
        lightness: float = 0,
        colorize: bool = False,
        shadows: list[float] | None = None,
        midtones: list[float] | None = None,
        highlights: list[float] | None = None,
        preserve_luminosity: bool = True,
        levels: int = 4,
        level: int = 128,
        layer: str = "active",
        document: str | None = None,
    ) -> dict:
        return run(
            "adjust",
            "apply",
            type=type,
            brightness=brightness,
            contrast=contrast,
            input_start=input_start,
            input_end=input_end,
            gamma=gamma,
            output_start=output_start,
            output_end=output_end,
            points=points,
            hue=hue,
            saturation=saturation,
            lightness=lightness,
            colorize=colorize,
            shadows=shadows,
            midtones=midtones,
            highlights=highlights,
            preserve_luminosity=preserve_luminosity,
            levels=levels,
            level=level,
            layer=layer,
            document=document,
        )

    @mcp.tool(
        name="ps_adjustment_layer",
        description=(
            "在当前选区/图层上做“可撤销的调色”。注意：Photoshop 2026 禁止脚本直接创建调整图层，"
            "本工具会复制目标图层并应用同等调整（原图层不变，删掉副本即还原）。"
            "type 可选：brightness_contrast、hue_saturation、levels、curves、vibrance、solid_color。"
            "参数同 ps_adjust；solid_color 会新建纯色填充图层。"
        ),
    )
    def ps_adjustment_layer(
        type: str,
        name: str | None = None,
        layer: str = "active",
        brightness: float = 0,
        contrast: float = 0,
        hue: float = 0,
        saturation: float = 0,
        lightness: float = 0,
        colorize: bool | None = None,
        input_start: float = 0,
        input_end: float = 255,
        gamma: float = 1,
        output_start: float = 0,
        output_end: float = 255,
        points: list[list[float]] | None = None,
        vibrance: float | None = None,
        color: str | None = None,
        clip_to_layer: bool = False,
        opacity: float | None = None,
        blend: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run(
            "adjust",
            "layer_add",
            type=type,
            name=name,
            layer=layer,
            brightness=brightness,
            contrast=contrast,
            hue=hue,
            saturation=saturation,
            lightness=lightness,
            colorize=colorize,
            input_start=input_start,
            input_end=input_end,
            gamma=gamma,
            output_start=output_start,
            output_end=output_end,
            points=points,
            vibrance=vibrance,
            color=color,
            clip_to_layer=clip_to_layer,
            opacity=opacity,
            blend=blend,
            document=document,
        )

    @mcp.tool(
        name="ps_filter",
        description=(
            "给像素图层加滤镜。type 可选：gaussian_blur（radius）、motion_blur（angle/distance）、"
            "radial_blur（amount/method=zoom|spin）、smart_blur、unsharp_mask（amount/radius/threshold）、"
            "sharpen、sharpen_edges、sharpen_more、add_noise（amount/distribution=uniform|gaussian/monochromatic）、"
            "median、dust_scratches、high_pass、maximum、minimum、offset（dx/dy）、twirl（angle）、"
            "pinch（amount）、spherize（amount）、wave、zigzag、lens_flare、clouds。"
        ),
    )
    def ps_filter(
        type: str,
        radius: float = 5,
        angle: float = 0,
        distance: float = 20,
        amount: float = 100,
        threshold: float = 0,
        distribution: str = "gaussian",
        monochromatic: bool = False,
        method: str = "zoom",
        dx: float = 0,
        dy: float = 0,
        ridges: float = 5,
        layer: str = "active",
        document: str | None = None,
    ) -> dict:
        return run(
            "filter",
            "apply",
            type=type,
            radius=radius,
            angle=angle,
            distance=distance,
            amount=amount,
            threshold=threshold,
            distribution=distribution,
            monochromatic=monochromatic,
            method=method,
            dx=dx,
            dy=dy,
            ridges=ridges,
            layer=layer,
            document=document,
        )

    @mcp.tool(
        name="ps_transform",
        description=(
            "变换图层内容（不改变画布）。rotate 角度（正数逆时针），scale_x/scale_y 为倍率，dx/dy 平移像素，"
            "flip_h/flip_v 翻转，anchor 指定基准点（center/top-left/...）。"
        ),
    )
    def ps_transform(
        layer: str = "active",
        rotate: float = 0,
        scale_x: float = 1,
        scale_y: float = 1,
        dx: float = 0,
        dy: float = 0,
        flip_h: bool = False,
        flip_v: bool = False,
        anchor: str = "center",
        document: str | None = None,
    ) -> dict:
        return run(
            "transform",
            "layer",
            layer=layer,
            rotate=rotate,
            scale_x=scale_x,
            scale_y=scale_y,
            dx=dx,
            dy=dy,
            flip_h=flip_h,
            flip_v=flip_v,
            anchor=anchor,
            document=document,
        )

    @mcp.tool(
        name="ps_transform_fit_rect",
        description="把图层内容缩放并平移到指定矩形区域（x/y/width/height），适合精确排版、替换占位图。",
    )
    def ps_transform_fit_rect(
        x: float,
        y: float,
        width: float,
        height: float,
        layer: str = "active",
        document: str | None = None,
    ) -> dict:
        return run("transform", "fit_rect", x=x, y=y, width=width, height=height, layer=layer, document=document)

    @mcp.tool(
        name="ps_canvas_rotate",
        description="旋转整个画布，angle 常用 90 / 180 / -90（负数顺时针）。",
    )
    def ps_canvas_rotate(angle: float = 90, document: str | None = None) -> dict:
        return run("transform", "canvas_rotate", angle=angle, document=document)

    @mcp.tool(
        name="ps_canvas_flip",
        description="翻转整个画布，direction=horizontal 或 vertical。",
    )
    def ps_canvas_flip(direction: str = "horizontal", document: str | None = None) -> dict:
        return run("transform", "canvas_flip", direction=direction, document=document)
