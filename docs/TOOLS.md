# Photoshop MCP 工具手册

共 **82** 个工具。所有坐标/尺寸单位都是 **像素**，原点在画布左上角。
图层参数支持：图层名、数字 id、`组名/图层名` 路径，或 `active`（当前图层）。

## 系统（14）

### `ps_am_call`

通用 ActionManager 网关：执行任意 Photoshop 动作事件（菜单命令、面板操作、脚本未封装的底层功能）。event 传四字符代码（如 "Mk  "、"Dplc"、"slct"）或长 ID（如 "selectAll"）。descriptor 用类型包装描述参数：{"null":{"@t":"ref","r":"Lyr ","index":0}, "Nm  ":{"@t":"str","v":"新图层"}, "Nw  ":{"@t":"desc","c":"Lyr ","items":{...}}}；另有 unit/enum/bool/int/dbl/list/file 等类型。返回结果会递归序列化为 JSON。示例（复制图层）：{"event":"Dplc","descriptor":{"null":{"@t":"ref","r":"Lyr ","index":0},"Dst ":{"@t":"ref","r":"Dcmn","index":0}}}。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `event` | string | 是 |  |  |
| `descriptor` | object |  |  |  |
| `document` | string |  |  |  |

### `ps_automate`

动作与批处理。action：action_load 载入 .atn 动作集 / batch 批量处理文件夹（folder 或 files，mask 通配，set+action 指定要播放的动作，output_dir 另存目录，close 处理完是否关闭）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `folder` | string |  |  |  |
| `files` | any[] |  |  |  |
| `mask` | string |  |  |  |
| `set` | string |  |  |  |
| `action_name` | string |  |  |  |
| `output_dir` | string |  |  |  |
| `close` | boolean |  |  |  |
| `limit` | integer |  |  |  |

### `ps_channel`

通道管理。action：list 列表 / add 新建 alpha 通道 / remove 删除 / duplicate 复制 / select 设为当前通道 / load 载入为选区 / options 修改名称与可见性 / split 拆分为多文档。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `channel` | string |  |  |  |
| `name` | string |  |  |  |
| `operation` | string |  |  |  |
| `visible` | boolean |  |  |  |
| `opacity` | number |  |  |  |
| `color` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_dom_call`

通用 DOM 网关：对 Photoshop 任意脚本对象调用任意方法/读取或设置属性，覆盖官方脚本 API 的全部能力。target 可选 app/prefs/document/layer/selection/channel/path/comp/guide/sampler/history/info/xmp/measurement/textitem；ref 用于指定图层名、通道名、路径名、复合名或下标；参数支持类型包装：{"$px":100} 像素、{"$pt":12} 点、{"$unit":100,"unit":"cm"}、{"$enum":"AnchorPosition.TOPLEFT"}、{"$color":"#ff0000"}、{"$file":"C:\\a.png"}、{"$arr":[...]}。示例：target=app, method="open", args=[{"$file":"C:\\a.png"}]；target=document, method="resizeImage", args=[{"$px":800},{"$px":600}]。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `target` | string | 是 |  |  |
| `method` | string |  |  |  |
| `args` | any[] |  |  |  |
| `get` | string |  |  |  |
| `set` | object |  |  |  |
| `ref` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_guide`

参考线与网格。action：add 添加（direction=horizontal/vertical，position 像素）/ list 列表 / clear 清空 / grid 设置网格。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `direction` | string |  |  |  |
| `position` | number |  |  |  |
| `size` | number |  |  |  |
| `subdivisions` | integer |  |  |  |
| `show` | boolean |  |  |  |
| `document` | string |  |  |  |

### `ps_launch`

按 config.json 中配置的路径启动 Photoshop，并等待 COM 接口就绪。冷启动通常需要 20-60 秒。

_无参数_

### `ps_menu`

菜单命令网关：按菜单命令 ID 直接执行 Photoshop 菜单项（app.runMenuItem）。command 可传长 ID（如 "selectAll"、"deselect"）或四字符代码；action=note 查看菜单 ID 获取方式与模态命令注意事项。打印、滤镜库、Camera Raw、图像处理器等会弹模态对话框的命令不要在自动化流程中调用。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `command` | string |  |  |  |
| `action` | string |  |  |  |

### `ps_meta`

元数据。action：info_get 读取文档信息 / info_set 写入（fields 对象）/ xmp_get 读取 XMP / xmp_set 写入 XMP / profile_assign 指定色彩配置。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `fields` | object |  |  |  |
| `xmp` | string |  |  |  |
| `profile` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_notifier`

Photoshop 事件通知（事件发生时执行 JSX 文件）。action：list 列表 / add 添加（event 事件名或 ID，path JSX 路径）/ remove 删除（index，all=true 清空）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `event` | string |  |  |  |
| `path` | string |  |  |  |
| `event_class` | string |  |  |  |
| `index` | integer |  |  |  |
| `all` | boolean |  |  |  |

### `ps_path`

路径管理。action：list 列表 / from_selection 选区转路径 / to_selection 路径转选区 / fill 填充路径 / stroke 描边路径 / clipping 建立剪贴路径 / remove 删除 / duplicate 复制 / select 选中或取消。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `path` | string |  |  |  |
| `name` | string |  |  |  |
| `tolerance` | number |  |  |  |
| `feather` | number |  |  |  |
| `operation` | string |  |  |  |
| `anti_alias` | boolean |  |  |  |
| `color` | string |  |  |  |
| `width` | number |  |  |  |
| `opacity` | number |  |  |  |
| `position` | string |  |  |  |
| `blend` | string |  |  |  |
| `preserve_transparency` | boolean |  |  |  |
| `flatness` | number |  |  |  |
| `select` | boolean |  |  |  |
| `document` | string |  |  |  |

### `ps_prefs`

首选项。action：get 读取常用项 / set 修改（ruler_units/type_units/grid_size/grid_subdivisions/history_states/maximize_compatibility/beep_when_done/history_log/image_cache_levels/max_ram）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `ruler_units` | string |  |  |  |
| `type_units` | string |  |  |  |
| `grid_size` | number |  |  |  |
| `grid_subdivisions` | integer |  |  |  |
| `history_states` | integer |  |  |  |
| `maximize_compatibility` | boolean |  |  |  |
| `beep_when_done` | boolean |  |  |  |
| `history_log` | boolean |  |  |  |
| `image_cache_levels` | integer |  |  |  |
| `max_ram` | number |  |  |  |

### `ps_sampler`

颜色采样器。action：list 列表 / add 添加（x,y）/ move 移动（index,x,y）/ remove 删除（index，all=true 清空）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `index` | integer |  |  |  |
| `x` | number |  |  |  |
| `y` | number |  |  |  |
| `all` | boolean |  |  |  |
| `document` | string |  |  |  |

### `ps_snapshot`

历史快照。action：list 列表 / create 新建快照 / restore 恢复（name 或 index）/ remove 删除。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `name` | string |  |  |  |
| `index` | integer |  |  |  |
| `document` | string |  |  |  |

### `ps_status`

检查 Photoshop 连接状态。返回是否已连接、Photoshop 版本、已打开文档、当前文档尺寸、前景/背景色、已安装字体数量以及本服务配置。任何操作前建议先调用一次。

_无参数_

## 文档（15）

### `ps_doc_canvas_resize`

调整画布大小（不缩放内容）。anchor 决定原内容在新画布中的位置：top-left / top / top-right / left / center / right / bottom-left / bottom / bottom-right。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | integer |  |  |  |
| `height` | integer |  |  |  |
| `anchor` | string |  | `center` |  |
| `document` | string |  |  |  |

### `ps_doc_close`

关闭文档。mode=discard 不保存直接关闭；save 保存后关闭（需文档已有路径）；prompt 弹出保存对话框。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |
| `mode` | string |  | `discard` |  |

### `ps_doc_create`

新建 Photoshop 文档。宽高单位为像素，分辨率默认 72ppi。background 可选 white / transparent / black / 色值（如 #F5F1E8）。mode 可选 rgb / cmyk / gray / lab。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | integer |  | `1080` |  |
| `height` | integer |  | `1080` |  |
| `resolution` | number |  | `72` |  |
| `name` | string |  | `未命名-1` |  |
| `mode` | string |  | `rgb` |  |
| `background` | string |  | `white` |  |
| `background_color` | string |  |  |  |
| `bits` | integer |  | `8` |  |
| `profile` | string |  |  |  |

### `ps_doc_crop`

按像素矩形裁切画布，x/y 为左上角坐标，原点在文档左上角。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `x` | integer | 是 |  |  |
| `y` | integer | 是 |  |  |
| `width` | integer | 是 |  |  |
| `height` | integer | 是 |  |  |
| `document` | string |  |  |  |

### `ps_doc_duplicate`

复制文档，返回新文档信息。适合在副本上做破坏性操作。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_doc_export`

导出文档副本（不影响原文档）。支持 png/jpg/tif；max_size 可把长边限制到指定像素（适合生成缩略图或网页图），flatten=True 会拼合图层（JPG 自动拼合）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `path` | string | 是 |  |  |
| `format` | string |  |  |  |
| `document` | string |  |  |  |
| `max_size` | integer |  |  |  |
| `flatten` | boolean |  |  |  |
| `quality` | integer |  | `10` |  |
| `compression` | integer |  | `6` |  |
| `embed_profile` | boolean |  | `True` |  |

### `ps_doc_extra`

文档扩展操作。action：image_size 修改图像大小与分辨率 / reveal_all 显示全部 / rasterize_all 栅格化全部图层 / merge_visible 合并可见图层 / paste 粘贴剪贴板 / split_channels 拆分通道 / convert_profile 转换色彩配置 / revert 恢复 / purge 释放内存（target=all/undo/clipboard/histories）/ import_annotations 导入 PDF 注释 / auto_count 自动计数 / close_all 关闭全部文档。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `width` | number |  |  |  |
| `height` | number |  |  |  |
| `resolution` | number |  |  |  |
| `into_selection` | boolean |  |  |  |
| `profile` | string |  |  |  |
| `intent` | string |  |  |  |
| `black_point` | boolean |  |  |  |
| `dither` | boolean |  |  |  |
| `target` | string |  |  |  |
| `path` | string |  |  |  |
| `mode` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_doc_flatten`

拼合所有图层为单个背景层（会丢失图层结构，不可逆，建议先 ps_doc_duplicate）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |

### `ps_doc_info`

获取指定文档的详细信息（尺寸、分辨率、模式、位深、色彩配置、活动图层、当前选区、历史记录数）。document 留空表示当前活动文档。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |

### `ps_doc_list`

列出当前 Photoshop 中所有打开的文档（名称、尺寸、分辨率、颜色模式、图层数、是否当前活动文档）。

_无参数_

### `ps_doc_mode`

转换颜色模式：rgb / cmyk / gray / lab / bitmap / indexed / multichannel。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `mode` | string | 是 |  |  |
| `document` | string |  |  |  |

### `ps_doc_open`

打开本地图片或 PSD/PSB/TIFF/PNG/JPG 文件。path 为绝对路径（Windows 路径用双反斜杠或正斜杠）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `path` | string | 是 |  |  |

### `ps_doc_resize`

调整图像尺寸/分辨率。width、height 单位为像素，三者至少提供一个；只给一边时另一边保持不变（不会自动按比例，建议同时给宽高）。resample 可选 bicubic / bicubic_smoother / bicubic_sharper / bilinear / nearest。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | integer |  |  |  |
| `height` | integer |  |  |  |
| `resolution` | number |  |  |  |
| `resample` | string |  | `bicubic` |  |
| `document` | string |  |  |  |

### `ps_doc_save`

保存当前文档。format 缺省时按 path 扩展名推断（psd/psb/png/jpg/tif）。PSD/PSB 会更新文档路径；PNG/JPG/TIFF 以副本形式保存，不改变原文档状态。JPG 会自动拼合图层，quality 取值 0-12（默认 10）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `path` | string | 是 |  |  |
| `format` | string |  |  |  |
| `document` | string |  |  |  |
| `quality` | integer |  | `10` |  |
| `compression` | integer |  | `6` |  |
| `embed_profile` | boolean |  | `True` |  |

### `ps_doc_trim`

裁掉文档四周的透明区域（transparent=True）或纯色边缘，适合导出图标/素材前收紧画布。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `transparent` | boolean |  | `True` |  |
| `top` | boolean |  | `True` |  |
| `left` | boolean |  | `True` |  |
| `bottom` | boolean |  | `True` |  |
| `right` | boolean |  | `True` |  |
| `document` | string |  |  |  |

## 图层（19）

### `ps_layer_add`

新建空白像素图层并设为活动图层。可指定名称、混合模式、不透明度、插入位置（above=某图层之上 / to_top=最顶层）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string |  |  |  |
| `blend` | string |  |  |  |
| `opacity` | number |  |  |  |
| `fill_opacity` | number |  |  |  |
| `above` | string |  |  |  |
| `to_top` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_layer_clip`

创建/取消剪贴蒙版：让当前图层只显示在下方图层（或下方剪贴组）的范围内。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `enable` | boolean |  | `True` |  |
| `document` | string |  |  |  |

### `ps_layer_comp`

图层复合。action：list 列表 / create 新建 / apply 应用（comp=名称或下标）/ recapture 更新 / remove 删除。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `comp` | string |  |  |  |
| `name` | string |  |  |  |
| `comment` | string |  |  |  |
| `selected` | boolean |  |  |  |
| `visibility` | boolean |  |  |  |
| `position` | boolean |  |  |  |
| `document` | string |  |  |  |

### `ps_layer_duplicate`

复制图层，可同时重命名。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_layer_extra`

图层扩展操作。action：link 链接 / unlink 取消链接 / align 对齐（mode=left/hcenter/right/top/vcenter/bottom/center，target=canvas/selection）/ arrange 调整层级（position=front/back/forward/backward）/ flip 翻转 / rotate 旋转 / lock 锁定（mode=all/pixels/position/transparent）/ fill_opacity 修改填充不透明度。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `layer` | string |  |  |  |
| `mode` | string |  |  |  |
| `target` | string |  |  |  |
| `position` | string |  |  |  |
| `direction` | string |  |  |  |
| `angle` | number |  |  |  |
| `value` | number | boolean |  |  |  |
| `document` | string |  |  |  |

### `ps_layer_get`

获取单个图层（含文字图层的字体、字号、颜色、对齐等属性）。layer 可用名称、id 或 'Group/Layer' 路径。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_layer_group`

把多个图层打包成图层组。layers 传图层名/id 数组，按数组顺序从上到下排列。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layers` | string[] | 是 |  |  |
| `name` | string |  | `组` |  |
| `document` | string |  |  |  |

### `ps_layer_list`

列出文档的图层树（扁平化，带 depth 与 parent）。每项包含 id、名称、类型（ArtLayer/LayerSet）、是否可见、不透明度、填充不透明度、混合模式、边界、是否文字/智能对象/剪贴蒙版。图层既可用名称也可以用 id 引用。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |

### `ps_layer_mask`

操作图层蒙版。action=reveal_all 添加全白蒙版；hide_all 添加全黑蒙版；from_selection 用当前选区生成蒙版（选区外隐藏）；hide_selection 选区变黑；delete 删除蒙版（apply=True 则应用蒙版）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `action` | string |  | `reveal_all` |  |
| `apply` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_layer_merge_down`

把当前图层向下合并到下一图层（会栅格化文字/智能对象）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_layer_move`

移动图层。可用参数之一：above=放到某图层之上；below=放到某图层之下；to_index=移到同级索引（0 为最顶层）；to_group=移入某图层组；to_top=True；to_bottom=True。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string | 是 |  |  |
| `above` | string |  |  |  |
| `below` | string |  |  |  |
| `to_index` | integer |  |  |  |
| `to_group` | string |  |  |  |
| `to_top` | boolean |  | `False` |  |
| `to_bottom` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_layer_place`

把外部图片置入当前文档，作为智能对象（自动缩放适配画布）。path 为绝对路径。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `path` | string | 是 |  |  |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_layer_rasterize`

栅格化图层（文字、形状、智能对象转为普通像素图层），之后才能直接调色/加滤镜/填充。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_layer_remove`

删除图层。背景图层不能直接删除，需先转换为普通图层。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string | 是 |  |  |
| `document` | string |  |  |  |

### `ps_layer_select`

把指定图层设为当前活动图层。后续绘制、调色、滤镜默认作用于活动图层。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string | 是 |  |  |
| `document` | string |  |  |  |

### `ps_layer_smart_object`

把图层转换为智能对象（保留原始像素，支持非破坏性滤镜与变换）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_layer_style`

图层样式（fx）。action：get 读取 / add 添加（type=drop_shadow/inner_shadow/outer_glow/inner_glow/color_overlay/stroke，可配 color/size/opacity/distance/angle/blend）/ enable 显示 / disable 隐藏 / clear 清除 / copy 复制样式 / paste 粘贴样式 / apply_file 应用 .asl / save_file 保存 .asl。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `layer` | string |  |  |  |
| `type` | string |  |  |  |
| `color` | string |  |  |  |
| `size` | number |  |  |  |
| `opacity` | number |  |  |  |
| `distance` | number |  |  |  |
| `angle` | number |  |  |  |
| `blend` | string |  |  |  |
| `enabled` | boolean |  |  |  |
| `path` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_layer_ungroup`

解散图层组，把组内图层释放到组外（保持原有顺序）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string | 是 |  |  |
| `document` | string |  |  |  |

### `ps_layer_update`

修改图层属性：重命名、显示/隐藏、不透明度、填充不透明度、混合模式（normal/multiply/screen/overlay/soft_light 等）、锁定、剪贴蒙版。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `name` | string |  |  |  |
| `visible` | boolean |  |  |  |
| `opacity` | number |  |  |  |
| `fill_opacity` | number |  |  |  |
| `blend` | string |  |  |  |
| `locked` | boolean |  |  |  |
| `clipped` | boolean |  |  |  |
| `document` | string |  |  |  |

## 选区（5）

### `ps_select`

建立/修改选区。action 可选：all 全选、none 取消、inverse 反选、reselect 恢复上次选区、rect 矩形（x/y/width/height）、ellipse 椭圆、polygon 多边形（points）、subject 用 Photoshop 的 AI 主体选择自动抠主体（需版本支持）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string |  | `all` |  |
| `x` | number |  |  |  |
| `y` | number |  |  |  |
| `width` | number |  |  |  |
| `height` | number |  |  |  |
| `points` | number[][] |  |  |  |
| `feather` | number |  | `0` |  |
| `sample_all_layers` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_select_extra`

选区扩展。action：save 保存为通道 / load 从通道载入 / color_range 按颜色范围建立选区（color, fuzziness, operation=new/add/subtract/intersect）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `channel` | string |  |  |  |
| `color` | string |  |  |  |
| `fuzziness` | integer |  |  |  |
| `operation` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_select_info`

查询当前是否有选区，以及选区的边界（left/top/right/bottom/width/height）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |

### `ps_select_modify`

修改现有选区。action 可选：feather 羽化、expand 扩展、contract 收缩、smooth 平滑、border 边界、grow 增长、similar 相似。amount 单位为像素。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string |  | `feather` |  |
| `amount` | number |  | `10` |  |
| `document` | string |  |  |  |

### `ps_select_transform`

平移/缩放当前选区（不移动像素）：dx/dy 平移像素，scale_x/scale_y 为缩放倍率（1=不变）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `dx` | number |  | `0` |  |
| `dy` | number |  | `0` |  |
| `scale_x` | number |  | `1` |  |
| `scale_y` | number |  | `1` |  |
| `document` | string |  |  |  |

## 绘制（10）

### `ps_clear`

清除当前图层选区内的像素；没有选区时 all=True 会清空整个图层（需为普通像素图层）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `all` | boolean |  | `True` |  |
| `document` | string |  |  |  |

### `ps_color_get`

读取当前前景色与背景色。

_无参数_

### `ps_color_set`

设置 Photoshop 前景色（target=foreground）或背景色（target=background）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `color` | string | 是 |  |  |
| `target` | string |  | `foreground` |  |

### `ps_draw_line`

画直线（圆头笔刷效果）。x1/y1 起点，x2/y2 终点，width 为线宽（像素），color 为色值。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `x1` | number | 是 |  |  |
| `y1` | number | 是 |  |  |
| `x2` | number | 是 |  |  |
| `y2` | number | 是 |  |  |
| `width` | number |  | `6` |  |
| `color` | string |  | `#000000` |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `new_layer` | boolean |  | `True` |  |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_draw_polyline`

沿折线画一笔（圆头、圆角连接），适合手绘线条、签名、轮廓、简笔画。points 为 [[x,y],...]；closed=True 会首尾相连并填充成多边形。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `points` | number[][] | 是 |  |  |
| `width` | number |  | `6` |  |
| `color` | string |  | `#000000` |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `closed` | boolean |  | `False` |  |
| `new_layer` | boolean |  | `True` |  |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_draw_shape`

绘制矩形/椭圆/多边形。坐标单位像素，原点左上角。fill 传 'none' 可只描边；stroke_width 为描边宽度，stroke_location 可选 outside/inside/center。polygon 需传 points（[[x,y],...]）。默认新建图层并保持选区。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `shape` | string |  | `rect` |  |
| `x` | number |  | `0` |  |
| `y` | number |  | `0` |  |
| `width` | number |  | `100` |  |
| `height` | number |  | `100` |  |
| `points` | number[][] |  |  |  |
| `fill` | string |  | `#000000` |  |
| `stroke` | string |  |  |  |
| `stroke_width` | number |  | `0` |  |
| `stroke_location` | string |  | `outside` |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `feather` | number |  | `0` |  |
| `new_layer` | boolean |  | `True` |  |
| `name` | string |  |  |  |
| `deselect` | boolean |  | `True` |  |
| `document` | string |  |  |  |

### `ps_eyedropper`

读取画布上指定坐标的像素颜色，返回 #RRGGBB 与 RGB 值。常用于配色取样。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `x` | number | 是 |  |  |
| `y` | number | 是 |  |  |
| `document` | string |  |  |  |

### `ps_fill`

用纯色填充当前选区或整个图层。new_layer=True 会新建图层再填充（推荐，避免破坏原图）。也可传 x/y/width/height 直接填充指定矩形区域。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `color` | string | 是 |  |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `preserve_transparency` | boolean |  | `False` |  |
| `new_layer` | boolean |  | `True` |  |
| `layer_name` | string |  |  |  |
| `x` | number |  |  |  |
| `y` | number |  |  |  |
| `width` | number |  |  |  |
| `height` | number |  |  |  |
| `feather` | number |  | `0` |  |
| `deselect` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_gradient`

创建线性/径向/角度/反射/菱形渐变，总会新建一个图层。默认铺满画布；有选区时只作用于选区内；也可用 x/y/width/height 限定矩形区域。angle 为角度（0=从左到右，90=从下到上）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `color_from` | string | 是 |  |  |
| `color_to` | string | 是 |  |  |
| `angle` | number |  | `90` |  |
| `type` | string |  | `linear` |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `layer_name` | string |  |  |  |
| `x` | number |  |  |  |
| `y` | number |  |  |  |
| `width` | number |  |  |  |
| `height` | number |  |  |  |
| `deselect` | boolean |  | `False` |  |
| `document` | string |  |  |  |

### `ps_stroke_selection`

给当前选区描边（必须已有选区）。location=outside/inside/center；width 为像素。适合给抠图/文字描边。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | number |  | `4` |  |
| `color` | string |  | `#000000` |  |
| `location` | string |  | `outside` |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  | `normal` |  |
| `document` | string |  |  |  |

## 文字（4）

### `ps_fonts`

搜索已安装字体，返回 family、style 与 PostScript 名（ps_text_add 的 font 参数用）。keyword 支持中英文，如 '思源'、'Arial'、'黑体'。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `keyword` | string |  |  |  |
| `limit` | integer |  | `40` |  |

### `ps_text_add`

新建文字图层。x/y 为文本左上角（像素）；size_unit=px 时 size 按像素换算（推荐），也可传 pt。font 传 PostScript 名（如 Arial-BoldMT、SourceHanSansCN-Bold），可用 ps_fonts 查询。box_width/box_height 同时提供时创建段落文本框。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `content` | string | 是 |  |  |
| `x` | number |  | `0` |  |
| `y` | number |  | `0` |  |
| `font` | string |  |  |  |
| `size` | number |  | `48` |  |
| `size_unit` | string |  | `px` |  |
| `color` | string |  | `#000000` |  |
| `justification` | string |  | `left` |  |
| `tracking` | integer |  |  |  |
| `leading` | number |  |  |  |
| `auto_leading` | boolean |  | `True` |  |
| `bold` | boolean |  | `False` |  |
| `italic` | boolean |  | `False` |  |
| `underline` | boolean |  | `False` |  |
| `vertical` | boolean |  | `False` |  |
| `box_width` | number |  |  |  |
| `box_height` | number |  |  |  |
| `opacity` | number |  | `100` |  |
| `blend` | string |  |  |  |
| `name` | string |  |  |  |
| `rotation` | number |  | `0` |  |
| `document` | string |  |  |  |

### `ps_text_extra`

文字扩展。action：warp 文字变形（style=none/arc/arch/bulge/shell_lower/flag/wave/fish/rise/fisheye/inflate/squeeze/twist 等，bend=-100~100）/ to_shape 转为形状 / to_path 创建工作路径。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `layer` | string |  |  |  |
| `style` | string |  |  |  |
| `direction` | string |  |  |  |
| `bend` | number |  |  |  |
| `horizontal_distortion` | number |  |  |  |
| `vertical_distortion` | number |  |  |  |
| `document` | string |  |  |  |

### `ps_text_update`

修改已有文字图层的内容、字体、字号、颜色、对齐、字距、行距、位置等。layer 留空表示当前图层。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `content` | string |  |  |  |
| `font` | string |  |  |  |
| `size` | number |  |  |  |
| `size_unit` | string |  | `px` |  |
| `color` | string |  |  |  |
| `justification` | string |  |  |  |
| `tracking` | integer |  |  |  |
| `leading` | number |  |  |  |
| `auto_leading` | boolean |  |  |  |
| `bold` | boolean |  |  |  |
| `italic` | boolean |  |  |  |
| `underline` | boolean |  |  |  |
| `x` | number |  |  |  |
| `y` | number |  |  |  |
| `opacity` | number |  |  |  |
| `blend` | string |  |  |  |
| `name` | string |  |  |  |
| `document` | string |  |  |  |

## 调色与变换（7）

### `ps_adjust`

对像素图层做破坏性调色。type 可选：brightness_contrast、levels、curves、hue_saturation、color_balance、invert、desaturate、equalize、posterize、threshold、auto_contrast、auto_levels。参数按 type 取用：brightness/contrast(-100~100)、input_start/input_end/gamma、points=[[x,y],...]、hue(-180~180)/saturation(-100~100)/lightness(-100~100)、shadows/midtones/highlights=[c,m,y]、levels、level。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | string | 是 |  |  |
| `brightness` | number |  | `0` |  |
| `contrast` | number |  | `0` |  |
| `input_start` | number |  | `0` |  |
| `input_end` | number |  | `255` |  |
| `gamma` | number |  | `1` |  |
| `output_start` | number |  | `0` |  |
| `output_end` | number |  | `255` |  |
| `points` | number[][] |  |  |  |
| `hue` | number |  | `0` |  |
| `saturation` | number |  | `0` |  |
| `lightness` | number |  | `0` |  |
| `colorize` | boolean |  | `False` |  |
| `shadows` | number[] |  |  |  |
| `midtones` | number[] |  |  |  |
| `highlights` | number[] |  |  |  |
| `preserve_luminosity` | boolean |  | `True` |  |
| `levels` | integer |  | `4` |  |
| `level` | integer |  | `128` |  |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_adjustment_layer`

在当前选区/图层上做“可撤销的调色”。注意：Photoshop 2026 禁止脚本直接创建调整图层，本工具会复制目标图层并应用同等调整（原图层不变，删掉副本即还原）。type 可选：brightness_contrast、hue_saturation、levels、curves、vibrance、solid_color。参数同 ps_adjust；solid_color 会新建纯色填充图层。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | string | 是 |  |  |
| `name` | string |  |  |  |
| `layer` | string |  | `active` |  |
| `brightness` | number |  | `0` |  |
| `contrast` | number |  | `0` |  |
| `hue` | number |  | `0` |  |
| `saturation` | number |  | `0` |  |
| `lightness` | number |  | `0` |  |
| `colorize` | boolean |  |  |  |
| `input_start` | number |  | `0` |  |
| `input_end` | number |  | `255` |  |
| `gamma` | number |  | `1` |  |
| `output_start` | number |  | `0` |  |
| `output_end` | number |  | `255` |  |
| `points` | number[][] |  |  |  |
| `vibrance` | number |  |  |  |
| `color` | string |  |  |  |
| `clip_to_layer` | boolean |  | `False` |  |
| `opacity` | number |  |  |  |
| `blend` | string |  |  |  |
| `document` | string |  |  |  |

### `ps_canvas_flip`

翻转整个画布，direction=horizontal 或 vertical。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `direction` | string |  | `horizontal` |  |
| `document` | string |  |  |  |

### `ps_canvas_rotate`

旋转整个画布，angle 常用 90 / 180 / -90（负数顺时针）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `angle` | number |  | `90` |  |
| `document` | string |  |  |  |

### `ps_filter`

给像素图层加滤镜。type 可选：gaussian_blur（radius）、motion_blur（angle/distance）、radial_blur（amount/method=zoom|spin）、smart_blur、unsharp_mask（amount/radius/threshold）、sharpen、sharpen_edges、sharpen_more、add_noise（amount/distribution=uniform|gaussian/monochromatic）、median、dust_scratches、high_pass、maximum、minimum、offset（dx/dy）、twirl（angle）、pinch（amount）、spherize（amount）、wave、zigzag、lens_flare、clouds。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | string | 是 |  |  |
| `radius` | number |  | `5` |  |
| `angle` | number |  | `0` |  |
| `distance` | number |  | `20` |  |
| `amount` | number |  | `100` |  |
| `threshold` | number |  | `0` |  |
| `distribution` | string |  | `gaussian` |  |
| `monochromatic` | boolean |  | `False` |  |
| `method` | string |  | `zoom` |  |
| `dx` | number |  | `0` |  |
| `dy` | number |  | `0` |  |
| `ridges` | number |  | `5` |  |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

### `ps_transform`

变换图层内容（不改变画布）。rotate 角度（正数逆时针），scale_x/scale_y 为倍率，dx/dy 平移像素，flip_h/flip_v 翻转，anchor 指定基准点（center/top-left/...）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `layer` | string |  | `active` |  |
| `rotate` | number |  | `0` |  |
| `scale_x` | number |  | `1` |  |
| `scale_y` | number |  | `1` |  |
| `dx` | number |  | `0` |  |
| `dy` | number |  | `0` |  |
| `flip_h` | boolean |  | `False` |  |
| `flip_v` | boolean |  | `False` |  |
| `anchor` | string |  | `center` |  |
| `document` | string |  |  |  |

### `ps_transform_fit_rect`

把图层内容缩放并平移到指定矩形区域（x/y/width/height），适合精确排版、替换占位图。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `x` | number | 是 |  |  |
| `y` | number | 是 |  |  |
| `width` | number | 是 |  |  |
| `height` | number | 是 |  |  |
| `layer` | string |  | `active` |  |
| `document` | string |  |  |  |

## 输出与脚本（8）

### `ps_export_layers`

把每个顶层图层批量导出为 PNG（适合生成游戏素材、表情包分镜、图标）。output_dir 为空时输出到配置的 output 目录；trim=True 自动裁掉透明边；scale 可整体缩放。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `output_dir` | string |  |  |  |
| `scale` | number |  | `1` |  |
| `trim` | boolean |  | `True` |  |
| `include_hidden` | boolean |  | `False` |  |
| `limit` | integer |  | `30` |  |
| `document` | string |  |  |  |

### `ps_history`

列出文档的历史记录（每一步的名称与当前所在位置），可用于精确回退。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `document` | string |  |  |  |

### `ps_list_actions`

列出 Photoshop 中已安装的动作组与动作，可用 ps_run_action 播放。

_无参数_

### `ps_preview`

导出当前画布的 PNG 预览图，并把图片直接返回给 Agent（多模态可直接查看）。max_size 为长边最大像素，不传时用 config.json 的 preview_max_size（默认 1400）。每次绘制/修图后可调用它检查效果。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `max_size` | integer |  |  |  |
| `document` | string |  |  |  |

### `ps_redo`

前进 N 步历史记录（默认 1 步）。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `steps` | integer |  | `1` |  |
| `document` | string |  |  |  |

### `ps_run_action`

播放指定动作组中的动作（set=动作组名，action=动作名）。适合复用录制的批处理流程。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `action` | string | 是 |  |  |
| `set` | string | 是 |  |  |

### `ps_run_jsx`

执行任意 ExtendScript（JSX）代码并返回其最后一个表达式的值（自动 JSON 序列化）。适合工具集未覆盖的高级操作。代码在 Photoshop 内运行，拥有完整权限，请谨慎使用。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `code` | string | 是 |  |  |

### `ps_undo`

回退 N 步历史记录（默认 1 步）。比模拟 Ctrl+Z 更可靠。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `steps` | integer |  | `1` |  |
| `document` | string |  |  |  |
