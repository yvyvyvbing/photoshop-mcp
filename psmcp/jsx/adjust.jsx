/* ============================================================
 * Photoshop MCP - adjust.jsx
 * 调色域：亮度对比度 / 色阶 / 曲线 / 色相饱和度 / 色彩平衡 /
 *         反相 / 去色 / 色调分离 / 阈值 / 自动对比度 等
 *
 * 2026 版限制：
 *  - ArtLayer.adjustHueSaturation / adjustPosterize 等已从 DOM 移除（部分仍可动态调用）；
 *  - 脚本无法用 ActionManager 创建调整图层（Mk adjustmentLayer / contentLayer 均报错），
 *    因此 layer_add 采用“复制图层 + 应用同等调整”的方式，保证原图层不被破坏。
 * ============================================================ */
PS.domains = PS.domains || {};

PS.triple = function (value) {
    var out = [0, 0, 0];
    if (!value) {
        return out;
    }
    for (var i = 0; i < 3; i++) {
        out[i] = PS.n(value[i], 0);
    }
    return out;
};

/* 2026 版 ArtLayer.adjustHueSaturation 已移除，改用 HStr 动作 */
PS.applyHueSaturation = function (hue, saturation, lightness, colorize) {
    var desc = new ActionDescriptor();
    desc.putBoolean(charIDToTypeID("Clrz"), PS.b(colorize, false));
    var list = new ActionList();
    var channel = new ActionDescriptor();
    channel.putInteger(charIDToTypeID("H   "), Math.round(PS.n(hue, 0)));
    channel.putInteger(charIDToTypeID("Strt"), Math.round(PS.n(saturation, 0)));
    channel.putInteger(charIDToTypeID("Lght"), Math.round(PS.n(lightness, 0)));
    list.putObject(charIDToTypeID("Hst2"), channel);
    desc.putList(charIDToTypeID("Adjs"), list);
    executeAction(charIDToTypeID("HStr"), desc, DialogModes.NO);
};

/* 把一组调色参数应用到指定像素图层 */
PS.applyAdjustmentTo = function (layer, a, type) {
    if (type === "brightness_contrast" || type === "brightness") {
        layer.adjustBrightnessContrast(PS.n(a.brightness, 0), PS.n(a.contrast, 0));
    } else if (type === "levels") {
        layer.adjustLevels(
            PS.n(a.input_start, 0),
            PS.n(a.input_end, 255),
            PS.n(a.gamma, 1),
            PS.n(a.output_start, 0),
            PS.n(a.output_end, 255)
        );
    } else if (type === "curves") {
        if (!a.points || a.points.length < 2) {
            throw new Error("curves 需要至少 2 个控制点，例如 [[0,0],[128,140],[255,255]]");
        }
        layer.adjustCurves(a.points);
    } else if (type === "hue_saturation" || type === "hue") {
        PS.applyHueSaturation(a.hue, a.saturation, a.lightness, a.colorize);
    } else if (type === "color_balance") {
        layer.adjustColorBalance(
            PS.triple(a.shadows),
            PS.triple(a.midtones),
            PS.triple(a.highlights),
            PS.b(a.preserve_luminosity, true)
        );
    } else if (type === "invert") {
        layer.invert();
    } else if (type === "desaturate" || type === "grayscale") {
        layer.desaturate();
    } else if (type === "equalize") {
        layer.equalize();
    } else if (type === "posterize") {
        layer.posterize(Math.round(PS.n(a.levels, 4)));
    } else if (type === "threshold") {
        layer.threshold(Math.round(PS.n(a.level, 128)));
    } else if (type === "auto_contrast") {
        layer.autoContrast();
    } else if (type === "auto_levels") {
        layer.autoLevels();
    } else if (type === "vibrance") {
        /* 没有破坏性“自然饱和度”接口，用饱和度近似 */
        PS.applyHueSaturation(0, PS.n(a.vibrance, 0) + PS.n(a.saturation, 0), 0, false);
    } else {
        throw new Error("不支持的调整类型：" + type);
    }
};

PS.ADJUST_LABELS = {
    brightness_contrast: "亮度对比度",
    brightness: "亮度对比度",
    levels: "色阶",
    curves: "曲线",
    hue_saturation: "色相饱和度",
    hue: "色相饱和度",
    color_balance: "色彩平衡",
    invert: "反相",
    desaturate: "去色",
    grayscale: "去色",
    equalize: "色调均化",
    posterize: "色调分离",
    threshold: "阈值",
    auto_contrast: "自动对比度",
    auto_levels: "自动色阶",
    vibrance: "自然饱和度"
};

PS.domains.adjust = {
    apply: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.requirePixelContent(layer, "调色");
        doc.activeLayer = layer;
        var type = String(a.type || "").toLowerCase();

        try {
            PS.applyAdjustmentTo(layer, a, type);
        } catch (error) {
            throw new Error("调整失败（" + type + "）：" + error.message);
        }

        return { applied: type, layer: PS.layerInfoShallow(layer, 0) };
    },

    /* 复制图层后应用调整：原图层保持不变，效果等同于一个可随时删除的调整层 */
    layer_add: function (a) {
        var doc = PS.docByRef(a.document);
        var type = String(a.type || "").toLowerCase();

        if (type === "solid_color" || type === "color_fill") {
            var fillLayer = doc.artLayers.add();
            fillLayer.name = a.name || "纯色填充";
            doc.activeLayer = fillLayer;
            doc.selection.selectAll();
            doc.selection.fill(PS.color(a.color || "#ffffff"), PS.colorBlend("normal"), 100, false);
            doc.selection.deselect();
            if (a.opacity !== null && a.opacity !== undefined) {
                fillLayer.opacity = PS.n(a.opacity, 100);
            }
            if (a.blend) {
                fillLayer.blendMode = PS.blend(a.blend);
            }
            return {
                mode: "pixel_fill",
                note: "当前版本无法脚本创建纯色填充图层，已改为填充像素图层（可用不透明度/混合模式调整）",
                layer: PS.layerInfoShallow(fillLayer, 0)
            };
        }

        var base = PS.layerOrActive(a.layer, doc);
        if (!PS.isPixelLayer(base)) {
            throw new Error("图层“" + base.name + "”不是像素图层，无法复制后调色；请先栅格化");
        }
        if (!PS.hasContent(base)) {
            throw new Error("图层“" + base.name + "”是空的，无法创建调整副本");
        }

        var label = PS.ADJUST_LABELS[type] || type;
        var copy = base.duplicate();
        copy.name = a.name || (base.name + " - " + label);
        doc.activeLayer = copy;

        try {
            PS.applyAdjustmentTo(copy, a, type);
        } catch (error) {
            try {
                copy.remove();
            } catch (eRemove) {
            }
            throw new Error("创建调整副本失败（" + type + "）：" + error.message);
        }

        if (a.opacity !== null && a.opacity !== undefined) {
            copy.opacity = PS.n(a.opacity, 100);
        }
        if (a.blend) {
            copy.blendMode = PS.blend(a.blend);
        }
        if (PS.b(a.clip_to_layer, false)) {
            try {
                copy.grouped = true;
            } catch (eClip) {
                PS.note("当前图层无法创建剪贴蒙版");
            }
        }
        doc.activeLayer = copy;
        return {
            mode: "baked_duplicate",
            note: "当前 Photoshop 版本禁止脚本创建调整图层，已复制图层并应用同等调整（原图层未改动，删除该副本即可还原）",
            layer: PS.layerInfoShallow(copy, 0)
        };
    }
};
