/* ============================================================
 * Photoshop MCP - styles.jsx
 * 图层样式（fx）与图层复合
 * ============================================================ */
PS.domains = PS.domains || {};
PS.styles = PS.styles || {};

PS.styles.layerRef = function (layer) {
    var ref = new ActionReference();
    ref.putIdentifier(charIDToTypeID("Lyr "), Number(layer.id));
    return ref;
};

PS.styles.run = function (eventId, layer, doc) {
    try { doc.activeLayer = layer; } catch (eActive) {}
    var ref = new ActionReference();
    ref.putEnumerated(charIDToTypeID("Lyr "), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
    var desc = new ActionDescriptor();
    desc.putReference(charIDToTypeID("null"), ref);
    try {
        executeAction(eventId, desc, DialogModes.NO);
    } catch (eRun) {
        throw new Error("当前 Photoshop 构建不支持该图层样式事件：" + eRun.message);
    }
    return true;
};

PS.styles.colorDesc = function (hex) {
    var c = PS.color(hex);
    var d = new ActionDescriptor();
    d.putDouble(charIDToTypeID("Rd  "), c.rgb.red);
    d.putDouble(charIDToTypeID("Grn "), c.rgb.green);
    d.putDouble(charIDToTypeID("Bl  "), c.rgb.blue);
    return d;
};

/* 通过 setd 写入图层效果：投影 / 内阴影 / 外发光 / 内发光 / 颜色叠加 / 描边 */
PS.styles.addEffect = function (layer, kind, a) {
    var effect = new ActionDescriptor();
    var key = "";
    var enabled = PS.b(a.enabled, true);
    var blendId = PS.blendId(a.blend || "normal");

    if (kind === "drop_shadow" || kind === "inner_shadow") {
        key = kind === "drop_shadow" ? "DrSh" : "IrSh";
        effect.putBoolean(charIDToTypeID("enab"), enabled);
        effect.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID(blendId));
        effect.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), PS.n(a.opacity, 75));
        effect.putUnitDouble(charIDToTypeID("Ofst"), charIDToTypeID("#Pxl"), PS.n(a.distance, 8));
        effect.putUnitDouble(charIDToTypeID("Angl"), charIDToTypeID("#Ang"), PS.n(a.angle, 120));
        effect.putUnitDouble(charIDToTypeID("Dstn"), charIDToTypeID("#Pxl"), PS.n(a.distance, 8));
        effect.putUnitDouble(charIDToTypeID("Ckmt"), charIDToTypeID("#Prc"), PS.n(a.choke, 0));
        effect.putUnitDouble(charIDToTypeID("blur"), charIDToTypeID("#Pxl"), PS.n(a.size, 6));
        effect.putUnitDouble(charIDToTypeID("Nose"), charIDToTypeID("#Prc"), 0);
        effect.putBoolean(charIDToTypeID("AntA"), false);
        effect.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.styles.colorDesc(a.color || "#000000"));
    } else if (kind === "outer_glow" || kind === "inner_glow") {
        key = kind === "outer_glow" ? "OrGl" : "IrGl";
        effect.putBoolean(charIDToTypeID("enab"), enabled);
        effect.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID(blendId));
        effect.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), PS.n(a.opacity, 75));
        effect.putUnitDouble(charIDToTypeID("Ckmt"), charIDToTypeID("#Prc"), PS.n(a.choke, 0));
        effect.putUnitDouble(charIDToTypeID("blur"), charIDToTypeID("#Pxl"), PS.n(a.size, 6));
        effect.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.styles.colorDesc(a.color || "#ffffbe"));
    } else if (kind === "color_overlay") {
        key = "SoCo";
        effect.putBoolean(charIDToTypeID("enab"), enabled);
        effect.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID(blendId));
        effect.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), PS.n(a.opacity, 100));
        effect.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.styles.colorDesc(a.color || "#ff0000"));
    } else if (kind === "stroke") {
        key = "FrFX";
        effect.putBoolean(charIDToTypeID("enab"), enabled);
        effect.putEnumerated(charIDToTypeID("Styl"), charIDToTypeID("FStl"), charIDToTypeID("OutF"));
        effect.putUnitDouble(charIDToTypeID("PntT"), charIDToTypeID("#Prc"), 100);
        effect.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID(blendId));
        effect.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), PS.n(a.opacity, 100));
        effect.putUnitDouble(charIDToTypeID("Sz  "), charIDToTypeID("#Pxl"), PS.n(a.size, 3));
        effect.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.styles.colorDesc(a.color || "#000000"));
    } else {
        throw new Error("不支持的样式类型: " + kind + "（可用 drop_shadow / inner_shadow / outer_glow / inner_glow / color_overlay / stroke）");
    }

    var fx = new ActionDescriptor();
    fx.putUnitDouble(charIDToTypeID("Scl "), charIDToTypeID("#Prc"), 100);
    fx.putObject(charIDToTypeID(key), charIDToTypeID(key), effect);

    var desc = new ActionDescriptor();
    var ref = new ActionReference();
    ref.putProperty(charIDToTypeID("Prpr"), charIDToTypeID("Lefx"));
    ref.putIdentifier(charIDToTypeID("Lyr "), Number(layer.id));
    desc.putReference(charIDToTypeID("null"), ref);
    desc.putObject(charIDToTypeID("Usng"), charIDToTypeID("Lefx"), fx);
    executeAction(charIDToTypeID("setd"), desc, DialogModes.NO);
    return true;
};

PS.styles.getEffects = function (layer) {
    var ref = new ActionReference();
    ref.putProperty(charIDToTypeID("Prpr"), charIDToTypeID("Lefx"));
    ref.putEnumerated(charIDToTypeID("Lyr "), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
    var desc = new ActionDescriptor();
    desc.putReference(charIDToTypeID("null"), ref);
    var fxDesc = executeActionGet(desc);
    var fxKey = charIDToTypeID("Lefx");
    if (!fxDesc.hasKey(fxKey)) { return { hasEffects: false, effects: null }; }
    var fx = fxDesc.getObjectValue(fxKey);
    var out = {};
    for (var i = 0; i < fx.count; i++) {
        var k = fx.getKey(i);
        var name = "";
        try { name = typeIDToStringID(k); } catch (e) { name = ""; }
        if (!name) { try { name = typeIDToCharID(k); } catch (e2) { name = "key" + i; } }
        try {
            if (fx.getType(k) === DescValueType.OBJECTTYPE) {
                var obj = fx.getObjectValue(k);
                out[name] = PS.gw.serializeDesc(obj);
            } else {
                out[name] = PS.gw.serializeValue(fx, fx.getType(k), k);
            }
        } catch (e3) {}
    }
    return { hasEffects: true, scale: fx.hasKey(charIDToTypeID("Scl ")) ? fx.getUnitDoubleValue(charIDToTypeID("Scl ")) : 100, effects: out };
};

PS.styles.findComp = function (doc, ref) {
    if (!doc.layerComps.length) { throw new Error("文档中没有图层复合"); }
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return doc.layerComps[0];
    }
    var text = String(ref);
    if (/^\d+$/.test(text)) {
        var idx = parseInt(text, 10);
        if (idx >= 0 && idx < doc.layerComps.length) { return doc.layerComps[idx]; }
    }
    for (var i = 0; i < doc.layerComps.length; i++) {
        if (String(doc.layerComps[i].name) === text) { return doc.layerComps[i]; }
    }
    throw new Error("找不到图层复合: " + text);
};

PS.domains.style = {
    get: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        try {
            var info = PS.styles.getEffects(layer);
            info.layer = String(layer.name);
            return info;
        } catch (eGet) {
            return {
                layer: String(layer.name),
                hasEffects: null,
                effects: null,
                supported: false,
                error: "当前 Photoshop 构建不支持 ActionManager 读取（executeActionGet）：" + eGet.message,
                hint: "可用 ps_dom_call 读取图层属性；样式读取需在完整版 Photoshop 上运行"
            };
        }
    },

    add: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        try {
            PS.styles.addEffect(layer, String(a.type || "drop_shadow"), a);
        } catch (eAdd) {
            throw new Error("当前 Photoshop 构建无法写入图层样式（setd 报错）：" + eAdd.message);
        }
        try {
            return PS.domains.style.get({ document: a.document, layer: a.layer });
        } catch (eGet) {
            return { layer: String(layer.name), added: true, type: String(a.type || "drop_shadow") };
        }
    },

    enable: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.styles.run(charIDToTypeID("ShwS"), layer, doc);
        return { layer: String(layer.name), styleVisible: true };
    },

    disable: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.styles.run(charIDToTypeID("DslS"), layer, doc);
        return { layer: String(layer.name), styleVisible: false };
    },

    clear: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.styles.run(charIDToTypeID("ClrS"), layer, doc);
        return { layer: String(layer.name), cleared: true };
    },

    copy: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.styles.run(charIDToTypeID("CpFX"), layer, doc);
        return { copiedFrom: String(layer.name) };
    },

    paste: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.styles.run(charIDToTypeID("pstF"), layer, doc);
        return { pastedTo: String(layer.name) };
    },

    apply_file: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var file = new File(String(a.path));
        if (!file.exists) { throw new Error("样式文件不存在: " + a.path); }
        layer.applyStyleFile(file);
        return { layer: String(layer.name), applied: String(file.fsName) };
    },

    save_file: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        var file = new File(String(a.path));
        PS.ensureFolder(file);
        layer.saveStyleFile(file);
        return { layer: String(layer.name), path: String(file.fsName), sizeBytes: file.exists ? file.length : 0 };
    }
};

PS.domains.comp = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.layerComps.length; i++) {
            var c = doc.layerComps[i];
            out.push({
                index: i,
                name: String(c.name),
                comment: String(c.comment || ""),
                selected: !!c.selected,
                visibility: !!c.visibility,
                position: !!c.position,
                appearance: !!c.appearance
            });
        }
        return { count: out.length, comps: out };
    },

    create: function (a) {
        var doc = PS.docByRef(a.document);
        var comp = doc.layerComps.add(
            String(a.name || ("复合 " + (doc.layerComps.length + 1))),
            String(a.comment || ""),
            PS.b(a.selected, true),
            PS.b(a.visibility, true),
            PS.b(a.position, true)
        );
        return { name: String(comp.name), count: doc.layerComps.length };
    },

    apply: function (a) {
        var doc = PS.docByRef(a.document);
        var comp = PS.styles.findComp(doc, a.comp);
        comp.apply();
        return { applied: String(comp.name) };
    },

    recapture: function (a) {
        var doc = PS.docByRef(a.document);
        var comp = PS.styles.findComp(doc, a.comp);
        comp.recapture();
        return { recaptured: String(comp.name) };
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        var comp = PS.styles.findComp(doc, a.comp);
        var name = String(comp.name);
        comp.remove();
        return { removed: name, remaining: doc.layerComps.length };
    }
};


