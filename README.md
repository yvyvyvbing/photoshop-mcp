# Photoshop MCP

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

把本机 Adobe Photoshop 变成一个 **MCP 服务器**：任何支持 MCP 的 AI Agent（Claude Desktop、Cursor、Cline、Cherry Studio、自研 Agent…）都能通过标准协议直接调用 Photoshop 画图、修图、调色、加文字、管图层、导出图片。

- **本地运行、离线可用、零付费**：不依赖任何云服务，全部走本机 COM + ExtendScript。
- **82 个工具**：文档 / 图层 / 选区 / 绘制 / 文字 / 调色 / 滤镜 / 变换 / 导出 / 通道 / 路径 / 参考线 / 快照 / 采样器 / 图层样式 / 图层复合 / 元数据 / 首选项 / 事件通知 / 批处理，外加 `ps_dom_call` / `ps_am_call` / `ps_menu` 三个通用网关。
- **能力全覆盖**：DOM 审计覆盖 20 个类、198 个方法、334 个属性；未封装的方法都能用 `ps_dom_call` 直调，DOM 没有的底层动作走 `ps_am_call`。详见 [docs/CAPABILITIES.md](docs/CAPABILITIES.md) 与 [docs/DOM_API_MATRIX.md](docs/DOM_API_MATRIX.md)。
- **多模态闭环**：`ps_preview` 直接把画布 PNG 返回给 Agent，Agent 能"看见"自己的作品并继续修改。
- **纯 Python + 标准库**：除 `mcp` 与 `pywin32` 外无第三方依赖；渐变图由内置渲染器生成。

---

## 1. 环境要求

| 项目 | 要求 |
| --- | --- |
| 系统 | Windows 10 / 11（依赖 Photoshop COM 接口） |
| Photoshop | CC 2019 及以上；本项目在 **Photoshop 2026 (27.3.1)** 实测通过 |
| Python | 3.10+（推荐 3.11 / 3.12 / 3.13 / 3.14） |
| 协议 | MCP 2.x（`mcp>=2.0.0`） |

## 2. 安装

```powershell
git clone https://github.com/yvyvyvbing/photoshop-mcp.git
cd photoshop-mcp
powershell -ExecutionPolicy Bypass -File install.ps1
```

脚本会：创建 `.venv` → 安装依赖 → 生成 `config.json`（自动探测 Photoshop 路径）→ 打印已注册工具数。

手动安装等价于：

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m psmcp --print-tools
```

首次使用建议先跑一遍自检（会新建测试文档、画形状、加文字、导出预览）：

```powershell
.venv\Scripts\python.exe scripts\dev_check.py
```

## 3. 接入 AI 客户端

### 3.1 stdio 模式（最常用）

在客户端的 MCP 配置里新增一个服务器，命令指向项目里的 Python：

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

各客户端的配置文件位置见 [docs/CLIENTS.md](docs/CLIENTS.md)。

### 3.2 HTTP 模式（远程 / 多客户端共享）

双击 `start-http.bat`，或：

```powershell
.venv\Scripts\python.exe -m psmcp --http --host 127.0.0.1 --port 8765
```

服务地址：`http://127.0.0.1:8765/mcp`（Streamable HTTP）。
旧客户端可用 SSE：`--sse`，地址 `http://127.0.0.1:8765/sse`。

> 默认只监听 `127.0.0.1`，不要直接暴露到公网——MCP 工具可以在你的电脑上执行任意 JSX。

## 4. 能力一览

| 域 | 工具数 | 代表工具 |
| --- | --- | --- |
| 系统 | 2 | `ps_status`、`ps_launch` |
| 文档 | 14 | `ps_doc_create`、`ps_doc_open`、`ps_doc_save`、`ps_doc_export`、`ps_doc_resize`、`ps_doc_crop`、`ps_doc_flatten` |
| 图层 | 16 | `ps_layer_list/get/add/update/remove/duplicate/move/group/mask/clip/smart_object/rasterize/place` |
| 选区 | 4 | `ps_select`、`ps_select_modify`、`ps_select_info`、`ps_select_transform` |
| 绘制 | 10 | `ps_fill`、`ps_gradient`、`ps_draw_shape`、`ps_draw_line`、`ps_draw_polyline`、`ps_stroke_selection`、`ps_clear`、`ps_eyedropper`、`ps_color_set/get` |
| 文字 | 3 | `ps_text_add`、`ps_text_update`、`ps_fonts` |
| 调色 | 7 | `ps_adjust`、`ps_adjustment_layer`、`ps_filter`、`ps_transform`、`ps_transform_fit_rect`、`ps_canvas_rotate/flip` |
| 输出 | 8 | `ps_preview`、`ps_export_layers`、`ps_history`、`ps_undo`、`ps_redo`、`ps_list_actions`、`ps_run_action`、`ps_run_jsx` |
| 通用网关 | 3 | `ps_dom_call`（任意 DOM 方法/属性）、`ps_am_call`（任意 ActionManager 事件）、`ps_menu`（菜单命令 ID） |
| 扩展领域 | 15 | `ps_channel`、`ps_path`、`ps_guide`、`ps_snapshot`、`ps_sampler`、`ps_layer_style`、`ps_layer_comp`、`ps_doc_extra`、`ps_layer_extra`、`ps_text_extra`、`ps_select_extra`、`ps_meta`、`ps_prefs`、`ps_notifier`、`ps_automate` |

完整参数见 [docs/TOOLS.md](docs/TOOLS.md)，能力边界见 [docs/CAPABILITIES.md](docs/CAPABILITIES.md)。

## 5. 工作原理

```
AI Agent ──MCP(stdio/HTTP)──> Python 服务 (psmcp)
                                   │  pywin32 COM（单线程串行）
                                   ▼
                        Photoshop.Application.DoJavaScript()
                                   │
                                   ▼
                     ExtendScript: bootstrap + common + <域>.jsx
                                   │
                                   ▼
                        真实的 Photoshop DOM / ActionManager
```

- 每次调用都把「运行时 + 公共函数 + 域脚本 + 一行调用」拼成一个 JSX 字符串交给 Photoshop，返回值统一序列化成 JSON。
- COM 调用集中在一个工作线程里排队执行，避免 Photoshop 单线程公寓模型下的并发崩溃。
- 坐标一律使用**像素**，原点在画布左上角，`x` 向右、`y` 向下。

## 6. Photoshop 2026 的已知限制（本项目已做适配）

Adobe 在 2026 版收紧/移除了不少脚本接口，项目内已逐项绕过并真机验证：

| 限制 | 处理方式 |
| --- | --- |
| `Grdn`（渐变）动作事件已移除，直接调用报"程序错误" | 渐变改为 **Python 渲染 PNG → 置入 → 缩放定位**，支持线性/径向/角度/反射/菱形，有选区时自动加蒙版 |
| 脚本无法创建调整图层（`Mk adjustmentLayer/contentLayer` 均报错） | `ps_adjustment_layer` 改为**复制图层 + 应用同等调整**，原图层不变，删副本即还原 |
| `Selection.fill` 第二参数必须是 `ColorBlendMode` | 统一走 `PS.colorBlend()` |
| `Selection.stroke` 枚举参数不兼容 | 改为「临时图层 + 扩展/收缩 + 填充 + 合并」，支持 outside/inside/center |
| `Selection.border` 不是函数 | 用「外扩 + 内缩 + 通道相减」自实现 |
| `Selection.grow/similar` 必须传第二个参数 | 统一传 `antiAlias=true` |
| `adjustHueSaturation` 已从 DOM 移除 | 改用 `HStr` 动作（支持着色 colorize） |
| `app.actionSets` 不可用 | `ps_list_actions` 返回 `available=false` 并给出说明，不报错 |
| `setd` 写属性报“程序错误”（本机 27.3.1 构建） | 样式写入明确报错；能用 DOM 的属性一律走 DOM（透明度/混合模式/名称/可见性/锁定等） |
| `executeActionGet` 报“非法参数-参数1” | `ps_layer_style.get` 返回 `supported:false` 与原因，不抛异常；其余读取走 DOM |
| `Mk  Snp` 新建快照不可用 | `ps_snapshot.create` 明确报错；`list/restore` 保留 |
| `Asgn` 指定配置文件不可用 | `ps_meta.profile_assign` 明确报错；`convert_profile` 可用 |
| `Flp ` 翻转不可用 | `ps_layer_extra.flip` 自动改用负缩放 |
| `runMenuItem` 菜单项目不可用 | `ps_menu` 保留接口；底层动作改用 `ps_am_call` |
| `Selection.expand/contract` 不可用 | 描边改为 `Selection.stroke` 直接绘制 |
| `Units.CENTIMETERS/MILLIMETERS` 枚举不存在 | 首选项单位映射改用 `Units.CM / MM`、`TypeUnits.MM` |
| 部分告警（如“磁盘拷贝已更改”）不受 `DialogModes.NO` 控制 | 服务内置**弹窗看门狗**：调用超时/COM 忙碌时自动点掉 `PSDialogBox`，避免整个服务卡死 |

## 7. 常见问题

**Q：`ps_status` 显示 connected=false？**
先确认 Photoshop 已启动；没启动可调用 `ps_launch`（需在 `config.json` 配好 `photoshop_exe`）。

**Q：报"消息筛选器显示应用程序正在使用中"？**
Photoshop 被模态对话框或长任务占用。服务会自动尝试关闭弹窗；仍失败时切到 Photoshop 手动处理，然后重试。

**Q：保存后文档名变了？**
Photoshop 会把未命名文档重命名为保存的文件名，这是原生行为；`ps_doc_save` 的返回值里带最新文档信息。

**Q：为什么在文字/智能对象图层上填充会报错？**
这类图层不能直接做像素操作。先 `ps_layer_rasterize`，或让绘制工具自动新建图层（默认行为）。

**Q：中文乱码？**
项目所有文件均为 UTF-8；`.bat` 已 `chcp 65001`。若客户端日志乱码，把终端编码设为 UTF-8 即可。

## 8. 安全说明

- 服务只在本机运行，默认监听 `127.0.0.1`。
- `ps_run_jsx` 可以在 Photoshop 里执行任意脚本，等价于把 Photoshop 的完整权限交给 Agent；不需要时把 `config.json` 的 `allow_raw_jsx` 设为 `false`。
- 服务不会上传任何图片或数据，导出文件只写到 `output/` 或你指定的目录。

## 9. 目录结构

```
ps-mcp/
├─ psmcp/
│  ├─ __main__.py        # 命令行入口（stdio / --http / --sse）
│  ├─ server.py          # MCPServer 装配 + 使用说明
│  ├─ bridge.py          # COM 桥接、超时、弹窗看门狗
│  ├─ jsx_runtime.py     # JSX 拼接与缓存
│  ├─ config.py          # 配置加载（环境变量 > config.json > 探测）
│  ├─ gradient.py        # 纯标准库渐变 PNG 渲染
│  ├─ jsx/*.jsx          # ExtendScript 运行时（17 个文件 / 28 个能力域，含 3 个网关）
│  └─ tools/*.py         # 82 个 MCP 工具
├─ scripts/              # 自检、冒烟测试、开发辅助脚本
├─ docs/                 # 工具手册、客户端配置、能力矩阵
├─ config.example.json   # 配置模板
├─ config.json           # 安装时自动生成，已 gitignore
├─ install.ps1
├─ start-mcp.bat / start-http.bat
└─ pyproject.toml
```

## 10. 开发与测试

```powershell
.venv\Scripts\python.exe scripts\dev_check.py        # 端到端自检
.venv\Scripts\python.exe scripts\mcp_client_test.py  # 以 MCP 客户端身份联调（stdio）
.venv\Scripts\python.exe scripts\smoke_group.py draw # 单组冒烟：draw/select/adjust/filter/transform/layer/text/export/system
```

环境变量可覆盖配置：`PSMCP_PS_EXE`、`PSMCP_OUTPUT_DIR`、`PSMCP_CALL_TIMEOUT`、`PSMCP_ALLOW_JSX`、`PSMCP_PORT`、`PSMCP_CONFIG`。

## 11. 开源协议

本项目以 **MIT License** 开源，见 [LICENSE](LICENSE)。欢迎提交 Issue 与 Pull Request，参与方式见 [CONTRIBUTING.md](CONTRIBUTING.md)。

