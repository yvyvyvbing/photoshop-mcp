"""扩展能力：通用网关 + 通道/路径/参考线/快照/样式/复合/元数据/首选项/批处理等。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ._util import run


def register(mcp: MCPServer) -> None:
    # ------------------------------------------------------------------ 网关
    @mcp.tool(
        name="ps_dom_call",
        description=(
            "通用 DOM 网关：对 Photoshop 任意脚本对象调用任意方法/读取或设置属性，覆盖官方脚本 API 的全部能力。"
            "target 可选 app/prefs/document/layer/selection/channel/path/comp/guide/sampler/history/info/xmp/measurement/textitem；"
            "ref 用于指定图层名、通道名、路径名、复合名或下标；"
            "参数支持类型包装：{\"$px\":100} 像素、{\"$pt\":12} 点、{\"$unit\":100,\"unit\":\"cm\"}、"
            "{\"$enum\":\"AnchorPosition.TOPLEFT\"}、{\"$color\":\"#ff0000\"}、{\"$file\":\"C:\\\\a.png\"}、{\"$arr\":[...]}。"
            "示例：target=app, method=\"open\", args=[{\"$file\":\"C:\\\\a.png\"}]；target=document, method=\"resizeImage\", args=[{\"$px\":800},{\"$px\":600}]。"
        ),
    )
    def ps_dom_call(
        target: str,
        method: str | None = None,
        args: list | None = None,
        get: str | None = None,
        set: dict | None = None,
        ref: str | None = None,
        document: str | None = None,
    ) -> dict:
        return run("dom", "call", target=target, method=method, args=args, get=get, set=set, ref=ref, document=document)

    @mcp.tool(
        name="ps_am_call",
        description=(
            "通用 ActionManager 网关：执行任意 Photoshop 动作事件（菜单命令、面板操作、脚本未封装的底层功能）。"
            "event 传四字符代码（如 \"Mk  \"、\"Dplc\"、\"slct\"）或长 ID（如 \"selectAll\"）。"
            "descriptor 用类型包装描述参数：{\"null\":{\"@t\":\"ref\",\"r\":\"Lyr \",\"index\":0}, "
            "\"Nm  \":{\"@t\":\"str\",\"v\":\"新图层\"}, \"Nw  \":{\"@t\":\"desc\",\"c\":\"Lyr \",\"items\":{...}}}；"
            "另有 unit/enum/bool/int/dbl/list/file 等类型。返回结果会递归序列化为 JSON。"
            "示例（复制图层）：{\"event\":\"Dplc\",\"descriptor\":{\"null\":{\"@t\":\"ref\",\"r\":\"Lyr \",\"index\":0},\"Dst \":{\"@t\":\"ref\",\"r\":\"Dcmn\",\"index\":0}}}。"
        ),
    )
    def ps_am_call(event: str, descriptor: dict | None = None, document: str | None = None) -> dict:
        return run("am", "call", event=event, descriptor=descriptor, document=document)

    @mcp.tool(
        name="ps_menu",
        description=(
            "菜单命令网关：按菜单命令 ID 直接执行 Photoshop 菜单项（app.runMenuItem）。"
            "command 可传长 ID（如 \"selectAll\"、\"deselect\"）或四字符代码；"
            "action=note 查看菜单 ID 获取方式与模态命令注意事项。"
            "打印、滤镜库、Camera Raw、图像处理器等会弹模态对话框的命令不要在自动化流程中调用。"
        ),
    )
    def ps_menu(command: str | None = None, action: str | None = None) -> dict:
        act = (action or "run").strip().lower()
        if act == "note":
            return run("menu", "note")
        if act != "run":
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：run / note"}
        if not command:
            return {"ok": False, "error": "缺少 command", "hint": "示例：{\"command\":\"selectAll\"}"}
        return run("menu", "run", command=command)

    # ------------------------------------------------------------------ 通道
    @mcp.tool(
        name="ps_channel",
        description=(
            "通道管理。action：list 列表 / add 新建 alpha 通道 / remove 删除 / duplicate 复制 / "
            "select 设为当前通道 / load 载入为选区 / options 修改名称与可见性 / split 拆分为多文档。"
        ),
    )
    def ps_channel(
        action: str,
        channel: str | None = None,
        name: str | None = None,
        operation: str | None = None,
        visible: bool | None = None,
        opacity: float | None = None,
        color: str | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        allowed = {"list", "add", "remove", "duplicate", "select", "load", "options", "split"}
        if act not in allowed:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：" + "/".join(sorted(allowed))}
        return run(
            "channel",
            act,
            channel=channel,
            name=name,
            operation=operation,
            visible=visible,
            opacity=opacity,
            color=color,
            document=document,
        )

    # ------------------------------------------------------------------ 路径
    @mcp.tool(
        name="ps_path",
        description=(
            "路径管理。action：list 列表 / from_selection 选区转路径 / to_selection 路径转选区 / "
            "fill 填充路径 / stroke 描边路径 / clipping 建立剪贴路径 / remove 删除 / duplicate 复制 / select 选中或取消。"
        ),
    )
    def ps_path(
        action: str,
        path: str | None = None,
        name: str | None = None,
        tolerance: float | None = None,
        feather: float | None = None,
        operation: str | None = None,
        anti_alias: bool | None = None,
        color: str | None = None,
        width: float | None = None,
        opacity: float | None = None,
        position: str | None = None,
        blend: str | None = None,
        preserve_transparency: bool | None = None,
        flatness: float | None = None,
        select: bool | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        allowed = {"list", "from_selection", "to_selection", "fill", "stroke", "clipping", "remove", "duplicate", "select"}
        if act not in allowed:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：" + "/".join(sorted(allowed))}
        return run(
            "path",
            act,
            path=path,
            name=name,
            tolerance=tolerance,
            feather=feather,
            operation=operation,
            anti_alias=anti_alias,
            color=color,
            width=width,
            opacity=opacity,
            position=position,
            blend=blend,
            preserve_transparency=preserve_transparency,
            flatness=flatness,
            select=select,
            document=document,
        )

    # ------------------------------------------------------------------ 参考线
    @mcp.tool(
        name="ps_guide",
        description="参考线与网格。action：add 添加（direction=horizontal/vertical，position 像素）/ list 列表 / clear 清空 / grid 设置网格。",
    )
    def ps_guide(
        action: str,
        direction: str | None = None,
        position: float | None = None,
        size: float | None = None,
        subdivisions: int | None = None,
        show: bool | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"add", "list", "clear", "grid"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：add/list/clear/grid"}
        return run("guide", act, direction=direction, position=position, size=size, subdivisions=subdivisions, show=show, document=document)

    # ------------------------------------------------------------------ 快照
    @mcp.tool(
        name="ps_snapshot",
        description="历史快照。action：list 列表 / create 新建快照 / restore 恢复（name 或 index）/ remove 删除。",
    )
    def ps_snapshot(
        action: str,
        name: str | None = None,
        index: int | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"list", "create", "restore", "remove"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：list/create/restore/remove"}
        return run("snapshot", act, name=name, index=index, document=document)

    # ------------------------------------------------------------------ 采样器
    @mcp.tool(
        name="ps_sampler",
        description="颜色采样器。action：list 列表 / add 添加（x,y）/ move 移动（index,x,y）/ remove 删除（index，all=true 清空）。",
    )
    def ps_sampler(
        action: str,
        index: int | None = None,
        x: float | None = None,
        y: float | None = None,
        all: bool | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"list", "add", "move", "remove"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：list/add/move/remove"}
        return run("sampler", act, index=index, x=x, y=y, all=all, document=document)

    # ------------------------------------------------------------------ 图层样式
    @mcp.tool(
        name="ps_layer_style",
        description=(
            "图层样式（fx）。action：get 读取 / add 添加（type=drop_shadow/inner_shadow/outer_glow/inner_glow/color_overlay/stroke，"
            "可配 color/size/opacity/distance/angle/blend）/ enable 显示 / disable 隐藏 / clear 清除 / "
            "copy 复制样式 / paste 粘贴样式 / apply_file 应用 .asl / save_file 保存 .asl。"
        ),
    )
    def ps_layer_style(
        action: str,
        layer: str | None = None,
        type: str | None = None,
        color: str | None = None,
        size: float | None = None,
        opacity: float | None = None,
        distance: float | None = None,
        angle: float | None = None,
        blend: str | None = None,
        enabled: bool | None = None,
        path: str | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        allowed = {"get", "add", "enable", "disable", "clear", "copy", "paste", "apply_file", "save_file"}
        if act not in allowed:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：" + "/".join(sorted(allowed))}
        return run(
            "style",
            act,
            layer=layer,
            type=type,
            color=color,
            size=size,
            opacity=opacity,
            distance=distance,
            angle=angle,
            blend=blend,
            enabled=enabled,
            path=path,
            document=document,
        )

    # ------------------------------------------------------------------ 图层复合
    @mcp.tool(
        name="ps_layer_comp",
        description="图层复合。action：list 列表 / create 新建 / apply 应用（comp=名称或下标）/ recapture 更新 / remove 删除。",
    )
    def ps_layer_comp(
        action: str,
        comp: str | None = None,
        name: str | None = None,
        comment: str | None = None,
        selected: bool | None = None,
        visibility: bool | None = None,
        position: bool | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"list", "create", "apply", "recapture", "remove"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：list/create/apply/recapture/remove"}
        return run(
            "comp",
            act,
            comp=comp,
            name=name,
            comment=comment,
            selected=selected,
            visibility=visibility,
            position=position,
            document=document,
        )

    # ------------------------------------------------------------------ 文档扩展
    @mcp.tool(
        name="ps_doc_extra",
        description=(
            "文档扩展操作。action：image_size 修改图像大小与分辨率 / reveal_all 显示全部 / rasterize_all 栅格化全部图层 / "
            "merge_visible 合并可见图层 / paste 粘贴剪贴板 / split_channels 拆分通道 / convert_profile 转换色彩配置 / "
            "revert 恢复 / purge 释放内存（target=all/undo/clipboard/histories）/ import_annotations 导入 PDF 注释 / "
            "auto_count 自动计数 / close_all 关闭全部文档。"
        ),
    )
    def ps_doc_extra(
        action: str,
        width: float | None = None,
        height: float | None = None,
        resolution: float | None = None,
        into_selection: bool | None = None,
        profile: str | None = None,
        intent: str | None = None,
        black_point: bool | None = None,
        dither: bool | None = None,
        target: str | None = None,
        path: str | None = None,
        mode: str | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        allowed = {"image_size", "reveal_all", "rasterize_all", "merge_visible", "paste", "split_channels",
                   "convert_profile", "revert", "purge", "import_annotations", "auto_count", "close_all"}
        if act not in allowed:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：" + "/".join(sorted(allowed))}
        return run(
            "docx",
            act,
            width=width,
            height=height,
            resolution=resolution,
            into_selection=into_selection,
            profile=profile,
            intent=intent,
            black_point=black_point,
            dither=dither,
            target=target,
            path=path,
            mode=mode,
            document=document,
        )

    # ------------------------------------------------------------------ 图层扩展
    @mcp.tool(
        name="ps_layer_extra",
        description=(
            "图层扩展操作。action：link 链接 / unlink 取消链接 / align 对齐（mode=left/hcenter/right/top/vcenter/bottom/center，"
            "target=canvas/selection）/ arrange 调整层级（position=front/back/forward/backward）/ flip 翻转 / "
            "rotate 旋转 / lock 锁定（mode=all/pixels/position/transparent）/ fill_opacity 修改填充不透明度。"
        ),
    )
    def ps_layer_extra(
        action: str,
        layer: str | None = None,
        mode: str | None = None,
        target: str | None = None,
        position: str | None = None,
        direction: str | None = None,
        angle: float | None = None,
        value: float | bool | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        allowed = {"link", "unlink", "align", "arrange", "flip", "rotate", "lock", "fill_opacity"}
        if act not in allowed:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：" + "/".join(sorted(allowed))}
        return run(
            "layerx",
            act,
            layer=layer,
            mode=mode,
            target=target,
            position=position,
            direction=direction,
            angle=angle,
            value=value,
            document=document,
        )

    # ------------------------------------------------------------------ 文字扩展
    @mcp.tool(
        name="ps_text_extra",
        description=(
            "文字扩展。action：warp 文字变形（style=none/arc/arch/bulge/shell_lower/flag/wave/fish/rise/fisheye/inflate/squeeze/twist 等，"
            "bend=-100~100）/ to_shape 转为形状 / to_path 创建工作路径。"
        ),
    )
    def ps_text_extra(
        action: str,
        layer: str | None = None,
        style: str | None = None,
        direction: str | None = None,
        bend: float | None = None,
        horizontal_distortion: float | None = None,
        vertical_distortion: float | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"warp", "to_shape", "to_path"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：warp/to_shape/to_path"}
        return run(
            "textx",
            act,
            layer=layer,
            style=style,
            direction=direction,
            bend=bend,
            horizontal_distortion=horizontal_distortion,
            vertical_distortion=vertical_distortion,
            document=document,
        )

    # ------------------------------------------------------------------ 选区扩展
    @mcp.tool(
        name="ps_select_extra",
        description="选区扩展。action：save 保存为通道 / load 从通道载入 / color_range 按颜色范围建立选区（color, fuzziness, operation=new/add/subtract/intersect）。",
    )
    def ps_select_extra(
        action: str,
        channel: str | None = None,
        color: str | None = None,
        fuzziness: int | None = None,
        operation: str | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"save", "load", "color_range"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：save/load/color_range"}
        return run("selectx", act, channel=channel, color=color, fuzziness=fuzziness, operation=operation, document=document)

    # ------------------------------------------------------------------ 元数据
    @mcp.tool(
        name="ps_meta",
        description="元数据。action：info_get 读取文档信息 / info_set 写入（fields 对象）/ xmp_get 读取 XMP / xmp_set 写入 XMP / profile_assign 指定色彩配置。",
    )
    def ps_meta(
        action: str,
        fields: dict | None = None,
        xmp: str | None = None,
        profile: str | None = None,
        document: str | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"info_get", "info_set", "xmp_get", "xmp_set", "profile_assign"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：info_get/info_set/xmp_get/xmp_set/profile_assign"}
        return run("meta", act, fields=fields, xmp=xmp, profile=profile, document=document)

    # ------------------------------------------------------------------ 首选项
    @mcp.tool(
        name="ps_prefs",
        description="首选项。action：get 读取常用项 / set 修改（ruler_units/type_units/grid_size/grid_subdivisions/history_states/maximize_compatibility/beep_when_done/history_log/image_cache_levels/max_ram）。",
    )
    def ps_prefs(
        action: str,
        ruler_units: str | None = None,
        type_units: str | None = None,
        grid_size: float | None = None,
        grid_subdivisions: int | None = None,
        history_states: int | None = None,
        maximize_compatibility: bool | None = None,
        beep_when_done: bool | None = None,
        history_log: bool | None = None,
        image_cache_levels: int | None = None,
        max_ram: float | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"get", "set"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：get/set"}
        return run(
            "prefs",
            act,
            ruler_units=ruler_units,
            type_units=type_units,
            grid_size=grid_size,
            grid_subdivisions=grid_subdivisions,
            history_states=history_states,
            maximize_compatibility=maximize_compatibility,
            beep_when_done=beep_when_done,
            history_log=history_log,
            image_cache_levels=image_cache_levels,
            max_ram=max_ram,
        )

    # ------------------------------------------------------------------ 事件通知
    @mcp.tool(
        name="ps_notifier",
        description="Photoshop 事件通知（事件发生时执行 JSX 文件）。action：list 列表 / add 添加（event 事件名或 ID，path JSX 路径）/ remove 删除（index，all=true 清空）。",
    )
    def ps_notifier(
        action: str,
        event: str | None = None,
        path: str | None = None,
        event_class: str | None = None,
        index: int | None = None,
        all: bool | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act not in {"list", "add", "remove"}:
            return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：list/add/remove"}
        return run("notifier", act, event=event, path=path, event_class=event_class, index=index, all=all)

    # ------------------------------------------------------------------ 动作与批处理
    @mcp.tool(
        name="ps_automate",
        description=(
            "动作与批处理。action：action_load 载入 .atn 动作集 / batch 批量处理文件夹（folder 或 files，mask 通配，"
            "set+action 指定要播放的动作，output_dir 另存目录，close 处理完是否关闭）。"
        ),
    )
    def ps_automate(
        action: str,
        folder: str | None = None,
        files: list | None = None,
        mask: str | None = None,
        set: str | None = None,
        action_name: str | None = None,
        output_dir: str | None = None,
        close: bool | None = None,
        limit: int | None = None,
    ) -> dict:
        act = action.strip().lower()
        if act == "action_load":
            return run("automate", "action_load", path=folder)
        if act == "batch":
            return run(
                "automate",
                "batch",
                folder=folder,
                files=files,
                mask=mask,
                set=set,
                action=action_name,
                output_dir=output_dir,
                close=close,
                limit=limit,
            )
        return {"ok": False, "error": f"未知 action: {action}", "hint": "可用：action_load/batch"}
