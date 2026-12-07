/* ============================================================
 * Photoshop MCP - common.jsx
 * 所有域共享的导出/文本工具函数。
 * ============================================================ */

/* 复制一份文档用于导出，保持原文档不被修改。
 * opts: { max_size, flatten, format, quality, compression, embed_profile, name }
 */
PS.exportCopy = function (doc, path, format, opts) {
    opts = opts || {};
    var fmt = String(format || PS.extOf(path) || "png").toLowerCase();
    var dup = doc.duplicate("__psmcp_export__", false);

    try {
        try {
            dup.mergeVisibleLayers();
        } catch (eMerge) {
            PS.note("合并可见图层跳过：" + eMerge.message);
        }

        if (PS.b(opts.flatten, fmt === "jpg" || fmt === "jpeg")) {
            try {
                dup.flatten();
            } catch (eFlat) {
                PS.note("拼合图层跳过：" + eFlat.message);
            }
        }

        var maxSize = PS.n(opts.max_size, 0);
        if (maxSize > 0) {
            var w = PS.px(dup.width);
            var h = PS.px(dup.height);
            if (w > maxSize || h > maxSize) {
                var fit = PS.fitSize(w, h, maxSize);
                dup.resizeImage(PS.unit(fit.width), PS.unit(fit.height), null, ResampleMethod.BICUBIC);
            }
        }

        var file = new File(path);
        PS.ensureFolder(file);
        var options = PS.saveOptions(fmt, opts);
        dup.saveAs(file, options, true, Extension.LOWERCASE);

        var result = {
            path: String(file.fsName),
            format: fmt,
            width: PS.r2(PS.px(dup.width)),
            height: PS.r2(PS.px(dup.height)),
            sizeBytes: file.exists ? file.length : 0
        };
        dup.close(SaveOptions.DONOTSAVECHANGES);
        return result;
    } catch (error) {
        try {
            dup.close(SaveOptions.DONOTSAVECHANGES);
        } catch (eClose) {
        }
        throw error;
    }
};

/* 文本字号换算：Photoshop 文本使用 pt，输入常用 px。 */
PS.textSizeToPt = function (size, unit, doc) {
    var value = PS.n(size, 24);
    var u = String(unit || "px").toLowerCase();
    if (u === "pt" || u === "point" || u === "points") {
        return value;
    }
    var dpi = doc ? PS.n(doc.resolution, 72) : 72;
    return value * 72 / dpi;
};

/* 文件名安全化 */
PS.safeFileName = function (name, fallback) {
    var s = PS.trim(name);
    if (!s) {
        s = fallback || "untitled";
    }
    s = s.replace(/[\\\/:*?"<>|]/g, "_");
    s = s.replace(/\s+/g, " ");
    if (s.length > 80) {
        s = s.substring(0, 80);
    }
    return s;
};

/* 当前时间戳，用于文件名 */
PS.stamp = function () {
    var d = new Date();
    function pad(n) {
        return (n < 10 ? "0" : "") + n;
    }
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "_" +
        pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
};

/* 选区存在性检查并给出人话错误 */
PS.requireSelection = function (doc) {
    if (!PS.hasSelection(doc)) {
        throw new Error("当前没有选区，请先用 ps_select 建立选区");
    }
};

/* 混合模式名 -> ActionManager 四字符 ID（用于 setd / 效果描述符） */
PS.blendId = function (name) {
    var key = String(name || "normal").toLowerCase();
    var map = {
        "normal": "Nrml", "dissolve": "Dslv", "darken": "Drkn", "multiply": "Mltp",
        "colorburn": "CBrn", "linearburn": "LBnr", "darkercolor": "DKCl",
        "lighten": "Lghn", "screen": "Scrn", "colordodge": "CDdg", "lineardodge": "LDdg",
        "lightercolor": "LGCl", "overlay": "Ovrl", "softlight": "SftL", "hardlight": "HrdL",
        "vividlight": "Vvlt", "linearlight": "LnLt", "pinlight": "PnLt", "hardmix": "HrdM",
        "difference": "Dfrn", "exclusion": "Xclu", "subtract": "Sbtr", "divide": "Dvd ",
        "hue": "H   ", "saturation": "Strt", "color": "Clr ", "luminosity": "Lmns",
        "passthrough": "pass"
    };
    return map[key] || "Nrml";
};


/* 用“临时图层 + 扩边/缩边”实现描边，避开 Selection.stroke 在 2026 版的枚举兼容问题。
 * location: outside / inside / center
 * 执行后会把选区恢复成原选区，并把描边合并到目标图层。
 */
PS.applyStroke = function (doc, width, location, colorHex, opacity, blendName) {
    PS.requireSelection(doc);
    var w = Math.max(1, PS.n(width, 4));
    var loc = String(location || "outside").toLowerCase();
    if (loc === "centre") {
        loc = "center";
    }
    if (loc !== "inside" && loc !== "center") {
        loc = "outside";
    }
    var locationEnum = StrokeLocation.OUTSIDE;
    if (loc === "inside") { locationEnum = StrokeLocation.INSIDE; }
    if (loc === "center") { locationEnum = StrokeLocation.CENTER; }

    // 直接用 Selection.stroke（DOM），不走 expand/fill —— 避免依赖 ActionManager
    doc.selection.stroke(PS.color(colorHex), w, locationEnum, PS.colorBlend(blendName), PS.n(opacity, 100), false);
    return { width: w, location: loc, painted: true };
};

/* 取图层，支持 "active" */
PS.layerOrActive = function (ref, doc) {
    doc = doc || PS.doc();
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return doc.activeLayer;
    }
    return PS.findLayer(ref, doc);
};

/* 浅层图层信息（所有域都要用，放在 common 里，避免依赖 layer.jsx） */
PS.layerInfoShallow = function (layer, depth) {
    var info = {
        id: layer.id,
        name: layer.name,
        type: layer.typename,
        depth: depth || 0,
        visible: layer.visible,
        opacity: PS.r2(layer.opacity),
        fillOpacity: PS.r2(layer.fillOpacity),
        blendMode: PS.blendName(layer.blendMode),
        bounds: PS.boundsInfo(layer.bounds)
    };
    if (layer.typename === "LayerSet") {
        info.isGroup = true;
        info.childCount = layer.layers.length;
        return info;
    }
    info.isGroup = false;
    info.kind = PS.kindName(layer.kind);
    info.isBackground = layer.isBackgroundLayer;
    info.locked = layer.allLocked;
    try {
        info.clipped = layer.grouped;
    } catch (e) {
        info.clipped = false;
    }
    if (layer.kind === LayerKind.TEXT && layer.textItem) {
        info.textPreview = String(layer.textItem.contents).substring(0, 200);
    }
    return info;
};
