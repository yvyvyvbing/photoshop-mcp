"""系统类工具：连接状态、启动 Photoshop。"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from ..bridge import get_bridge
from ..errors import PSMCPError


def register(mcp: MCPServer) -> None:
    @mcp.tool(
        name="ps_status",
        description=(
            "检查 Photoshop 连接状态。返回是否已连接、Photoshop 版本、已打开文档、当前文档尺寸、"
            "前景/背景色、已安装字体数量以及本服务配置。任何操作前建议先调用一次。"
        ),
    )
    def ps_status() -> dict:
        try:
            status = get_bridge().status()
        except PSMCPError as exc:
            return exc.to_dict()
        if not status.get("connected"):
            status["ok"] = False
            status["hint"] = "Photoshop 未运行或 COM 接口不可用。可调用 ps_launch 启动，或手动打开 Photoshop。"
        else:
            status["ok"] = True
        return status

    @mcp.tool(
        name="ps_launch",
        description="按 config.json 中配置的路径启动 Photoshop，并等待 COM 接口就绪。冷启动通常需要 20-60 秒。",
    )
    def ps_launch() -> dict:
        try:
            result = get_bridge().launch()
        except PSMCPError as exc:
            return exc.to_dict()
        result["ok"] = True
        return result
