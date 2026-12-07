/* ============================================================
 * Photoshop MCP - select.jsx
 * 选区域：全选 / 取消 / 反选 / 矩形 / 椭圆 / 多边形 /
 *         修改（羽化、扩展、收缩、平滑、边界）/ 主体抠图
 * ============================================================ */
PS.domains = PS.domains || {};

/* 2026 版 Selection.border 不可用，改用“外扩 - 内缩”的通道相减实现 */
PS.borderSelection = function (doc, amount) {
    var a = Math.max(1, Math.round(amount / 2));
    var src = doc.channels.add();
    doc.selection.store(src);
    doc.selection.load(src);
    doc.selection.expand(a);
    var outer = doc.channels.add();
    doc.selection.store(outer);
    doc.selection.load(src);
    doc.selection.contract(a);
    var inner = doc.channels.add();
    doc.selection.store(inner);
    try {
        doc.selection.load(outer);
        doc.selection.load(inner, SelectionType.DIMINISH);
    } finally {
        try { src.remove(); } catch (e1) {}
        try { outer.remove(); } catch (e2) {}
        try { inner.remove(); } catch (e3) {}
    }
};

PS.domains.select = {
    apply: function (a) {
        var doc = PS.docByRef(a.document);
        var action = String(a.action || "all").toLowerCase();

        if (action === "none" || action === "deselect") {
            doc.selection.deselect();
            return { action: "none", selection: null };
        }
        if (action === "all") {
            doc.selection.selectAll();
        } else if (action === "inverse" || action === "invert") {
            doc.selection.invert();
        } else if (action === "reselect") {
            doc.selection.reselect();
        } else if (action === "rect" || action === "rectangle") {
            var region = PS.rectRegion(PS.n(a.x, 0), PS.n(a.y, 0), PS.n(a.width, 100), PS.n(a.height, 100));
            PS.selectRegion(doc, region, "replace", PS.n(a.feather, 0));
        } else if (action === "ellipse" || action === "circle") {
            var rx = Math.abs(PS.n(a.width, 100)) / 2;
            var ry = Math.abs(PS.n(a.height, 100)) / 2;
            var ellipse = PS.ellipseRegion(PS.n(a.x, 0) + rx, PS.n(a.y, 0) + ry, rx, ry, 96);
            PS.selectRegion(doc, ellipse, "replace", PS.n(a.feather, 0));
        } else if (action === "polygon") {
            if (!a.points || a.points.length < 3) {
                throw new Error("polygon 需要至少 3 个 points");
            }
            PS.selectRegion(doc, PS.polygonRegion(a.points), "replace", PS.n(a.feather, 0));
        } else if (action === "subject" || action === "auto" || action === "cutout") {
            var desc = new ActionDescriptor();
            desc.putBoolean(stringIDToTypeID("sampleAllLayers"), PS.b(a.sample_all_layers, false));
            try {
                executeAction(stringIDToTypeID("autoCutout"), desc, DialogModes.NO);
            } catch (eCutout) {
                throw new Error("AI 主体选择失败（可能当前 Photoshop 版本不支持脚本调用，或需要联网）: " + eCutout.message);
            }
        } else {
            throw new Error("不支持的选区动作：" + action);
        }

        var info = PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null;
        return { action: action, selection: info };
    },

    modify: function (a) {
        var doc = PS.docByRef(a.document);
        PS.requireSelection(doc);
        var action = String(a.action || "feather").toLowerCase();
        var amount = PS.n(a.amount, 10);

        if (action === "feather") {
            doc.selection.feather(amount);
        } else if (action === "expand") {
            doc.selection.expand(amount);
        } else if (action === "contract") {
            doc.selection.contract(amount);
        } else if (action === "smooth") {
            doc.selection.smooth(amount);
        } else if (action === "border") {
            PS.borderSelection(doc, amount);
        } else if (action === "grow") {
            doc.selection.grow(amount, true);
        } else if (action === "similar") {
            doc.selection.similar(amount, true);
        } else {
            throw new Error("不支持的选区修改动作：" + action);
        }
        return {
            action: action,
            amount: amount,
            selection: PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null
        };
    },

    info: function (a) {
        var doc = PS.docByRef(a.document);
        var has = PS.hasSelection(doc);
        return {
            hasSelection: has,
            bounds: has ? PS.boundsInfo(doc.selection.bounds) : null,
            document: doc.name
        };
    },

    transform: function (a) {
        var doc = PS.docByRef(a.document);
        PS.requireSelection(doc);
        var bounds = PS.boundsInfo(doc.selection.bounds);
        if (!bounds) {
            throw new Error("当前没有选区");
        }
        var x = bounds.left;
        var y = bounds.top;
        var w = bounds.width;
        var h = bounds.height;
        var dx = PS.n(a.dx, 0);
        var dy = PS.n(a.dy, 0);
        var scaleX = PS.n(a.scale_x, 1);
        var scaleY = PS.n(a.scale_y, 1);

        if (PS.n(a.scale_x, 1) !== 1 || PS.n(a.scale_y, 1) !== 1) {
            var newW = Math.max(1, w * scaleX);
            var newH = Math.max(1, h * scaleY);
            x = x + (w - newW) / 2;
            y = y + (h - newH) / 2;
            w = newW;
            h = newH;
        }
        x += dx;
        y += dy;
        PS.selectRegion(doc, PS.rectRegion(x, y, w, h), "replace", 0);
        return { selection: PS.boundsInfo(doc.selection.bounds) };
    }
};
