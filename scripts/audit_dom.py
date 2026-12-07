"""枚举 Photoshop DOM 各类对象的可调用方法与属性，产出能力审计数据。"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from psmcp.bridge import get_bridge  # noqa: E402

CODE = r"""
(function(){
  function dump(o){
    var out = {methods: [], properties: []};
    try {
      var r = o.reflect;
      for (var i = 0; i < r.methods.length; i++) {
        var m = r.methods[i];
        var args = [];
        try { for (var j = 0; j < m.arguments.length; j++) { args.push(String(m.arguments[j].name)); } } catch (eA) {}
        out.methods.push(String(m.name) + "(" + args.join(",") + ")");
      }
      for (var k = 0; k < r.properties.length; k++) { out.properties.push(String(r.properties[k].name)); }
    } catch (e) { out.error = String(e.message || e); }
    return out;
  }
  var classes = {};
  function put(name, getter){
    try { var o = getter(); if (o) { classes[name] = dump(o); } else { classes[name] = {missing: true}; } }
    catch (e) { classes[name] = {error: String(e.message || e)}; }
  }

  put("Application", function(){ return app; });
  put("Preferences", function(){ return app.preferences; });
  put("MeasurementLog", function(){ return app.measurementLog; });
  var d = null;
  try { d = app.documents.add(UnitValue(64, "px"), UnitValue(64, "px"), 72, "__audit__", NewDocumentMode.RGB, DocumentFill.WHITE); } catch (e) {}
  if (!d) { return PS.json({ ok: false, error: "无法创建审计文档" }); }

  var g = null, t = null, shape = null;
  try { g = d.layerSets.add(); } catch (e) {}
  try { t = d.artLayers.add(); t.kind = LayerKind.TEXT; t.textItem.contents = "audit"; } catch (e) {}
  try { shape = d.artLayers.add(); } catch (e) {}
  try { d.selection.selectAll(); d.selection.makeWorkPath(1.0); d.selection.deselect(); } catch (e) {}
  try { d.guides.add(Direction.HORIZONTAL, UnitValue(20, "px")); } catch (e) {}
  try { d.colorSamplers.add([UnitValue(10, "px"), UnitValue(10, "px")]); } catch (e) {}
  try { d.layerComps.add("audit_comp", "audit", true, true, true); } catch (e) {}
  try { d.resizeImage(UnitValue(64, "px"), UnitValue(64, "px")); } catch (e) {}

  put("Document", function(){ return d; });
  put("ArtLayer", function(){ return shape; });
  put("LayerSet", function(){ return g; });
  put("TextItem", function(){ return t.textItem; });
  put("Selection", function(){ return d.selection; });
  put("Channel", function(){ return d.channels[0]; });
  put("HistoryState", function(){ return d.historyStates[0]; });
  put("PathItem", function(){ return d.pathItems.length ? d.pathItems[0] : null; });
  put("SubPathItem", function(){ return d.pathItems.length ? d.pathItems[0].subPathItems[0] : null; });
  put("PathPoint", function(){ return d.pathItems.length ? d.pathItems[0].subPathItems[0].pathPoints[0] : null; });
  put("LayerComp", function(){ return d.layerComps.length ? d.layerComps[0] : null; });
  put("Guide", function(){ return d.guides.length ? d.guides[0] : null; });
  put("ColorSampler", function(){ return d.colorSamplers.length ? d.colorSamplers[0] : null; });
  put("DocumentInfo", function(){ return d.info; });
  put("MeasurementScale", function(){ return d.measurementScale; });
  put("Notification", function(){ return app.notifiers.length ? app.notifiers[0] : null; });
  put("XMPMetadata", function(){ return d.xmpMetadata; });

  return PS.json({ok: true, data: classes});})();
"""


def main() -> int:
    res = get_bridge().run_raw(CODE)
    data = res.get("data")
    while isinstance(data, str):
        data = json.loads(data)
    target = ROOT / "docs" / "_audit_raw.json"
    target.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    for name, info in (data.get("data") or {}).items():
        if not isinstance(info, dict):
            continue
        print(f"{name:16} methods={len(info.get('methods') or []):3} props={len(info.get('properties') or []):3} {info.get('error','')}")
    print("written:", target)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
