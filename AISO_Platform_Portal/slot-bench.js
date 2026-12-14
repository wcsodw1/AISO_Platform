/* Benchmark › Optimize › Model "Slot test": several users on one card, one shared context pool. Anchors #ot-slot, #ot-slot_<model>, #ot-slot_admission. */
(() => {
  const URL_ = "data/benchmark-pro6000/AISO_PRO6000_slot_20261210.json";
  const URL2 = "data/benchmark-pro6000/AISO_PRO6000_slot_admission_20261210.json";
  const URL3 = "data/benchmark-pro6000/AISO_PRO6000_slot_v2_20261210.json";
  let D = null, A = null, V = null, onReady = null;
  let scnHooked = false;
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
  const tag = (ok, t) => `<b style="color:${ok ? "#2fbf71" : "#e5584b"}">${t}</b>`;
  function v2() {
    if (!V) return "";
    const LIM = V.targets.first_word_p95_s, L = V.models.map(m => m.name);
    const pick = (m, f) => m.rows.filter(f).sort((a, b) => b.slots - a.slots);
    const cell = r => {
      if (!r) return "—";
      const ks = Object.entries(r.kinds), sp = Math.min(...ks.map(([, v]) => v.tok_s_min));
      const w = ks.sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, v]) => tag(v.ttft_p95 <= LIM[k], `${k.toUpperCase()} ${Math.round(v.ttft_p95)}`)).join(" · ");
      return `<span><small class="zhs">${r.slots} slot · ${r.ok}/${r.requests}</small><br>${tag(sp >= 20, Math.round(sp) + " tok/s")}<br><small>${bi("first word", "首字")} ${w} s</small></span>`;
    };
    const mix = (m, n) => pick(m, r => r.step === `1b-np${n}`)[0];
    const short = m => { const s = pick(m, r => r.step.startsWith("1c")); return s.find(r => r.speed_pass) || s[s.length - 1]; };
    const lines = [[bi("One 64K request", "單筆 64K"), m => pick(m, r => r.step === "1a")[0]],
      [bi("Mixed card, 8 requests", "混合卡 8 筆（1 長 7 短）"), m => mix(m, 8)], [bi("Mixed card, 4 requests", "混合卡 4 筆（速度不足才降測）"), m => mix(m, 4)],
      [bi("Short requests only", "短請求卡"), short], [bi("Long card, 1 × 64K", "長請求卡 1 筆"), m => pick(m, r => r.step === "1d-long-x1")[0]], [bi("Long card, 2 × 64K", "長請求卡 2 筆"), m => pick(m, r => r.step === "1d-long-x2")[0]]];
    const tr = (head, cells) => `<tr><td data-l="Test 測法"><span>${head}</span></td>${cells.map((c, i) => `<td data-l="${L[i]}">${c}</td>`).join("")}</tr>`;
    const table = (h, body) => `<div class="table-wrap"><table class="v2-table en-tab slot-tab"><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
    const cards = [["Gemma 4 / Qwen3.6", bi("Mixed card: 8 slots, 160K pool", "混合卡：8 slot、160K 池"), bi("10 cards · 2 servers", "10 張 · 2 台"), bi("20 cards · 3 servers", "20 張 · 3 台")],
      ["Qwen3.8", bi("Split: short card 5, long card 2", "長短分卡：短卡 5、長卡 2"), bi("18 cards · 3 servers", "18 張 · 3 台"), bi("36 cards · 5 servers", "36 張 · 5 台")]];
    return `<div id="slot_v2"><h3>${bi("Plan v2, step 1: what fits on one card", "v2 第 1 步：一張卡放得下多少")}</h3><p class="kv-fine">${bi("Targets: every request at least 20 tok/s; first word (P95) within 3 s for short requests and 15 s for 64K. <b>Short requests miss the 3 s target in every layout.</b>", "目標：每筆至少 20 tok/s；首字 P95 短請求 3 秒、64K 15 秒。<b>短請求的 3 秒目標在所有配法都未達成。</b>")}</p>${table([bi("Test", "測法")].concat(L), lines.map(([h, f]) => tr(h, V.models.map(m => cell(f(m))))).join(""))}<h3>${bi("500 people, one model only: estimate", "500 人、單一模型：試算")}</h3><p class="kv-fine">${bi("From speed only, first-word time not met. 75 requests at once (normal) and 150 (peak), 13.3% of them 64K, 8 cards per server. Two-card routing not yet tested.", "只依速度試算，首字目標未達成。一般 75 筆、巔峰 150 筆同時，其中 13.3% 為 64K，每台 8 卡。兩卡分流尚未實測。")}</p>${table([bi("Model", "模型"), bi("Layout", "配法"), bi("Normal", "一般"), bi("Peak", "巔峰")], cards.map(c => `<tr>${c.map((x, i) => `<td data-l="${["Model 模型", "Layout 配法", "Normal 一般", "Peak 巔峰"][i]}"><span>${x}</span></td>`).join("")}</tr>`).join(""))}<p class="kv-fine"><a href="${URL3}" download style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p></div>`;
  }
  let W = null;
  const URL4 = "data/benchmark-pro6000/AISO_PRO6000_slot_2card_20261214.json";
  function twoCards() {
    if (!W) return "";
    const H = [bi("Situation", "情境"), bi("Success", "成功"), bi("First word, s", "首字秒（中位／P95）"), bi("Speed per request, tok/s", "每個請求速度（中位／最慢）"), bi("Longest wait in line, s", "最長排隊秒"), bi("Bar", "標準")];
    const L = ["Situation 情境", "Success 成功", "First word 首字 s", "tok/s 每人", "Wait 排隊 s", "Bar 標準"];
    const c = (ok, v) => `<b style="color:${ok ? "#6fdc9a" : "#e0a283"}">${v}</b>`;
    const tr = r => "<tr>" + [`<span>${bi(r.en, r.zh)}</span>`, c(r.ok === r.n, `${r.ok}/${r.n}`), `${r.ttft_p50_s} / ${c(r.ttft_p95_s <= 3, r.ttft_p95_s)}`, `${r.tok_s_p50} / ${c(r.tok_s_min >= 20, r.tok_s_min)}`, r.queue_max_s, c(r.pass, r.pass ? "✓ 達標" : "✗ 未達")].map((v, i) => `<td data-l="${L[i]}">${v}</td>`).join("") + "</tr>";
    const models = [...new Set(W.rows.map(r => r.model))].map(m => `<h3>${m}</h3><div class="table-wrap"><table class="v2-table en-tab slot-tab"><thead><tr>${H.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${W.rows.filter(r => r.model === m).map(tr).join("")}</tbody></table></div>`).join("");
    return `<div id="slot_2card"><h2>${bi("Two cards: neither model serves 12 people at the bar", "兩張卡：12 人混合使用，兩個模型皆未達標")}</h2>
      <p class="kv-fine">${bi("Bar: the slowest request gets at least 20 tok/s and 95% of requests start answering within 3 s. Head count: fewer than 12.", "標準：最慢的請求每秒 ≥20 token，且 95% 的請求 3 秒內開始回答。可服務人數：少於 12 人。")}</p>
      ${models}
      <p class="kv-fine">${bi("At 12 people nothing waited in the router's line, yet the first word was slow. Likely (not verified): reading very long documents holds up the other requests on the same card. At 24 people, waiting in line adds to it.", "12 人時分流端沒有排隊，首字仍慢。推測（未驗證）：同一張卡讀入超長文件時，其他請求一起等。24 人時再加上排隊。")}</p>
      <p class="kv-fine">${bi("Card stopped: every failed request (Gemma 7, Qwen 8) was already answering on that card; its answer broke off and was not sent again. To hide this from users, the router must resend the whole request after a break (not built yet).", "停一張卡：失敗的請求（Gemma 7 筆、Qwen 8 筆）皆為該卡上已開始回答者，回答中斷且未重送。要讓使用者不受影響，分流程式需在斷線後重送整筆請求（尚未實作）。")}</p>
      <p class="kv-fine">${bi("RTX PRO 6000 × 2, llama.cpp b11561, Q4_K_M, 8 slots per card, 12/14. No one-card run of the same situations, so no one-card head count here.", "RTX PRO 6000 兩張、llama.cpp b11561、Q4_K_M、每卡 8 slot，12/14。同情境未跑單卡，本表不換算單卡人數。")}</p>
      <p class="kv-fine"><a href="${URL4}" download style="color:#d4bb6a">Download .JSON</a></p></div>`;
  }
  window.slotBench = ready => {
    if (ready) onReady = ready;
    if (!D) return `<div id="slotBench"><p class="kv-fine">${bi("Loading", "載入中")}</p></div>`;
    if (window.SlotScn && !scnHooked) { scnHooked = true; window.SlotScn.ready(() => { if (onReady) onReady(); }); }
    return twoCards() + (window.SlotScn ? `<div id="slot_scn">${window.SlotScn.html(900)}</div>` : "") + `<div id="slotBench"><style>#slotBench .slot-tab{min-width:0;width:100%}#slotBench .slot-tab th,#slotBench .slot-tab td{white-space:normal}@media(max-width:700px){#slotBench .slot-tab thead{display:none}#slotBench .slot-tab,#slotBench .slot-tab tbody,#slotBench .slot-tab tr{display:block;width:100%}#slotBench .slot-tab td{display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap;width:auto;text-align:right}#slotBench .slot-tab td::before{content:attr(data-l);opacity:.7;text-align:left}#slotBench .slot-tab tr{border-bottom:2px solid rgba(255,255,255,.25);padding:6px 0}}</style>${v2()}<h3>${bi("Earlier: 256K pool by department scenario", "前一輪：256K 池、依部門情境")}</h3><p class="kv-fine">${bi("One card, 256K shared context, each request takes only what it needs. Coding 64K, documents and operations 8K, writing 4K, output 1024. Q4_K_M, KV f16, 3 waves, 2026-12-10. White line: 15 tokens per second.", "單卡 256K 共用上下文，各請求依需求取用。寫程式 64K、長文件與營運 8K、寫作 4K，輸出 1024。Q4_K_M、KV f16，每組 3 波，2026-12-10。白線＝每秒 15 tokens。")}</p><p class="kv-fine"><a href="${URL_}" download style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p>${D.models.map(model).join("")}${admission()}</div>`;
  };
  fetch(URL4, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { W = j; if (j && D && onReady) onReady(); }).catch(() => {});
  fetch(URL3, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { V = j; if (j && D && onReady) onReady(); }).catch(() => {});
  fetch(URL2, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { A = j; if (j && D && onReady) onReady(); }).catch(() => {});
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { D = j; if (j && onReady) onReady(); }).catch(() => {});
})();
