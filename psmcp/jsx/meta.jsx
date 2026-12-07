/* ============================================================
 * Photoshop MCP - meta.jsx
 * 元数据 / 首选项 / 事件通知 / 动作与批处理
 * ============================================================ */
PS.domains = PS.domains || {};

PS.meta = PS.meta || {};

PS.meta.INFO_FIELDS = [
    "title", "author", "authorPosition", "caption", "captionWriter", "jobName", "copyrighted",
    "copyrightNotice", "ownerUrl", "keywords", "category", "supplementalCategories", "creationDate",
    "city", "provinceState", "country", "credit", "source", "headline", "instructions",
    "transmissionReference", "urgency"
];

PS.domains.meta = {
    info_get: function (a) {
        var doc = PS.docByRef(a.document);
        var info = doc.info;
        var out = {};
        for (var i = 0; i < PS.meta.INFO_FIELDS.length; i++) {
            var key = PS.meta.INFO_FIELDS[i];
            try {
                var value = info[key];
                if (value === undefined) { continue; }
                if (value instanceof Array) {
                    var list = [];
                    for (var j = 0; j < value.length; j++) { list.push(String(value[j])); }
                    out[key] = list;
                } else {
                    out[key] = String(value);
                }
            } catch (e) {}
        }
        return { document: String(doc.name), info: out };
    },

    info_set: function (a) {
        var doc = PS.docByRef(a.document);
        var info = doc.info;
        var fields = a.fields || {};
        var changed = [];
        for (var key in fields) {
            if (!fields.hasOwnProperty(key)) { continue; }
            if (key === "keywords" || key === "supplementalCategories") {
                var list = fields[key];
                if (typeof list === "string") { list = list.split(","); }
                var trimmed = [];
                for (var i = 0; i < list.length; i++) {
                    var item = String(list[i]).replace(/^\s+|\s+$/g, "");
                    if (item) { trimmed.push(item); }
                }
                info[key] = trimmed;
            } else {
                info[key] = String(fields[key]);
            }
            changed.push(key);
        }
        return { document: String(doc.name), changed: changed };
    },

    xmp_get: function (a) {
        var doc = PS.docByRef(a.document);
        var raw = "";
        try { raw = String(doc.xmpMetadata.rawData); } catch (e) { throw new Error("读取 XMP 失败：" + e.message); }
        return { length: raw.length, xmp: raw };
    },

    xmp_set: function (a) {
        var doc = PS.docByRef(a.document);
        var xml = String(a.xmp || "");
        if (xml.indexOf("<x:xmpmeta") < 0 && xml.indexOf("<?xpacket") < 0) {
            throw new Error("XMP 内容看起来不是合法的 xmpmeta/xpacket 文档");
        }
        doc.xmpMetadata.rawData = xml;
        return { length: xml.length, written: true };
    },

    profile_assign: function (a) {
        var doc = PS.docByRef(a.document);
        var profile = String(a.profile || "sRGB IEC61966-2.1");
        try {
            var desc = new ActionDescriptor();
            desc.putString(charIDToTypeID("Prfl"), profile);
            executeAction(charIDToTypeID("Asgn"), desc, DialogModes.NO);
        } catch (eAssign) {
            throw new Error("当前 Photoshop 构建不支持脚本指定配置文件（Asgn 事件不可用）：" + eAssign.message);
        }
        return { assigned: profile, current: String(doc.colorProfileName) };
    }
};

PS.domains.prefs = {
    get: function (a) {
        var p = app.preferences;
        var out = {};
        var names = [
            "rulerUnits", "typeUnits", "gridSize", "gridSubDivisions", "gridStyle", "guideStyle",
            "interpolation", "numberOfHistoryStates", "maximizeCompatibility", "colorPicker",
            "imagePreviews", "beepWhenDone", "useHistoryLog", "saveLogItems", "editLogItems",
            "recentFileListLength", "imageCacheLevels", "maxRAMuse", "useAdditionalPluginFolder",
            "additionalPluginFolder", "smartQuotes", "showToolTips", "keyboardZoomResizesWindows",
            "appendExtension", "useLowerCaseExtension", "askBeforeSavingLayeredTIFF"
        ];
        for (var i = 0; i < names.length; i++) {
            try { out[names[i]] = String(p[names[i]]); } catch (e) {}
        }
        return out;
    },

    set: function (a) {
        var p = app.preferences;
        var changed = {};
        var skipped = [];
        function apply(field, fn) {
            try {
                fn();
            } catch (e) {
                skipped.push({ field: field, reason: e.message });
            }
        }
        if (a.ruler_units) {
            var ruler = String(a.ruler_units).toLowerCase();
            var map = { "px": Units.PIXELS, "pixels": Units.PIXELS, "pt": Units.POINTS, "points": Units.POINTS,
                "in": Units.INCHES, "inches": Units.INCHES, "cm": Units.CM, "mm": Units.MM,
                "pica": Units.PICAS, "percent": Units.PERCENT };
            if (!map[ruler]) { throw new Error("不支持的单位: " + a.ruler_units); }
            var rulerBefore = skipped.length;
            apply("rulerUnits", function () { p.rulerUnits = map[ruler]; });
            if (skipped.length === rulerBefore) { changed.rulerUnits = String(p.rulerUnits); }
        }
        if (a.type_units) {
            var type = String(a.type_units).toLowerCase();
            var tmap = { "px": TypeUnits.PIXELS, "pt": TypeUnits.POINTS, "mm": TypeUnits.MM };
            if (!tmap[type]) { throw new Error("不支持的文字单位: " + a.type_units); }
            var typeBefore = skipped.length;
            apply("typeUnits", function () { p.typeUnits = tmap[type]; });
            if (skipped.length === typeBefore) { changed.typeUnits = String(p.typeUnits); }
        }
        if (a.grid_size !== null && a.grid_size !== undefined) {
            apply("gridSize", function () { p.gridSize = PS.n(a.grid_size, 300); });
            try { changed.gridSize = String(p.gridSize); } catch (eGrid) {}
        }
        if (a.grid_subdivisions !== null && a.grid_subdivisions !== undefined) {
            apply("gridSubDivisions", function () { p.gridSubDivisions = PS.n(a.grid_subdivisions, 4); });
            changed.gridSubDivisions = p.gridSubDivisions;
        }
        if (a.history_states !== null && a.history_states !== undefined) {
            apply("numberOfHistoryStates", function () { p.numberOfHistoryStates = PS.n(a.history_states, 50); });
            changed.numberOfHistoryStates = p.numberOfHistoryStates;
        }
        if (a.maximize_compatibility !== null && a.maximize_compatibility !== undefined) {
            apply("maximizeCompatibility", function () {
                p.maximizeCompatibility = PS.b(a.maximize_compatibility, true) ? QueryStateType.ALWAYS : QueryStateType.NEVER;
            });
            changed.maximizeCompatibility = String(p.maximizeCompatibility);
        }
        if (a.beep_when_done !== null && a.beep_when_done !== undefined) {
            apply("beepWhenDone", function () { p.beepWhenDone = PS.b(a.beep_when_done, false); });
            changed.beepWhenDone = p.beepWhenDone;
        }
        if (a.history_log !== null && a.history_log !== undefined) {
            apply("useHistoryLog", function () { p.useHistoryLog = PS.b(a.history_log, false); });
            changed.useHistoryLog = p.useHistoryLog;
        }
        if (a.image_cache_levels !== null && a.image_cache_levels !== undefined) {
            apply("imageCacheLevels", function () { p.imageCacheLevels = PS.n(a.image_cache_levels, 4); });
            changed.imageCacheLevels = p.imageCacheLevels;
        }
        if (a.max_ram !== null && a.max_ram !== undefined) {
            apply("maxRAMuse", function () { p.maxRAMuse = PS.n(a.max_ram, 70); });
            changed.maxRAMuse = p.maxRAMuse;
        }
        if (skipped.length) {
            changed.skipped = skipped;
            changed.note = "部分首选项在当前 Photoshop 构建上不可写（单位类首选项被内部枚举校验拦截）";
        }
        return changed;
    }
};

PS.domains.notifier = {
    list: function (a) {
        var out = [];
        for (var i = 0; i < app.notifiers.length; i++) {
            var n = app.notifiers[i];
            var item = { index: i };
            try { item.event = String(n.event); } catch (e1) {}
            try { item.eventClass = String(n.eventClass); } catch (e2) {}
            try { item.file = String(n.eventFile.fsName); } catch (e3) {}
            out.push(item);
        }
        return { count: out.length, notifiers: out };
    },

    add: function (a) {
        var file = new File(String(a.path));
        PS.ensureFolder(file);
        if (!String(a.event || "")) { throw new Error("必须提供事件名，例如 \"保存文档\" 对应的事件 ID 或四字符代码"); }
        if (a.event_class) {
            app.notifiers.add(String(a.event), file, String(a.event_class));
        } else {
            app.notifiers.add(String(a.event), file);
        }
        return PS.domains.notifier.list({});
    },

    remove: function (a) {
        if (PS.b(a.all, false) || a.index === null || a.index === undefined) {
            var count = app.notifiers.length;
            app.notifiers.removeAll();
            return { removed: count, remaining: 0 };
        }
        var index = PS.n(a.index, 0);
        if (index < 0 || index >= app.notifiers.length) { throw new Error("通知下标越界: " + index); }
        app.notifiers[index].remove();
        return { removed: index, remaining: app.notifiers.length };
    }
};

PS.domains.automate = {
    action_load: function (a) {
        var file = new File(String(a.path));
        if (!file.exists) { throw new Error("动作文件不存在: " + a.path); }
        app.load(file);
        return { loaded: String(file.fsName) };
    },

    batch: function (a) {
        var folderPath = String(a.folder || "");
        var files = [];
        if (folderPath) {
            var folder = new Folder(folderPath);
            if (!folder.exists) { throw new Error("文件夹不存在: " + folderPath); }
            var mask = String(a.mask || "*.png");
            var found = folder.getFiles(mask);
            for (var i = 0; i < found.length; i++) {
                if (found[i] instanceof File) { files.push(found[i]); }
            }
        } else if (a.files) {
            for (var j = 0; j < a.files.length; j++) { files.push(new File(String(a.files[j]))); }
        }
        if (!files.length) { throw new Error("没有找到待处理文件"); }
        if (files.length > PS.n(a.limit, 200)) { throw new Error("文件过多（上限 " + PS.n(a.limit, 200) + "），请缩小范围"); }

        var action = String(a.action || "");
        var set = String(a.set || "");
        var closed = 0, processed = 0, errors = [];
        var saveTo = a.output_dir ? String(a.output_dir) : "";
        if (saveTo) { PS.ensureFolder(new File(saveTo + "/x")); }

        for (var k = 0; k < files.length; k++) {
            var f = files[k];
            try {
                var doc = app.open(f);
                if (action) { app.doAction(action, set); }
                if (saveTo) {
                    var ext = PS.extOf(f.fsName);
                    var outFile = new File(saveTo + "/" + f.name.replace(/\.[^.]+$/, "") + "." + ext);
                    doc.saveAs(outFile, PS.saveOptions(ext, a), true, Extension.LOWERCASE);
                }
                if (PS.b(a.close, true)) { doc.close(SaveOptions.DONOTSAVECHANGES); closed++; }
                processed++;
            } catch (eFile) {
                errors.push({ file: String(f.name), error: String(eFile.message || eFile) });
            }
        }
        return { processed: processed, closed: closed, total: files.length, errors: errors };
    }
};
