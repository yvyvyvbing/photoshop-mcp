/* ============================================================
 * Photoshop MCP - extra.jsx
 * 文档扩展 / 图层扩展 / 文字扩展 / 选区扩展
 * ============================================================ */
PS.domains = PS.domains || {};

/* ---------------- 文档扩展 ---------------- */
PS.domains.docx = {
    image_size: function (a) {
        var doc = PS.docByRef(a.document);
        var width = (a.width === null || a.width === undefined) ? null : PS.unit(PS.n(a.width, 0));
        var height = (a.height === null || a.height === undefined) ? null : PS.unit(PS.n(a.height, 0));
        var resolution = (a.resolution === null || a.resolution === undefined) ? null : PS.n(a.resolution, 72);
        if (!width && !height && !resolution) { throw new Error("width / height / resolution 至少提供一个"); }
        doc.resizeImage(width, height, resolution);
        return PS.docInfo(doc);
    },

    reveal_all: function (a) {
        var doc = PS.docByRef(a.document);
        doc.revealAll();
        return PS.docInfo(doc);
    },

    rasterize_all: function (a) {
        var doc = PS.docByRef(a.document);
        doc.rasterizeAllLayers();
        return { layers: doc.layers.length, rasterized: true };
    },

    merge_visible: function (a) {
        var doc = PS.docByRef(a.document);
        var before = doc.layers.length;
        doc.mergeVisibleLayers();
        return { before: before, after: doc.layers.length };
    },

    paste: function (a) {
        var doc = PS.docByRef(a.document);
        var before = doc.layers.length;
        doc.paste(PS.b(a.into_selection, true));
        return { layersBefore: before, layersAfter: doc.layers.length, active: String(doc.activeLayer.name) };
    },

    split_channels: function (a) {
        var doc = PS.docByRef(a.document);
        var docs = doc.splitChannels();
        var names = [];
        try { for (var i = 0; i < docs.length; i++) { names.push(String(docs[i].name)); } } catch (e) {}
        return { documents: names, count: names.length };
    },

    convert_profile: function (a) {
        var doc = PS.docByRef(a.document);
        var profile = String(a.profile || "sRGB IEC61966-2.1");
        var intent = Intent.PERCEPTUAL;
        var key = String(a.intent || "perceptual").toLowerCase();
        if (key === "relative" || key === "relative_colorimetric") { intent = Intent.RELATIVECOLORIMETRIC; }
        if (key === "saturation") { intent = Intent.SATURATION; }
        if (key === "absolute" || key === "absolute_colorimetric") { intent = Intent.ABSOLUTECOLORIMETRIC; }
        var ok = doc.convertProfile(profile, intent, PS.b(a.black_point, true), PS.b(a.dither, true));
        return { converted: !!ok, profile: doc.colorProfileName, mode: PS.docModeName(doc.mode) };
    },

    revert: function (a) {
        var doc = PS.docByRef(a.document);
        var name = String(doc.name);
        var desc = new ActionDescriptor();
        executeAction(charIDToTypeID("Rvrt"), desc, DialogModes.NO);
        return { reverted: name };
    },

    purge: function (a) {
        var key = String(a.target || "all").toLowerCase();
        var target = PurgeTarget.ALLCACHES;
        if (key === "undo") { target = PurgeTarget.UNDOCACHES; }
        if (key === "clipboard") { target = PurgeTarget.CLIPBOARD; }
        if (key === "histories" || key === "history") { target = PurgeTarget.HISTORIES; }
        app.purge(target);
        return { purged: key, freeMemory: app.freeMemory };
    },

    import_annotations: function (a) {
        var doc = PS.docByRef(a.document);
        var file = new File(String(a.path));
        if (!file.exists) { throw new Error("文件不存在: " + a.path); }
        doc.importAnnotations(file);
        return { imported: String(file.fsName), note: "仅 PDF 注释会被导入" };
    },

    auto_count: function (a) {
        var doc = PS.docByRef(a.document);
        var result = doc.autoCount();
        return { counted: true, result: result === undefined ? null : String(result) };
    },

    close_all: function (a) {
        var mode = String(a.mode || "discard").toLowerCase();
        var saved = [];
        while (app.documents.length > 0) {
            var doc = app.documents[0];
            saved.push(String(doc.name));
            if (mode === "save") { doc.close(SaveOptions.SAVECHANGES); }
            else if (mode === "prompt") { doc.close(SaveOptions.PROMPTTOSAVECHANGES); }
            else { doc.close(SaveOptions.DONOTSAVECHANGES); }
        }
        return { closed: saved.length, documents: saved };
    }
};

/* ---------------- 图层扩展 ---------------- */
PS.domains.layerx = {
    link: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var target = null;
        if (a.target) {
            target = PS.findLayer(a.target, doc);
        } else {
            for (var i = 0; i < doc.layers.length; i++) {
                if (doc.layers[i].id !== layer.id) { target = doc.layers[i]; break; }
            }
        }
        if (!target) { throw new Error("需要至少两个图层才能链接"); }
        if (target.id === layer.id) { throw new Error("不能把图层链接到自身"); }
        layer.link(target);
        var linked = [];
        try { for (var j = 0; j < layer.linkedLayers.length; j++) { linked.push(String(layer.linkedLayers[j].name)); } } catch (e) {}
        return { layer: String(layer.name), target: String(target.name), linked: linked };
    },

    unlink: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        layer.unlink();
        return { layer: String(layer.name), linked: [] };
    },

    align: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename !== "ArtLayer") { throw new Error("图层组不支持对齐"); }
        var b = PS.boundsInfo(layer.bounds);
        if (!b || b.width <= 0 || b.height <= 0) { throw new Error("图层内容为空"); }
        var target = String(a.target || "canvas").toLowerCase();
        var left = 0, top = 0, right = PS.px(doc.width), bottom = PS.px(doc.height);
        if (target === "selection" && PS.hasSelection(doc)) {
            var sb = PS.boundsInfo(doc.selection.bounds);
            left = sb.left; top = sb.top; right = sb.right; bottom = sb.bottom;
        }
        var mode = String(a.mode || "center").toLowerCase();
        var dx = 0, dy = 0;
        if (mode === "left") { dx = left - b.left; }
        else if (mode === "hcenter" || mode === "center_horizontal") { dx = (left + (right - left - b.width) / 2) - b.left; }
        else if (mode === "right") { dx = right - b.right; }
        else if (mode === "top") { dy = top - b.top; }
        else if (mode === "vcenter" || mode === "center_vertical") { dy = (top + (bottom - top - b.height) / 2) - b.top; }
        else if (mode === "bottom") { dy = bottom - b.bottom; }
        else if (mode === "center") {
            dx = (left + (right - left - b.width) / 2) - b.left;
            dy = (top + (bottom - top - b.height) / 2) - b.top;
        } else { throw new Error("未知对齐方式: " + mode); }
        layer.translate(PS.unit(dx), PS.unit(dy));
        return { layer: String(layer.name), mode: mode, target: target, moved: { dx: PS.r2(dx), dy: PS.r2(dy) } };
    },

    arrange: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var position = String(a.position || "front").toLowerCase();
        if (position === "front") { layer.move(doc, ElementPlacement.PLACEATBEGINNING); }
        else if (position === "back") { layer.move(doc, ElementPlacement.PLACEATEND); }
        else if (position === "forward" || position === "up") {
            var upIndex = layer.itemIndex;
            if (upIndex > 0) { layer.move(doc.layers[upIndex - 1], ElementPlacement.PLACEBEFORE); }
        } else if (position === "backward" || position === "down") {
            var downIndex = layer.itemIndex;
            if (downIndex < doc.layers.length - 1) { layer.move(doc.layers[downIndex + 1], ElementPlacement.PLACEAFTER); }
        } else { throw new Error("未知层级位置: " + position); }
        return { layer: String(layer.name), position: position, index: layer.itemIndex };
    },

    flip: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var vertical = String(a.direction || "horizontal").toLowerCase() === "vertical";
        try {
            // 用负缩放实现翻转：兼容当前 Photoshop 构建（Flp 事件不可用）
            layer.resize(vertical ? 100 : -100, vertical ? -100 : 100, AnchorPosition.MIDDLECENTER);
            return { layer: String(layer.name), direction: vertical ? "vertical" : "horizontal", method: "resize" };
        } catch (eResize) {
            var desc = new ActionDescriptor();
            var ref = new ActionReference();
            ref.putIdentifier(charIDToTypeID("Lyr "), Number(layer.id));
            desc.putReference(charIDToTypeID("null"), ref);
            desc.putEnumerated(charIDToTypeID("Axis"), charIDToTypeID("Ornt"), charIDToTypeID(vertical ? "Vrtc" : "Hrzn"));
            executeAction(charIDToTypeID("Flp "), desc, DialogModes.NO);
            return { layer: String(layer.name), direction: vertical ? "vertical" : "horizontal", method: "Flp" };
        }
    },

    rotate: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var angle = PS.n(a.angle, 90);
        layer.rotate(angle);
        return { layer: String(layer.name), angle: angle };
    },

    lock: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var value = PS.b(a.value, true);
        var mode = String(a.mode || "all").toLowerCase();
        if (mode === "all") { layer.allLocked = value; }
        else if (mode === "pixels" || mode === "transparency") { layer.pixelsLocked = value; }
        else if (mode === "position") { layer.positionLocked = value; }
        else if (mode === "transparent") { layer.transparentPixelsLocked = value; }
        else { throw new Error("未知锁定类型: " + mode); }
        return {
            layer: String(layer.name),
            mode: mode,
            value: value,
            locks: {
                all: !!layer.allLocked,
                pixels: !!layer.pixelsLocked,
                position: !!layer.positionLocked,
                transparent: !!layer.transparentPixelsLocked
            }
        };
    },

    fill_opacity: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        layer.fillOpacity = PS.n(a.value, 100);
        return { layer: String(layer.name), fillOpacity: layer.fillOpacity };
    }
};

/* ---------------- 文字扩展 ---------------- */
PS.textx = PS.textx || {};

PS.textx.warpStyle = function (name) {
    var key = String(name || "none").toLowerCase();
    var map = {};
    try {
        var keys = ["NONE", "ARC", "ARC_LOWER", "ARC_UPPER", "ARCH", "BULGE", "SHELL_LOWER", "SHELL_UPPER",
            "FLAG", "WAVE", "FISH", "RISE", "FISHEYE", "INFLATE", "SQUEEZE", "TWIST", "CYLINDER"];
        for (var i = 0; i < keys.length; i++) { map[keys[i].toLowerCase()] = WarpStyle[keys[i]]; }
    } catch (e) {}
    var value = map[key];
    if (value === undefined) { throw new Error("不支持的文字变形: " + name); }
    return value;
};

PS.domains.textx = {
    warp: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename !== "ArtLayer" || layer.kind !== LayerKind.TEXT) { throw new Error("目标不是文字图层"); }
        var ti = layer.textItem;
        ti.warpStyle = PS.textx.warpStyle(a.style || "none");
        try { ti.warpDirection = String(a.direction || "horizontal").toLowerCase() === "vertical" ? Direction.VERTICAL : Direction.HORIZONTAL; } catch (eDir) {}
        if (a.bend !== null && a.bend !== undefined) { ti.warpBend = PS.n(a.bend, 0); }
        if (a.horizontal_distortion !== null && a.horizontal_distortion !== undefined) { ti.warpHorizontalDistortion = PS.n(a.horizontal_distortion, 0); }
        if (a.vertical_distortion !== null && a.vertical_distortion !== undefined) { ti.warpVerticalDistortion = PS.n(a.vertical_distortion, 0); }
        return { layer: String(layer.name), style: String(a.style || "none"), bend: ti.warpBend };
    },

    to_shape: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename !== "ArtLayer" || layer.kind !== LayerKind.TEXT) { throw new Error("目标不是文字图层"); }
        var result = layer.textItem.convertToShape();
        return { converted: true, layer: String(layer.name), resultType: result ? String(result.typename) : null };
    },

    to_path: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename !== "ArtLayer" || layer.kind !== LayerKind.TEXT) { throw new Error("目标不是文字图层"); }
        layer.textItem.createPath();
        return { paths: doc.pathItems.length, name: doc.pathItems.length ? String(doc.pathItems[doc.pathItems.length - 1].name) : null };
    }
};

/* ---------------- 选区扩展 ---------------- */
PS.domains.selectx = {
    save: function (a) {
        var doc = PS.docByRef(a.document);
        if (!PS.hasSelection(doc)) { throw new Error("当前没有选区可保存"); }
        var channel = doc.channels.add();
        channel.name = String(a.channel || ("选区 " + doc.channels.length));
        doc.selection.store(channel);
        return { channel: String(channel.name), channels: doc.channels.length };
    },

    load: function (a) {
        var doc = PS.docByRef(a.document);
        if (!doc.channels.length) { throw new Error("文档中没有通道"); }
        var channel = null;
        var ref = a.channel;
        var text = (ref === null || ref === undefined) ? "" : String(ref);
        for (var i = 0; i < doc.channels.length; i++) {
            if (!text || String(doc.channels[i].name) === text || (String(i) === text)) { channel = doc.channels[i]; break; }
        }
        if (!channel) { throw new Error("找不到通道: " + text); }
        var op = String(a.operation || "replace").toLowerCase();
        var type = SelectionType.REPLACE;
        if (op === "add") { type = SelectionType.EXTEND; }
        if (op === "subtract") { type = SelectionType.DIMINISH; }
        if (op === "intersect") { type = SelectionType.INTERSECT; }
        doc.selection.load(channel, type);
        return { loaded: String(channel.name), bounds: PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null };
    },

    color_range: function (a) {
        var doc = PS.docByRef(a.document);
        var desc = new ActionDescriptor();
        var color = PS.color(a.color || "#ff0000");
        var rgb = new ActionDescriptor();
        rgb.putDouble(charIDToTypeID("Rd  "), color.rgb.red);
        rgb.putDouble(charIDToTypeID("Grn "), color.rgb.green);
        rgb.putDouble(charIDToTypeID("Bl  "), color.rgb.blue);
        desc.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), rgb);
        desc.putInteger(charIDToTypeID("Fzns"), PS.n(a.fuzziness, 40));
        var op = String(a.operation || "new").toLowerCase();
        var mds = op === "add" ? "Add " : (op === "subtract" ? "Sbt " : (op === "intersect" ? "Intr" : "New "));
        desc.putEnumerated(charIDToTypeID("Mds "), charIDToTypeID("Mds "), charIDToTypeID(mds));
        executeAction(charIDToTypeID("ClrR"), desc, DialogModes.NO);
        return { color: String(a.color || "#ff0000"), fuzziness: PS.n(a.fuzziness, 40), operation: op, selected: PS.hasSelection(doc) };
    }
};
