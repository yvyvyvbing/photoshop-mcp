/* ============================================================
 * Photoshop MCP - transform.jsx
 * 变换域：图层旋转 / 缩放 / 位移 / 翻转，画布旋转与翻转
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains.transform = {
    layer: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename === "LayerSet") {
            throw new Error("图层组暂不支持直接变换，请先对组内图层操作或栅格化");
        }
        doc.activeLayer = layer;
        var anchor = PS.anchor(a.anchor || "center");
        var done = [];

        if (PS.b(a.flip_h, false)) {
            layer.resize(-100, 100, anchor);
            done.push("flip_h");
        }
        if (PS.b(a.flip_v, false)) {
            layer.resize(100, -100, anchor);
            done.push("flip_v");
        }
        var scaleX = PS.n(a.scale_x, 1);
        var scaleY = PS.n(a.scale_y, 1);
        if (scaleX !== 1 || scaleY !== 1) {
            layer.resize(scaleX * 100, scaleY * 100, anchor);
            done.push("scale");
        }
        var rotate = PS.n(a.rotate, 0);
        if (rotate !== 0) {
            layer.rotate(rotate, anchor);
            done.push("rotate");
        }
        var dx = PS.n(a.dx, 0);
        var dy = PS.n(a.dy, 0);
        if (dx !== 0 || dy !== 0) {
            layer.translate(PS.unit(dx), PS.unit(dy));
            done.push("translate");
        }

        return {
            layer: PS.layerInfoShallow(layer, 0),
            operations: done,
            bounds: PS.boundsInfo(layer.bounds)
        };
    },

    canvas_rotate: function (a) {
        var doc = PS.docByRef(a.document);
        var angle = PS.n(a.angle, 90);
        doc.rotateCanvas(angle);
        return PS.docInfo(doc);
    },

    canvas_flip: function (a) {
        var doc = PS.docByRef(a.document);
        var direction = String(a.direction || "horizontal").toLowerCase();
        if (direction === "vertical" || direction === "v") {
            doc.flipCanvas(Direction.VERTICAL);
        } else {
            doc.flipCanvas(Direction.HORIZONTAL);
        }
        return PS.docInfo(doc);
    },

    /* 自由变换：按包围盒四角映射，适合把图层精确贴到某个区域 */
    fit_rect: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        if (layer.typename === "LayerSet") {
            throw new Error("图层组不支持自由变换");
        }
        var b = PS.boundsInfo(layer.bounds);
        if (!b || b.width <= 0 || b.height <= 0) {
            throw new Error("图层内容为空，无法变换");
        }
        var x = PS.n(a.x, 0);
        var y = PS.n(a.y, 0);
        var w = PS.n(a.width, b.width);
        var h = PS.n(a.height, b.height);
        if (w <= 0 || h <= 0) {
            throw new Error("目标宽高必须大于 0");
        }

        doc.activeLayer = layer;
        layer.resize(w / b.width * 100, h / b.height * 100, AnchorPosition.TOPLEFT);
        var b2 = PS.boundsInfo(layer.bounds);
        layer.translate(PS.unit(x - b2.left), PS.unit(y - b2.top));
        return { layer: PS.layerInfoShallow(layer, 0), bounds: PS.boundsInfo(layer.bounds) };
    }
};
