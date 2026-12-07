/* ============================================================
 * Photoshop MCP - bootstrap.jsx
 * 运行在 Photoshop ExtendScript 引擎中的公共运行时。
 * 注意：必须使用 ES3 语法（var / function / 经典 for），
 *      不能使用 let、const、箭头函数、模板字符串。
 * ============================================================ */
var PS = PS || {};
PS.VERSION = "1.0.0";
PS.notes = [];
PS.domains = PS.domains || {};

/* ---------- 基础类型 ---------- */
PS.n = function (v, d) {
    if (v === null || v === undefined || v === "") {
        return d;
    }
    var x = Number(v);
    return isNaN(x) ? d : x;
};

PS.b = function (v, d) {
    if (v === null || v === undefined) {
        return d;
    }
    if (typeof v === "string") {
        var s = v.toLowerCase();
        return !(s === "false" || s === "0" || s === "no" || s === "");
    }
    return !!v;
};

PS.r2 = function (v) {
    var n = Number(v);
    if (isNaN(n)) {
        return 0;
    }
    return Math.round(n * 100) / 100;
};

PS.note = function (msg) {
    PS.notes.push(String(msg));
};

PS.trim = function (s) {
    return String(s === null || s === undefined ? "" : s).replace(/^\s+|\s+$/g, "");
};

/* ---------- JSON 序列化（ExtendScript 无内置 JSON） ---------- */
PS.quote = function (value) {
    var s = String(value);
    var out = '"';
    for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        var code = s.charCodeAt(i);
        if (c === "\\") {
            out += "\\\\";
        } else if (c === '"') {
            out += '\\"';
        } else if (c === "\n") {
            out += "\\n";
        } else if (c === "\r") {
            out += "\\r";
        } else if (c === "\t") {
            out += "\\t";
        } else if (c === "\b") {
            out += "\\b";
        } else if (c === "\f") {
            out += "\\f";
        } else if (code < 32) {
            var hex = code.toString(16);
            while (hex.length < 4) {
                hex = "0" + hex;
            }
            out += "\\u" + hex;
        } else {
            out += c;
        }
    }
    return out + '"';
};

PS.json = function (value, stack, depth) {
    var t = typeof value;
    if (value === null || value === undefined) {
        return "null";
    }
    if (t === "number") {
        return isFinite(value) ? String(value) : "null";
    }
    if (t === "boolean") {
        return value ? "true" : "false";
    }
    if (t === "string") {
        return PS.quote(value);
    }
    if (t === "function") {
        return "null";
    }
    if (value instanceof Date) {
        return PS.quote(value.toString());
    }

    stack = stack || [];
    depth = depth || 0;
    if (depth > 12) {
        return PS.quote("<max-depth>");
    }
    for (var s = 0; s < stack.length; s++) {
        if (stack[s] === value) {
            return PS.quote("<circular>");
        }
    }
    stack.push(value);

    var output;
    if (value instanceof Array) {
        var items = [];
        for (var i = 0; i < value.length; i++) {
            items.push(PS.json(value[i], stack, depth + 1));
        }
        output = "[" + items.join(",") + "]";
    } else {
        var parts = [];
        try {
            for (var k in value) {
                if (!value.hasOwnProperty || !value.hasOwnProperty(k)) {
                    continue;
                }
                var item = value[k];
                if (typeof item === "function") {
                    continue;
                }
                parts.push(PS.quote(k) + ":" + PS.json(item, stack, depth + 1));
            }
            output = "{" + parts.join(",") + "}";
        } catch (e) {
            output = PS.quote(String(value));
        }
    }

    stack.pop();
    return output;
};

/* ---------- 颜色 ---------- */
PS.hex = function (value) {
    var s = PS.trim(value).replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
        s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    }
    if (!/^[0-9a-fA-F]{6}$/.test(s)) {
        throw new Error("颜色格式无效：" + value + "（应为 #RRGGBB 或 #RGB）");
    }
    return s.toUpperCase();
};

PS.color = function (value) {
    var c = new SolidColor();
    c.rgb.hexValue = PS.hex(value);
    return c;
};

PS.colorInfo = function (solid) {
    if (!solid || !solid.rgb) {
        return null;
    }
    return {
        hex: "#" + String(solid.rgb.hexValue).toUpperCase(),
        r: Math.round(solid.rgb.red),
        g: Math.round(solid.rgb.green),
        b: Math.round(solid.rgb.blue)
    };
};

PS.rgbDesc = function (value) {
    var c = PS.color(value);
    var d = new ActionDescriptor();
    d.putDouble(charIDToTypeID("Rd  "), c.rgb.red);
    d.putDouble(charIDToTypeID("Grn "), c.rgb.green);
    d.putDouble(charIDToTypeID("Bl  "), c.rgb.blue);
    return d;
};

/* ---------- 单位 ---------- */
PS.px = function (value) {
    if (value === null || value === undefined) {
        return 0;
    }
    if (typeof value === "number") {
        return value;
    }
    try {
        return value.as("px");
    } catch (e) {
        return Number(value) || 0;
    }
};

PS.unit = function (value) {
    return UnitValue(Number(value), "px");
};

PS.boundsInfo = function (b) {
    if (!b || b.length < 4) {
        return null;
    }
    var left = PS.px(b[0]);
    var top = PS.px(b[1]);
    var right = PS.px(b[2]);
    var bottom = PS.px(b[3]);
    return {
        left: PS.r2(left),
        top: PS.r2(top),
        right: PS.r2(right),
        bottom: PS.r2(bottom),
        width: PS.r2(right - left),
        height: PS.r2(bottom - top)
    };
};

/* ---------- 枚举名称 ---------- */
PS.enumNames = function (enumObject, keys) {
    var map = {};
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        try {
            var value = enumObject[key];
            if (value !== undefined && value !== null) {
                map[String(value)] = key.toLowerCase();
            }
        } catch (e) {
        }
    }
    return map;
};

PS.KIND_KEYS = [
    "BITMAP", "CMYK", "GRAYSCALE", "INDEXEDCOLOR", "LAB", "MULTICHANNEL", "RGB",
    "SMARTOBJECT", "LAYER3D", "GROUPLAYER", "TEXT", "VIDEO", "VECTOR", "BRIGHTNESSCONTRAST",
    "LEVELS", "CURVES", "COLORBALANCE", "HUESATURATION", "SELECTIVECOLOR", "CHANNELMIXER",
    "GRADIENTMAP", "INVERSION", "POSTERIZE", "THRESHOLD", "PATTERN", "SOLIDCOLOR",
    "GRADIENTFILL", "PHOTOFILTER", "BLACKANDWHITE", "VIBRANCE", "COLORLOOKUP",
    "EXPOSURE", "NORMAL", "DISSOLVE"
];

PS.BLEND_KEYS = [
    "NORMAL", "DISSOLVE", "DARKEN", "MULTIPLY", "COLORBURN", "LINEARBURN",
    "DARKERCOLOR", "LIGHTEN", "SCREEN", "COLORDODGE", "LINEARDODGE",
    "LIGHTERCOLOR", "OVERLAY", "SOFTLIGHT", "HARDLIGHT", "VIVIDLIGHT",
    "LINEARLIGHT", "PINLIGHT", "HARDMIX", "DIFFERENCE", "EXCLUSION",
    "SUBTRACT", "DIVIDE", "HUE", "SATURATION", "COLOR", "LUMINOSITY", "PASSTHROUGH"
];

PS.DOC_MODE_KEYS = ["BITMAP", "CMYK", "GRAYSCALE", "INDEXEDCOLOR", "LAB", "MULTICHANNEL", "RGB", "DUOTONE"];
PS.BITS_KEYS = ["ONE", "EIGHT", "SIXTEEN", "THIRTYTWO"];

PS._kindMap = null;
PS._blendMap = null;
PS._docModeMap = null;
PS._bitsMap = null;

PS.kindName = function (value) {
    if (!PS._kindMap) {
        PS._kindMap = PS.enumNames(LayerKind, PS.KIND_KEYS);
    }
    return PS._kindMap[String(value)] || ("kind_" + value);
};

PS.blendName = function (value) {
    if (!PS._blendMap) {
        PS._blendMap = PS.enumNames(BlendMode, PS.BLEND_KEYS);
    }
    return PS._blendMap[String(value)] || ("blend_" + value);
};

PS.docModeName = function (value) {
    if (!PS._docModeMap) {
        PS._docModeMap = PS.enumNames(DocumentMode, PS.DOC_MODE_KEYS);
    }
    return PS._docModeMap[String(value)] || ("mode_" + value);
};

PS.bitsName = function (value) {
    if (!PS._bitsMap) {
        PS._bitsMap = PS.enumNames(BitsPerChannelType, PS.BITS_KEYS);
    }
    return PS._bitsMap[String(value)] || String(value);
};

PS._blendByName = null;
PS.blend = function (name) {
    if (!PS._blendByName) {
        PS._blendByName = {};
        for (var i = 0; i < PS.BLEND_KEYS.length; i++) {
            var key = PS.BLEND_KEYS[i];
            try {
                PS._blendByName[key.toLowerCase()] = BlendMode[key];
            } catch (e) {
            }
        }
        try {
            PS._blendByName["linear_dodge"] = BlendMode.LINEARDODGE;
            PS._blendByName["color_dodge"] = BlendMode.COLORDODGE;
            PS._blendByName["color_burn"] = BlendMode.COLORBURN;
            PS._blendByName["soft_light"] = BlendMode.SOFTLIGHT;
            PS._blendByName["hard_light"] = BlendMode.HARDLIGHT;
            PS._blendByName["vivid_light"] = BlendMode.VIVIDLIGHT;
            PS._blendByName["linear_light"] = BlendMode.LINEARLIGHT;
            PS._blendByName["pin_light"] = BlendMode.PINLIGHT;
        } catch (e2) {
        }
    }
    var wanted = String(name === null || name === undefined ? "normal" : name)
        .toLowerCase()
        .replace(/[\s\-]+/g, "")
        .replace(/_/g, "");
    var found = PS._blendByName[wanted];
    return typeof found === "number" ? found : BlendMode.NORMAL;
};

PS._cbMap = null;
PS.colorBlend = function (name) {
    if (!PS._cbMap) {
        PS._cbMap = {};
        var pairs = [
            ["normal", "NORMAL"], ["dissolve", "DISSOLVE"], ["behind", "BEHIND"], ["clear", "CLEAR"],
            ["darken", "DARKEN"], ["multiply", "MULTIPLY"], ["colorburn", "COLORBURN"], ["linearburn", "LINEARBURN"],
            ["lighten", "LIGHTEN"], ["screen", "SCREEN"], ["colordodge", "COLORDODGE"], ["lineardodge", "LINEARDODGE"],
            ["overlay", "OVERLAY"], ["softlight", "SOFTLIGHT"], ["hardlight", "HARDLIGHT"], ["vividlight", "VIVIDLIGHT"],
            ["linearlight", "LINEARLIGHT"], ["pinlight", "PINLIGHT"], ["hardmix", "HARDMIX"],
            ["difference", "DIFFERENCE"], ["exclusion", "EXCLUSION"], ["hue", "HUE"],
            ["saturation", "SATURATION"], ["color", "COLOR"], ["luminosity", "LUMINOSITY"]
        ];
        for (var i = 0; i < pairs.length; i++) {
            try {
                PS._cbMap[pairs[i][0]] = ColorBlendMode[pairs[i][1]];
            } catch (e) {
            }
        }
    }
    var key = String(name === null || name === undefined ? "normal" : name)
        .toLowerCase()
        .replace(/[\s\-_]+/g, "");
    var value = PS._cbMap[key];
    return value === undefined ? ColorBlendMode.NORMAL : value;
};

PS.anchor = function (name) {    var key = String(name === null || name === undefined ? "center" : name).toLowerCase();
    if (key === "top-left" || key === "topleft") { return AnchorPosition.TOPLEFT; }
    if (key === "top" || key === "top-center") { return AnchorPosition.TOPCENTER; }
    if (key === "top-right" || key === "topright") { return AnchorPosition.TOPRIGHT; }
    if (key === "left" || key === "middle-left") { return AnchorPosition.MIDDLELEFT; }
    if (key === "right" || key === "middle-right") { return AnchorPosition.MIDDLERIGHT; }
    if (key === "bottom-left" || key === "bottomleft") { return AnchorPosition.BOTTOMLEFT; }
    if (key === "bottom" || key === "bottom-center") { return AnchorPosition.BOTTOMCENTER; }
    if (key === "bottom-right" || key === "bottomright") { return AnchorPosition.BOTTOMRIGHT; }
    return AnchorPosition.MIDDLECENTER;
};

/* ---------- 文档 ---------- */
PS.doc = function () {
    if (!app.documents || app.documents.length === 0) {
        throw new Error("当前没有打开的文档，请先调用 ps_doc_create 或 ps_doc_open");
    }
    return app.activeDocument;
};

PS.docByRef = function (ref) {
    var doc = PS._resolveDoc(ref);
    /* 很多 DOM 操作（新建图层、填充、清除）要求目标文档是“最前面的文档”，这里统一激活 */
    try {
        if (app.activeDocument !== doc) {
            app.activeDocument = doc;
        }
    } catch (eActivate) {
    }
    return doc;
};

PS._resolveDoc = function (ref) {
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return PS.doc();
    }
    var docs = app.documents;
    if (typeof ref === "number") {
        if (ref >= 0 && ref < docs.length) {
            return docs[ref];
        }
        throw new Error("文档索引超出范围：" + ref);
    }
    var wanted = String(ref);
    for (var i = 0; i < docs.length; i++) {
        if (docs[i].name === wanted) {
            return docs[i];
        }
    }
    for (var j = 0; j < docs.length; j++) {
        if (docs[j].name.toLowerCase().indexOf(wanted.toLowerCase()) >= 0) {
            return docs[j];
        }
    }
    throw new Error("找不到文档：" + wanted);
};

PS.docInfo = function (doc) {
    var fullPath = null;
    try {
        if (doc.fullName) {
            fullPath = String(doc.fullName.fsName);
        }
    } catch (ePath) {
        fullPath = null;
    }
    var info = {
        name: doc.name,
        path: fullPath,
        width: PS.r2(PS.px(doc.width)),
        height: PS.r2(PS.px(doc.height)),
        resolution: PS.r2(doc.resolution),
        mode: PS.docModeName(doc.mode),
        bits: PS.bitsName(doc.bitsPerChannel),
        colorProfile: doc.colorProfileName,
        layers: doc.layers.length,
        activeLayer: doc.activeLayer ? doc.activeLayer.name : null,
        saved: doc.saved
    };
    try {
        if (doc.path) {
            info.folder = String(doc.path.fsName);
        }
    } catch (eFolder) {
        info.folder = null;
    }
    return info;
};

/* ---------- 图层 ---------- */
PS.eachLayer = function (container, callback, depth) {
    var level = depth === undefined ? 0 : depth;
    var layers = container.layers;
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        callback(layer, container, level);
        if (layer.typename === "LayerSet") {
            PS.eachLayer(layer, callback, level + 1);
        }
    }
};

PS.collectLayers = function (doc) {
    var all = [];
    PS.eachLayer(doc, function (layer, parent, depth) {
        all.push({ layer: layer, parent: parent, depth: depth });
    });
    return all;
};

PS.findLayer = function (ref, doc) {
    doc = doc || PS.doc();
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return doc.activeLayer;
    }
    var entries = PS.collectLayers(doc);

    if (typeof ref === "number") {
        for (var i = 0; i < entries.length; i++) {
            if (entries[i].layer.id === ref) {
                return entries[i].layer;
            }
        }
        throw new Error("找不到 id=" + ref + " 的图层");
    }

    var wanted = String(ref);

    if (wanted.indexOf("/") >= 0) {
        var parts = wanted.split("/");
        var current = doc;
        for (var p = 0; p < parts.length; p++) {
            var segment = PS.trim(parts[p]);
            var found = null;
            var list = current.layers;
            for (var q = 0; q < list.length; q++) {
                if (list[q].name === segment) {
                    found = list[q];
                    break;
                }
            }
            if (!found) {
                throw new Error("找不到图层路径：" + wanted);
            }
            current = found;
        }
        return current;
    }

    var exact = [];
    var ignoreCase = [];
    var contains = [];
    for (var k = 0; k < entries.length; k++) {
        var layer = entries[k].layer;
        var name = layer.name;
        if (name === wanted) {
            exact.push(layer);
        } else if (name.toLowerCase() === wanted.toLowerCase()) {
            ignoreCase.push(layer);
        } else if (name.toLowerCase().indexOf(wanted.toLowerCase()) >= 0) {
            contains.push(layer);
        }
    }
    if (exact.length > 0) { return exact[0]; }
    if (ignoreCase.length > 0) { return ignoreCase[0]; }
    if (contains.length > 0) { return contains[0]; }
    throw new Error("找不到图层：" + wanted);
};

/* 判断是否为可像素编辑的普通图层（文字/智能对象/形状图层直接填充会弹模态框） */
PS.isPixelLayer = function (layer) {
    if (!layer || layer.typename !== "ArtLayer") {
        return false;
    }
    try {
        return layer.kind === LayerKind.NORMAL;
    } catch (e) {
        return false;
    }
};

/* 图层是否有像素内容（空图层上做滤镜/合并/裁边会弹模态框，必须先拦住） */
PS.hasContent = function (layer) {
    if (!layer || layer.typename !== "ArtLayer") {
        return false;
    }
    try {
        var b = layer.bounds;
        if (!b || b.length < 4) {
            return false;
        }
        return (PS.px(b[2]) - PS.px(b[0])) > 0 && (PS.px(b[3]) - PS.px(b[1])) > 0;
    } catch (e) {
        return false;
    }
};

PS.requirePixelContent = function (layer, action) {
    if (!PS.isPixelLayer(layer)) {
        throw new Error(
            "图层“" + layer.name + "”不是普通像素图层（可能是文字/智能对象/形状/调整图层），" +
            "请先 ps_layer_rasterize，或改用调整图层"
        );
    }
    if (!PS.hasContent(layer)) {
        throw new Error("图层“" + layer.name + "”是空的，无法" + (action || "执行该操作"));
    }
};

PS.layerInfo = function (layer, depth, doc) {    var info = {
        id: layer.id,
        name: layer.name,
        type: layer.typename,
        depth: depth === undefined ? 0 : depth,
        visible: layer.visible,
        opacity: PS.r2(layer.opacity),
        fillOpacity: PS.r2(layer.fillOpacity),
        blendMode: PS.blendName(layer.blendMode),
        bounds: PS.boundsInfo(layer.bounds)
    };

    if (layer.typename === "LayerSet") {
        info.isGroup = true;
        info.childCount = layer.layers.length;
        info.children = [];
        for (var i = 0; i < layer.layers.length; i++) {
            info.children.push(PS.layerInfo(layer.layers[i], (depth || 0) + 1, doc));
        }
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
        var ti = layer.textItem;
        var sizePt = 0;
        try {
            sizePt = ti.size.as("pt");
        } catch (eSize) {
            sizePt = Number(ti.size) || 0;
        }
        var leadingPt = null;
        try {
            leadingPt = ti.useAutoLeading ? null : ti.leading.as("pt");
        } catch (eLead) {
        }
        info.text = {
            contents: String(ti.contents),
            font: String(ti.font),
            sizePt: PS.r2(sizePt),
            sizePx: PS.r2(sizePt * (doc ? doc.resolution : 72) / 72),
            color: ti.color ? ("#" + ti.color.rgb.hexValue.toUpperCase()) : null,
            justification: String(ti.justification),
            tracking: ti.tracking,
            leadingPt: leadingPt === null ? null : PS.r2(leadingPt),
            autoLeading: ti.useAutoLeading,
            fauxBold: ti.fauxBold,
            fauxItalic: ti.fauxItalic,
            vertical: String(ti.direction) === String(Direction.VERTICAL)
        };
    }
    return info;
};

/* ---------- 选区 ---------- */
PS.hasSelection = function (doc) {
    try {
        var b = doc.selection.bounds;
        return b !== null && b !== undefined && b.length === 4;
    } catch (e) {
        return false;
    }
};

PS.ellipseRegion = function (cx, cy, rx, ry, segments) {
    var total = segments || 72;
    var points = [];
    for (var i = 0; i < total; i++) {
        var angle = (Math.PI * 2 * i) / total;
        points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
    }
    return points;
};

PS.rectRegion = function (x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
};

PS.polygonRegion = function (points) {
    var out = [];
    for (var i = 0; i < points.length; i++) {
        out.push([Number(points[i][0]), Number(points[i][1])]);
    }
    return out;
};

PS.selectRegion = function (doc, region, mode, feather) {
    var selectionType = mode === "extend" ? SelectionType.EXTEND : SelectionType.REPLACE;
    doc.selection.select(region, selectionType, 0, true);
    var f = PS.n(feather, 0);
    if (f > 0) {
        try {
            doc.selection.feather(f);
        } catch (e) {
            PS.note("羽化失败：" + e.message);
        }
    }
};

/* ---------- 尺寸/锚点 ---------- */
PS.fitSize = function (width, height, maxSize) {
    var w = Number(width);
    var h = Number(height);
    if (!maxSize || (w <= maxSize && h <= maxSize)) {
        return { width: Math.round(w), height: Math.round(h), scale: 1 };
    }
    var scale = maxSize / Math.max(w, h);
    return {
        width: Math.max(1, Math.round(w * scale)),
        height: Math.max(1, Math.round(h * scale)),
        scale: scale
    };
};

/* ---------- 保存选项 ---------- */
PS.extOf = function (path) {
    var s = String(path);
    var idx = s.lastIndexOf(".");
    return idx >= 0 ? s.substring(idx + 1).toLowerCase() : "";
};

PS.ensureFolder = function (file) {
    var folder = file.parent;
    if (folder && !folder.exists) {
        folder.create();
    }
};

PS.saveOptions = function (format, args) {
    var fmt = String(format || "").toLowerCase();
    args = args || {};
    if (fmt === "psd" || fmt === "psb") {
        var psd = new PhotoshopSaveOptions();
        psd.layers = true;
        psd.alphaChannels = true;
        psd.embedColorProfile = PS.b(args.embed_profile, true);
        psd.maximizeCompatibility = true;
        return psd;
    }
    if (fmt === "png") {
        var png = new PNGSaveOptions();
        png.compression = Math.round(PS.n(args.compression, 6));
        png.interlaced = false;
        return png;
    }
    if (fmt === "jpg" || fmt === "jpeg") {
        var jpg = new JPEGSaveOptions();
        jpg.quality = Math.round(PS.n(args.quality, 10));
        jpg.embedColorProfile = PS.b(args.embed_profile, true);
        jpg.formatOptions = FormatOptions.STANDARDBASELINE;
        return jpg;
    }
    if (fmt === "tif" || fmt === "tiff") {
        var tif = new TiffSaveOptions();
        tif.imageCompression = TIFFEncoding.TIFFLZW;
        tif.embedColorProfile = PS.b(args.embed_profile, true);
        return tif;
    }
    if (fmt === "bmp") {
        return new BMPSaveOptions();
    }
    if (fmt === "gif") {
        return new GIFSaveOptions();
    }
    throw new Error("不支持的保存格式：" + format + "（支持 psd/psb/png/jpg/tif/bmp/gif）");
};

/* ---------- 统一执行入口 ---------- */
PS.run = function (fn, args) {
    var oldRuler = null;
    var oldType = null;
    var oldDialogs = null;
    var prefsChanged = false;
    var dialogsChanged = false;
    try {
        oldRuler = app.preferences.rulerUnits;
        oldType = app.preferences.typeUnits;
        app.preferences.rulerUnits = Units.PIXELS;
        app.preferences.typeUnits = TypeUnits.POINTS;
        prefsChanged = true;
    } catch (ePrefs) {
    }
    /* 关键：禁止任何模态对话框，否则 COM 会被彻底阻塞，MCP 服务随之卡死 */
    try {
        oldDialogs = app.displayDialogs;
        app.displayDialogs = DialogModes.NO;
        dialogsChanged = true;
    } catch (eDialogs) {
    }

    var output;
    try {
        var data = fn(args || {});
        output = { ok: true, data: data === undefined ? null : data };
    } catch (error) {
        output = {
            ok: false,
            error: String(error && error.message ? error.message : error),
            name: String(error && error.name ? error.name : "Error"),
            line: error && error.line ? error.line : 0
        };
    } finally {
        try {
            if (prefsChanged) {
                app.preferences.rulerUnits = oldRuler;
                app.preferences.typeUnits = oldType;
            }
        } catch (eRestore) {
        }
        try {
            if (dialogsChanged) {
                app.displayDialogs = oldDialogs;
            }
        } catch (eRestoreDialogs) {
        }
    }

    if (PS.notes.length > 0) {
        output.notes = PS.notes;
    }
    return PS.json(output);
};
