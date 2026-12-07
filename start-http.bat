@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo [!] 未找到 .venv，请先运行 install.ps1
  pause
  exit /b 1
)
echo Photoshop MCP - Streamable HTTP
echo   http://127.0.0.1:8765/mcp
".venv\Scripts\python.exe" -m psmcp --http --host 127.0.0.1 --port 8765
pause
