/* ============================================================
 * Photoshop MCP - doc.jsx
 * 文档域：新建 / 打开 / 保存 / 导出 / 尺寸 / 裁切 / 关闭
 * ============================================================ */
PS.domains = PS.domains || {};
PS.domains.doc = {
    list: function (a) {
        var docs = [];
        var active = app.documents.length > 0 ? app.activeDocument : null;
        for (var i = 0; i < app.documents.length; i++) {
            var d = app.documents[i];
            var fullPath = null;
            try {
                if (d.saved) {
                    fullPath = String(d.fullName.fsName);
                }
            } catch (ePath) {
                fullPath = null;
            }
            docs.push({
                index: i,
                name: d.name,
                width: PS.r2(PS.px(d.width)),
                height: PS.r2(PS.px(d.height)),
                resolution: PS.r2(d.resolution),
                mode: PS.docModeName(d.mode),
                layers: d.layers.length,
                active: active !== null && d === active,
                saved: d.saved,
                path: fullPath
            });
        }
        return { count: docs.length, documents: docs };
    },

    info: function (a) {
        var doc = PS.docByRef(a.document);
        var info = PS.docInfo(doc);
        info.selection = PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null;
        info.historyStates = doc.historyStates.length;
        return info;
    },

    create: function (a) {
        var width = PS.n(a.width, 1080);
        var height = PS.n(a.height, 1080);
        var resolution = PS.n(a.resolution, 72);
        var mode = PS.domains.doc._modeValue(a.mode);
        var fill = PS.domains.doc._fillValue(a.background);
        var bits = PS.domains.doc._bitsValue(a.bits);

        var oldBg = null;
        var changedBg = false;
        if (fill === DocumentFill.BACKGROUNDCOLOR) {
            var bgKey = String(a.background || "white").toLowerCase();
            var bgHex = a.background_color;
            if (!bgHex) {
                if (/^#/.test(bgKey)) {
                    bgHex = a.background;
                } else if (bgKey === "black") {
                    bgHex = "#000000";
                } else {
                    bgHex = "#ffffff";
                }
            }
            try {
                oldBg = app.backgroundColor;
                app.backgroundColor = PS.color(bgHex);
                changedBg = true;
            } catch (eBg) {
                PS.note("背景色设置失败：" + eBg.message);
            }
        }

        var doc;
        try {
            doc = app.documents.add(
                PS.unit(width),
                PS.unit(height),
                resolution,
                a.name || "未命名-1",
                mode,
                fill,
                1.0,
                bits
            );
        } finally {
            if (changedBg && oldBg) {
                try {
                    app.backgroundColor = oldBg;
                } catch (eRestore) {
                }
            }
        }

        if (a.profile) {
            try {
                doc.colorProfileName = String(a.profile);
            } catch (eProfile) {
                PS.note("色彩配置文件设置失败：" + eProfile.message);
            }
        }
        return PS.docInfo(doc);
    },

    open: function (a) {
        var file = new File(a.path);
        if (!file.exists) {
            throw new Error("文件不存在：" + a.path);
        }
        var ext = PS.extOf(a.path);
        if (ext === "pdf") {
            PS.note("打开 PDF 可能弹出导入对话框，若界面卡住请手动确认");
        }
        var doc = app.open(file);
        return PS.docInfo(doc);
    },

    save: function (a) {
        var doc = PS.docByRef(a.document);
        var path = String(a.path || "");
        if (!path) {
            throw new Error("必须提供保存路径 path");
        }
        var format = String(a.format || PS.extOf(path) || "psd").toLowerCase();
        if (format === "jpeg") {
            format = "jpg";
        }
        if (format === "tiff") {
            format = "tif";
        }

        if (format === "jpg") {
            return PS.exportCopy(doc, path, "jpg", a);
        }

        var file = new File(path);
        PS.ensureFolder(file);
        var options = PS.saveOptions(format, a);
        var asCopy = (format !== "psd" && format !== "psb");
        doc.saveAs(file, options, asCopy, Extension.LOWERCASE);

        return {
            path: String(file.fsName),
            format: format,
            width: PS.r2(PS.px(doc.width)),
            height: PS.r2(PS.px(doc.height)),
            sizeBytes: file.exists ? file.length : 0,
            document: doc.name
        };
    },

    export_doc: function (a) {
        var doc = PS.docByRef(a.document);
        var path = String(a.path || "");
        if (!path) {
            throw new Error("必须提供导出路径 path");
        }
        var format = String(a.format || PS.extOf(path) || "png").toLowerCase();
        if (format === "jpeg") {
            format = "jpg";
        }
        if (format === "tiff") {
            format = "tif";
        }
        var result = PS.exportCopy(doc, path, format, a);
        result.document = doc.name;
        return result;
    },

    close: function (a) {
        var doc = PS.docByRef(a.document);
        var name = doc.name;
        var mode = String(a.mode || "discard").toLowerCase();
        if (mode === "save") {
            doc.close(SaveOptions.SAVECHANGES);
        } else if (mode === "prompt") {
            doc.close(SaveOptions.PROMPTTOSAVECHANGES);
        } else {
            doc.close(SaveOptions.DONOTSAVECHANGES);
        }
        return { closed: name, remaining: app.documents.length };
    },

    resize: function (a) {
        var doc = PS.docByRef(a.document);
        var width = (a.width === null || a.width === undefined) ? null : PS.unit(a.width);
        var height = (a.height === null || a.height === undefined) ? null : PS.unit(a.height);
        var resolution = (a.resolution === null || a.resolution === undefined) ? null : PS.n(a.resolution, null);
        if (width === null && height === null && resolution === null) {
            throw new Error("width / height / resolution 至少提供一个");
        }
        doc.resizeImage(width, height, resolution, PS.domains.doc._resample(a.resample));
        return PS.docInfo(doc);
    },

    canvas_resize: function (a) {
        var doc = PS.docByRef(a.document);
        var width = (a.width === null || a.width === undefined) ? null : PS.unit(a.width);
        var height = (a.height === null || a.height === undefined) ? null : PS.unit(a.height);
        if (width === null && height === null) {
            throw new Error("width / height 至少提供一个");
        }
        doc.resizeCanvas(width, height, PS.anchor(a.anchor || "center"));
        return PS.docInfo(doc);
    },

    crop: function (a) {
        var doc = PS.docByRef(a.document);
        var x = PS.n(a.x, 0);
        var y = PS.n(a.y, 0);
        var w = PS.n(a.width, 0);
        var h = PS.n(a.height, 0);
        if (w <= 0 || h <= 0) {
            throw new Error("裁切宽高必须大于 0");
        }
        doc.crop([PS.unit(x), PS.unit(y), PS.unit(x + w), PS.unit(y + h)]);
        return PS.docInfo(doc);
    },

    trim: function (a) {
        var doc = PS.docByRef(a.document);
        var transparent = PS.b(a.transparent, true);
        var type = transparent ? TrimType.TRANSPARENT : TrimType.TOPLEFT;
        doc.trim(type, PS.b(a.top, true), PS.b(a.left, true), PS.b(a.bottom, true), PS.b(a.right, true));
        return PS.docInfo(doc);
    },

    flatten: function (a) {
        var doc = PS.docByRef(a.document);
        doc.flatten();
        return PS.docInfo(doc);
    },

    duplicate: function (a) {
        var doc = PS.docByRef(a.document);
        var dup = doc.duplicate(a.name || (doc.name + " 副本"), false);
        return PS.docInfo(dup);
    },

    mode: function (a) {
        var doc = PS.docByRef(a.document);
        var mode = PS.domains.doc._changeMode(a.mode);
        doc.changeMode(mode);
        return PS.docInfo(doc);
    },

    /* ---- 内部工具 ---- */
    _modeValue: function (name) {
        var key = String(name || "rgb").toLowerCase();
        if (key === "cmyk") { return NewDocumentMode.CMYK; }
        if (key === "gray" || key === "grayscale" || key === "grey") { return NewDocumentMode.GRAYSCALE; }
        if (key === "lab") { return NewDocumentMode.LAB; }
        if (key === "bitmap") { return NewDocumentMode.BITMAP; }
        return NewDocumentMode.RGB;
    },

    _fillValue: function (name) {
        var key = String(name || "white").toLowerCase();
        if (key === "transparent" || key === "none") { return DocumentFill.TRANSPARENT; }
        if (key === "white") { return DocumentFill.WHITE; }
        if (key === "black" || key === "color" || key === "background" || /^#/.test(key)) {
            return DocumentFill.BACKGROUNDCOLOR;
        }
        return DocumentFill.WHITE;
    },

    _bitsValue: function (bits) {
        var n = PS.n(bits, 8);
        if (n === 16) { return BitsPerChannelType.SIXTEEN; }
        if (n === 32) { return BitsPerChannelType.THIRTYTWO; }
        return BitsPerChannelType.EIGHT;
    },

    _resample: function (name) {
        var key = String(name || "bicubic").toLowerCase();
        if (key === "nearest" || key === "nearest_neighbor") { return ResampleMethod.NEARESTNEIGHBOR; }
        if (key === "bilinear") { return ResampleMethod.BILINEAR; }
        if (key === "bicubic_smoother" || key === "smoother") { return ResampleMethod.BICUBICSMOOTHER; }
        if (key === "bicubic_sharper" || key === "sharper") { return ResampleMethod.BICUBICSHARPER; }
        return ResampleMethod.BICUBIC;
    },

    _changeMode: function (name) {
        var key = String(name || "rgb").toLowerCase();
        if (key === "cmyk") { return ChangeMode.CMYK; }
        if (key === "gray" || key === "grayscale" || key === "grey") { return ChangeMode.GRAYSCALE; }
        if (key === "lab") { return ChangeMode.LAB; }
        if (key === "bitmap") { return ChangeMode.BITMAP; }
        if (key === "indexed" || key === "indexedcolor") { return ChangeMode.INDEXEDCOLOR; }
        if (key === "multichannel") { return ChangeMode.MULTICHANNEL; }
        return ChangeMode.RGB;
    }
};
