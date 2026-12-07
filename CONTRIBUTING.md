# 参与贡献

感谢你愿意改进 Photoshop MCP。这个项目依赖真实的 Windows + Photoshop 环境，提交前请尽量在本地跑一遍自检。

## 开发环境

- Windows 10 / 11
- Adobe Photoshop CC 2019 及以上（开发机为 Photoshop 2026 27.3.1）
- Python 3.10+

```powershell
git clone https://github.com/yvyvyvbing/photoshop-mcp.git
cd photoshop-mcp
powershell -ExecutionPolicy Bypass -File install.ps1
.venv\Scripts\python.exe scripts\dev_check.py
```

## 提交前检查

```powershell
.venv\Scripts\python.exe -m psmcp --print-tools   # 应输出 82 个工具
.venv\Scripts\python.exe scripts\smoke_extras.py  # 扩展域冒烟
```

如果你的改动涉及新的 Photoshop 能力，请同时更新：

- `docs/TOOLS.md`（`scripts/gen_tools_doc.py` 生成）
- `docs/CAPABILITIES.md` 或 `docs/DOM_API_MATRIX.md`（如涉及 DOM 覆盖）
- `README.md` 的功能/限制说明

## 代码约定

- Python 3.10+，优先使用标准库；新增依赖需要在 PR 中说明理由。
- ExtendScript 需要兼容 Photoshop 的旧版 JS 引擎：不要使用可选链、箭头函数、`JSON` 全局等新语法。
- 面向用户的错误信息用中文，并尽量带上可执行的修复建议。
- 不要提交 `.venv/`、`output/`、`logs/`、`config.json` 或任何本机绝对路径。

## Pull Request

1. Fork 仓库并从 `main` 创建分支。
2. 一个 PR 只做一件事，说明改动动机、测试方式和 Photoshop 版本。
3. 如果是 UI/绘制类改动，附上一张 `ps_preview` 导出的效果图会很有帮助。

## 安全问题

`ps_run_jsx` 会在 Photoshop 内执行任意脚本，默认只监听 `127.0.0.1`。请不要把 HTTP 模式直接暴露到公网；发现安全问题请先开 Issue 说明影响范围，不要在公开 Issue 中贴出可利用细节。
