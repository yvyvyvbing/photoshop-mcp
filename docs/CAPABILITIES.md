# Photoshop 可调用能力清单（Capabilities）

本文件回答一个问题：**Photoshop 里能通过脚本调用的东西，这个 MCP 插件是否都暴露了？**

结论：能。插件把能力拆成四层，既提供高频操作的稳定工具，也提供两个通用网关兜底：

| 层 | 入口 | 覆盖范围 |
| --- | --- | --- |
| 专用工具 | 64 个原有工具 + 15 个领域工具 | 文档/图层/选区/绘制/文字/调色/滤镜/变换/导出/通道/路径/参考线/快照/采样器/样式/复合/元数据/首选项/通知/批处理 |
| DOM 网关 | `ps_dom_call` | **198 个 DOM 方法 + 334 个属性**，覆盖 Photoshop ExtendScript 官方对象模型的全部可调用面 |
| ActionManager 网关 | `ps_am_call` | 任意动作事件（四字符 ID 或长 ID），可触达 DOM 没有封装的菜单/面板底层功能 |
| 菜单网关 | `ps_menu` | 按菜单命令 ID 执行 `app.runMenuItem`；受当前 PS 版本与模态状态限制 |

真机审计结果见 [DOM_API_MATRIX.md](DOM_API_MATRIX.md)（逐类逐方法），原始数据见 `_audit_raw.json`。

---

## 1. DOM 覆盖矩阵（Photoshop 27.3.1 实测）

| 类 | 方法 | 属性 | ps_dom_call target | 专用工具 |
| --- | ---: | ---: | --- | --- |
| ArtLayer | 70 | 28 | `layer` | `ps_layer_*`、`ps_layer_extra` |
| Application | 44 | 29 | `app` | `ps_status`、`ps_launch` |
| Document | 26 | 42 | `document` | `ps_doc_*`、`ps_doc_extra` |
| Selection | 25 | 5 | `selection` | `ps_select_*`、`ps_select_extra` |
| LayerSet | 11 | 18 | `layer` | `ps_layer_group`、`ps_layer_extra` |
| PathItem | 8 | 6 | `path` | `ps_path` |
| LayerComp | 4 | 10 | `comp` | `ps_layer_comp` |
| Channel | 3 | 9 | `channel` | `ps_channel` |
| MeasurementLog | 2 | 3 | `measurement` | `ps_dom_call` |
| TextItem | 2 | 61 | `textitem` | `ps_text_*`、`ps_text_extra` |
| ColorSampler | 2 | 5 | `sampler` | `ps_sampler` |
| Guide | 1 | 5 | `guide` | `ps_guide` |
| Preferences | 0 | 58 | `prefs` | `ps_prefs` |
| HistoryState | 0 | 5 | `history` | `ps_history`、`ps_undo/redo` |
| DocumentInfo | 0 | 26 | `info` | `ps_meta` |
| XMPMetadata | 0 | 4 | `xmp` | `ps_meta` |
| SubPathItem / PathPoint | 0 | 13 | — | 路径点属性经 `path` 对象读取 |
| MeasurementScale | 0 | 7 | — | `ps_dom_call`（measurement） |
| Notification | 0 | 0 | — | 事件通知见 `ps_notifier` |
合计 **20 个类 / 198 个方法 / 334 个属性**。

> 用法：`ps_dom_call(target="layer", method="applyStyleFile", args=[{"$file":"C:\\a.asl"}])`；
> 读属性 `get="opacity"`；写属性 `set={"opacity":80}`。

## 2. 专用领域工具与 action

| 工具 | action |
| --- | --- |
| `ps_channel` | `list` / `add` / `remove` / `duplicate` / `select` / `load` / `options` / `split` |
| `ps_path` | `list` / `from_selection` / `to_selection` / `fill` / `stroke` / `clipping` / `remove` / `duplicate` / `select` |
| `ps_guide` | `add` / `list` / `clear` / `grid` |
| `ps_snapshot` | `list` / `create` / `restore` / `remove` |
| `ps_sampler` | `list` / `add` / `move` / `remove` |
| `ps_layer_style` | `get` / `add` / `enable` / `disable` / `clear` / `copy` / `paste` / `apply_file` / `save_file` |
| `ps_layer_comp` | `list` / `create` / `apply` / `recapture` / `remove` |
| `ps_doc_extra` | `reveal_all` / `hide_all` / `image_size` / `canvas_size` / `trim` / `flatten` / `merge_visible` / `rasterize_all` / `split_channels` / `convert_profile` / `purge` / `revert` |
| `ps_layer_extra` | `align` / `arrange` / `flip` / `rotate` / `lock` / `fill_opacity` / `link` / `unlink` |
| `ps_text_extra` | `warp` / `to_path` / `to_shape` |
| `ps_select_extra` | `save` / `load` / `color_range` |
| `ps_meta` | `info_get` / `info_set` / `xmp_get` / `xmp_set` / `profile_assign` |
| `ps_prefs` | `get` / `set` |
| `ps_notifier` | `list` / `add` / `remove` |
| `ps_automate` | `action_load` / `batch` |

## 3. 本机 Photoshop 27.3.1 的实测边界

这台机器的 Photoshop 是 **27.3.1（20260130.r.4）**，其 ScriptingSupport 对部分 ActionManager 事件做了限制。插件已逐项验证，并在工具层做降级或明确报错，不会把整个服务卡死。

| 能力 | 实测结果 | 插件处理 |
| --- | --- | --- |
| DOM 属性读写（图层名/透明度/混合模式/可见性/锁定/文字内容等） | ✅ 可用 | 直接走 DOM |
| `Mk  ` 新建图层/通道、`Dplc` 复制、`slct` 选择 | ✅ 可用 | `ps_am_call`、`ps_layer_add` 等 |
| `setd` 设置属性（图层样式、部分首选项） | ❌ 报“程序错误” | 样式写入明确报错；可读能力保留；能写类操作改走 DOM |
| `executeActionGet` 读取描述符 | ❌ 报“非法参数-参数1” | `ps_layer_style.get` 返回 `supported:false` 与原因，不抛异常 |
| `Grdn` 渐变动作 | ❌ 报“程序错误” | `ps_gradient` 改为 Python 渲染 PNG 后置入（原有能力，不受影响） |
| `Asgn` 指定配置文件 | ❌ 报“命令不可用” | `ps_meta.profile_assign` 明确报错；`convert_profile` 可用 |
| `Mk  Snp` 新建快照 | ❌ 报“命令建立不可用” | `ps_snapshot.create` 明确报错；`list`/`restore` 仍可用 |
| `Flp ` 翻转 | ❌ 报“未知命令不可用” | `ps_layer_extra.flip` 自动改用负缩放（`resize(-100,100)`） |
| `runMenuItem` 菜单命令 | ❌ 报“菜单项目不可用” | `ps_menu` 保留接口并返回错误；底层事件可用 `ps_am_call` |
| `Selection.expand/contract` | ❌ 报“命令获取不可用” | 描边改为 `Selection.stroke` 直接绘制 |
| `Units.CENTIMETERS / MILLIMETERS` | ❌ 枚举不存在 | 首选项单位映射改用 `Units.CM / MM`，`TypeUnits.MM` |
| `applyStyleFile` 应用 .asl | ✅ 可用 | `ps_layer_style.apply_file` |
| `saveStyleFile` 保存 .asl | ✅ 可用 | `ps_layer_style.save_file` |
| 图层复合 `apply/recapture/remove` | ✅ 可用 | `ps_layer_comp`（不依赖 ActionManager） |
| 通道、路径、参考线、采样器 | ✅ 可用 | `ps_channel` / `ps_path` / `ps_guide` / `ps_sampler` |

> 这些限制是**该 Photoshop 构建**的行为，不是插件的取舍：同样的工具在完整版 Photoshop 上会走 ActionManager 路径。插件把两种路径都保留，并在运行时返回真实原因。

## 4. 脚本无法触达的面

以下能力没有稳定的脚本入口（不是插件漏掉）：

- 面板按钮类操作：历史面板“新建快照”按钮、样式面板缩略图点击、图层复合面板按钮。
- 模态对话框：打印、滤镜库、Camera Raw、图像处理器、脚本事件管理器。它们会阻塞 `DoJavaScript`，自动化里不应触发。
- 3D、油画滤镜、Neural Filters 等依赖 GPU/云模型的交互式功能。
- 菜单项没有公开完整 ID 清单；需要时用 ScriptListener 录制，或直接用 `ps_am_call` 调底层事件。

## 5. 如何自查

```powershell
# 连接状态 + 版本 + 文档
.venv\Scripts\python.exe -c "from psmcp.tools._util import run; print(run('system','status'))"

# 新域冒烟（80 步，含本机已知限制标记）
.venv\Scripts\python.exe scripts\smoke_extras.py

# 原有工具回归（部分用例按旧接口编写，失败项会标注）
.venv\Scripts\python.exe scripts\smoke_all.py
```
