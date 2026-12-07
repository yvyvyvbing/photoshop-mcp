"""图层类工具：查询 / 新建 / 修改 / 排序 / 编组 / 蒙版 / 智能对象。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ._util import run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_layer_list",
        description=(
            "列出文档的图层树（扁平化，带 depth 与 parent）。每项包含 id、名称、类型（ArtLayer/LayerSet）、"
            "是否可见、不透明度、填充不透明度、混合模式、边界、是否文字/智能对象/剪贴蒙版。"
            "图层既可用名称也可以用 id 引用。"
        ),
    )
    def ps_layer_list(document: str | None = None) -> dict:
        return run("layer", "list", document=document)

    @mcp.tool(
        name="ps_layer_get",
        description="获取单个图层（含文字图层的字体、字号、颜色、对齐等属性）。layer 可用名称、id 或 'Group/Layer' 路径。",
    )
    def ps_layer_get(layer: str = "active", document: str | None = None) -> dict:
        return run("layer", "get", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_add",
        description="新建空白像素图层并设为活动图层。可指定名称、混合模式、不透明度、插入位置（above=某图层之上 / to_top=最顶层）。",
    )
    def ps_layer_add(
        name: str | None = None,
        blend: str | None = None,
        opacity: float | None = None,
        fill_opacity: float | None = None,
        above: str | None = None,
        to_top: bool = False,
        document: str | None = None,
    ) -> dict:
        return run(
            "layer",
            "add",
            name=name,
            blend=blend,
            opacity=opacity,
            fill_opacity=fill_opacity,
            above=above,
            to_top=to_top,
            document=document,
        )

    @mcp.tool(
        name="ps_layer_select",
        description="把指定图层设为当前活动图层。后续绘制、调色、滤镜默认作用于活动图层。",
    )
    def ps_layer_select(layer: str, document: str | None = None) -> dict:
        return run("layer", "select", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_update",
        description="修改图层属性：重命名、显示/隐藏、不透明度、填充不透明度、混合模式（normal/multiply/screen/overlay/soft_light 等）、锁定、剪贴蒙版。",
    )
    def ps_layer_update(
        layer: str = "active",
        name: str | None = None,
        visible: bool | None = None,
        opacity: float | None = None,
        fill_opacity: float | None = None,
        blend: str | None = None,
        locked: bool | None = None,
        clipped: bool | None = None,
        document: str | None = None,
    ) -> dict:
        return run(
            "layer",
            "update",
            layer=layer,
            name=name,
            visible=visible,
            opacity=opacity,
            fill_opacity=fill_opacity,
            blend=blend,
            locked=locked,
            clipped=clipped,
            document=document,
        )

    @mcp.tool(
        name="ps_layer_remove",
        description="删除图层。背景图层不能直接删除，需先转换为普通图层。",
    )
    def ps_layer_remove(layer: str, document: str | None = None) -> dict:
        return run("layer", "remove", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_duplicate",
        description="复制图层，可同时重命名。",
    )
    def ps_layer_duplicate(
        layer: str = "active",
        name: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run("layer", "duplicate", layer=layer, name=name, document=document)

    @mcp.tool(
        name="ps_layer_move",
        description=(
            "移动图层。可用参数之一：above=放到某图层之上；below=放到某图层之下；to_index=移到同级索引（0 为最顶层）；"
            "to_group=移入某图层组；to_top=True；to_bottom=True。"
        ),
    )
    def ps_layer_move(
        layer: str,
        above: str | None = None,
        below: str | None = None,
        to_index: int | None = None,
        to_group: str | None = None,
        to_top: bool = False,
        to_bottom: bool = False,
        document: str | None = None,
    ) -> dict:
        return run(
            "layer",
            "move",
            layer=layer,
            above=above,
            below=below,
            to_index=to_index,
            to_group=to_group,
            to_top=to_top,
            to_bottom=to_bottom,
            document=document,
        )

    @mcp.tool(
        name="ps_layer_group",
        description="把多个图层打包成图层组。layers 传图层名/id 数组，按数组顺序从上到下排列。",
    )
    def ps_layer_group(layers: list[str], name: str = "组", document: str | None = None) -> dict:
        return run("layer", "group", layers=layers, name=name, document=document)

    @mcp.tool(
        name="ps_layer_ungroup",
        description="解散图层组，把组内图层释放到组外（保持原有顺序）。",
    )
    def ps_layer_ungroup(layer: str, document: str | None = None) -> dict:
        return run("layer", "ungroup", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_merge_down",
        description="把当前图层向下合并到下一图层（会栅格化文字/智能对象）。",
    )
    def ps_layer_merge_down(layer: str = "active", document: str | None = None) -> dict:
        return run("layer", "merge_down", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_mask",
        description=(
            "操作图层蒙版。action=reveal_all 添加全白蒙版；hide_all 添加全黑蒙版；"
            "from_selection 用当前选区生成蒙版（选区外隐藏）；hide_selection 选区变黑；delete 删除蒙版（apply=True 则应用蒙版）。"
        ),
    )
    def ps_layer_mask(
        layer: str = "active",
        action: str = "reveal_all",
        apply: bool = False,
        document: str | None = None,
    ) -> dict:
        return run("layer", "mask", layer=layer, action=action, apply=apply, document=document)

    @mcp.tool(
        name="ps_layer_clip",
        description="创建/取消剪贴蒙版：让当前图层只显示在下方图层（或下方剪贴组）的范围内。",
    )
    def ps_layer_clip(layer: str = "active", enable: bool = True, document: str | None = None) -> dict:
        return run("layer", "clip", layer=layer, enable=enable, document=document)

    @mcp.tool(
        name="ps_layer_smart_object",
        description="把图层转换为智能对象（保留原始像素，支持非破坏性滤镜与变换）。",
    )
    def ps_layer_smart_object(layer: str = "active", document: str | None = None) -> dict:
        return run("layer", "smart_object", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_rasterize",
        description="栅格化图层（文字、形状、智能对象转为普通像素图层），之后才能直接调色/加滤镜/填充。",
    )
    def ps_layer_rasterize(layer: str = "active", document: str | None = None) -> dict:
        return run("layer", "rasterize", layer=layer, document=document)

    @mcp.tool(
        name="ps_layer_place",
        description="把外部图片置入当前文档，作为智能对象（自动缩放适配画布）。path 为绝对路径。",
    )
    def ps_layer_place(path: str, name: str | None = None, document: str | None = None) -> dict:
        return run("layer", "place", path=path, name=name, document=document)
