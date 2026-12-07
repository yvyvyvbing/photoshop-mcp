/* ============================================================
 * Photoshop MCP - layer.jsx
 * 图层域：查询 / 新建 / 选择 / 修改 / 删除 / 排序 / 编组 /
 *         蒙版 / 剪贴蒙版 / 智能对象 / 置入
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains.layer = {
    list: function (a) {
        var doc = PS.docByRef(a.document);
        var entries = PS.collectLayers(doc);
        var items = [];
        for (var i = 0; i < entries.length; i++) {
            var info = PS.layerInfoShallow(entries[i].layer, entries[i].depth);
            info.parent = entries[i].parent === doc ? null : entries[i].parent.name;
            items.push(info);
        }
        return {
            document: doc.name,
            activeLayer: doc.activeLayer ? { id: doc.activeLayer.id, name: doc.activeLayer.name } : null,
            count: items.length,
            layers: items
        };
    },

    get: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        var depth = 0;
        var parent = layer.parent;
        while (parent && parent !== doc) {
            depth++;
            parent = parent.parent;
        }
        return PS.layerInfo(layer, depth, doc);
    },

    add: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = doc.artLayers.add();
        if (a.name) {
            layer.name = String(a.name);
        }
        if (a.blend) {
            layer.blendMode = PS.blend(a.blend);
        }
        if (a.opacity !== null && a.opacity !== undefined) {
            layer.opacity = PS.n(a.opacity, 100);
        }
        if (a.fill_opacity !== null && a.fill_opacity !== undefined) {
            layer.fillOpacity = PS.n(a.fill_opacity, 100);
        }
        if (a.visible === false) {
            layer.visible = false;
        }
        if (a.above) {
            var ref = PS.findLayer(a.above, doc);
            if (ref.id !== layer.id) {
                layer.move(ref, ElementPlacement.PLACEBEFORE);
            }
        } else if (a.to_top) {
            var top = doc.layers[0];
            if (top.id !== layer.id) {
                layer.move(top, ElementPlacement.PLACEBEFORE);
            }
        }
        doc.activeLayer = layer;
        return PS.layerInfoShallow(layer, 0);
    },

    select: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        doc.activeLayer = layer;
        return PS.layerInfoShallow(layer, 0);
    },

    update: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        var changed = [];

        if (a.name !== null && a.name !== undefined && a.name !== "") {
            layer.name = String(a.name);
            changed.push("name");
        }
        if (a.visible !== null && a.visible !== undefined) {
            layer.visible = PS.b(a.visible, true);
            changed.push("visible");
        }
        if (a.opacity !== null && a.opacity !== undefined) {
            layer.opacity = PS.n(a.opacity, 100);
            changed.push("opacity");
        }
        if (a.fill_opacity !== null && a.fill_opacity !== undefined) {
            try {
                layer.fillOpacity = PS.n(a.fill_opacity, 100);
                changed.push("fillOpacity");
            } catch (eFill) {
            }
        }
        if (a.blend) {
            layer.blendMode = PS.blend(a.blend);
            changed.push("blendMode");
        }
        if (a.locked !== null && a.locked !== undefined && layer.typename === "ArtLayer") {
            layer.allLocked = PS.b(a.locked, false);
            changed.push("locked");
        }
        if (a.clipped !== null && a.clipped !== undefined && layer.typename === "ArtLayer") {
            layer.grouped = PS.b(a.clipped, false);
            changed.push("clipped");
        }
        return { layer: PS.layerInfoShallow(layer, 0), changed: changed };
    },

    remove: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        var name = layer.name;
        if (layer.typename === "ArtLayer" && layer.isBackgroundLayer) {
            throw new Error("不能删除背景图层，请先转换为普通图层或使用 ps_doc_flatten");
        }
        layer.remove();
        return { removed: name, remaining: doc.layers.length };
    },

    duplicate: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        var copy = layer.duplicate();
        if (a.name) {
            copy.name = String(a.name);
        }
        doc.activeLayer = copy;
        return PS.layerInfoShallow(copy, 0);
    },

    move: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);

        if (a.to_index !== null && a.to_index !== undefined) {
            var siblings = layer.parent.layers;
            var index = Math.round(PS.n(a.to_index, 0));
            if (index < 0) { index = 0; }
            if (index > siblings.length - 1) { index = siblings.length - 1; }
            var targetIndex = siblings[index];
            if (targetIndex.id !== layer.id) {
                layer.move(targetIndex, ElementPlacement.PLACEBEFORE);
            }
        } else if (a.above) {
            var aboveLayer = PS.findLayer(a.above, doc);
            if (aboveLayer.id !== layer.id) {
                layer.move(aboveLayer, ElementPlacement.PLACEBEFORE);
            }
        } else if (a.below) {
            var belowLayer = PS.findLayer(a.below, doc);
            if (belowLayer.id !== layer.id) {
                layer.move(belowLayer, ElementPlacement.PLACEAFTER);
            }
        } else if (a.to_group) {
            var group = PS.findLayer(a.to_group, doc);
            if (group.typename !== "LayerSet") {
                throw new Error("目标不是图层组：" + a.to_group);
            }
            layer.move(group, ElementPlacement.INSIDE);
        } else if (PS.b(a.to_top, false)) {
            var top = doc.layers[0];
            if (top.id !== layer.id) {
                layer.move(top, ElementPlacement.PLACEBEFORE);
            }
        } else if (PS.b(a.to_bottom, false)) {
            var bottom = doc.layers[doc.layers.length - 1];
            if (bottom.id !== layer.id) {
                layer.move(bottom, ElementPlacement.PLACEAFTER);
            }
        } else {
            throw new Error("请提供 to_index / above / below / to_group / to_top / to_bottom 之一");
        }
        return PS.layerInfoShallow(layer, 0);
    },

    group: function (a) {
        var doc = PS.docByRef(a.document);
        var names = a.layers || [];
        if (!names || names.length === 0) {
            throw new Error("layers 不能为空");
        }
        var resolved = [];
        for (var i = 0; i < names.length; i++) {
            resolved.push(PS.findLayer(names[i], doc));
        }
        var group = doc.layerSets.add();
        group.name = a.name || "组";
        /* 反向移动，保持传入顺序（INSIDE 会插到组顶部） */
        for (var j = resolved.length - 1; j >= 0; j--) {
            resolved[j].move(group, ElementPlacement.INSIDE);
        }
        doc.activeLayer = group;
        return PS.layerInfoShallow(group, 0);
    },

    ungroup: function (a) {
        var doc = PS.docByRef(a.document);
        var group = PS.findLayer(a.layer, doc);
        if (group.typename !== "LayerSet") {
            throw new Error("目标不是图层组：" + a.layer);
        }
        /* 逐个移到组的上方，最后删掉空组，保持原有视觉顺序 */
        var guard = 0;
        while (group.layers.length > 0 && guard < 1000) {
            group.layers[0].move(group, ElementPlacement.PLACEBEFORE);
            guard++;
        }
        group.remove();
        return { ungrouped: true, moved: guard, remaining: doc.layers.length };
    },

    merge_down: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        doc.activeLayer = layer;
        layer.merge();
        return PS.layerInfoShallow(doc.activeLayer, 0);
    },

    mask: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        doc.activeLayer = layer;
        var action = String(a.action || "reveal_all").toLowerCase();

        if (action === "delete") {
            if (layer.typename !== "ArtLayer") {
                throw new Error("图层组不支持直接删除蒙版");
            }
            var refChannel = new ActionReference();
            refChannel.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
            var selectDesc = new ActionDescriptor();
            selectDesc.putReference(charIDToTypeID("null"), refChannel);
            executeAction(charIDToTypeID("slct"), selectDesc, DialogModes.NO);

            var delRef = new ActionReference();
            delRef.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
            var delDesc = new ActionDescriptor();
            delDesc.putReference(charIDToTypeID("null"), delRef);
            delDesc.putBoolean(charIDToTypeID("Aply"), PS.b(a.apply, false));
            executeAction(charIDToTypeID("Dlt "), delDesc, DialogModes.NO);
            return { action: "delete", layer: layer.name };
        }

        var using = "RvlA";
        if (action === "hide_all") {
            using = "HdAl";
        } else if (action === "from_selection" || action === "hide_selection") {
            if (!PS.hasSelection(doc)) {
                throw new Error("当前没有选区，无法从选区创建蒙版");
            }
            using = action === "hide_selection" ? "HdSl" : "RvlS";
        }

        var desc = new ActionDescriptor();
        desc.putClass(charIDToTypeID("Nw  "), charIDToTypeID("Chnl"));
        var ref = new ActionReference();
        ref.putEnumerated(charIDToTypeID("Chnl"), charIDToTypeID("Chnl"), charIDToTypeID("Msk "));
        desc.putReference(charIDToTypeID("At  "), ref);
        desc.putEnumerated(charIDToTypeID("Usng"), charIDToTypeID("UsrM"), charIDToTypeID(using));
        try {
            executeAction(charIDToTypeID("Mk  "), desc, DialogModes.NO);
        } catch (eMask) {
            throw new Error(
                "创建蒙版失败（" + action + "）：" + eMask.message +
                "。若该图层已有蒙版，请先 action=delete 删除旧蒙版"
            );
        }

        return { action: action, layer: layer.name };
    },

    clip: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        var enable = PS.b(a.enable, true);
        if (layer.typename !== "ArtLayer") {
            throw new Error("只有普通图层可以创建剪贴蒙版");
        }
        layer.grouped = enable;
        return { layer: layer.name, clipped: enable };
    },

    smart_object: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        doc.activeLayer = layer;
        executeAction(stringIDToTypeID("newPlacedLayer"), undefined, DialogModes.NO);
        return PS.layerInfoShallow(doc.activeLayer, 0);
    },

    rasterize: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.findLayer(a.layer, doc);
        if (layer.typename !== "ArtLayer") {
            throw new Error("图层组无法栅格化");
        }
        layer.rasterize(RasterizeType.ENTIRELAYER);
        return PS.layerInfoShallow(layer, 0);
    },

    place: function (a) {
        var doc = PS.docByRef(a.document);
        var file = new File(a.path);
        if (!file.exists) {
            throw new Error("文件不存在：" + a.path);
        }
        var desc = new ActionDescriptor();
        desc.putPath(charIDToTypeID("null"), file);
        desc.putEnumerated(charIDToTypeID("FTcs"), charIDToTypeID("QCSt"), charIDToTypeID("Qcsa"));
        executeAction(charIDToTypeID("Plc "), desc, DialogModes.NO);

        var placed = doc.activeLayer;
        if (a.name) {
            placed.name = String(a.name);
        }
        return PS.layerInfoShallow(placed, 0);
    }
};
