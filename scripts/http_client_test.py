"""HTTP（Streamable HTTP）模式客户端联调：verify initialize / list_tools / ps_status。"""

from __future__ import annotations

import asyncio
import sys

from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client


async def main(url: str) -> int:
    async with streamable_http_client(url) as (read, write):
        async with ClientSession(read, write, read_timeout_seconds=120) as session:
            info = await session.initialize()
            server = info.server_info
            print("server:", server.name, server.version)
            tools = await session.list_tools()
            print("tools:", len(tools.tools))
            result = await session.call_tool("ps_status", {})
            text = result.content[0].text
            print("ps_status:", text[:300].replace("\n", " "))
            return 0


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/mcp"
    raise SystemExit(asyncio.run(main(url)))
