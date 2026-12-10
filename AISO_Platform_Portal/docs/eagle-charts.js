"use strict";
/* David 2026-12-10 "這邊有圖表嗎 測試圖表 參考benchmark result": the EAGLE-4 view draws the same line charts as the other Benchmark results, from the downloadable data files. */
(function () {
  var box = document.getElementById("eagleCharts"); if (!box) return;
  var MET = { aggregate_tps: { short: "TPS (Aggregate)", zh: "全部請求合計每秒輸出 token", unit: "tok/s", higher: true, d: 1 }, ttft_s: { short: "TTFT", zh: "首字延遲", unit: "s", higher: false, d: 2 }, tpot_ms: { short: "TPOT", zh: "每個字的間隔", unit: "ms/token", higher: false, d: 1 } };
  var series = [{ key: "base", label: "No draft", sum: "No draft", color: "#8b93a7" }, { key: "eng", label: "EAGLE-4", sum: "EAGLE-4", color: "#d4bb6a" }];
  function draw(d) {
    var width = Math.max(320, (box.clientWidth || 860) - 60), data = { base: {}, eng: {} };
    d.results.forEach(function (r) { data[r.arm === "plain" ? "base" : "eng"][r.concurrency + " at once"] = { aggregate_tps: r.total_tok_s, ttft_s: r.ttft_mean_s, tpot_ms: r.tpot_ms }; });
    var groups = ["1 at once", "8 at once", "32 at once"].map(function (g) { return { label: g, sub: "" }; });
    box.innerHTML = window.BV.blocks(Object.keys(MET).map(function (k) { return { k: k, def: MET[k], groups: groups, width: width, context: "short prompts · 256 out", rowHead: "Users", series: series, get: function (key, g) { return data[key][g.label] || null; }, baseline: "base", message: "", perCase: false }; }));
  }
  /* draw when the view is first shown, so the chart gets the real width */
  var done = false, view = document.getElementById("brEagle");
  function go() { if (done || view.hidden) return; done = true; fetch("data/AISO_PRO6000_eagle4_vs_plain.json").then(function (r) { return r.json(); }).then(draw).catch(function () { done = false; }); }
  new MutationObserver(go).observe(view, { attributes: true, attributeFilter: ["hidden"] }); go();
})();
