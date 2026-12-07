"""文档类工具：新建 / 打开 / 保存 / 导出 / 尺寸 / 裁切。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ._util import run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_doc_list",
        description="列出当前 Photoshop 中所有打开的文档（名称、尺寸、分辨率、颜色模式、图层数、是否当前活动文档）。",
    )
    def ps_doc_list() -> dict:
        return run("doc", "list")

    @mcp.tool(
        name="ps_doc_info",
        description="获取指定文档的详细信息（尺寸、分辨率、模式、位深、色彩配置、活动图层、当前选区、历史记录数）。document 留空表示当前活动文档。",
    )
    def ps_doc_info(document: str | None = None) -> dict:
        return run("doc", "info", document=document)

    @mcp.tool(
        name="ps_doc_create",
        description=(
            "新建 Photoshop 文档。宽高单位为像素，分辨率默认 72ppi。"
            "background 可选 white / transparent / black / 色值（如 #F5F1E8）。"
            "mode 可选 rgb / cmyk / gray / lab。"
        ),
    )
    def ps_doc_create(
        width: int = 1080,
        height: int = 1080,
        resolution: float = 72,
        name: str = "未命名-1",
        mode: str = "rgb",
        background: str = "white",
        background_color: str | None = None,
        bits: int = 8,
        profile: str | None = None,
    ) -> dict:
        return run(
            "doc",
            "create",
            width=width,
            height=height,
            resolution=resolution,
            name=name,
            mode=mode,
            background=background,
            background_color=background_color,
            bits=bits,
            profile=profile,
        )

    @mcp.tool(
        name="ps_doc_open",
        description="打开本地图片或 PSD/PSB/TIFF/PNG/JPG 文件。path 为绝对路径（Windows 路径用双反斜杠或正斜杠）。",
    )
    def ps_doc_open(path: str) -> dict:
        return run("doc", "open", path=path)

    @mcp.tool(
        name="ps_doc_save",
        description=(
            "保存当前文档。format 缺省时按 path 扩展名推断（psd/psb/png/jpg/tif）。"
            "PSD/PSB 会更新文档路径；PNG/JPG/TIFF 以副本形式保存，不改变原文档状态。"
            "JPG 会自动拼合图层，quality 取值 0-12（默认 10）。"
        ),
    )
    def ps_doc_save(
        path: str,
        format: str | None = None,
        document: str | None = None,
        quality: int = 10,
        compression: int = 6,
        embed_profile: bool = True,
    ) -> dict:
        return run(
            "doc",
            "save",
            path=path,
            format=format,
            document=document,
            quality=quality,
            compression=compression,
            embed_profile=embed_profile,
        )

    @mcp.tool(
        name="ps_doc_export",
        description=(
            "导出文档副本（不影响原文档）。支持 png/jpg/tif；max_size 可把长边限制到指定像素（适合生成缩略图或网页图），"
            "flatten=True 会拼合图层（JPG 自动拼合）。"
        ),
    )
    def ps_doc_export(
        path: str,
        format: str | None = None,
        document: str | None = None,
        max_size: int | None = None,
        flatten: bool | None = None,
        quality: int = 10,
        compression: int = 6,
        embed_profile: bool = True,
    ) -> dict:
        return run(
            "doc",
            "export_doc",
            path=path,
            format=format,
            document=document,
            max_size=max_size,
            flatten=flatten,
            quality=quality,
            compression=compression,
            embed_profile=embed_profile,
        )

    @mcp.tool(
        name="ps_doc_close",
        description="关闭文档。mode=discard 不保存直接关闭；save 保存后关闭（需文档已有路径）；prompt 弹出保存对话框。",
    )
    def ps_doc_close(document: str | None = None, mode: str = "discard") -> dict:
        return run("doc", "close", document=document, mode=mode)

    @mcp.tool(
        name="ps_doc_resize",
        description=(
            "调整图像尺寸/分辨率。width、height 单位为像素，三者至少提供一个；"
            "只给一边时另一边保持不变（不会自动按比例，建议同时给宽高）。"
            "resample 可选 bicubic / bicubic_smoother / bicubic_sharper / bilinear / nearest。"
        ),
    )
    def ps_doc_resize(
        width: int | None = None,
        height: int | None = None,
        resolution: float | None = None,
        resample: str = "bicubic",
        document: str | None = None,
    ) -> dict:
        return run(
            "doc",
            "resize",
            width=width,
            height=height,
            resolution=resolution,
            resample=resample,
            document=document,
        )

    @mcp.tool(
        name="ps_doc_canvas_resize",
        description="调整画布大小（不缩放内容）。anchor 决定原内容在新画布中的位置：top-left / top / top-right / left / center / right / bottom-left / bottom / bottom-right。",
    )
    def ps_doc_canvas_resize(
        width: int | None = None,
        height: int | None = None,
        anchor: str = "center",
        document: str | None = None,
    ) -> dict:
        return run("doc", "canvas_resize", width=width, height=height, anchor=anchor, document=document)

    @mcp.tool(
        name="ps_doc_crop",
        description="按像素矩形裁切画布，x/y 为左上角坐标，原点在文档左上角。",
    )
    def ps_doc_crop(x: int, y: int, width: int, height: int, document: str | None = None) -> dict:
        return run("doc", "crop", x=x, y=y, width=width, height=height, document=document)

    @mcp.tool(
        name="ps_doc_trim",
        description="裁掉文档四周的透明区域（transparent=True）或纯色边缘，适合导出图标/素材前收紧画布。",
    )
    def ps_doc_trim(
        transparent: bool = True,
        top: bool = True,
        left: bool = True,
        bottom: bool = True,
        right: bool = True,
        document: str | None = None,
    ) -> dict:
        return run(
            "doc",
            "trim",
            transparent=transparent,
            top=top,
            left=left,
            bottom=bottom,
            right=right,
            document=document,
        )

    @mcp.tool(
        name="ps_doc_flatten",
        description="拼合所有图层为单个背景层（会丢失图层结构，不可逆，建议先 ps_doc_duplicate）。",
    )
    def ps_doc_flatten(document: str | None = None) -> dict:
        return run("doc", "flatten", document=document)

    @mcp.tool(
        name="ps_doc_duplicate",
        description="复制文档，返回新文档信息。适合在副本上做破坏性操作。",
    )
    def ps_doc_duplicate(name: str | None = None, document: str | None = None) -> dict:
        return run("doc", "duplicate", name=name, document=document)

    @mcp.tool(
        name="ps_doc_mode",
        description="转换颜色模式：rgb / cmyk / gray / lab / bitmap / indexed / multichannel。",
    )
    def ps_doc_mode(mode: str, document: str | None = None) -> dict:
        return run("doc", "mode", mode=mode, document=document)
