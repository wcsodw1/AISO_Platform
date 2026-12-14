/* Ray Serve load curve (12/14) as charts and a table, same chart style as the benchmark pages (bench-viz.js). Renders into #rsCharts. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_rayserve_b1_20261214.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const M = {
    agg_tok_s: { short: "Total output", zh: "全部合計每秒產出", unit: "tok/s", higher: true, d: 0 },
    per_tok_s: { short: "Per person", zh: "平均每人每秒（總產出 ÷ 人數）", unit: "tok/s", higher: true, d: 1 },
    ttft_s: { short: "Wait for first word", zh: "開始回答前等待", unit: "s", higher: false, d: 2 }
  };
  const SERIES = [["1K", "#5b9bd5"], ["4K", "#d4a657"], ["8K", "#c9785d"]].map(([k, c]) => ({ key: k, label: `Input ${k}`, sum: k, color: c }));
  function html(D, width) {
    const groups = [1, 4, 8, 16, 32].map(np => ({ label: "NP" + np, sub: "", np }));
    const charts = window.BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups, width, context: "people at once 同時人數", rowHead: "NP", series: SERIES,
      get: (key, g) => D.rows.find(x => x.input === key && x.np === g.np) || null, baseline: null, message: "", noWarn: true, noSummary: true })));
    const head = [bi("Input", "輸入"), bi("People", "人數"), bi("Success", "成功"), bi("Total tok/s (range)", "合計（範圍）"), bi("Per person", "每人"), bi("First word s (slowest)", "首字秒（最慢）")];
    const rows = D.rows.map(r => `<tr><td>${r.input}</td><td>${r.np}</td><td>${r.ok}/${r.n}</td><td><b>${r.agg_tok_s}</b> (${r.agg_min}–${r.agg_max})</td><td>${r.per_tok_s}</td><td>${r.ttft_s} (${r.ttft_max_s})</td></tr>`).join("");
    return `<div class="rs-charts"><h2>${bi("Load curve: how many people can one card take", "負載曲線：單一 GPU 可承載之併發數")}</h2>
      <p class="kv-fine">${bi("Real hardware, one RTX PRO 6000, 2026-12-14. One Ray Serve replica with vLLM, Gemma 4 26B, 5 runs per point. No failure up to 32 people.", "實機測試，單副本，每點 5 次；至 32 併發均無失敗。")}</p>
      ${charts}<div class="table-wrap"><table class="v2-table v2-sc"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    const box = document.getElementById("rsCharts");
    if (D && box) box.innerHTML = html(D, Math.max(320, (box.closest("main") || document.body).clientWidth - 80));
  }).catch(() => {});
})();
