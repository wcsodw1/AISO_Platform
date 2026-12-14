/* Benchmark Result #engines, first block: how many people one card serves at the bar (NP sweep 12/14). */
(() => {
  const host = document.getElementById("brNp"); if (!host) return;
  const URL_ = "data/AISO_PRO6000_np_sweep_20261214.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const MODEL = { gemma26: "Gemma 4 26B", inkling: "Inkling 2 Mini" };
  const NAME = { llama: "llama.cpp", maya: "Project Maya", magnitude: "Magnitude", basalt: "Basalt", vllm: "vLLM", sglang: "SGLang", tensorfold: "TensorFold" };
  const FMT = { gemma26: { llama: "Q4_K_M", basalt: "NVFP4 + KV fp8", vllm: "BF16", magnitude: "NVFP4", sglang: "BF16" },
    inkling: { llama: "Q4_K_M", basalt: "NVFP4 + KV fp8", vllm: "NVFP4", maya: "Q4_K_M", magnitude: "NVFP4", tensorfold: "NVFP4" } };
  const th = t => `<th style="white-space:normal">${t}</th>`;
  const table = (head, rows) => `<div class="table-wrap"><table class="v2-table" style="min-width:0;width:100%"><thead><tr>${head.map(th).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td style="white-space:normal">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    const get = (m, e, np, n) => D.rows.find(r => r.model === m && r.engine === e && r.np === np && r.input === n);
    const pass = r => !!r && r.status === "ok" && r.failed === 0 && r.per_user_tok_s_min >= 20 && r.ttft_p95_s <= 3;
    const head = (m, e, n) => {
      const rows = D.rows.filter(r => r.model === m && r.engine === e && r.input === n), ran = rows.filter(r => r.status === "ok");
      if (!ran.length) return `<span style="color:#8f8b82">${bi("Did not start; retest", "未啟動，待補測")}</span>`;
      const good = rows.filter(pass).map(r => r.np);
      if (good.length) return `<b style="color:#6fdc9a;font-size:22px">${Math.max(...good)}</b>`;
      return `<b style="color:#e0a283">&lt;${Math.min(...ran.map(r => r.np))}</b>`;
    };
    const people = m => table([bi("Engine", "引擎"), "4K", "8K", "16K"], Object.keys(FMT[m]).map(e => [`<b>${NAME[e]}</b><br><small>${FMT[m][e]}</small>`].concat([4096, 8192, 16384].map(n => head(m, e, n)))));
    const cell = r => !r ? "—" : r.status !== "ok" ? `<span style="color:#8f8b82">${r.status}</span>` : `<b style="color:${pass(r) ? "#6fdc9a" : "#e0a283"}">${Math.floor(r.per_user_tok_s_min)} · ${r.ttft_p95_s.toFixed(1)}</b>${r.short ? " *" : ""}`;
    const full = m => Object.keys(FMT[m]).map(e => {
      const nps = [...new Set(D.rows.filter(r => r.model === m && r.engine === e).map(r => r.np))].sort((a, b) => a - b);
      return `<h4 style="font-size:18px;margin:16px 0 4px">${MODEL[m]} · ${NAME[e]}</h4>` + table([bi("People", "人數"), "4K", "8K", "16K"], nps.map(np => [np].concat([4096, 8192, 16384].map(n => cell(get(m, e, np, n))))));
    }).join("");
    const accel = () => {
      const A = D.accel; if (!A) return "";
      const one = (g, np, n) => A.rows.find(r => r.group === g && r.np === np && r.input === n);
      const v = r => r && r.status === "ok" ? `${Math.round(r.agg_tok_s)} · <b style="color:${r.ttft_p95_s <= 3 ? "#6fdc9a" : "#e0a283"}">${r.ttft_p95_s.toFixed(1)}</b>` : (r ? r.status : "—");
      const c = (np, n) => `${v(one("off", np, n))} → <b>${v(one("on", np, n))}</b>`;
      return `<h3 style="margin-top:26px">${bi("Speed-up settings: no more people", "加速組合：沒有多服務任何人")}</h3>
        <p style="font-size:18px">Still fewer than 5 people, with or without. Total output moved between −14% and +8%.<small class="zhs">有無加速皆少於 5 人；總輸出變化 −14%～+8%。</small></p>
        ${table([bi("People", "人數"), "4K", "8K", "16K"], [5, 10, 20, 30].map(np => [np].concat([4096, 8192, 16384].map(n => c(np, n)))))}
        <p style="font-size:16px;color:#cfc8b8">Without → with. Each: total output tok/s · first word s. llama.cpp, Gemma 4 26B Q4_K_M, bigger input chunks plus a draft model.<small class="zhs">不加 → 加。每格：總輸出 · 首字秒。llama.cpp、Gemma 4 26B Q4_K_M；加大輸入批次並使用草稿模型。</small></p>`;
    };
    host.innerHTML = `<section class="report-section st-std" aria-label="People per card">
      <header><h2>People per card<span class="zh">一張卡能服務幾人</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">Gemma 4 on vLLM: 20 people; llama.cpp: not even 5<small class="zhs">Gemma 4 用 vLLM 可到 20 人；llama.cpp 連 5 人都未達標</small></p>
      <p style="font-size:18px">4K input. A person counts only if everyone gets at least 20 tok/s and 95% start answering within 3 s. Tried at 5, 10, 20, 30 people, all sending at once.<small class="zhs">4K 輸入。標準：每人每秒至少 20 token、95% 的請求 3 秒內開始回答、無失敗。測 5、10、20、30 人，同時送出。</small></p>
      ${["gemma26", "inkling"].map(m => `<h3 style="margin-top:22px">${MODEL[m]}</h3>${people(m)}`).join("")}
      <p style="font-size:16px;color:#e0a283">Engines run different precision: do not read the gap as the engine alone. One round per cell.<small class="zhs">各引擎使用的精度不同，差距不能全歸因於引擎。每格 1 輪。</small></p>
      ${accel()}
      <details><summary style="font-size:18px;cursor:pointer">Notes and every cell<small class="zhs">備註與全部數據</small></summary>
        <p style="font-size:16px">Each cell: slowest person tok/s · first word s (95%). * = some answers stopped before 1024 tokens.<small class="zhs">每格：最慢的人每秒字數 · 首字秒（95%）。* 代表部分回答未寫滿 1024。</small></p>
        <p style="font-size:16px">Inkling on vLLM, 10 people: the first cell ran right after start-up, so its first word is likely too slow; retest queued. TensorFold did not start because it was set to 30 places; 10 and 20 will be retested.<small class="zhs">Inkling × vLLM 10 人為啟動後第一格，首字可能偏高，已排複測。TensorFold 因設定為 30 個位置而未啟動，10、20 人將補測。</small></p>
        ${["gemma26", "inkling"].map(full).join("")}
      </details>
      <p class="kv-fine">RTX PRO 6000, one card, 1024 output tokens, 12/14.<small class="zhs">RTX PRO 6000 單卡、輸出 1024、12/14。</small></p>
      <p class="kv-fine"><a href="${URL_}" download style="color:#d4bb6a">Download .JSON</a></p>
    </section>`;
  }).catch(() => {});
})();
