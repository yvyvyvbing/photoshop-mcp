"""统一的异常类型，保证返回给 Agent 的错误信息可读、可修复。"""

from __future__ import annotations


class PSMCPError(RuntimeError):
    """所有 Photoshop MCP 错误的基类。"""

    code = "psmcp_error"

    def __init__(self, message: str, hint: str | None = None):
        super().__init__(message)
        self.hint = hint

    def to_dict(self) -> dict:
        data = {"ok": False, "error": str(self), "code": self.code}
        if self.hint:
            data["hint"] = self.hint
        return data


class PhotoshopNotRunning(PSMCPError):
    code = "photoshop_not_running"


class PhotoshopTimeout(PSMCPError):
    code = "photoshop_timeout"


class PhotoshopBusy(PSMCPError):
    code = "photoshop_busy"


class PhotoshopComError(PSMCPError):
    code = "photoshop_com_error"


class ConfigError(PSMCPError):
    code = "config_error"


class ToolArgumentError(PSMCPError):
    code = "bad_argument"
