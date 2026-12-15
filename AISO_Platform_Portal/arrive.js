/* Benchmark Result #engines: people per card when users arrive at random times, and two models sharing one card (12/15). */
(() => {
  const host = document.getElementById("brArrive"); if (!host) return;
  const URL_ = "data/AISO_PRO6000_arrivals_20261215.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const NAME = { llama: "llama.cpp", maya: "Project Maya", magnitude: "Magnitude", basalt: "Basalt", vllm: "vLLM", sglang: "SGLang", tensorfold: "TensorFold" };
  const FMT = { gemma26: { llama: "Q4_K_M · FA on", basalt: "NVFP4", vllm: "BF16 · Triton attention", sglang: "BF16 · Triton attention", magnitude: "NVFP4" }, inkling: { llama: "Q4_K_M · FA on", basalt: "NVFP4", vllm: "NVFP4", magnitude: "NVFP4", tensorfold: "NVFP4", maya: "Q4_K_M" } };
  const th = t => `<th style="white-space:normal">${t}</th>`;
  const table = (head, rows) => `<div class="table-wrap"><table class="v2-table" style="min-width:0;width:100%"><thead><tr>${head.map(th).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td style="white-space:normal">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const note = (en, zh) => `<p style="font-size:16px;color:#cfc8b8">${en}<small class="zhs">${zh}</small></p>`;
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    const S = D.arrivals.summary;
    const one = (m, e) => {
      const x = S.find(s => s.model === m && s.engine === e);
      if (!x) return `<span style="color:#8f8b82">${bi("not tested", "未測")}</span>`;
      const busy = x.peak_in_flight ? bi(`up to ${x.peak_in_flight} requests at once`, `最多同時 ${x.peak_in_flight} 筆`) : "";
      return `<b style="color:#6fdc9a;font-size:28px">${x.people}</b><span style="display:block;font-size:16px;color:#cfc8b8">${bi("all at once", "同時送出")}: ${x.all_at_once.replace("<", "&lt;")}</span><span style="display:block;font-size:16px;color:#8f8b82">${busy}</span>`;
    };
    const fm = (m, e, tag) => FMT[m][e] ? `<small style="display:block;font-size:16px;color:#cfc8b8">${tag}: ${FMT[m][e]}</small>` : "";
    const rows = Object.keys(NAME).map(e => [`<b>${NAME[e]}</b>${fm("gemma26", e, "Gemma 4")}${fm("inkling", e, "Inkling")}`, one("gemma26", e), one("inkling", e)]);
    const E8 = D.arrivals8k;
    const eight = () => {
      if (!E8) return "";
      const four = e => (S.find(s => s.model === "gemma26" && s.engine === e) || {}).people || "—";
      const r8 = E8.summary.map(x => [`<b>${NAME[x.engine]}</b>`, `<b style="color:#6fdc9a;font-size:28px">${four(x.engine)}</b>`, `<b style="color:#6fdc9a;font-size:28px">${x.people}</b><span style="display:block;font-size:16px;color:#cfc8b8">${x.note}</span>`]);
      const steps = [10, 20, 30, 40, 50].map(n => [n].concat(E8.summary.map(x => { const q = E8.rows.filter(r => r.engine === x.engine && r.users === n); return !q.length ? "—" : q.map(r => `<span style="display:block;white-space:nowrap">${r.ttft_p95_s.toFixed(1)} s · ${Math.floor(r.tok_s_min)} tok/s</span>`).join(""); })));
      return `<h3 style="margin-top:26px">${bi("Longer input: 8K, Gemma 4 26B", "較長輸入：8K、Gemma 4 26B")}</h3>
        ${table([bi("Engine", "引擎"), bi("4K input", "輸入 4K"), bi("8K input", "輸入 8K")], r8)}
        ${note("People per card at the same bar, two rounds per step. Longer input costs people on Basalt (50+ → 30) and SGLang (40 → 20); vLLM stays at 50+.", "同一標準下一張卡的人數，每格 2 輪。輸入變長後 Basalt 由 50+ 降到 30、SGLang 由 40 降到 20；vLLM 仍為 50+。")}
        <details><summary style="font-size:18px;cursor:pointer">Notes<small class="zhs">備註</small></summary>
          ${note("Each step, two rounds: first word (p95) · slowest answer speed. A dash means the step was not run (the ladder stops at the first failing step).", "每格兩輪：首字 p95 · 最慢一筆速度。「—」代表未測（遇到第一個未達標的格就停）。")}
          ${table([bi("People", "人數")].concat(E8.summary.map(x => NAME[x.engine])), steps)}
        </details>`;
    };
    const C = D.coshare.rows;
    const get = (m, n, both) => C.find(r => r.model === m && r.users_each === n && (r.loaded.length === 2) === both);
    const pair = (m, n) => { const a = get(m, n, false), b = get(m, n, true); return !a || !b ? "—" :
      `<span style="display:block;white-space:nowrap">${a.ttft_p95_s.toFixed(1)} → <b style="color:#e0a283">${b.ttft_p95_s.toFixed(1)}</b> s</span><span style="display:block;white-space:nowrap;color:#cfc8b8">${Math.floor(a.tok_s_min)} → ${Math.floor(b.tok_s_min)} tok/s</span>`; };
    const maya = () => {
      const M = D.maya_multi; if (!M) return "";
      const at = (k, n) => M.rows.find(r => r.processes === k && r.users === n);
      const cell = (k, n) => { const r = at(k, n); return !r ? "—" : `<span style="display:block;white-space:nowrap"><b style="color:#e0a283">${r.ttft_p95_s.toFixed(1)}</b> s</span><span style="display:block;white-space:nowrap;color:#cfc8b8">${Math.floor(r.tok_s_min)} tok/s</span>`; };
      const mem = k => { const r = at(k, 24); return r ? `${Math.round(r.gpu_mib_peak / 1024)} GB` : "—"; };
      const rows = [1, 2, 3].map(k => [`<b>${k}</b>`].concat([4, 8, 16, 24].map(n => cell(k, n))).concat([mem(k)]));
      return `<h3 style="margin-top:26px">${bi("Project Maya: more processes on one card", "Project Maya：同一張卡開多個程序")}</h3>
        <p style="font-size:18px">${bi("Not adopted: more processes on one card.", "同卡多開不採用。")}</p>
        ${note("At the 3-second bar none of 1, 2 or 3 processes reached even 4 people. Looking at 20 tok/s alone: 1 process holds 24 or more people, 2 and 3 processes drop to 8, and memory nearly doubles (25 / 45 / 66 GB at 24 people). Likely cause (our reading, not verified): the processes share the same card's compute and bandwidth.", "3 秒門檻下，1、2、3 個程序皆未達 4 人。只看 20 tok/s：1 個程序 24 人以上，2、3 個程序降為 8 人，顯存近倍增（24 人時 25／45／66 GB）。原因推測為多程序共用同卡的計算與頻寬，未驗證。")}
        ${table([bi("Processes", "程序數"), bi("4 people", "4 人"), bi("8 people", "8 人"), bi("16 people", "16 人"), bi("24 people", "24 人"), bi("GPU memory at 24", "24 人時顯存")], rows)}
        ${note("Each cell: first word (p95) and slowest answer speed; all people at once. One process handles at most 8 requests at once, so 2 and 3 processes reach 16 and 24. Inkling 2 Mini, Q4_K_M, 4K input, one round.", "每格：首字 p95 與最慢一筆的速度；所有人同時送出。單一程序最多同時處理 8 筆，所以 2、3 個程序可到 16、24 筆。Inkling 2 Mini、Q4_K_M、輸入 4K、各 1 輪。")}`;
    };
    host.innerHTML = `<section class="report-section st-std" aria-label="Users arriving at random times">
      <header><h2>Users arriving at random times<span class="zh">使用者陸續到達</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">${bi("Spread-out questions: one card serves far more people", "提問錯開時，一張卡能服務的人多很多")}</p>
      ${table([bi("Engine", "引擎"), "Gemma 4 26B", "Inkling 2 Mini"], rows)}
      ${note("People who use it at the same time, each pausing 30 s on average between questions (our assumption). Bar: first word within 3 s (p95), every answer at least 20 tok/s. 4K input, one card, one round.",
             "人數是同時在使用的人，假設每人看完回答平均停 30 秒再問（自訂假設，非實測）。標準：首字 p95 3 秒內、每筆至少 20 tok/s。輸入 4K、單卡、各 1 輪。")}
      <details><summary style="font-size:18px;cursor:pointer">Notes<small class="zhs">備註</small></summary>
        ${note("Steps tested: 5, 10, 20 … 50; the true limit lies between a passing step and the next. 50+ means 50 passed and nothing higher was run.", "只測 5、10、20…50 幾格，實際上限落在兩格之間；50+ 代表 50 人通過、未再往上測。")}
        ${note("Model precision differs between engines, so engine-to-engine gaps are not the engine alone.", "各引擎的模型精度不同，引擎之間的差距不能全算在引擎上。")}
        ${note("Inkling on vLLM is the warmed-up rerun; the first run read 24.8 s at 10 people right after start-up. Other engines were not warmed up first.", "Inkling vLLM 採暖機後重測值；第一次剛啟動時 10 人首字 24.8 秒。其他引擎未先暖機。")}
        ${note("Why more people fit (our reading, not verified): requests arrive apart, so reading the input does not pile up at one moment.", "人數增加的原因（推測，未驗證）：請求錯開抵達，讀入前文的計算不會擠在同一刻。")}
        ${note("Flash Attention (FA): all llama.cpp runs have it on. vLLM and SGLang do not use it on Gemma 4 (heterogeneous head sizes; both fall back to Triton attention). Settings of the other engines are not recorded here.", "Flash Attention（FA）：所有 llama.cpp 測試都開著。vLLM、SGLang 跑 Gemma 4 時沒有用 FA（注意力頭大小不一，兩者都改用 Triton 注意力）；其他引擎的設定這裡未記錄。")}
        ${note("FA on vs off was compared only on AISO1-Windows (Gemma 4 26B Q4_K_M, llama.cpp Vulkan): 1 person at 8K 36.5 vs 11.7 tok/s; 2 people at 8K 46.5 vs 13.7 tok/s, first word 13.2 vs 18.7 s.", "FA 開／關只在 AISO1-Windows 比過（Gemma 4 26B Q4_K_M、llama.cpp Vulkan）：8K 1 人 36.5 對 11.7 tok/s；8K 2 人 46.5 對 13.7 tok/s，首字 13.2 對 18.7 秒。")}
      </details>
      ${eight()}
      <h3 style="margin-top:26px">${bi("Two models on one card: slower for both", "兩個模型共用一張卡：雙方都變慢")}</h3>
      ${table([bi("People per model", "每個模型人數"), "Gemma 4 26B", "Inkling 2 Mini"], [4, 8, 16].map(n => [n, pair("gemma26", n), pair("inkling", n)]))}
      ${note("Alone → sharing: first word (p95) and slowest answer speed. Memory fits (36–44 GB of 96). llama.cpp, all requests at once, one round.",
             "單獨 → 共卡：首字 p95 與最慢一筆的速度。顯存放得下（96 GB 用 36～44 GB）。llama.cpp、同時送出、各 1 輪。")}
      ${maya()}
      <p style="font-size:16px"><a href="${URL_}" download style="color:#d4bb6a">Download .JSON</a></p>
    </section>`;
  }).catch(() => {});
})();
