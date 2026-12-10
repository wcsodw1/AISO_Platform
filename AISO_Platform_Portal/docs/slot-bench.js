/* Benchmark › Optimize › Model "Slot test": several users on one card, one shared context pool. Anchors #ot-slot, #ot-slot_<model>, #ot-slot_admission. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_slot_20261210.json";
  const URL2 = "data/benchmark-pro6000/AISO_PRO6000_slot_admission_20261210.json";
  let D = null, A = null, onReady = null;
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const pct = v => Math.round(v * 100) + "%";
  const bar = (v, max) => `<span style="display:flex;align-items:center;gap:10px;min-width:90px"><span style="flex:1;position:relative;height:14px;background:rgba(255,255,255,.08)"><span style="position:absolute;inset:0 auto 0 0;width:${Math.min(100, v / max * 100)}%;background:${v >= 20 ? "#1f9d5b" : v >= 10 ? "#c97a12" : "#c43d33"}"></span><span style="position:absolute;top:-3px;bottom:-3px;left:${15 / max * 100}%;border-left:2px solid #fff"></span></span><b>${v}</b></span>`;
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
  const POL = { max8: ["At most 8 running", "同時最多 8"], max16: ["At most 16 running", "同時最多 16"], max32: ["At most 32 running", "同時最多 32"], max16_code1: ["16, one coding at a time", "16，寫程式限 1"], max16_code2: ["16, two coding at a time", "16，寫程式限 2"], max16_code2_h10: ["16, two coding, pool filled to 90%", "16，寫程式限 2，只放行到 90%"], max16_b4096: ["16, batch 4096", "16，批次 4096"], max16_code1_b4096: ["16, one coding, batch 4096", "16，限 1＋批次 4096"], max16_tok8k: ["16, 8K tokens per step", "16，每步 8K"], max16_tok32k: ["16, 32K tokens per step", "16，每步 32K"] };
  const AH = [bi("Policy", "放行政策"), bi("Success", "成功"), bi("Speed per user, tok/s", "每人速度（中位）"), bi("≥15", "達 15"), bi("First word, s", "首字秒（文件／寫程式）"), bi("All 32 done, s", "全部完成秒")];
  const AL = ["Policy 政策", "Success 成功", "tok/s 每人", "≥15", "First word 首字 s", "Done 完成 s"];
  function adm(rows) {
    const max = Math.max(...rows.map(r => r.tok_s_p50), 20), td = (i, v) => `<td data-l="${AL[i]}">${v}</td>`;
    return `<div class="table-wrap"><table class="v2-table en-tab slot-tab"><thead><tr>${AH.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => "<tr>" + td(0, `<span>${bi(...(POL[r.policy] || [r.policy, ""]))}</span>`) + td(1, `${r.ok}/${r.requests}`) + td(2, bar(r.tok_s_p50, max)) + td(3, pct(r.share_ge15)) + td(4, `${Math.round(r.ttft_by_kind.doc)} / ${Math.round(r.ttft_by_kind.code)}`) + td(5, Math.round(r.wall_s)) + "</tr>").join("")}</tbody></table></div>`;
  }
  function admission() {
    if (!A) return "";
    const ms = A.llama.models.map(m => m.key === "x" ? "" : `<h3>${m.name} · llama.cpp Q4_K_M</h3>${adm(m.rows.concat(m.name === "Qwen3.8 27B" ? A.llama_headroom : []))}`).join("");
    return `<div id="slot_admission"><h3>${bi("32 requests arrive at once: who is let in", "32 個請求同時湧入：如何放行")}</h3><p class="kv-fine">${bi("On llama.cpp, <b>letting 8 run at a time gave each user the highest speed</b> for all three models; the rest wait in line. One run per policy.", "llama.cpp 三個模型皆以<b>同時放行 8 個</b>時每人速度最高，其餘排隊。各政策 1 次。")}</p>${ms}<p class="kv-fine">${bi("Failed rows (16 of 32): the pool was filled almost to 100% and llama.cpp reported “Context size has been exceeded”. Failed requests are not counted in the speeds.", "16/32 失敗的列：共用池放行至接近 100%，llama.cpp 回報超出上下文；速度僅計成功請求。")}</p><h3>vLLM 0.29.0 · Gemma 4 26B BF16</h3><p class="kv-fine">${bi("Other weights (BF16), so not the same baseline as llama.cpp Q4_K_M. About 90 GB of GPU memory reserved.", "權重不同（BF16），與 llama.cpp Q4_K_M 非同一基準。預先占用顯存約 90 GB。")}</p>${adm(A.vllm.rows)}<p class="kv-fine"><a href="${URL2}" download style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p></div>`;
  }
  window.slotBench = ready => {
    if (ready) onReady = ready;
    if (!D) return `<div id="slotBench"><p class="kv-fine">${bi("Loading", "載入中")}</p></div>`;
    return `<div id="slotBench"><style>#slotBench .slot-tab{min-width:0;width:100%}#slotBench .slot-tab th,#slotBench .slot-tab td{white-space:normal}@media(max-width:700px){#slotBench .slot-tab thead{display:none}#slotBench .slot-tab,#slotBench .slot-tab tbody,#slotBench .slot-tab tr{display:block;width:100%}#slotBench .slot-tab td{display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap;width:auto;text-align:right}#slotBench .slot-tab td::before{content:attr(data-l);opacity:.7;text-align:left}#slotBench .slot-tab tr{border-bottom:2px solid rgba(255,255,255,.25);padding:6px 0}}</style><p class="kv-fine">${bi("One card, 256K shared context, each request takes only what it needs. Coding 64K, documents and operations 8K, writing 4K, output 1024. Q4_K_M, KV f16, 3 waves, 2026-12-10. White line: 15 tokens per second.", "單卡 256K 共用上下文，各請求依需求取用。寫程式 64K、長文件與營運 8K、寫作 4K，輸出 1024。Q4_K_M、KV f16，每組 3 波，2026-12-10。白線＝每秒 15 tokens。")}</p><p class="kv-fine"><a href="${URL_}" download style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p>${D.models.map(model).join("")}${admission()}</div>`;
  };
  fetch(URL2, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { A = j; if (j && D && onReady) onReady(); }).catch(() => {});
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { D = j; if (j && onReady) onReady(); }).catch(() => {});
})();
