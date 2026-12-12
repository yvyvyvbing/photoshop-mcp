# 客户端接入指南

服务本体只有两种启动方式，所有客户端都围绕这两条命令配置：

```text
# stdio（推荐本机使用）
C:\path\to\ps-mcp\.venv\Scripts\python.exe -m psmcp

# HTTP（多客户端共享 / 远程）
C:\path\to\ps-mcp\.venv\Scripts\python.exe -m psmcp --http --host 127.0.0.1 --port 8765
```

> 下文用 `C:\\path\\to\\ps-mcp` 表示项目目录；本机实例为 `D:\\ps-mcp`。`cwd` 建议一起设置，服务会优先读取该目录的 `config.json`。

---

## 1. Claude Desktop

配置文件：`%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "photoshop": {
      "command": "C:\\path\\to\\ps-mcp\\.venv\\Scripts\\python.exe",
      "args": ["-m", "psmcp"],
      "cwd": "C:\\path\\to\\ps-mcp"
    }
  }
}
```

保存后完全退出 Claude 再启动。对话里问一句「用 ps_status 看看 Photoshop 连上了吗」验证。

## 2. Cursor

项目根目录 `.cursor/mcp.json`，或全局 `~/.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "photoshop": {
      "command": "C:\\path\\to\\ps-mcp\\.venv\\Scripts\\python.exe",
      "args": ["-m", "psmcp"],
      "cwd": "C:\\path\\to\\ps-mcp"
    }
  }
}
```

在 Cursor 设置的 MCP 面板确认工具列表出现 82 项并变绿。

## 3. Cline / Roo Code（VS Code 扩展）

在扩展的 MCP Servers 配置里新增（或编辑 `cline_mcp_settings.json`）：

```json
{
  "mcpServers": {
    "photoshop": {
      "command": "C:\\path\\to\\ps-mcp\\.venv\\Scripts\\python.exe",
      "args": ["-m", "psmcp"],
      "cwd": "C:\\path\\to\\ps-mcp",
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

## 4. Cherry Studio

设置 → MCP 服务器 → 添加 → 类型选 **STDIO**：

- 命令：`C:\path\to\ps-mcp\.venv\Scripts\python.exe`
- 参数：`-m psmcp`
- 工作目录：`C:\path\to\ps-mcp`

保存后点「启用」，在工具列表里应看到 82 个 `ps_*` 工具。

## 5. Continue（VS Code / JetBrains）

`config.yaml` 中的 `mcpServers` 段：

```yaml
mcpServers:
  - name: photoshop
    command: C:\path\to\ps-mcp\.venv\Scripts\python.exe
    args:
      - -m
      - psmcp
    env:
      PSMCP_OUTPUT_DIR: C:\path\to\ps-mcp\output
```

## 6. HTTP 模式（Streamable HTTP）

先启动服务（`start-http.bat` 或命令行），然后在支持远程 MCP 的客户端里填：

```json
{
  "mcpServers": {
    "photoshop": {
      "url": "http://127.0.0.1:8765/mcp"
    }
  }
}
```

- 旧版客户端若要 SSE：服务加 `--sse`，地址填 `http://127.0.0.1:8765/sse`。
- 想换成局域网可访问：`--host 0.0.0.0`，但**务必确认网络可信**，这些工具能在本机执行任意 PS 脚本。

## 7. 自研 Agent（Python 示例）

```python
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    params = StdioServerParameters(
        command=r"C:\path\to\ps-mcp\.venv\Scripts\python.exe",
        args=["-m", "psmcp"],
        cwd=r"C:\path\to\ps-mcp",
    )
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write, read_timeout_seconds=180) as session:
            await session.initialize()
            tools = await session.list_tools()
            print(len(tools.tools), "tools")
            result = await session.call_tool("ps_status", {})
            print(result.content[0].text)

asyncio.run(main())
```

图像类工具（`ps_preview`）返回的是 MCP `ImageContent`，客户端可直接渲染。

---

## 8. 连不上时按顺序排查

1. Photoshop 是否已启动？`ps_status` 里 `connected` 为 false 时先 `ps_launch`。
2. 客户端是否用了正确的 python.exe（`.venv\Scripts\python.exe`，不是系统 python）？
3. `cwd` 是否指向项目目录？否则读不到 `config.json` 里的 `photoshop_exe`。
4. 手动跑 `.venv\Scripts\python.exe -m psmcp --print-tools`，能打印 82 行说明服务本身没问题。
5. 仍失败就看 `logs/` 下最新日志，通常是 COM 报"应用程序正在使用中"（Photoshop 有模态窗口）。

