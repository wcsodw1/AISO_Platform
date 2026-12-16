/* LiteLLM real-hardware tests (12/14) as charts and tables, same chart style as the benchmark pages (bench-viz.js). Renders into #llCharts. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_litellm_20261214.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const M = {
    ttft_s: { short: "Wait for first word", zh: "開始回答前等待", unit: "s", higher: false, d: 3 },
    total_s: { short: "Whole answer", zh: "整筆完成時間", unit: "s", higher: false, d: 2 }
  };
  const SERIES = [{ key: "direct", label: "Direct 直連", sum: "Direct", color: "#5b9bd5" }, { key: "litellm", label: "Via LiteLLM 經 LiteLLM", sum: "LiteLLM", color: "#d4a657" }];
  const table = (head, rows) => `<div class="table-wrap"><table class="v2-table v2-sc"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const sec = (en, zh, how, howZh, body) => `<h3 style="margin-top:28px">${bi(en, zh)}</h3><p class="kv-fine">${bi(how, howZh)}</p>${body}`;
  const who = p => (p === "direct" ? "Direct 直連" : "LiteLLM");
  function html(D, width) {
    const chart = (groups, rows, match, context, metrics) => window.BV.blocks(metrics.map(k => ({ k, def: M[k], groups, width, context, rowHead: "Case", series: SERIES,
      get: (key, g) => rows.find(x => x.path === key && match(x, g)) || null, baseline: "direct", message: "", noWarn: true, noSummary: true })));
    const cases = [["1K · 1", "1K", 1], ["1K · 8", "1K", 8], ["8K · 1", "8K", 1], ["8K · 8", "8K", 8]].map(([label, input, users]) => ({ label, sub: "", input, users }));
    const over = chart(cases, D.overhead, (x, g) => x.input === g.input && x.users === g.users, "input · people 輸入・人數", ["ttft_s", "total_s"])
      + table([bi("Input · people", "輸入・人數"), bi("Path", "路徑"), bi("Success", "成功"), bi("First word s (P95)", "首字秒"), bi("Whole answer s", "整筆秒"), bi("Total tok/s", "總輸出")],
        D.overhead.map(r => [`${r.input} · ${r.users}`, who(r.path), `${r.ok}/${r.n}`, `${r.ttft_s} (${r.ttft_p95_s})`, r.total_s, r.tok_s]));
    const sizes = ["64K", "128K", "64K x4"].map(s => ({ label: s.replace(" x4", " × 4"), sub: "", s }));
    const long = chart(sizes, D.long, (x, g) => x.size === g.s, "very long input 超長輸入", ["total_s"])
      + table([bi("Input", "輸入"), bi("Path", "路徑"), bi("Success", "成功"), bi("Input tokens received", "實際收到的輸入"), bi("Whole answer s", "整筆秒")],
        D.long.map(r => [r.size.replace(" x4", " × 4"), who(r.path), `${r.ok}/${r.n}`, r.in_tok.toLocaleString(), r.total_s]));
    const fail = table([bi("Run", "次"), bi("Requests", "請求數"), bi("Failed", "失敗"), bi("Slowest before s", "故障前最慢"), bi("Slowest during s", "故障期間最慢"), bi("Stopped / restarted at s", "關掉／啟動秒"), bi("Serving again at s", "恢復接單秒")],
      D.failover.map(r => [r.rep, r.requests, `<b style="color:${r.failed ? "#e0a283" : "#6fdc9a"}">${r.failed}</b>`, r.slowest_total_s_before, r.slowest_total_s_around_kill, `${r.events[0][1]} / ${r.events[1][1]}`, r.b_serving_again_s]));
    return `<div class="ll-charts"><h2>${bi("Charts and data", "測試數據與圖表")}</h2><p class="kv-fine">${bi("Real hardware, one RTX PRO 6000, 2026-12-14.", "實機測試：單張 RTX PRO 6000。")}</p>
      ${sec("Extra delay added by LiteLLM", "LiteLLM 多出的延遲", "Gemma 4 26B on vLLM, 128 output tokens, median of 3 runs.", "3 次的中位數。", over)}
      ${sec("Very long documents", "超長文件", "Nothing cut off, nothing timed out.", "沒有截斷、沒有逾時。", long)}
      ${sec("One of two model servers stops", "兩個服務停一個", "8 people for 130 seconds; the failed ones were answers cut off at the moment of the stop.", "失敗的是關掉當下正在回答的請求。", fail)}
    </div>`;
  }
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    const box = document.getElementById("llCharts");
    if (D && box) box.innerHTML = html(D, Math.max(320, (box.closest("main") || document.body).clientWidth - 80));
  }).catch(() => {});
})();
