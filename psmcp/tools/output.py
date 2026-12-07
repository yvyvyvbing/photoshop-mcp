"""输出与脚本工具：预览 / 图层导出 / 历史记录 / 动作 / 原始 JSX。"""

from __future__ import annotations

import json
import time
from pathlib import Path

from mcp.server.mcpserver import Image, MCPServer
from mcp.types import TextContent

from ..bridge import get_bridge
from ..config import load_config
from ..errors import PSMCPError
from ._util import image_result, preview_path, run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_preview",
        description=(
            "导出当前画布的 PNG 预览图，并把图片直接返回给 Agent（多模态可直接查看）。"
            "max_size 为长边最大像素，不传时用 config.json 的 preview_max_size（默认 1400）。每次绘制/修图后可调用它检查效果。"
        ),
    )
    def ps_preview(max_size: int | None = None, document: str | None = None) -> list[TextContent | Image]:
        path = preview_path("preview")
        limit = int(max_size or load_config().preview_max_size)
        result = run("export", "preview", path=path, max_size=limit, document=document)
        if not result.get("ok"):
            return [TextContent(type="text", text=json.dumps(result, ensure_ascii=False))]
        return image_result(result, path)

    @mcp.tool(
        name="ps_export_layers",
        description=(
            "把每个顶层图层批量导出为 PNG（适合生成游戏素材、表情包分镜、图标）。"
            "output_dir 为空时输出到配置的 output 目录；trim=True 自动裁掉透明边；scale 可整体缩放。"
        ),
    )
    def ps_export_layers(
        output_dir: str | None = None,
        scale: float = 1,
        trim: bool = True,
        include_hidden: bool = False,
        limit: int = 30,
        document: str | None = None,
    ) -> dict:
        target = output_dir or str(Path(load_config().output_dir) / f"layers_{time.strftime('%Y%m%d_%H%M%S')}")
        return run(
            "export",
            "layers",
            output_dir=target,
            scale=scale,
            trim=trim,
            include_hidden=include_hidden,
            limit=limit,
            document=document,
        )

    @mcp.tool(
        name="ps_history",
        description="列出文档的历史记录（每一步的名称与当前所在位置），可用于精确回退。",
    )
    def ps_history(document: str | None = None) -> dict:
        return run("system", "history", document=document)

    @mcp.tool(
        name="ps_undo",
        description="回退 N 步历史记录（默认 1 步）。比模拟 Ctrl+Z 更可靠。",
    )
    def ps_undo(steps: int = 1, document: str | None = None) -> dict:
        return run("system", "undo", steps=steps, document=document)

    @mcp.tool(
        name="ps_redo",
        description="前进 N 步历史记录（默认 1 步）。",
    )
    def ps_redo(steps: int = 1, document: str | None = None) -> dict:
        return run("system", "redo", steps=steps, document=document)

    @mcp.tool(
        name="ps_list_actions",
        description="列出 Photoshop 中已安装的动作组与动作，可用 ps_run_action 播放。",
    )
    def ps_list_actions() -> dict:
        return run("system", "list_actions")

    @mcp.tool(
        name="ps_run_action",
        description="播放指定动作组中的动作（set=动作组名，action=动作名）。适合复用录制的批处理流程。",
    )
    def ps_run_action(action: str, set: str) -> dict:
        return run("system", "run_action", action=action, set=set)

    @mcp.tool(
        name="ps_run_jsx",
        description=(
            "执行任意 ExtendScript（JSX）代码并返回其最后一个表达式的值（自动 JSON 序列化）。"
            "适合工具集未覆盖的高级操作。代码在 Photoshop 内运行，拥有完整权限，请谨慎使用。"
        ),
    )
    def ps_run_jsx(code: str) -> dict:
        cfg = load_config()
        if not cfg.allow_raw_jsx:
            return {"ok": False, "error": "已禁用原始 JSX 执行", "hint": "在 config.json 中设置 allow_raw_jsx=true"}
        try:
            return get_bridge().run_raw(code)
        except PSMCPError as exc:
            return exc.to_dict()
