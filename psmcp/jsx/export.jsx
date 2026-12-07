/* ============================================================
 * Photoshop MCP - export.jsx
 * 输出域：画布预览（返回给 AI 看）/ 文档导出 / 图层批量导出
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains["export"] = {
    /* 生成一张缩略图，供 AI 观察当前画布 */
    preview: function (a) {
        var doc = PS.docByRef(a.document);
        var path = String(a.path || "");
        if (!path) {
            throw new Error("preview 需要提供输出路径 path");
        }
        var maxSize = PS.n(a.max_size, 1200);
        var dup = doc.duplicate("__psmcp_preview__", false);
        try {
            dup.mergeVisibleLayers();
            var w = PS.px(dup.width);
            var h = PS.px(dup.height);
            var fit = PS.fitSize(w, h, maxSize);
            if (fit.scale !== 1) {
                dup.resizeImage(PS.unit(fit.width), PS.unit(fit.height), null, ResampleMethod.BICUBIC);
            }
            var file = new File(path);
            PS.ensureFolder(file);
            var options = new PNGSaveOptions();
            options.compression = 6;
            dup.saveAs(file, options, true, Extension.LOWERCASE);
            var result = {
                path: String(file.fsName),
                width: PS.r2(PS.px(dup.width)),
                height: PS.r2(PS.px(dup.height)),
                originalWidth: PS.r2(w),
                originalHeight: PS.r2(h),
                scale: PS.r2(fit.scale),
                document: doc.name,
                layers: doc.layers.length
            };
            dup.close(SaveOptions.DONOTSAVECHANGES);
            return result;
        } catch (error) {
            try {
                dup.close(SaveOptions.DONOTSAVECHANGES);
            } catch (eClose) {
            }
            throw error;
        }
    },

    /* 批量导出顶层图层为 PNG */
    layers: function (a) {
        var doc = PS.docByRef(a.document);
        var folder = new Folder(a.output_dir);
        if (!folder.exists) {
            folder.create();
        }
        var limit = Math.min(doc.layers.length, Math.round(PS.n(a.limit, 30)));
        var includeHidden = PS.b(a.include_hidden, false);
        var trim = PS.b(a.trim, true);
        var scale = PS.n(a.scale, 1);
        var results = [];
        var total = doc.layers.length;

        for (var i = 0; i < limit; i++) {
            var source = doc.layers[i];
            if (!includeHidden && !source.visible) {
                continue;
            }
            var dup = doc.duplicate("__psmcp_layer__", false);
            var fileName = "";
            try {
                for (var j = 0; j < dup.layers.length; j++) {
                    dup.layers[j].visible = (j === i);
                }
                try {
                    dup.mergeVisibleLayers();
                } catch (eMerge) {
                }
                if (trim) {
                    try {
                        dup.trim(TrimType.TRANSPARENT, true, true, true, true);
                    } catch (eTrim) {
                    }
                }
                if (scale !== 1) {
                    dup.resizeImage(
                        PS.unit(PS.px(dup.width) * scale),
                        PS.unit(PS.px(dup.height) * scale),
                        null,
                        ResampleMethod.BICUBIC
                    );
                }
                var index = i + 1;
                var prefix = index < 10 ? "0" + index : String(index);
                fileName = prefix + "_" + PS.safeFileName(source.name, "layer") + ".png";
                var file = new File(folder.fsName + "/" + fileName);
                var options = new PNGSaveOptions();
                options.compression = 6;
                dup.saveAs(file, options, true, Extension.LOWERCASE);
                results.push({
                    index: i,
                    name: source.name,
                    path: String(file.fsName),
                    width: PS.r2(PS.px(dup.width)),
                    height: PS.r2(PS.px(dup.height)),
                    sizeBytes: file.exists ? file.length : 0
                });
            } catch (error) {
                PS.note("导出图层失败：" + source.name + " -> " + error.message);
            } finally {
                try {
                    dup.close(SaveOptions.DONOTSAVECHANGES);
                } catch (eClose) {
                }
            }
        }

        return {
            outputDir: String(folder.fsName),
            exported: results.length,
            skippedHidden: includeHidden ? 0 : null,
            totalTopLayers: total,
            files: results
        };
    }
};
