/* Benchmark › Optimize › Model "Slot test": several users on one card, one shared context pool. Anchors #ot-slot, #ot-slot_<model>. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_slot_20261210.json";
  let D = null, onReady = null;
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const pct = v => Math.round(v * 100) + "%";
  const bar = (v, max) => `<span style="display:flex;align-items:center;gap:10px;min-width:90px"><span style="flex:1;position:relative;height:14px;background:rgba(255,255,255,.08)"><span style="position:absolute;inset:0 auto 0 0;width:${Math.min(100, v / max * 100)}%;background:${v >= 15 ? "var(--gold,#d8c779)" : "#e07a6a"}"></span><span style="position:absolute;top:-3px;bottom:-3px;left:${15 / max * 100}%;border-left:2px solid #fff"></span></span><b>${v}</b></span>`;
  function model(m) {
    const shared = m.rows.filter(r => r.users > 1), max = Math.max(...shared.map(r => r.tok_s_median));
    const best = shared.filter(r => r.share_ge15 === 1).reduce((a, r) => Math.max(a, r.users), 0);
    const H = [bi("Users", "同時人數"), bi("Speed per user, tok/s", "每人速度（中位）"), bi("≥15 / ≥20", "達標比例"), bi("First word, s", "首字秒（中位／P95）"), bi("Success", "成功")];
    const L = ["Users 人數", "tok/s 每人", "≥15 / ≥20", "First word 首字 s", "Success 成功"];
    const td = (i, v) => `<td data-l="${L[i]}">${v}</td>`;
    const row = r => "<tr>" + td(0, `<span><b>${r.users}</b><small class="zhs">${r.zh}</small></span>`) + td(1, (r.users > 1 ? bar(r.tok_s_median, max) : `<b>${r.tok_s_median}</b>`) + `<small class="zhs">最低 ${r.tok_s_min}</small>`) + td(2, `${pct(r.share_ge15)} / ${pct(r.share_ge20)}`) + td(3, `${r.ttft_median_s} / ${r.ttft_p95_s}`) + td(4, `${r.ok}/${r.requests}${r.note ? " *" : ""}`) + "</tr>";
    const table = rows => `<div class="table-wrap"><table class="v2-table en-tab slot-tab"><thead><tr>${H.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div>`;
    const notes = m.missing.map(x => bi(x, "16 人：未測")).concat(m.rows.some(r => r.note) ? [bi("* Wave 3 of 8 users ran while another program was on the same card.", "* 8 人的第 3 波執行時，同卡有其他程式。")] : []);
    const gb = (Math.max(...m.rows.map(r => r.gpu_mib)) / 1024).toFixed(1);
    return `<div id="slot_${m.key}"><h3>${m.name}</h3><p class="kv-fine">${bi(`Up to <b>${best} users</b>: every request got at least 15 tokens per second.`, `最多 <b>${best} 人</b>時，所有請求皆達每秒 15 tokens。`)} ${bi(`GPU memory ${gb} GB.`, `顯存 ${gb} GB。`)}</p>${table(shared)}<details class="ob-det"><summary>${bi("One user at a time", "單人對照")}</summary>${table(m.rows.filter(r => r.users === 1))}</details>${notes.map(n => `<p class="kv-fine">${n}</p>`).join("")}</div>`;
  }
  window.slotBench = ready => {
    if (ready) onReady = ready;
    if (!D) return `<div id="slotBench"><p class="kv-fine">${bi("Loading", "載入中")}</p></div>`;
    return `<div id="slotBench"><style>#slotBench .slot-tab{min-width:0;width:100%}#slotBench .slot-tab th,#slotBench .slot-tab td{white-space:normal}@media(max-width:700px){#slotBench .slot-tab thead{display:none}#slotBench .slot-tab,#slotBench .slot-tab tbody,#slotBench .slot-tab tr{display:block;width:100%}#slotBench .slot-tab td{display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap;width:auto;text-align:right}#slotBench .slot-tab td::before{content:attr(data-l);opacity:.7;text-align:left}#slotBench .slot-tab tr{border-bottom:2px solid rgba(255,255,255,.25);padding:6px 0}}</style><p class="kv-fine">${bi("One card, 256K shared context, each request takes only what it needs. Coding 64K, documents and operations 8K, writing 4K, output 1024. Q4_K_M, KV f16, 3 waves, 2026-12-10. White line: 15 tokens per second.", "單卡 256K 共用上下文，各請求依需求取用。寫程式 64K、長文件與營運 8K、寫作 4K，輸出 1024。Q4_K_M、KV f16，每組 3 波，2026-12-10。白線＝每秒 15 tokens。")}</p><p class="kv-fine"><a href="${URL_}" download style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p>${D.models.map(model).join("")}</div>`;
  };
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { D = j; if (j && onReady) onReady(); }).catch(() => {});
})();
