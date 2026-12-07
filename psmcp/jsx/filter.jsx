/* ============================================================
 * Photoshop MCP - filter.jsx
 * 滤镜域：高斯模糊 / 动感模糊 / 径向模糊 / 智能模糊 /
 *         锐化 / USM 锐化 / 杂色 / 蒙尘划痕 / 高反差保留 /
 *         最大值 / 最小值 / 位移 / 旋转扭曲 / 挤压 / 球面化 /
 *         波纹 / 波浪 / 锯齿 / 镜头光晕 / 云彩
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains.filter = {
    apply: function (a) {
        var doc = PS.docByRef(a.document);
        var layer = PS.layerOrActive(a.layer, doc);
        PS.requirePixelContent(layer, "加滤镜");
        doc.activeLayer = layer;
        var type = String(a.type || "").toLowerCase();

        var bounds = PS.boundsInfo(layer.bounds);
        var centerX = bounds ? bounds.left + bounds.width / 2 : PS.px(doc.width) / 2;
        var centerY = bounds ? bounds.top + bounds.height / 2 : PS.px(doc.height) / 2;

        try {
            if (type === "gaussian_blur" || type === "blur") {
                layer.applyGaussianBlur(PS.n(a.radius, 5));
            } else if (type === "motion_blur") {
                layer.applyMotionBlur(PS.n(a.angle, 0), PS.n(a.distance, 20));
            } else if (type === "radial_blur") {
                var method = String(a.method || "zoom").toLowerCase() === "spin"
                    ? RadialBlurMethod.SPIN
                    : RadialBlurMethod.ZOOM;
                layer.applyRadialBlur(PS.n(a.amount, 10), method, RadialBlurQuality.BEST, [centerX, centerY]);
            } else if (type === "smart_blur") {
                layer.applySmartBlur(PS.n(a.radius, 5), PS.n(a.threshold, 25), SmartBlurQuality.HIGH, SmartBlurMode.NORMAL);
            } else if (type === "unsharp_mask" || type === "usm") {
                layer.applyUnSharpMask(PS.n(a.amount, 100), PS.n(a.radius, 1), PS.n(a.threshold, 0));
            } else if (type === "sharpen") {
                layer.applySharpen();
            } else if (type === "sharpen_edges") {
                layer.applySharpenEdges();
            } else if (type === "sharpen_more") {
                layer.applySharpenMore();
            } else if (type === "add_noise" || type === "noise") {
                var distribution = String(a.distribution || "gaussian").toLowerCase() === "uniform"
                    ? NoiseDistribution.UNIFORM
                    : NoiseDistribution.GAUSSIAN;
                layer.applyAddNoise(PS.n(a.amount, 10), distribution, PS.b(a.monochromatic, false));
            } else if (type === "median") {
                layer.applyMedianNoise(PS.n(a.radius, 2));
            } else if (type === "dust_scratches" || type === "dust") {
                layer.applyDustAndScratches(PS.n(a.radius, 2), PS.n(a.threshold, 0));
            } else if (type === "high_pass") {
                layer.applyHighPass(PS.n(a.radius, 10));
            } else if (type === "maximum") {
                layer.applyMaximum(PS.n(a.radius, 2));
            } else if (type === "minimum") {
                layer.applyMinimum(PS.n(a.radius, 2));
            } else if (type === "offset") {
                layer.applyOffset(
                    PS.n(a.dx, 0),
                    PS.n(a.dy, 0),
                    String(a.undefined_areas || "wrap").toLowerCase() === "repeat"
                        ? OffsetUndefinedAreas.REPEATEDGEPIXELS
                        : OffsetUndefinedAreas.WRAPAROUND
                );
            } else if (type === "twirl") {
                layer.applyTwirl(PS.n(a.angle, 60));
            } else if (type === "pinch") {
                layer.applyPinch(PS.n(a.amount, 50));
            } else if (type === "spherize") {
                layer.applySpherize(PS.n(a.amount, 50), SpherizeMode.NORMAL);
            } else if (type === "wave") {
                layer.applyWave(
                    PS.n(a.amp_min, 10), PS.n(a.amp_max, 20),
                    PS.n(a.wave_length_min, 100), PS.n(a.wave_length_max, 200),
                    PS.n(a.phase, 0), PS.n(a.random_seed, 0),
                    WaveType.SINE, PS.b(a.repeat_edge_pixels, true), false
                );
            } else if (type === "zigzag") {
                layer.applyZigZag(PS.n(a.amount, 10), PS.n(a.ridges, 5), ZigZagType.AROUNDCENTER);
            } else if (type === "lens_flare") {
                layer.applyLensFlare(PS.n(a.brightness, 100), [centerX, centerY], LensFlareType.FIFTYMM);
            } else if (type === "clouds") {
                layer.applyClouds();
            } else if (type === "difference_clouds") {
                layer.applyDifferenceClouds();
            } else {
                throw new Error("不支持的滤镜：" + type + "（可用的：gaussian_blur / motion_blur / radial_blur / smart_blur / unsharp_mask / sharpen / add_noise / median / dust_scratches / high_pass / maximum / minimum / offset / twirl / pinch / spherize / ripple / wave / zigzag / lens_flare / clouds）");
            }
        } catch (error) {
            throw new Error("滤镜执行失败（" + type + "）：" + error.message);
        }

        return { applied: type, layer: PS.layerInfoShallow(layer, 0) };
    }
};
