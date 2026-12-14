/* Dynamo recorded tests (12/05-12/06) as charts and tables, same chart style as the benchmark pages (bench-viz.js). Renders into #dyCharts. Data only from the three recorded files; nothing estimated. */
(() => {
  const F = { r: "data/AISO_PRO6000_dynamo_routing.json", h: "data/AISO_PRO6000_dynamo_heavy.json", o: "data/AISO_PRO6000_dynamo_onecard.json", t: "data/AISO_PRO6000_dynamo_tune.json" };
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const M = {
    ttft_ms: { short: "Wait for first word", zh: "開始回答前等待（平均）", unit: "ms", higher: false, d: 0 },
    tok_s: { short: "Total output", zh: "總輸出", unit: "tok/s", higher: true, d: 0 },
    reuse: { short: "Text reused from memory", zh: "從快取重用的比例", unit: "%", higher: true, d: 0 }
  };
  const C = { "round-robin": "#5b9bd5", kv: "#6fdc9a", single: "#d4a657", sglang: "#c08bd8", "kv-cache2": "#e0a040", "kv-load02": "#ef8f78" };
  const NAME = { "round-robin": ["Not used: 2 cards take turns", "未採用（雙卡輪流分派）"], kv: ["2 cards, send to the card that has it", "雙卡快取感知分派"], single: ["vLLM, 1 card", "vLLM 一張卡"], sglang: ["SGLang, 1 card", "SGLang 一張卡"], "kv-cache2": ["Cache weight 2.0", "快取加權 2.0"], "kv-load02": ["Load weight 0.2", "負載權重 0.2"] };
  const series = keys => keys.map(k => ({ key: k, label: NAME[k][0], sum: NAME[k][0], color: C[k] }));
  // average the 3 repeats per (mode, concurrency)
  const avg = list => {
    const g = {};
    list.forEach(r => { const k = r.mode + "|" + r.concurrency; (g[k] = g[k] || []).push(r); });
    return Object.keys(g).map(k => {
      const rs = g[k], n = rs.length, m = f => rs.reduce((a, r) => a + f(r), 0) / n;
      return { path: rs[0].mode, conc: rs[0].concurrency, reps: n, req: rs[0].n, ttft_ms: m(r => r.ttft_mean_s * 1000), tok_s: m(r => r.agg_out_tok_s || 0), reuse: m(r => 100 * r.cached_tokens / r.prompt_tokens) };
    });
  };
  const table = (head, rows) => `<div class="table-wrap"><table class="v2-table v2-sc"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const sec = (en, zh, how, howZh, body) => `<h3 style="margin-top:28px">${bi(en, zh)}</h3><p class="kv-fine">${bi(how, howZh)}</p>${body}`;
  const r0 = v => Math.round(v).toLocaleString();
  function html(R, H, O, width, part, T) {
    const chart = (rows, concs, keys, metrics) => window.BV.blocks(metrics.map(k => ({ k, def: M[k], width, context: "requests at once 同時請求數", rowHead: "At once", xName: ["Requests at once (NP)", "併發請求數 NP"],
      groups: concs.map(c => ({ label: String(c), sub: "", c })), series: series(keys),
      get: (key, g) => rows.find(x => x.path === key && x.conc === g.c) || null, baseline: keys.includes("round-robin") && keys.length > 1 ? "round-robin" : null, gain: "kv", gainHead: bi("Gain with cache-aware routing, against not using it (take turns) · by requests at once", "改善效益：雙卡快取感知分派，對比未採用（輪流分派）・依併發數"), message: "", noWarn: true, noSummary: true })));
    const kR = ["round-robin", "kv"], kH = ["single", "round-robin", "kv", "sglang"];
    if (part === 2) return `<div class="ll-charts"><p class="kv-fine">${bi("Recorded tests on RTX PRO 6000 (GPU 2, 3), Gemma 4 26B BF16 on vLLM 0.29.0 with ai-dynamo 1.7.1; each point is the mean of 3 runs. Not comparable with the llama.cpp Q4 baseline.", "PRO6000 GPU 2、3 實測紀錄，Gemma 4 26B BF16（vLLM 0.29.0＋ai-dynamo 1.7.1），每點為 3 次平均；不能和 llama.cpp Q4 基準直接比。")}</p>
      ${sec("Routing on two cards", "兩張卡的分派方式", "12/05 · 48 requests, 8 groups sharing about 3,000 words of opening text, 64 words out.", "48 個請求、8 組共用約 3,000 詞前文、輸出 64。", chart(R, [1, 4], kR, ["ttft_ms", "reuse"]))}
    </div>`;
    const kT = ["round-robin", "kv", "kv-cache2", "kv-load02"];
    const tune = ["3K", "16K", "32K"].map(z => sec("Tuning: " + z + " opening text", "調校：前文 " + z, "12/14 · 2 cards, median of 3 runs; 32 and 64 requests at once send 128 requests per run, others 48.", "2 張卡、3 次中位數；同時 32、64 個每次 128 個請求，其他 48 個。", chart((T || []).filter(x => x.size === z), [1, 4, 16, 32, 64], kT, ["ttft_ms", "tok_s"]))).join("");
    return `<div class="ll-charts">${tune}
      ${sec("Heavier load: one card, two cards, SGLang", "加壓：一張卡、兩張卡、SGLang", "12/06 · same kind of load, 48 requests per wave.", "同類負載，每波 48 個請求。", chart(H, [4, 8, 16], kH, ["ttft_ms", "tok_s", "reuse"]))}
      ${sec("One card, more people", "一張卡再加人", "12/06 · vLLM one card, 96 requests per wave (not the same wave size as above).", "vLLM 一張卡，每波 96 個請求（和上面的波數不同，不可直接比）。", chart(O, [16, 32, 64], ["single"], ["ttft_ms", "tok_s"]))}
    </div>`;
  }
  const get = u => fetch(u, { cache: "no-store" }).then(r => (r.ok ? r.json() : null));
  Promise.all([get(F.r), get(F.h), get(F.o), get(F.t)]).then(([r, h, o, t]) => {
    if (!r || !h || !o || !window.BV) return;
    const a = [avg(r.runs), avg(h.runs), avg(o.waves)];
    const T = ((t || {}).cells || []).map(x => ({ size: x.size, path: x.mode, conc: x.users, ttft_ms: x.ttft_mean_s * 1000, tok_s: x.agg_out_tok_s }));
    /* the two boxes are drawn by dynamo-report.js, inside Part 2 and Part 3 */
    const fill = () => {
      const two = document.getElementById("dyRoute"), three = document.getElementById("dyHeavy");
      if (!two || !three) return setTimeout(fill, 150);
      const w = Math.max(320, (two.closest("main") || document.body).clientWidth - 110);
      two.innerHTML = html(...a, w, 2); three.innerHTML = html(...a, w, 3, T);
      /* one language at a time in the legend too */
      [two, three].forEach(box => box.querySelectorAll(".v2-legend2 [data-lg]").forEach(el => {
        const n = Object.values(NAME).find(v => el.textContent.trim() === v[0]); if (!n) return;
        const t = [...el.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) || [...el.querySelectorAll("*")].find(c => c.children.length === 0 && c.textContent.trim() === n[0]);
        if (!t) return;
        const w2 = document.createElement("span"); w2.innerHTML = '<span class="lg-en">' + n[0] + '</span><span class="zhs">' + n[1] + "</span>"; t.replaceWith(w2);
      }));
    };
    fill();
  }).catch(() => {});
})();
