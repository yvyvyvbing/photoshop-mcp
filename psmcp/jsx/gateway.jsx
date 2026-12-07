/* ============================================================
 * Photoshop MCP - gateway.jsx
 * 通用网关：任意 DOM 方法/属性调用 + 任意 ActionManager 事件
 * ============================================================ */
PS.domains = PS.domains || {};
PS.gw = PS.gw || {};

/* ---------------- 枚举白名单 ---------------- */
PS.gw.enums = function () {
    var t = {};
    t.AnchorPosition = (typeof AnchorPosition !== "undefined") ? AnchorPosition : null;
    t.Direction = (typeof Direction !== "undefined") ? Direction : null;
    t.ElementPlacement = (typeof ElementPlacement !== "undefined") ? ElementPlacement : null;
    t.BlendMode = (typeof BlendMode !== "undefined") ? BlendMode : null;
    t.LayerKind = (typeof LayerKind !== "undefined") ? LayerKind : null;
    t.SelectionType = (typeof SelectionType !== "undefined") ? SelectionType : null;
    t.SaveOptions = (typeof SaveOptions !== "undefined") ? SaveOptions : null;
    t.FormatOptions = (typeof FormatOptions !== "undefined") ? FormatOptions : null;
    t.PurgeTarget = (typeof PurgeTarget !== "undefined") ? PurgeTarget : null;
    t.DialogModes = (typeof DialogModes !== "undefined") ? DialogModes : null;
    t.TrimType = (typeof TrimType !== "undefined") ? TrimType : null;
    t.NewDocumentMode = (typeof NewDocumentMode !== "undefined") ? NewDocumentMode : null;
    t.DocumentFill = (typeof DocumentFill !== "undefined") ? DocumentFill : null;
    t.BitsPerChannelType = (typeof BitsPerChannelType !== "undefined") ? BitsPerChannelType : null;
    t.ChannelType = (typeof ChannelType !== "undefined") ? ChannelType : null;
    t.ColorBlendMode = (typeof ColorBlendMode !== "undefined") ? ColorBlendMode : null;
    t.Intent = (typeof Intent !== "undefined") ? Intent : null;
    t.OpenDocumentType = (typeof OpenDocumentType !== "undefined") ? OpenDocumentType : null;
    t.RulerUnits = (typeof RulerUnits !== "undefined") ? RulerUnits : null;
    t.TypeUnits = (typeof TypeUnits !== "undefined") ? TypeUnits : null;
    t.Units = (typeof Units !== "undefined") ? Units : null;
    t.GridSize = (typeof GridSize !== "undefined") ? GridSize : null;
    t.SaveDocumentType = (typeof SaveDocumentType !== "undefined") ? SaveDocumentType : null;
    return t;
};

PS.gw.enumValue = function (path) {
    var parts = String(path || "").split(".");
    if (parts.length !== 2) {
        throw new Error("枚举写法应为 \"类型.成员\"，例如 \"AnchorPosition.TOPLEFT\"");
    }
    var table = PS.gw.enums();
    var group = table[parts[0]];
    if (!group) {
        throw new Error("不支持的枚举类型: " + parts[0] + "（可用: " + (function () {
            var names = [];
            for (var k in table) { if (table[k]) { names.push(k); } }
            return names.join(", ");
        })() + "）");
    }
    var value = group[parts[1]];
    if (value === undefined) {
        throw new Error("枚举成员不存在: " + path);
    }
    return value;
};

/* ---------------- 参数转换 ---------------- */
PS.gw.arg = function (v) {
    if (v === null || v === undefined || typeof v !== "object") { return v; }
    if (v.$px !== undefined) { return UnitValue(Number(v.$px), "px"); }
    if (v.$pt !== undefined) { return UnitValue(Number(v.$pt), "pt"); }
    if (v.$unit !== undefined) { return UnitValue(Number(v.$unit), String(v.unit || "px")); }
    if (v.$enum !== undefined) { return PS.gw.enumValue(v.$enum); }
    if (v.$color !== undefined) { return PS.color(v.$color); }
    if (v.$file !== undefined) { return new File(String(v.$file)); }
    if (v.$arr !== undefined) {
        var arr = [];
        for (var i = 0; i < v.$arr.length; i++) { arr.push(PS.gw.arg(v.$arr[i])); }
        return arr;
    }
    if (v.$obj !== undefined) { return v.$obj; }
    return v;
};

/* ---------------- 目标对象解析 ---------------- */
PS.gw.find = function (collection, ref, kind) {
    if (!collection) { return null; }
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return collection.length ? collection[0] : null;
    }
    var text = String(ref);
    if (/^\d+$/.test(text)) {
        var idx = parseInt(text, 10);
        if (idx >= 0 && idx < collection.length) { return collection[idx]; }
    }
    for (var i = 0; i < collection.length; i++) {
        try {
            if (String(collection[i].name) === text) { return collection[i]; }
        } catch (e) {}
    }
    throw new Error("找不到" + (kind || "对象") + ": " + text);
};

PS.gw.resolve = function (target, ref, doc) {
    target = String(target || "app").toLowerCase();
    if (target === "app" || target === "application") { return app; }
    if (target === "prefs" || target === "preferences") { return app.preferences; }
    if (!doc) { throw new Error("该操作需要打开的文档"); }
    if (target === "document" || target === "doc") { return doc; }
    if (target === "layer" || target === "activelayer") { return PS.layerOrActive(ref, doc); }
    if (target === "selection") { return doc.selection; }
    if (target === "channel") {
        if (!ref || ref === "active") { return doc.channels[0]; }
        return PS.gw.find(doc.channels, ref, "通道");
    }
    if (target === "path") {
        if (!ref || ref === "active") { return doc.pathItems.length ? doc.pathItems[0] : null; }
        return PS.gw.find(doc.pathItems, ref, "路径");
    }
    if (target === "comp" || target === "layercomp") { return PS.gw.find(doc.layerComps, ref, "图层复合"); }
    if (target === "guide") { return PS.gw.find(doc.guides, ref, "参考线"); }
    if (target === "sampler" || target === "colorsampler") { return PS.gw.find(doc.colorSamplers, ref, "颜色采样器"); }
    if (target === "history" || target === "historystate") { return PS.gw.find(doc.historyStates, ref, "历史记录"); }
    if (target === "info") { return doc.info; }
    if (target === "xmp") { return doc.xmpMetadata; }
    if (target === "measurement" || target === "measurementscale") { return doc.measurementScale; }
    if (target === "textitem") {
        var layer = PS.layerOrActive(ref, doc);
        if (layer.typename !== "ArtLayer" || layer.kind !== LayerKind.TEXT) {
            throw new Error("目标不是文字图层");
        }
        return layer.textItem;
    }
    throw new Error("未知的 target: " + target + "（可用: app/prefs/document/layer/selection/channel/path/comp/guide/sampler/history/info/xmp/measurement/textitem）");
};

/* ---------------- 结果序列化 ---------------- */
PS.gw.brief = function (v) {
    if (v === null || v === undefined) { return null; }
    var t = typeof v;
    if (t === "number" || t === "string" || t === "boolean") { return v; }
    if (v instanceof Array) {
        var arr = [];
        for (var i = 0; i < v.length; i++) { arr.push(PS.gw.brief(v[i])); }
        return arr;
    }
    if (v.typename) {
        var out = { typename: String(v.typename) };
        try { if (v.name !== undefined) { out.name = String(v.name); } } catch (e) {}
        try { if (v.id !== undefined) { out.id = v.id; } } catch (eId) {}
        try { if (v.kind !== undefined) { out.kind = String(v.kind); } } catch (eKind) {}
        return out;
    }
    return String(v);
};

PS.gw.invoke = function (obj, method, args) {
    switch (args.length) {
        case 0: return obj[method]();
        case 1: return obj[method](args[0]);
        case 2: return obj[method](args[0], args[1]);
        case 3: return obj[method](args[0], args[1], args[2]);
        case 4: return obj[method](args[0], args[1], args[2], args[3]);
        case 5: return obj[method](args[0], args[1], args[2], args[3], args[4]);
        default: throw new Error("最多支持 5 个位置参数，更多参数请用 ps_run_jsx");
    }
};

/* ---------------- ActionManager 构建 ---------------- */
PS.gw.id = function (s) {
    var text = String(s);
    return text.length === 4 ? charIDToTypeID(text) : stringIDToTypeID(text);
};

PS.gw.unitId = function (u) {
    var key = String(u || "px").toLowerCase();
    if (key === "px" || key === "pixel" || key === "pixels") { return charIDToTypeID("#Pxl"); }
    if (key === "pt" || key === "point" || key === "points") { return charIDToTypeID("#Pnt"); }
    if (key === "in" || key === "inch") { return charIDToTypeID("#Inch"); }
    if (key === "cm") { return charIDToTypeID("#Cnnc"); }
    if (key === "mm") { return charIDToTypeID("#Mmtc"); }
    if (key === "pica") { return charIDToTypeID("#Pica"); }
    if (key === "%" || key === "percent") { return charIDToTypeID("#Prc"); }
    if (key === "degrees" || key === "degree") { return charIDToTypeID("#Ang"); }
    if (key === "density") { return charIDToTypeID("#Rsl"); }
    return charIDToTypeID("#Pxl");
};

PS.gw.buildRef = function (v) {
    var ref = new ActionReference();
    var cls = PS.gw.id(v.r || v["class"] || "document");
    if (v.property) {
        ref.putProperty(PS.gw.id(v.property), cls);
        return ref;
    }
    if (v.new) {
        ref.putClass(cls);
        return ref;
    }
    if (v.name !== undefined) {
        ref.putName(cls, String(v.name));
    } else if (v.id !== undefined) {
        ref.putIdentifier(cls, Number(v.id));
    } else if (v.index !== undefined) {
        ref.putIndex(cls, Number(v.index));
    } else {
        ref.putIndex(cls, 0);
    }
    return ref;
};

PS.gw.put = function (container, key, v) {
    var id = PS.gw.id(key);
    var t = (v && typeof v === "object" && v["@t"]) ? v["@t"] : null;
    switch (t) {
        case "desc": container.putObject(id, PS.gw.id(v.c || "null"), PS.gw.buildDesc(v.items || {})); break;
        case "list": container.putList(id, PS.gw.buildList(v.items || [])); break;
        case "ref": container.putReference(id, PS.gw.buildRef(v)); break;
        case "enum": container.putEnumerated(id, PS.gw.id(v.t || v.type), PS.gw.id(v.v || v.value)); break;
        case "unit": container.putUnitDouble(id, PS.gw.unitId(v.u || v.unit), Number(v.v)); break;
        case "str": container.putString(id, String(v.v)); break;
        case "int": container.putInteger(id, parseInt(v.v, 10)); break;
        case "dbl": container.putDouble(id, Number(v.v)); break;
        case "bool": container.putBoolean(id, !!v.v); break;
        case "file": container.putPath(id, new File(String(v.v))); break;
        default:
            if (typeof v === "boolean") { container.putBoolean(id, v); }
            else if (typeof v === "number") {
                if (Math.floor(v) === v) { container.putInteger(id, v); } else { container.putDouble(id, v); }
            } else if (v === null || v === undefined) {
                container.putString(id, "");
            } else {
                container.putString(id, String(v));
            }
    }
};

PS.gw.buildDesc = function (items) {
    var d = new ActionDescriptor();
    for (var k in items) {
        if (items.hasOwnProperty(k)) { PS.gw.put(d, k, items[k]); }
    }
    return d;
};

PS.gw.buildList = function (items) {
    var list = new ActionList();
    for (var i = 0; i < items.length; i++) {
        var v = items[i];
        var t = (v && typeof v === "object" && v["@t"]) ? v["@t"] : null;
        switch (t) {
            case "desc": list.putObject(PS.gw.id(v.c || "null"), PS.gw.buildDesc(v.items || {})); break;
            case "ref": list.putReference(PS.gw.buildRef(v)); break;
            case "list": list.putList(PS.gw.buildList(v.items || [])); break;
            case "unit": list.putUnitDouble(PS.gw.unitId(v.u || v.unit), Number(v.v)); break;
            case "enum": list.putEnumerated(PS.gw.id(v.t || v.type), PS.gw.id(v.v || v.value)); break;
            case "str": list.putString(String(v.v)); break;
            case "int": list.putInteger(parseInt(v.v, 10)); break;
            case "dbl": list.putDouble(Number(v.v)); break;
            case "bool": list.putBoolean(!!v.v); break;
            default:
                if (typeof v === "number") { list.putDouble(v); }
                else if (typeof v === "boolean") { list.putBoolean(v); }
                else { list.putString(String(v)); }
        }
    }
    return list;
};

PS.gw.tid = function (id) {
    var name = "";
    try { name = typeIDToStringID(id); } catch (e) {}
    if (!name) { try { name = typeIDToCharID(id); } catch (e2) {} }
    return name || "";
};

PS.gw.serializeValue = function (container, type, key) {
    try {
        if (type === DescValueType.BOOLEANTYPE) { return container.getBoolean(key); }
        if (type === DescValueType.INTEGERTYPE) { return container.getInteger(key); }
        if (type === DescValueType.DOUBLETYPE) { return container.getDouble(key); }
        if (type === DescValueType.STRINGTYPE) { return container.getString(key); }
        if (type === DescValueType.ENUMERATEDTYPE) {
            return { enumType: PS.gw.tid(container.getEnumeratedType(key)), value: PS.gw.tid(container.getEnumeratedValue(key)) };
        }
        if (type === DescValueType.OBJECTTYPE) { return PS.gw.serializeDesc(container.getObjectValue(key)); }
        if (type === DescValueType.LISTTYPE) { return PS.gw.serializeList(container.getList(key)); }
        if (type === DescValueType.UNITDOUBLETYPE) {
            return { value: container.getUnitDoubleValue(key), unit: PS.gw.tid(container.getUnitDoubleType(key)) };
        }
    } catch (e) {}
    return null;
};

PS.gw.serializeDesc = function (d) {
    var out = {};
    if (!d) { return out; }
    for (var i = 0; i < d.count; i++) {
        var key = d.getKey(i);
        var name = PS.gw.tid(key);
        out[name || ("key" + i)] = PS.gw.serializeValue(d, d.getType(key), key);
    }
    return { type: "desc", items: out };
};

PS.gw.serializeList = function (list) {
    var arr = [];
    if (!list) { return arr; }
    for (var i = 0; i < list.count; i++) {
        var type = list.getType(i);
        if (type === DescValueType.INTEGERTYPE) { arr.push(list.getInteger(i)); }
        else if (type === DescValueType.DOUBLETYPE) { arr.push(list.getDouble(i)); }
        else if (type === DescValueType.STRINGTYPE) { arr.push(list.getString(i)); }
        else if (type === DescValueType.BOOLEANTYPE) { arr.push(list.getBoolean(i)); }
        else if (type === DescValueType.OBJECTTYPE) { arr.push(PS.gw.serializeDesc(list.getObjectValue(i))); }
        else if (type === DescValueType.LISTTYPE) { arr.push(PS.gw.serializeList(list.getList(i))); }
        else if (type === DescValueType.ENUMERATEDTYPE) { arr.push({ enumType: PS.gw.tid(list.getEnumeratedType(i)), value: PS.gw.tid(list.getEnumeratedValue(i)) }); }
        else { arr.push(null); }
    }
    return arr;
};

/* ---------------- DOM 网关 ---------------- */
PS.domains.dom = {
    call: function (a) {
        var doc = null;
        try { doc = PS.docByRef(a.document); } catch (eDoc) { doc = null; }
        var obj = PS.gw.resolve(a.target, a.ref, doc);
        if (!obj) { throw new Error("找不到目标对象: " + a.target); }

        var out = { target: String(a.target || "app"), typename: String(obj.typename || ""), ok: true };
        if (a.set && typeof a.set === "object") {
            var changed = {};
            for (var k in a.set) {
                if (a.set.hasOwnProperty(k)) {
                    obj[k] = PS.gw.arg(a.set[k]);
                    changed[k] = PS.gw.brief(obj[k]);
                }
            }
            out.set = changed;
        }
        if (a.get) { out.value = PS.gw.brief(obj[a.get]); }
        if (a.method) {
            var args = [];
            if (a.args) {
                for (var i = 0; i < a.args.length; i++) { args.push(PS.gw.arg(a.args[i])); }
            }
            out.result = PS.gw.brief(PS.gw.invoke(obj, String(a.method), args));
        }
        return out;
    }
};

/* ---------------- 菜单命令网关 ---------------- */
PS.domains.menu = {
    run: function (a) {
        var command = String(a.command || "");
        if (!command) { throw new Error("必须提供 command（菜单命令 ID，如 \"selectAll\" 或四字符代码）"); }
        var id = command.length === 4 ? charIDToTypeID(command) : stringIDToTypeID(command);
        app.runMenuItem(id);
        return { command: command, called: true };
    },
    note: function () {
        return {
            note: "Photoshop 未公开完整菜单 ID 清单；可在 Photoshop 中启用 ScriptListener 插件录制菜单动作，取得事件 ID 后用 ps_am_call 或本工具调用。",
            modal: "打印、滤镜库、Camera Raw 等模态菜单命令会阻塞脚本，建议不要通过 MCP 触发。"
        };
    }
};


/* ---------------- ActionManager 网关 ---------------- */
PS.domains.am = {
    call: function (a) {
        if (!a.event) { throw new Error("必须提供 event（动作事件 ID，如 Dplc / Mk  / slct）"); }
        var eventId = PS.gw.id(a.event);
        var desc = a.descriptor ? PS.gw.buildDesc(a.descriptor.items || a.descriptor) : new ActionDescriptor();
        var res = executeAction(eventId, desc, DialogModes.NO);
        return {
            event: String(a.event),
            result: PS.gw.serializeDesc(res)
        };
    }
};

