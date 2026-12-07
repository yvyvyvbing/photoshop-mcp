"""命令行入口：默认 stdio，可选 HTTP / SSE。"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from .config import load_config
from .server import create_server


def _setup_logging(log_dir: str) -> None:
    Path(log_dir).mkdir(parents=True, exist_ok=True)
    log_file = Path(log_dir) / "psmcp.log"
    file_handler = logging.FileHandler(log_file, encoding="utf-8")
    file_handler.setFormatter(
        logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    )
    stderr_handler = logging.StreamHandler(sys.stderr)
    stderr_handler.setLevel(logging.WARNING)
    stderr_handler.setFormatter(logging.Formatter("[psmcp] %(levelname)s: %(message)s"))
    logging.basicConfig(level=logging.INFO, handlers=[file_handler, stderr_handler])


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="ps-mcp",
        description="Photoshop MCP Server - 让任何 MCP 客户端调用 Photoshop 绘图修图",
    )
    parser.add_argument("--http", action="store_true", help="以 Streamable HTTP 方式运行")
    parser.add_argument("--sse", action="store_true", help="以 SSE 方式运行（旧客户端）")
    parser.add_argument("--host", default=None, help="HTTP 监听地址，默认 127.0.0.1")
    parser.add_argument("--port", type=int, default=None, help="HTTP 监听端口，默认 8765")
    parser.add_argument("--config", default=None, help="config.json 路径")
    parser.add_argument("--print-tools", action="store_true", help="打印已注册工具后退出（调试用）")
    args = parser.parse_args()

    cfg = load_config(args.config)
    _setup_logging(cfg.log_dir)
    server = create_server()

    if args.print_tools:
        import asyncio

        tools = asyncio.run(server.list_tools())
        for tool in tools:
            print(f"{tool.name}\t{tool.description or ''}")
        return

    host = args.host or cfg.host
    port = args.port or cfg.port

    if args.http:
        logging.getLogger("psmcp").info("Streamable HTTP 监听 http://%s:%s/mcp", host, port)
        server.run("streamable-http", host=host, port=port)
    elif args.sse:
        logging.getLogger("psmcp").info("SSE 监听 http://%s:%s/sse", host, port)
        server.run("sse", host=host, port=port)
    else:
        server.run("stdio")


if __name__ == "__main__":
    main()
