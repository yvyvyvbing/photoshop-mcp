"""MCP 工具注册入口。"""

from __future__ import annotations

from . import adjust, document, extras, layers, output, paint, select, system


def register_all(server) -> None:
    system.register(server)
    document.register(server)
    layers.register(server)
    paint.register(server)
    select.register(server)
    adjust.register(server)
    output.register(server)
    extras.register(server)
