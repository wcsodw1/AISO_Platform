/* 12/14 Dynamo routing tuning run on the Benchmark Result page (#dynamo). Every number is computed from data/AISO_PRO6000_dynamo_tune.json. */
(() => {
  const box = document.getElementById("dynTune");
  if (!box) return;
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const SIZES = ["3K", "16K", "32K"], MODES = ["round-robin", "kv", "kv-cache2", "kv-load02"];
  const NAME = { "round-robin": ["Take turns", "輪流分派"], kv: ["Look at memory", "看快取分派"], "kv-cache2": ["Cache weight 2.0", "快取加權 2.0"], "kv-load02": ["Load weight 0.2", "負載權重 0.2"] };
  const COL = { "round-robin": "#5b9bd5", kv: "#6fdc9a", "kv-cache2": "#e0a040", "kv-load02": "#ef8f78" };
  const sign = v => (v > 0 ? "+" : "−") + Math.abs(Math.round(v)) + "%";
  const chg = (v, good) => `<b style="font-size:22px;color:${good ? "#6fdc9a" : "#e0a283"}">${sign(v)}</b>`;
  fetch("data/AISO_PRO6000_dynamo_tune.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(T => {
    if (!T || !window.BV) return;
    const at = (z, m, u) => T.cells.find(c => c.size === z && c.mode === m && c.users === u);
    const users = [...new Set(T.cells.map(c => c.users))].sort((a, b) => a - b);
    const mean = (z, f) => users.reduce((s, u) => s + (f(at(z, "kv", u)) / f(at(z, "round-robin", u)) - 1) * 100, 0) / users.length;
    const rows = SIZES.map(z => { const t = mean(z, c => c.ttft_mean_s), o = mean(z, c => c.agg_out_tok_s); return `<tr><td>${z}</td><td>${chg(t, t < 0)}</td><td>${chg(o, o > 0)}</td></tr>`; }).join("");
    const a = at("32K", "round-robin", 1), b = at("32K", "kv", 1);
    const total = T.cells.reduce((s, c) => s + c.n, 0), ok = T.cells.reduce((s, c) => s + c.ok, 0);
    const M = { ttft: { short: "Wait for first word", zh: "開始回答前等待", unit: "s", higher: false, d: 2 }, tok: { short: "Total output", zh: "總輸出", unit: "tok/s", higher: true, d: 0 } };
    const width = Math.max(320, (box.closest("main") || document.body).clientWidth - 110);
    const charts = z => window.BV.blocks(["ttft", "tok"].map(k => ({ k, def: M[k], width, context: "requests at once 同時請求數", rowHead: "At once",
      groups: users.map(u => ({ label: String(u), sub: "", u })), series: MODES.map(m => ({ key: m, label: NAME[m][0], sum: NAME[m][0], color: COL[m] })),
      get: (key, g) => { const c = at(z, key, g.u); return c ? { ttft: c.ttft_mean_s, tok: c.agg_out_tok_s } : null; },
      baseline: "round-robin", gain: "kv", gainHead: bi("Gain against not using it (take turns) · by requests at once", "改善效益：看快取分派，對比未採用（輪流分派）・依併發數"), message: "", noWarn: true, noSummary: true })));
    box.innerHTML = `<h2 style="font-size:24px">${bi("Tuning run 12/14: the longer the shared text, the more memory-aware routing helps", "12/14 調校：前文越長，看快取分派越有用；不必調權重")}</h2>
      <div class="table-wrap"><table class="v2-table"><thead><tr><th>${bi("Shared text", "前文長度")}</th><th>${bi("First-word wait", "首字等待")}</th><th>${bi("Total output", "總輸出")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="kv-fine">${bi(`Look at memory against take turns, average over ${users.join(" / ")} requests at once. ${ok} of ${total} requests succeeded.`, `看快取相對輪流，${users.join("／")} 個同時請求的平均；${total} 個請求成功 ${ok} 個。`)}</p>
      <p style="font-size:18px">${bi(`Largest single case (1 request, 32K): first word ${a.ttft_mean_s.toFixed(2)} → ${b.ttft_mean_s.toFixed(2)} s, output ${Math.round(a.agg_out_tok_s)} → ${Math.round(b.agg_out_tok_s)} tok/s.`, `最明顯的單格（1 個請求、32K）：首字 ${a.ttft_mean_s.toFixed(2)} → ${b.ttft_mean_s.toFixed(2)} 秒，輸出 ${Math.round(a.agg_out_tok_s)} → ${Math.round(b.agg_out_tok_s)} tok/s。`)}</p>
      <p class="kv-fine">${bi("RTX PRO 6000 GPU 2 and 3, Gemma 4 26B BF16 on vLLM with ai-dynamo; median of 3 runs. Not comparable with the llama.cpp Q4 baseline; Inkling is not supported by this engine.", "PRO6000 GPU 2、3，Gemma 4 26B BF16（vLLM＋ai-dynamo），3 次中位數。不能和 llama.cpp Q4 基準比；此引擎不支援 Inkling。")} <a href="data/AISO_PRO6000_dynamo_tune.json" download style="color:#d4bb6a">Download .JSON</a></p>
      ${SIZES.map(z => `<h3>${bi(z + " shared text", "前文 " + z)}</h3><div class="ll-charts">${charts(z)}</div>`).join("")}`;
  }).catch(() => {});
})();
