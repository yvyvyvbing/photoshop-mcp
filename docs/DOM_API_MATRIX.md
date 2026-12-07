# Photoshop DOM API 覆盖矩阵

本文件由 `scripts/gen_dom_matrix.py` 从真机 `obj.reflect` 审计结果生成，对应 Photoshop 27.3.1。**每一个方法都可以通过 `ps_dom_call` 直接调用**；表格里的“专用工具”只是把高频操作包装成了稳定参数。

> 通用调用格式：`ps_dom_call(target="<target>", method="<方法名>", args=[...])`。属性读取用 `get="属性名"`，写入用 `set={"属性名": 值}`。复杂参数用类型包装（`$px`/`$pt`/`$unit`/`$enum`/`$color`/`$file`/`$arr`）。

## 覆盖总览

| 类 | 方法数 | 属性数 | ps_dom_call target | 专用工具 |
| --- | ---: | ---: | --- | --- |
| ArtLayer | 70 | 28 | `layer` | ps_layer_* / ps_layer_extra / ps_dom_call |
| Application | 44 | 29 | `app` | ps_status / ps_launch / ps_dom_call |
| Document | 26 | 42 | `document` | ps_doc_* / ps_doc_extra / ps_dom_call |
| Selection | 25 | 5 | `selection` | ps_select_* / ps_select_extra / ps_dom_call |
| LayerSet | 11 | 18 | `layer` | ps_layer_group / ps_layer_extra / ps_dom_call |
| PathItem | 8 | 6 | `path` | ps_path / ps_dom_call |
| LayerComp | 4 | 10 | `comp` | ps_layer_comp / ps_dom_call |
| Channel | 3 | 9 | `channel` | ps_channel / ps_dom_call |
| ColorSampler | 2 | 5 | `sampler` | ps_sampler / ps_dom_call |
| MeasurementLog | 2 | 3 | `measurement` | ps_dom_call |
| TextItem | 2 | 61 | `textitem` | ps_text_* / ps_text_extra / ps_dom_call |
| Guide | 1 | 5 | `guide` | ps_guide / ps_dom_call |
| DocumentInfo | 0 | 26 | `info` | ps_meta / ps_dom_call |
| HistoryState | 0 | 5 | `history` | ps_history / ps_undo / ps_dom_call |
| MeasurementScale | 0 | 7 | `—` | ps_dom_call |
| Notification | 0 | 0 | `—` | ps_dom_call |
| PathPoint | 0 | 7 | `—` | ps_dom_call |
| Preferences | 0 | 58 | `prefs` | ps_prefs / ps_dom_call |
| SubPathItem | 0 | 6 | `—` | ps_dom_call |
| XMPMetadata | 0 | 4 | `xmp` | ps_meta / ps_dom_call |

合计：**20 个类 / 198 个方法 / 334 个属性**。

## 逐类明细

### ArtLayer

- target：`layer`
- 专用入口：ps_layer_* / ps_layer_extra / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `applyStyle` | — |
| `applyStyleFile` | — |
| `saveStyleFile` | — |
| `clear` | — |
| `copy` | — |
| `cut` | — |
| `merge` | — |
| `rasterize` | — |
| `applyAverage` | — |
| `applyGaussianBlur` | — |
| `applyLensBlur` | — |
| `applyBlur` | — |
| `applyBlurMore` | — |
| `applyMotionBlur` | — |
| `applyRadialBlur` | — |
| `applySmartBlur` | — |
| `applyDiffuseGlow` | — |
| `applyDisplace` | — |
| `applyGlassEffect` | — |
| `applyOceanRipple` | — |
| `applyPinch` | — |
| `applyPolarCoordinates` | — |
| `applyRipple` | — |
| `applyShear` | — |
| `applySpherize` | — |
| `applyTwirl` | — |
| `applyWave` | — |
| `applyZigZag` | — |
| `applyAddNoise` | — |
| `applyDespeckle` | — |
| `applyDustAndScratches` | — |
| `applyMedianNoise` | — |
| `applyClouds` | — |
| `applyDifferenceClouds` | — |
| `applyLensFlare` | — |
| `applyTextureFill` | — |
| `applySharpen` | — |
| `applySharpenEdges` | — |
| `applySharpenMore` | — |
| `applyUnSharpMask` | — |
| `applyDeInterlace` | — |
| `applyNTSC` | — |
| `applyCustomFilter` | — |
| `applyHighPass` | — |
| `applyMaximum` | — |
| `applyMinimum` | — |
| `applyOffset` | — |
| `adjustLevels` | — |
| `autoLevels` | — |
| `autoContrast` | — |
| `adjustCurves` | — |
| `adjustBrightnessContrast` | — |
| `adjustColorBalance` | — |
| `desaturate` | — |
| `selectiveColor` | — |
| `mixChannels` | — |
| `invert` | — |
| `equalize` | — |
| `threshold` | — |
| `posterize` | — |
| `photoFilter` | — |
| `shadowHighlight` | — |
| `unlink` | — |
| `link` | — |
| `translate` | — |
| `rotate` | — |
| `resize` | — |
| `duplicate` | — |
| `move` | — |
| `remove` | — |

**属性**：`fillOpacity`、`layerMaskDensity`、`layerMaskFeather`、`vectorMaskDensity`、`vectorMaskFeather`、`filterMaskDensity`、`filterMaskFeather`、`grouped`、`isBackgroundLayer`、`pixelsLocked`、`positionLocked`、`transparentPixelsLocked`、`kind`、`textItem`、`typename`、`name`、`allLocked`、`blendMode`、`linkedLayers`、`opacity`、`visible`、`id`、`itemIndex`、`bounds`、`boundsNoEffects`、`xmpMetadata`、`parent`、`__proto__`

### Application

- target：`app`
- 专用入口：ps_status / ps_launch / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `toolSupportsBrushes` | — |
| `toolSupportsBrushPresets` | — |
| `saveToolBrushToFile` | — |
| `applyToolBrushFromFile` | — |
| `thumbnailStyleFile` | — |
| `thumbnailText` | — |
| `doProgress` | — |
| `doForcedProgress` | — |
| `changeProgressText` | — |
| `doProgressTask` | — |
| `doProgressSegmentTask` | — |
| `doProgressSubTask` | — |
| `updateProgress` | — |
| `togglePalettes` | — |
| `doAction` | — |
| `load` | — |
| `open` | — |
| `purge` | — |
| `makePhotoGallery` | — |
| `makePDFPresentation` | — |
| `makePhotomerge` | — |
| `makeContactSheet` | — |
| `makePicturePackage` | — |
| `batch` | — |
| `bringToFront` | — |
| `refresh` | — |
| `refreshFonts` | — |
| `putCustomOptions` | — |
| `getCustomOptions` | — |
| `eraseCustomOptions` | — |
| `featureEnabled` | — |
| `openDialog` | — |
| `runMenuItem` | — |
| `system` | — |
| `executeAction` | — |
| `executeActionGet` | — |
| `stringIDToTypeID` | — |
| `typeIDToStringID` | — |
| `charIDToTypeID` | — |
| `typeIDToCharID` | — |
| `beep` | — |
| `isQuicktimeAvailable` | — |
| `showColorPicker` | — |
| `compareWithNumbers` | — |

**属性**：`colorSettings`、`activeDocument`、`name`、`path`、`preferences`、`scriptingVersion`、`freeMemory`、`version`、`displayDialogs`、`foregroundColor`、`backgroundColor`、`playbackParameters`、`playbackDisplayDialogs`、`notifiersEnabled`、`windowsFileTypes`、`macintoshFileTypes`、`preferencesFolder`、`locale`、`documents`、`fonts`、`notifiers`、`scriptingBuildDate`、`recentFiles`、`build`、`systemInformation`、`measurementLog`、`currentTool`、`typename`、`__proto__`

### Document

- target：`document`
- 专用入口：ps_doc_* / ps_doc_extra / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `close` | — |
| `convertProfile` | — |
| `changeMode` | — |
| `crop` | — |
| `exportDocument` | — |
| `flipCanvas` | — |
| `importAnnotations` | — |
| `flatten` | — |
| `mergeVisibleLayers` | — |
| `paste` | — |
| `print` | — |
| `printOneCopy` | — |
| `revealAll` | — |
| `rasterizeAllLayers` | — |
| `recordMeasurements` | — |
| `rotateCanvas` | — |
| `resizeCanvas` | — |
| `resizeImage` | — |
| `splitChannels` | — |
| `save` | — |
| `saveAs` | — |
| `suspendHistory` | — |
| `trap` | — |
| `trim` | — |
| `duplicate` | — |
| `autoCount` | — |

**属性**：`backgroundLayer`、`bitsPerChannel`、`colorProfileType`、`colorProfileName`、`mode`、`componentChannels`、`activeHistoryState`、`activeHistoryBrushSource`、`activeLayer`、`activeChannels`、`info`、`printSettings`、`fullName`、`height`、`managed`、`saved`、`name`、`path`、`quickMaskMode`、`resolution`、`selection`、`width`、`histogram`、`pixelAspectRatio`、`xmpMetadata`、`measurementScale`、`id`、`layers`、`layerSets`、`artLayers`、`channels`、`guides`、`historyStates`、`layerComps`、`pathItems`、`countItems`、`colorSamplers`、`cloudDocument`、`cloudWorkAreaDirectory`、`typename`、`parent`、`__proto__`

### Selection

- target：`selection`
- 专用入口：ps_select_* / ps_select_extra / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `clear` | — |
| `copy` | — |
| `cut` | — |
| `selectBorder` | — |
| `contract` | — |
| `fill` | — |
| `stroke` | — |
| `selectAll` | — |
| `deselect` | — |
| `select` | — |
| `expand` | — |
| `feather` | — |
| `grow` | — |
| `invert` | — |
| `similar` | — |
| `smooth` | — |
| `store` | — |
| `load` | — |
| `translate` | — |
| `translateBoundary` | — |
| `rotate` | — |
| `rotateBoundary` | — |
| `resize` | — |
| `resizeBoundary` | — |
| `makeWorkPath` | — |

**属性**：`bounds`、`solid`、`typename`、`parent`、`__proto__`

### LayerSet

- target：`layer`
- 专用入口：ps_layer_group / ps_layer_extra / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `merge` | — |
| `applyStyleFile` | — |
| `saveStyleFile` | — |
| `unlink` | — |
| `link` | — |
| `translate` | — |
| `rotate` | — |
| `resize` | — |
| `duplicate` | — |
| `move` | — |
| `remove` | — |

**属性**：`enabledChannels`、`layers`、`layerSets`、`artLayers`、`typename`、`name`、`allLocked`、`blendMode`、`linkedLayers`、`opacity`、`visible`、`id`、`itemIndex`、`bounds`、`boundsNoEffects`、`xmpMetadata`、`parent`、`__proto__`

### PathItem

- target：`path`
- 专用入口：ps_path / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `duplicate` | — |
| `makeSelection` | — |
| `fillPath` | — |
| `strokePath` | — |
| `makeClippingPath` | — |
| `select` | — |
| `deselect` | — |
| `remove` | — |

**属性**：`name`、`subPathItems`、`kind`、`typename`、`parent`、`__proto__`

### LayerComp

- target：`comp`
- 专用入口：ps_layer_comp / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `apply` | — |
| `recapture` | — |
| `resetFromComp` | — |
| `remove` | — |

**属性**：`name`、`comment`、`appearance`、`position`、`visibility`、`selected`、`childLayerCompState`、`typename`、`parent`、`__proto__`

### Channel

- target：`channel`
- 专用入口：ps_channel / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `merge` | — |
| `duplicate` | — |
| `remove` | — |

**属性**：`histogram`、`name`、`kind`、`opacity`、`visible`、`color`、`typename`、`parent`、`__proto__`

### ColorSampler

- target：`sampler`
- 专用入口：ps_sampler / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `move` | — |
| `remove` | — |

**属性**：`position`、`color`、`typename`、`parent`、`__proto__`

### MeasurementLog

- target：`measurement`
- 专用入口：ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `exportMeasurements` | — |
| `deleteMeasurements` | — |

**属性**：`typename`、`parent`、`__proto__`

### TextItem

- target：`textitem`
- 专用入口：ps_text_* / ps_text_extra / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `createPath` | — |
| `convertToShape` | — |

**属性**：`antiAliasMethod`、`autoKerning`、`color`、`useAutoLeading`、`tracking`、`verticalScale`、`horizontalScale`、`baselineShift`、`contents`、`font`、`leading`、`ligatures`、`alternateLigatures`、`oldStyle`、`position`、`direction`、`size`、`fauxBold`、`fauxItalic`、`capitalization`、`strikeThru`、`underline`、`language`、`noBreak`、`kind`、`justification`、`leftIndent`、`firstLineIndent`、`rightIndent`、`spaceBefore`、`spaceAfter`、`hangingPuntuation`、`hangingPunctuation`、`textComposer`、`hyphenation`、`minimumGlyphScaling`、`desiredGlyphScaling`、`maximumGlyphScaling`、`minimumLetterScaling`、`desiredLetterScaling`、`maximumLetterScaling`、`minimumWordScaling`、`desiredWordScaling`、`maximumWordScaling`、`autoLeadingAmount`、`hyphenateWordsLongerThan`、`hyphenateAfterFirst`、`hyphenateBeforeLast`、`hyphenLimit`、`hyphenationZone`、`hyphenateCapitalWords`、`width`、`height`、`warpStyle`、`warpDirection`、`warpBend`、`warpHorizontalDistortion`、`warpVerticalDistortion`、`typename`、`parent`、`__proto__`

### Guide

- target：`guide`
- 专用入口：ps_guide / ps_dom_call

**方法**

| 方法 | 参数 |
| --- | --- |
| `remove` | — |

**属性**：`direction`、`coordinate`、`typename`、`parent`、`__proto__`

### DocumentInfo

- target：`info`
- 专用入口：ps_meta / ps_dom_call

**属性**：`title`、`author`、`authorPosition`、`caption`、`captionWriter`、`jobName`、`copyrighted`、`copyrightNotice`、`ownerUrl`、`keywords`、`category`、`supplementalCategories`、`creationDate`、`city`、`provinceState`、`country`、`credit`、`source`、`headline`、`instructions`、`transmissionReference`、`urgency`、`exif`、`typename`、`parent`、`__proto__`

### HistoryState

- target：`history`
- 专用入口：ps_history / ps_undo / ps_dom_call

**属性**：`name`、`snapshot`、`typename`、`parent`、`__proto__`

### MeasurementScale

- target：`—`
- 专用入口：ps_dom_call

**属性**：`name`、`pixelLength`、`logicalLength`、`logicalUnits`、`typename`、`parent`、`__proto__`

### Notification

- target：`—`
- 专用入口：ps_dom_call

### PathPoint

- target：`—`
- 专用入口：ps_dom_call

**属性**：`anchor`、`leftDirection`、`rightDirection`、`kind`、`typename`、`parent`、`__proto__`

### Preferences

- target：`prefs`
- 专用入口：ps_prefs / ps_dom_call

**属性**：`colorPicker`、`interpolation`、`exportClipboard`、`showToolTips`、`keyboardZoomResizesWindows`、`autoUpdateOpenDocuments`、`showAsianTextOptions`、`beepWhenDone`、`dynamicColorSliders`、`savePaletteLocations`、`showEnglishFontNames`、`useShiftKeyForToolSwitch`、`textFontSize`、`numberOfHistoryStates`、`createFirstSnapshot`、`nonLinearHistory`、`smartQuotes`、`imagePreviews`、`iconPreview`、`fullSizePreview`、`macOSThumbnail`、`windowsThumbnail`、`appendExtension`、`useLowerCaseExtension`、`askBeforeSavingLayeredTIFF`、`maximizeCompatibility`、`recentFileListLength`、`colorChannelsInColor`、`useDiffusionDither`、`pixelDoubling`、`paintingCursors`、`otherCursors`、`gridSize`、`useVideoAlpha`、`gamutWarningOpacity`、`rulerUnits`、`typeUnits`、`columnWidth`、`columnGutter`、`pointSize`、`guideStyle`、`gridStyle`、`gridSubDivisions`、`showSliceNumber`、`useAdditionalPluginFolder`、`additionalPluginFolder`、`imageCacheLevels`、`imageCacheForHistograms`、`maxRAMuse`、`useHistoryLog`、`saveLogItems`、`editLogItems`、`saveLogItemsFile`、`fontPreviewSize`、`cloudWorkAreaDirectory`、`typename`、`parent`、`__proto__`

### SubPathItem

- target：`—`
- 专用入口：ps_dom_call

**属性**：`closed`、`operation`、`pathPoints`、`typename`、`parent`、`__proto__`

### XMPMetadata

- target：`xmp`
- 专用入口：ps_meta / ps_dom_call

**属性**：`rawData`、`typename`、`parent`、`__proto__`

