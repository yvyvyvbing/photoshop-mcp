/* ============================================================
 * Photoshop MCP - text.jsx
 * 文字域：新建文字图层 / 修改文字属性 / 字体查询
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains.text = {
    add: function (a) {
        var doc = PS.docByRef(a.document);
        var content = String(a.content === null || a.content === undefined ? "" : a.content);
        if (PS.trim(content) === "") {
            throw new Error("content 不能为空");
        }

        var layer = doc.artLayers.add();
        layer.kind = LayerKind.TEXT;
        var ti = layer.textItem;

        var boxed = PS.n(a.box_width, 0) > 0 && PS.n(a.box_height, 0) > 0;
        ti.kind = boxed ? TextType.PARAGRAPHTEXT : TextType.POINTTEXT;
        ti.contents = content;

        var sizePt = PS.textSizeToPt(a.size, a.size_unit, doc);
        try {
            ti.size = UnitValue(sizePt, "pt");
        } catch (eSize) {
            PS.note("字号设置失败：" + eSize.message);
        }

        if (a.font) {
            try {
                ti.font = String(a.font);
            } catch (eFont) {
                PS.note("字体不可用：" + a.font + "（已使用当前默认字体）");
            }
        }

        if (a.color) {
            try {
                ti.color = PS.color(a.color);
            } catch (eColor) {
                PS.note("文字颜色设置失败：" + eColor.message);
            }
        }

        ti.justification = PS.domains.text._justification(a.justification);
        ti.antiAliasMethod = AntiAlias.SHARP;

        if (a.tracking !== null && a.tracking !== undefined) {
            ti.tracking = Math.round(PS.n(a.tracking, 0));
        }
        if (a.auto_leading === false && a.leading !== null && a.leading !== undefined) {
            ti.useAutoLeading = false;
            ti.leading = UnitValue(PS.textSizeToPt(a.leading, a.size_unit, doc), "pt");
        } else if (a.auto_leading === true) {
            ti.useAutoLeading = true;
        }
        if (a.bold) {
            try {
                ti.fauxBold = true;
            } catch (eBold) {
            }
        }
        if (a.italic) {
            try {
                ti.fauxItalic = true;
            } catch (eItalic) {
            }
        }
        if (a.underline) {
            try {
                ti.underline = true;
            } catch (eUnderline) {
            }
        }
        if (a.vertical) {
            try {
                ti.direction = Direction.VERTICAL;
            } catch (eVertical) {
                PS.note("竖排文字设置失败：" + eVertical.message);
            }
        }

        var x = PS.n(a.x, 0);
        var y = PS.n(a.y, 0);
        if (boxed) {
            ti.width = PS.unit(PS.n(a.box_width, 400));
            ti.height = PS.unit(PS.n(a.box_height, 200));
            ti.position = [PS.unit(x), PS.unit(y)];
        } else {
            var anchor = String(a.anchor || "top-left").toLowerCase();
            var baselineY = y;
            if (anchor !== "baseline") {
                var sizePx = sizePt * PS.n(doc.resolution, 72) / 72;
                baselineY = y + sizePx * 0.84;
            }
            ti.position = [PS.unit(x), PS.unit(baselineY)];
        }

        var name = a.name ? String(a.name) : PS.trim(content).substring(0, 24);
        layer.name = name || "文字";

        if (a.blend) {
            layer.blendMode = PS.blend(a.blend);
        }
        if (a.opacity !== null && a.opacity !== undefined) {
            layer.opacity = PS.n(a.opacity, 100);
        }
        if (PS.n(a.rotation, 0) !== 0) {
            layer.rotate(PS.n(a.rotation, 0), AnchorPosition.MIDDLECENTER);
        }

        doc.activeLayer = layer;
        return PS.layerInfo(layer, 0, doc);
    },

    update: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename !== "ArtLayer" || layer.kind !== LayerKind.TEXT) {
            throw new Error("目标图层不是文字图层：" + layer.name);
        }
        var ti = layer.textItem;
        var changed = [];

        if (a.content !== null && a.content !== undefined) {
            ti.contents = String(a.content);
            changed.push("content");
        }
        if (a.font) {
            try {
                ti.font = String(a.font);
                changed.push("font");
            } catch (eFont) {
                PS.note("字体不可用：" + a.font);
            }
        }
        if (a.size !== null && a.size !== undefined) {
            ti.size = UnitValue(PS.textSizeToPt(a.size, a.size_unit, doc), "pt");
            changed.push("size");
        }
        if (a.color) {
            ti.color = PS.color(a.color);
            changed.push("color");
        }
        if (a.justification) {
            ti.justification = PS.domains.text._justification(a.justification);
            changed.push("justification");
        }
        if (a.tracking !== null && a.tracking !== undefined) {
            ti.tracking = Math.round(PS.n(a.tracking, 0));
            changed.push("tracking");
        }
        if (a.leading !== null && a.leading !== undefined) {
            ti.useAutoLeading = false;
            ti.leading = UnitValue(PS.textSizeToPt(a.leading, a.size_unit, doc), "pt");
            changed.push("leading");
        }
        if (a.auto_leading !== null && a.auto_leading !== undefined) {
            ti.useAutoLeading = PS.b(a.auto_leading, true);
            changed.push("autoLeading");
        }
        if (a.bold !== null && a.bold !== undefined) {
            ti.fauxBold = PS.b(a.bold, false);
            changed.push("bold");
        }
        if (a.italic !== null && a.italic !== undefined) {
            ti.fauxItalic = PS.b(a.italic, false);
            changed.push("italic");
        }
        if (a.underline !== null && a.underline !== undefined) {
            ti.underline = PS.b(a.underline, false);
            changed.push("underline");
        }
        if (a.x !== null && a.x !== undefined || a.y !== null && a.y !== undefined) {
            var oldPos = ti.position;
            var nx = (a.x === null || a.x === undefined) ? PS.px(oldPos[0]) : PS.n(a.x, 0);
            var ny = (a.y === null || a.y === undefined) ? PS.px(oldPos[1]) : PS.n(a.y, 0);
            ti.position = [PS.unit(nx), PS.unit(ny)];
            changed.push("position");
        }
        if (a.name) {
            layer.name = String(a.name);
            changed.push("name");
        }
        if (a.opacity !== null && a.opacity !== undefined) {
            layer.opacity = PS.n(a.opacity, 100);
            changed.push("opacity");
        }
        if (a.blend) {
            layer.blendMode = PS.blend(a.blend);
            changed.push("blendMode");
        }

        return { layer: PS.layerInfo(layer, 0, doc), changed: changed };
    },

    fonts: function (a) {
        var keyword = String(a.keyword || "").toLowerCase();
        var limit = Math.round(PS.n(a.limit, 40));
        var fonts = [];
        var total = app.fonts.length;
        for (var i = 0; i < total && fonts.length < limit; i++) {
            var font = app.fonts[i];
            var family = String(font.family);
            var style = String(font.style);
            var psName = String(font.postScriptName);
            if (keyword) {
                var haystack = (family + " " + style + " " + psName).toLowerCase();
                if (haystack.indexOf(keyword) < 0) {
                    continue;
                }
            }
            fonts.push({ family: family, style: style, postScriptName: psName });
        }
        return { total: total, returned: fonts.length, fonts: fonts };
    },

    _justification: function (name) {
        var key = String(name || "left").toLowerCase();
        if (key === "center" || key === "centre") { return Justification.CENTER; }
        if (key === "right") { return Justification.RIGHT; }
        if (key === "justify" || key === "justified") { return Justification.JUSTIFIED; }
        return Justification.LEFT;
    }
};
