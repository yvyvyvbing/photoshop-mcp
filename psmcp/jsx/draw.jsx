/* ============================================================
 * Photoshop MCP - draw.jsx
 * 绘制域：填充 / 渐变 / 形状 / 线条 / 折线 / 描边 / 取色 / 前景色
 * ============================================================ */
PS.domains = PS.domains || {};

PS.drawLayer = function (doc, a, fallbackName) {
    if (PS.b(a.new_layer, true)) {
        var layer = doc.artLayers.add();
        layer.name = a.name || fallbackName || "绘制";
        doc.activeLayer = layer;
        return layer;
    }
    var active = doc.activeLayer;
    if (!PS.isPixelLayer(active)) {
        var created = doc.artLayers.add();
        created.name = a.name || fallbackName || "绘制";
        doc.activeLayer = created;
        PS.note("当前图层（" + active.name + "）不是普通像素图层，已自动新建图层绘制");
        return created;
    }
    return active;
};

PS.shapeRegion = function (a) {
    var type = String(a.shape || "rect").toLowerCase();
    var x = PS.n(a.x, 0);
    var y = PS.n(a.y, 0);
    var w = PS.n(a.width, 100);
    var h = PS.n(a.height, 100);

    if (type === "rect" || type === "rectangle") {
        return PS.rectRegion(x, y, w, h);
    }
    if (type === "ellipse" || type === "circle" || type === "oval") {
        return PS.ellipseRegion(x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 96);
    }
    if (type === "polygon") {
        if (!a.points || a.points.length < 3) {
            throw new Error("polygon 需要至少 3 个 points");
        }
        return PS.polygonRegion(a.points);
    }
    throw new Error("不支持的形状：" + a.shape + "（rect / ellipse / polygon）");
};

PS.applyGradient = function (doc, fromColor, toColor, angle, type, opacity) {
    var gradType = "LnrG";
    var t = String(type || "linear").toLowerCase();
    if (t === "radial") { gradType = "RdlG"; }
    else if (t === "angle") { gradType = "AngG"; }
    else if (t === "reflected") { gradType = "RflC"; }
    else if (t === "diamond") { gradType = "Dmnd"; }

    var desc = new ActionDescriptor();
    desc.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), PS.n(opacity, 100));
    desc.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID("Nrml"));
    desc.putBoolean(charIDToTypeID("Dthr"), true);
    desc.putBoolean(charIDToTypeID("UsMs"), true);

    var gradDesc = new ActionDescriptor();
    gradDesc.putString(charIDToTypeID("Nm  "), "PSMCP Gradient");
    gradDesc.putEnumerated(charIDToTypeID("GrdF"), charIDToTypeID("GrdF"), charIDToTypeID("CstS"));
    gradDesc.putDouble(charIDToTypeID("Intr"), 4096);

    var colorStops = new ActionList();
    var stop1 = new ActionDescriptor();
    stop1.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.rgbDesc(fromColor));
    stop1.putEnumerated(charIDToTypeID("Type"), charIDToTypeID("Clry"), charIDToTypeID("UsrS"));
    stop1.putInteger(charIDToTypeID("Lctn"), 0);
    stop1.putInteger(charIDToTypeID("Mdpn"), 50);
    colorStops.putObject(charIDToTypeID("Clrt"), stop1);

    var stop2 = new ActionDescriptor();
    stop2.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), PS.rgbDesc(toColor));
    stop2.putEnumerated(charIDToTypeID("Type"), charIDToTypeID("Clry"), charIDToTypeID("UsrS"));
    stop2.putInteger(charIDToTypeID("Lctn"), 4096);
    stop2.putInteger(charIDToTypeID("Mdpn"), 50);
    colorStops.putObject(charIDToTypeID("Clrt"), stop2);
    gradDesc.putList(charIDToTypeID("Clrs"), colorStops);

    var transparencyStops = new ActionList();
    var t1 = new ActionDescriptor();
    t1.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), 100);
    t1.putInteger(charIDToTypeID("Lctn"), 0);
    t1.putInteger(charIDToTypeID("Mdpn"), 50);
    transparencyStops.putObject(charIDToTypeID("TrnS"), t1);
    var t2 = new ActionDescriptor();
    t2.putUnitDouble(charIDToTypeID("Opct"), charIDToTypeID("#Prc"), 100);
    t2.putInteger(charIDToTypeID("Lctn"), 4096);
    t2.putInteger(charIDToTypeID("Mdpn"), 50);
    transparencyStops.putObject(charIDToTypeID("TrnS"), t2);
    gradDesc.putList(charIDToTypeID("Trns"), transparencyStops);

    desc.putObject(charIDToTypeID("Grad"), charIDToTypeID("Grdn"), gradDesc);

    var angleDesc = new ActionDescriptor();
    angleDesc.putUnitDouble(charIDToTypeID("Hrzn"), charIDToTypeID("#Rlt"), 0);
    angleDesc.putUnitDouble(charIDToTypeID("Vrtc"), charIDToTypeID("#Rlt"), 1);
    angleDesc.putUnitDouble(charIDToTypeID("Angl"), charIDToTypeID("#Ang"), PS.n(angle, 90));
    desc.putObject(charIDToTypeID("Angl"), charIDToTypeID("Angl"), angleDesc);

    desc.putEnumerated(charIDToTypeID("Type"), charIDToTypeID("GrdT"), charIDToTypeID(gradType));
    executeAction(charIDToTypeID("Grdn"), desc, DialogModes.NO);
};

PS.domains.draw = {
    fill: function (a) {
        var doc = PS.docByRef(a.document);
        PS.drawLayer(doc, a, "填充");
        if (a.x !== null && a.x !== undefined) {
            var region = PS.rectRegion(PS.n(a.x, 0), PS.n(a.y, 0), PS.n(a.width, 100), PS.n(a.height, 100));
            PS.selectRegion(doc, region, "replace", PS.n(a.feather, 0));
        } else if (PS.b(a.use_selection, true) && !PS.hasSelection(doc)) {
            doc.selection.selectAll();
        }

        var color = PS.color(a.color || "#000000");
        var blend = PS.colorBlend(a.blend);
        var opacity = PS.n(a.opacity, 100);
        var preserve = PS.b(a.preserve_transparency, false);
        doc.selection.fill(color, blend, opacity, preserve);

        var filledLayer = doc.activeLayer;
        var selection = PS.hasSelection(doc) ? PS.boundsInfo(doc.selection.bounds) : null;
        if (PS.b(a.deselect, false)) {
            doc.selection.deselect();
        }
        return { layer: filledLayer.name, color: "#" + color.rgb.hexValue.toUpperCase(), opacity: opacity, selection: selection };
    },

    gradient: function (a) {
        var doc = PS.docByRef(a.document);
        PS.drawLayer(doc, a, "渐变");
        if (a.x !== null && a.x !== undefined) {
            var region = PS.rectRegion(PS.n(a.x, 0), PS.n(a.y, 0), PS.n(a.width, 100), PS.n(a.height, 100));
            PS.selectRegion(doc, region, "replace", PS.n(a.feather, 0));
        }
        PS.applyGradient(doc, a.color_from || "#000000", a.color_to || "#ffffff", a.angle, a.type, a.opacity);
        if (PS.b(a.deselect, false)) {
            doc.selection.deselect();
        }
        return {
            layer: doc.activeLayer.name,
            from: PS.hex(a.color_from || "#000000"),
            to: PS.hex(a.color_to || "#ffffff"),
            type: String(a.type || "linear"),
            angle: PS.n(a.angle, 90)
        };
    },

    /* Photoshop 2026 已移除 Grdn 动作事件，渐变改为“Python 渲染 PNG + 置入” */
    gradient_image: function (a) {
        var doc = PS.docByRef(a.document);
        var file = new File(a.path);
        if (!file.exists) {
            throw new Error("渐变图片不存在：" + a.path);
        }
        var rect = a.rect || null;
        var hadSelection = PS.hasSelection(doc);
        var maskChannel = null;
        if (hadSelection) {
            try {
                maskChannel = doc.channels.add();
                doc.selection.store(maskChannel);
            } catch (eStore) {
                maskChannel = null;
            }
        }

        var placeDesc = new ActionDescriptor();
        placeDesc.putPath(charIDToTypeID("null"), file);
        placeDesc.putEnumerated(charIDToTypeID("FTcs"), charIDToTypeID("QCSt"), charIDToTypeID("Qcsa"));
        executeAction(charIDToTypeID("Plc "), placeDesc, DialogModes.NO);

        var layer = doc.activeLayer;
        layer.name = a.name || "渐变";
        var b = PS.boundsInfo(layer.bounds);
        if (rect && b && b.width > 0 && b.height > 0) {
            layer.resize(
                PS.n(rect.width, b.width) / b.width * 100,
                PS.n(rect.height, b.height) / b.height * 100,
                AnchorPosition.TOPLEFT
            );
            var b2 = PS.boundsInfo(layer.bounds);
            layer.translate(
                PS.unit(PS.n(rect.left, 0) - b2.left),
                PS.unit(PS.n(rect.top, 0) - b2.top)
            );
        }
        layer.rasterize(RasterizeType.ENTIRELAYER);

        if (maskChannel) {
            try {
                doc.selection.load(maskChannel);
                doc.activeLayer = layer;
                var md = new ActionDescriptor();
                md.putClass(charIDToTypeID("Nw  "), charIDToTypeID("Chnl"));
                var ref = new ActionReference();
                ref.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
                md.putReference(charIDToTypeID("At  "), ref);
                md.putEnumerated(charIDToTypeID("Usng"), charIDToTypeID("UsrM"), charIDToTypeID("RvlS"));
                executeAction(charIDToTypeID("Mk  "), md, DialogModes.NO);
            } finally {
                try {
                    maskChannel.remove();
                } catch (eChannel) {
                }
            }
        }

        if (a.opacity !== null && a.opacity !== undefined) {
            layer.opacity = PS.n(a.opacity, 100);
        }
        if (a.blend) {
            layer.blendMode = PS.blend(a.blend);
        }
        if (PS.b(a.deselect, false)) {
            doc.selection.deselect();
        }

        return {
            layer: layer.name,
            type: String(a.type || "linear"),
            angle: PS.n(a.angle, 90),
            from: PS.hex(a.color_from || "#000000"),
            to: PS.hex(a.color_to || "#ffffff"),
            bounds: PS.boundsInfo(layer.bounds),
            masked: maskChannel !== null,
            opacity: PS.r2(layer.opacity)
        };
    },

    shape: function (a) {
        var doc = PS.docByRef(a.document);
        PS.drawLayer(doc, a, "形状");
        var region = PS.shapeRegion(a);
        PS.selectRegion(doc, region, "replace", PS.n(a.feather, 0));

        var fillColor = a.fill === null || a.fill === undefined ? "#000000" : String(a.fill).toLowerCase();
        if (fillColor !== "none" && fillColor !== "transparent" && fillColor !== "") {
            doc.selection.fill(
                PS.color(fillColor),
                PS.colorBlend(a.blend),
                PS.n(a.opacity, 100),
                PS.b(a.preserve_transparency, false)
            );
        }

        var strokeWidth = PS.n(a.stroke_width, 0);
        if (strokeWidth > 0) {
            var locName = String(a.stroke_location || "outside").toLowerCase();
            PS.applyStroke(doc, strokeWidth, locName, a.stroke || "#000000", 100, a.stroke_blend || "normal");
        }

        var bounds = PS.boundsInfo(doc.selection.bounds);
        if (PS.b(a.deselect, true)) {
            doc.selection.deselect();
        }
        return {
            layer: doc.activeLayer.name,
            shape: String(a.shape || "rect"),
            bounds: bounds,
            fill: fillColor === "none" ? null : PS.hex(fillColor),
            strokeWidth: strokeWidth
        };
    },

    line: function (a) {
        var doc = PS.docByRef(a.document);
        PS.drawLayer(doc, a, "线条");
        var points = [
            [PS.n(a.x1, 0), PS.n(a.y1, 0)],
            [PS.n(a.x2, 100), PS.n(a.y2, 100)]
        ];
        return PS.domains.draw._strokePolyline(doc, points, a, false);
    },

    polyline: function (a) {
        var doc = PS.docByRef(a.document);
        PS.drawLayer(doc, a, "画笔");
        var points = a.points || [];
        if (!points || points.length < 2) {
            throw new Error("points 至少需要 2 个点，例如 [[100,100],[200,150]]");
        }
        return PS.domains.draw._strokePolyline(doc, points, a, PS.b(a.closed, false));
    },

    stroke: function (a) {
        var doc = PS.docByRef(a.document);
        PS.requireSelection(doc);
        var name = String(a.location || "outside").toLowerCase();
        var result = PS.applyStroke(doc, PS.n(a.width, 4), name, a.color || "#000000", PS.n(a.opacity, 100), a.blend);
        return { width: result.width, location: result.location, color: PS.hex(a.color || "#000000") };
    },

    clear: function (a) {
        var doc = PS.docByRef(a.document);
        if (!PS.isPixelLayer(doc.activeLayer)) {
            throw new Error("当前图层不是普通像素图层，无法清除像素");
        }
        var hadSelection = PS.hasSelection(doc);
        if (!hadSelection) {
            if (!PS.b(a.all, true)) {
                throw new Error("当前没有选区；若想清空整个图层请传 all=true");
            }
            doc.selection.selectAll();
        }
        doc.selection.clear();
        if (!hadSelection) {
            doc.selection.deselect();
        }
        return { cleared: true, wholeLayer: !hadSelection };
    },

    eyedropper: function (a) {
        var doc = PS.docByRef(a.document);
        var x = PS.n(a.x, 0);
        var y = PS.n(a.y, 0);
        var sampler = doc.colorSamplers.add([PS.unit(x), PS.unit(y)]);
        var info;
        try {
            info = PS.colorInfo(sampler.color);
        } finally {
            try {
                sampler.remove();
            } catch (eRemove) {
            }
        }
        info.x = x;
        info.y = y;
        return info;
    },

    set_color: function (a) {
        var target = String(a.target || "foreground").toLowerCase();
        var color = PS.color(a.color || "#000000");
        if (target === "background") {
            app.backgroundColor = color;
        } else {
            app.foregroundColor = color;
        }
        return { target: target, color: "#" + color.rgb.hexValue.toUpperCase() };
    },

    get_color: function (a) {
        return {
            foreground: PS.colorInfo(app.foregroundColor),
            background: PS.colorInfo(app.backgroundColor)
        };
    },

    _strokePolyline: function (doc, points, a, closed) {
        var width = PS.n(a.width, 6);
        var radius = Math.max(0.5, width / 2);
        var px = [];
        for (var i = 0; i < points.length; i++) {
            px.push([PS.n(points[i][0], 0), PS.n(points[i][1], 0)]);
        }

        doc.selection.deselect();
        var first = true;

        var total = closed ? px.length : px.length - 1;
        for (var s = 0; s < total; s++) {
            var p1 = px[s];
            var p2 = px[(s + 1) % px.length];
            var dx = p2[0] - p1[0];
            var dy = p2[1] - p1[1];
            var len = Math.sqrt(dx * dx + dy * dy);
            if (len < 0.01) {
                continue;
            }
            var nx = -dy / len * radius;
            var ny = dx / len * radius;
            var quad = [
                [p1[0] + nx, p1[1] + ny],
                [p2[0] + nx, p2[1] + ny],
                [p2[0] - nx, p2[1] - ny],
                [p1[0] - nx, p1[1] - ny]
            ];
            PS.selectRegion(doc, quad, first ? "replace" : "extend", 0);
            first = false;
        }

        if (!closed) {
            for (var c = 0; c < px.length; c++) {
                var circle = PS.ellipseRegion(px[c][0], px[c][1], radius, radius, 48);
                PS.selectRegion(doc, circle, first ? "replace" : "extend", 0);
                first = false;
            }
        }

        if (first) {
            throw new Error("折线长度为 0，无法绘制");
        }

        if (PS.n(a.feather, 0) > 0) {
            try {
                doc.selection.feather(PS.n(a.feather, 0));
            } catch (eFeather) {
            }
        }

        var color = PS.color(a.color || "#000000");
        doc.selection.fill(color, PS.colorBlend(a.blend), PS.n(a.opacity, 100), false);
        var bounds = PS.boundsInfo(doc.selection.bounds);
        doc.selection.deselect();

        return {
            layer: doc.activeLayer.name,
            points: px.length,
            width: width,
            color: "#" + color.rgb.hexValue.toUpperCase(),
            bounds: bounds,
            closed: closed
        };
    }
};
