/* Slot test results as charts and tables, same chart style as the PRO6000 benchmark page (bench-viz.js).
   David 2026-12-14: 「這裡面沒看到 測試數據跟資料圖 請參考pro6000的benchmark result」. Used by slot-report.html (#opScn) and the benchmark slot section. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_slot_scenarios_20261214.json";
  let D = null;
  const waiting = [];
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const M = {
    ttft_s: { short: "Wait for first word", zh: "開始回答前等待", unit: "s", higher: false, d: 1 },
    tok_s: { short: "Speed per request", zh: "每個請求速度", unit: "tok/s", higher: true, d: 1 }
  };
  function charts(groups, rows, match, width, context, metrics) {
    const series = D.models.map(m => ({ key: m.key, label: m.name, sum: m.name, color: m.color }));
    const get = (key, g) => { const r = rows.find(x => x.model === key && match(x, g)); return r || null; };
    return window.BV.blocks(metrics.map(k => ({ k, def: M[k], groups, width, context, rowHead: "Case", series, get, baseline: null, message: "", noWarn: true, noSummary: true })));
  }
  const sec = (en, zh, how, howZh, body) => `<h3 style="margin-top:28px">${bi(en, zh)}</h3><p class="kv-fine">${bi(how, howZh)}</p>${body}`;
  function table(head, rows) {
    return `<div class="table-wrap"><table class="v2-table v2-sc"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const name = k => (D.models.find(m => m.key === k) || {}).name || k;
  function html(width) {
    if (!D) return "";
    const w = Math.max(320, width || 760);
    const g = (list) => list.map(([label, v]) => ({ label, sub: "", v }));
    const cards = D.cards.map(c => [name(c.model), c.card === "mixed" ? bi("Mixed", "長短混合") : bi("Short only", "只收短請求"), c.slots, `${c.ok}/${c.n}`,
      `<b style="color:${c.pass ? "#6fdc9a" : "#e0a283"}">${c.tok_s}</b>`, c.ttft_p95_s]);
    return `<div class="slot-scn"><h2>${bi("Charts and data", "測試數據與圖表")}</h2>
      <p class="kv-fine">${bi("One RTX PRO 6000, Q4_K_M. Inkling ran on a newer llama.cpp (b12887) than the other two (b11561).", "單張 RTX PRO 6000、Q4_K_M。Inkling 的引擎版本較新（b12887），另外兩個是 b11561。")}</p>
      ${sec("Very long input, one at a time", "超長文件單筆", "3 runs each.", "各 3 次。", charts(g([["128K", "128K"], ["256K", "256K"]]), D.long, (x, q) => x.size === q.v, w, "1 request", ["ttft_s", "tok_s"]))}
      ${sec("Many people at random, 15 minutes", "多人隨機提問 15 分鐘", "Median of all requests.", "全部請求的中位數。", charts(g([["6 users 人", 6], ["12 users 人", 12]]), D.load, (x, q) => x.users === q.v, w, "mixed lengths", ["ttft_s", "tok_s"]))}
      ${sec("A very long document arrives while 12 people use it", "使用中插入超長文件", "Wait of the normal short requests.", "一般短請求的等待時間。", charts(g([["Before 之前", "before"], ["128K", "during-128k"], ["256K", "during-256k"], ["After 之後", "after"]]), D.insert, (x, q) => x.phase === q.v, w, "short requests", ["ttft_s"])
        + table([bi("Model", "模型"), bi("Run", "批次"), bi("Success", "成功"), bi("Note", "備註")], D.insert_totals.map(t => [name(t.model), t.run, `${t.ok}/${t.n}`, t.note || "—"])))}
      ${sec("Six-turn chat, 8 people, 40 minutes", "多輪對話", "Later turns reuse the earlier text.", "後面幾輪可重用前面讀過的內容。", charts(g([1, 2, 3, 4, 5, 6].map(t => ["Turn " + t, t])), D.turns, (x, q) => x.turn === q.v, w, "8K chat", ["ttft_s"]))}
      ${sec("How many requests fit one card", "一張卡放得下幾筆", "Pass = the slowest request still gets 20 tok/s.", "達標 = 最慢那筆仍有每秒 20 token。", table([bi("Model", "模型"), bi("Card", "卡的用法"), bi("Requests at once", "同時筆數"), bi("Success", "成功"), bi("Slowest tok/s", "最慢速度"), bi("First word P95, s", "首字等待")], cards))}
    </div>`;
  }
  window.SlotScn = { html, ready: f => { if (D) f(); else waiting.push(f); } };
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j) return;
    D = j;
    const box = document.getElementById("opScn");
    if (box) box.innerHTML = html((box.closest("main") || document.body).clientWidth - 80);
    waiting.splice(0).forEach(f => f());
  }).catch(() => {});
})();
