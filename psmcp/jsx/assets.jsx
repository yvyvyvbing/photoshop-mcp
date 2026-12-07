/* ============================================================
 * Photoshop MCP - assets.jsx
 * 通道 / 路径 / 参考线 / 快照 / 颜色采样器
 * ============================================================ */
PS.domains = PS.domains || {};
PS.assets = PS.assets || {};

PS.assets.findChannel = function (ref, doc) {
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return doc.channels[0];
    }
    var text = String(ref);
    if (/^\d+$/.test(text)) {
        var idx = parseInt(text, 10);
        if (idx < doc.channels.length) { return doc.channels[idx]; }
    }
    for (var i = 0; i < doc.channels.length; i++) {
        if (String(doc.channels[i].name) === text) { return doc.channels[i]; }
    }
    throw new Error("找不到通道: " + text);
};

PS.assets.findPath = function (ref, doc) {
    if (!doc.pathItems.length) { throw new Error("文档中没有路径"); }
    if (ref === null || ref === undefined || ref === "" || ref === "active") {
        return doc.pathItems[0];
    }
    var text = String(ref);
    if (/^\d+$/.test(text)) {
        var idx = parseInt(text, 10);
        if (idx < doc.pathItems.length) { return doc.pathItems[idx]; }
    }
    for (var i = 0; i < doc.pathItems.length; i++) {
        if (String(doc.pathItems[i].name) === text) { return doc.pathItems[i]; }
    }
    throw new Error("找不到路径: " + text);
};

PS.assets.channelInfo = function (ch, index) {
    var color = null;
    var kindName = "";
    var opacity = null;
    var visible = null;
    var name = "";
    try { color = ch.color ? ch.color.rgb.hexValue : null; } catch (e) {}
    try { kindName = String(ch.kind); } catch (eKind) {}
    try { opacity = ch.opacity; } catch (eOpacity) {}
    try { visible = !!ch.visible; } catch (eVisible) {}
    try { name = String(ch.name); } catch (eName) {}
    return {
        index: index,
        name: name,
        kind: kindName,
        visible: visible,
        opacity: opacity,
        color: color ? ("#" + color) : null
    };
};

PS.domains.channel = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.channels.length; i++) {
            out.push(PS.assets.channelInfo(doc.channels[i], i));
        }
        return { count: out.length, channels: out };
    },

    add: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = doc.channels.add();
        if (a.name) { channel.name = String(a.name); }
        if (a.opacity !== null && a.opacity !== undefined) { channel.opacity = PS.n(a.opacity, 100); }
        if (a.visible !== null && a.visible !== undefined) { channel.visible = PS.b(a.visible, true); }
        if (a.color) {
            try { channel.color = PS.color(a.color); } catch (eColor) { PS.note("通道颜色设置失败：" + eColor.message); }
        }
        return PS.assets.channelInfo(channel, doc.channels.length - 1);
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = PS.assets.findChannel(a.channel, doc);
        var name = String(channel.name);
        channel.remove();
        return { removed: name, remaining: doc.channels.length };
    },

    duplicate: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = PS.assets.findChannel(a.channel, doc);
        var copy = channel.duplicate();
        if (a.name) { copy.name = String(a.name); }
        return PS.assets.channelInfo(copy, doc.channels.length - 1);
    },

    select: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = PS.assets.findChannel(a.channel, doc);
        doc.activeChannels = [channel];
        return { active: String(channel.name) };
    },

    load: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = PS.assets.findChannel(a.channel, doc);
        var op = String(a.operation || "replace").toLowerCase();
        var type = SelectionType.REPLACE;
        if (op === "add") { type = SelectionType.EXTEND; }
        if (op === "subtract") { type = SelectionType.DIMINISH; }
        if (op === "intersect") { type = SelectionType.INTERSECT; }
        doc.selection.load(channel, type);
        return {
            loaded: String(channel.name),
            operation: op,
            bounds: PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null
        };
    },

    options: function (a) {
        var doc = PS.docByRef(a.document);
        var channel = PS.assets.findChannel(a.channel, doc);
        if (a.name) { channel.name = String(a.name); }
        if (a.visible !== null && a.visible !== undefined) { channel.visible = PS.b(a.visible, false); }
        if (a.opacity !== null && a.opacity !== undefined) { channel.opacity = PS.n(a.opacity, 100); }
        if (a.color) { channel.color = PS.color(a.color); }
        return PS.assets.channelInfo(channel, 0);
    },

    split: function (a) {
        var doc = PS.docByRef(a.document);
        var docs = doc.splitChannels();
        var names = [];
        try {
            for (var i = 0; i < docs.length; i++) { names.push(String(docs[i].name)); }
        } catch (e) {}
        return { documents: names, count: names.length };
    }
};

PS.domains.path = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.pathItems.length; i++) {
            var p = doc.pathItems[i];
            var points = 0;
            try {
                for (var j = 0; j < p.subPathItems.length; j++) { points += p.subPathItems[j].pathPoints.length; }
            } catch (ePoints) {}
            out.push({ index: i, name: String(p.name), kind: String(p.kind), subPaths: p.subPathItems.length, points: points });
        }
        return { count: out.length, paths: out };
    },

    from_selection: function (a) {
        var doc = PS.docByRef(a.document);
        if (!PS.hasSelection(doc)) { throw new Error("当前没有选区，无法创建路径"); }
        doc.selection.makeWorkPath(PS.n(a.tolerance, 2.0));
        var path = doc.pathItems[doc.pathItems.length - 1];
        if (a.name) { path.name = String(a.name); }
        return { name: String(path.name), paths: doc.pathItems.length };
    },

    to_selection: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        var op = String(a.operation || "replace").toLowerCase();
        var type = SelectionType.REPLACE;
        if (op === "add") { type = SelectionType.EXTEND; }
        if (op === "subtract") { type = SelectionType.DIMINISH; }
        if (op === "intersect") { type = SelectionType.INTERSECT; }
        path.makeSelection(PS.n(a.feather, 0), PS.b(a.anti_alias, true), type);
        return {
            path: String(path.name),
            selected: PS.hasSelection(doc),
            bounds: PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null
        };
    },

    fill: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        var color = PS.color(a.color || "#000000");
        var opacity = PS.n(a.opacity, 100);
        var hadSelection = PS.hasSelection(doc);
        var type = hadSelection ? SelectionType.EXTEND : SelectionType.REPLACE;
        path.makeSelection(PS.n(a.feather, 0), true, type);
        try {
            doc.selection.fill(color, PS.colorBlend(a.blend), opacity, PS.b(a.preserve_transparency, false));
        } finally {
            if (!hadSelection) {
                try { doc.selection.deselect(); } catch (eDesel) {}
            }
        }
        return { filled: String(path.name), color: String(a.color || "#000000"), opacity: opacity };
    },

    stroke: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        var hadSelection = PS.hasSelection(doc);
        path.makeSelection(0, true, SelectionType.REPLACE);
        var result = PS.applyStroke(doc, PS.n(a.width, 3), String(a.position || "center"), a.color || "#000000", PS.n(a.opacity, 100), a.blend);
        if (!hadSelection) {
            try { doc.selection.deselect(); } catch (eDesel) {}
        }
        result.path = String(path.name);
        return result;
    },

    clipping: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        path.makeClippingPath(PS.n(a.flatness, 0.2));
        return { clipping: String(path.name), flatness: PS.n(a.flatness, 0.2) };
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        var name = String(path.name);
        path.remove();
        return { removed: name, remaining: doc.pathItems.length };
    },

    duplicate: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        var copy = path.duplicate(a.name ? String(a.name) : (String(path.name) + " 副本"));
        return { name: String(copy.name), paths: doc.pathItems.length };
    },

    select: function (a) {
        var doc = PS.docByRef(a.document);
        var path = PS.assets.findPath(a.path, doc);
        if (PS.b(a.select, true)) { path.select(); } else { path.deselect(); }
        return { path: String(path.name), selected: PS.b(a.select, true) };
    }
};

PS.domains.guide = {
    add: function (a) {
        var doc = PS.docByRef(a.document);
        var vertical = String(a.direction || "horizontal").toLowerCase() === "vertical";
        var guide = doc.guides.add(vertical ? Direction.VERTICAL : Direction.HORIZONTAL, PS.unit(PS.n(a.position, 0)));
        return { direction: vertical ? "vertical" : "horizontal", position: PS.n(a.position, 0), count: doc.guides.length };
    },

    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.guides.length; i++) {
            var vertical = false;
            try { vertical = String(doc.guides[i].direction).indexOf("VERTICAL") >= 0; } catch (e) {}
            out.push({ index: i, direction: vertical ? "vertical" : "horizontal", position: PS.r2(PS.px(doc.guides[i].coordinate)) });
        }
        return { count: out.length, guides: out };
    },

    clear: function (a) {
        var doc = PS.docByRef(a.document);
        var count = doc.guides.length;
        doc.guides.removeAll();
        return { removed: count, remaining: doc.guides.length };
    },

    grid: function (a) {
        var prefs = app.preferences;
        var note = "";
        if (a.size !== null && a.size !== undefined) {
            var key = String(a.size).toLowerCase();
            var map = { "small": "SMALL", "medium": "MEDIUM", "large": "LARGE" };
            var member = map[key] || ("GRID_SIZE_" + PS.n(a.size, 0));
            var value = null;
            try { value = GridSize[member]; } catch (eGrid) {}
            if (value === null || value === undefined) {
                try { value = GridSize[String(a.size).toUpperCase()]; } catch (eGrid2) {}
            }
            if (value === null || value === undefined) {
                note = "当前 Photoshop 版本不支持该网格尺寸值：" + a.size + "（可用 small/medium/large）";
            } else {
                prefs.gridSize = value;
            }
        }
        if (a.subdivisions !== null && a.subdivisions !== undefined) { prefs.gridSubDivisions = PS.n(a.subdivisions, 4); }
        if (a.show !== null && a.show !== undefined) {
            try {
                executeAction(charIDToTypeID(PS.b(a.show, false) ? "ShwG" : "HdG "), new ActionDescriptor(), DialogModes.NO);
            } catch (eShow) {
                note = note ? note + "；网格显隐事件不可用" : "网格显隐事件不可用";
            }
        }
        return { gridSize: String(prefs.gridSize), gridSubDivisions: prefs.gridSubDivisions, show: PS.b(a.show, false), note: note };
    }
};

PS.domains.snapshot = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.historyStates.length; i++) {
            if (doc.historyStates[i].snapshot) {
                out.push({ index: i, name: String(doc.historyStates[i].name) });
            }
        }
        return { count: out.length, snapshots: out, historyCount: doc.historyStates.length };
    },

    create: function (a) {
        var doc = PS.docByRef(a.document);
        var name = String(a.name || ("快照 " + (doc.historyStates.length + 1)));
        try {
            var desc = new ActionDescriptor();
            desc.putClass(charIDToTypeID("null"), charIDToTypeID("Snp "));
            desc.putString(charIDToTypeID("Nm  "), name);
            var ref = new ActionReference();
            ref.putProperty(charIDToTypeID("Prpr"), charIDToTypeID("HstS"));
            ref.putEnumerated(charIDToTypeID("Dcmn"), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
            desc.putReference(charIDToTypeID("From"), ref);
            executeAction(charIDToTypeID("Mk  "), desc, DialogModes.NO);
        } catch (eCreate) {
            throw new Error("当前 Photoshop 版本不支持通过脚本新建快照（Mk Snp 不可用）：" + eCreate.message);
        }
        return PS.domains.snapshot.list({ document: a.document });
    },

    restore: function (a) {
        var doc = PS.docByRef(a.document);
        var name = String(a.name || "");
        var target = null;
        for (var i = 0; i < doc.historyStates.length; i++) {
            var state = doc.historyStates[i];
            if (name ? String(state.name) === name : i === PS.n(a.index, -1)) { target = state; break; }
        }
        if (!target) { throw new Error("找不到快照: " + (name || ("#" + a.index))); }
        doc.activeHistoryState = target;
        return { restored: String(target.name) };
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        var name = String(a.name || "");
        var index = PS.n(a.index, -1);
        var target = null;
        for (var i = 0; i < doc.historyStates.length; i++) {
            var state = doc.historyStates[i];
            if (state.snapshot && (name ? String(state.name) === name : i === index)) { target = state; break; }
        }
        if (!target) { throw new Error("找不到快照: " + (name || ("#" + index))); }
        var desc = new ActionDescriptor();
        var ref = new ActionReference();
        ref.putName(charIDToTypeID("Snp "), String(target.name));
        desc.putReference(charIDToTypeID("null"), ref);
        try {
            executeAction(charIDToTypeID("Dlt "), desc, DialogModes.NO);
        } catch (eRemove) {
            throw new Error("当前 Photoshop 版本不支持通过脚本删除快照：" + eRemove.message);
        }
        return { removed: String(target.name) };
    }
};

PS.domains.sampler = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var out = [];
        for (var i = 0; i < doc.colorSamplers.length; i++) {
            var s = doc.colorSamplers[i];
            var color = null;
            try { color = "#" + s.color.rgb.hexValue; } catch (eColor) {}
            out.push({ index: i, x: PS.r2(PS.px(s.position[0])), y: PS.r2(PS.px(s.position[1])), color: color });
        }
        return { count: out.length, samplers: out };
    },

    add: function (a) {
        var doc = PS.docByRef(a.document);
        var sampler = doc.colorSamplers.add([PS.unit(PS.n(a.x, 0)), PS.unit(PS.n(a.y, 0))]);
        var color = null;
        try { color = "#" + sampler.color.rgb.hexValue; } catch (eColor) {}
        return { index: doc.colorSamplers.length - 1, x: PS.n(a.x, 0), y: PS.n(a.y, 0), color: color };
    },

    move: function (a) {
        var doc = PS.docByRef(a.document);
        var index = PS.n(a.index, 0);
        if (index < 0 || index >= doc.colorSamplers.length) { throw new Error("采样器下标越界: " + index); }
        doc.colorSamplers[index].move([PS.unit(PS.n(a.x, 0)), PS.unit(PS.n(a.y, 0))]);
        return PS.domains.sampler.list({ document: a.document });
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        if (PS.b(a.all, false) || a.index === null || a.index === undefined) {
            var count = doc.colorSamplers.length;
            doc.colorSamplers.removeAll();
            return { removed: count, remaining: 0 };
        }
        var index = PS.n(a.index, 0);
        if (index < 0 || index >= doc.colorSamplers.length) { throw new Error("采样器下标越界: " + index); }
        doc.colorSamplers[index].remove();
        return { removed: index, remaining: doc.colorSamplers.length };
    }
};
