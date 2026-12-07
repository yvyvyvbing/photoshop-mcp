"""选区类工具：全选 / 形状选区 / AI 主体 / 羽化扩展 / 选区查询。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ._util import run


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_select",
        description=(
            "建立/修改选区。action 可选：all 全选、none 取消、inverse 反选、reselect 恢复上次选区、"
            "rect 矩形（x/y/width/height）、ellipse 椭圆、polygon 多边形（points）、"
            "subject 用 Photoshop 的 AI 主体选择自动抠主体（需版本支持）。"
        ),
    )
    def ps_select(
        action: str = "all",
        x: float | None = None,
        y: float | None = None,
        width: float | None = None,
        height: float | None = None,
        points: list[list[float]] | None = None,
        feather: float = 0,
        sample_all_layers: bool = False,
        document: str | None = None,
    ) -> dict:
        return run(
            "select",
            "apply",
            action=action,
            x=x,
            y=y,
            width=width,
            height=height,
            points=points,
            feather=feather,
            sample_all_layers=sample_all_layers,
            document=document,
        )

    @mcp.tool(
        name="ps_select_modify",
        description=(
            "修改现有选区。action 可选：feather 羽化、expand 扩展、contract 收缩、smooth 平滑、"
            "border 边界、grow 增长、similar 相似。amount 单位为像素。"
        ),
    )
    def ps_select_modify(action: str = "feather", amount: float = 10, document: str | None = None) -> dict:
        return run("select", "modify", action=action, amount=amount, document=document)

    @mcp.tool(
        name="ps_select_info",
        description="查询当前是否有选区，以及选区的边界（left/top/right/bottom/width/height）。",
    )
    def ps_select_info(document: str | None = None) -> dict:
        return run("select", "info", document=document)

    @mcp.tool(
        name="ps_select_transform",
        description="平移/缩放当前选区（不移动像素）：dx/dy 平移像素，scale_x/scale_y 为缩放倍率（1=不变）。",
    )
    def ps_select_transform(
        dx: float = 0,
        dy: float = 0,
        scale_x: float = 1,
        scale_y: float = 1,
        document: str | None = None,
    ) -> dict:
        return run("select", "transform", dx=dx, dy=dy, scale_x=scale_x, scale_y=scale_y, document=document)
