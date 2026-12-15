/* Benchmark Result #engines, first block: how many people one card serves at the bar (NP sweep 12/14). */
(() => {
  const host = document.getElementById("brNp"); if (!host) return;
  const URL_ = "data/AISO_PRO6000_np_sweep_20261214.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const MODEL = { gemma26: "Gemma 4 26B", inkling: "Inkling 2 Mini" };
  const NAME = { llama: "llama.cpp", maya: "Project Maya", magnitude: "Magnitude", basalt: "Basalt", vllm: "vLLM", sglang: "SGLang", tensorfold: "TensorFold" };
  const FMT = { gemma26: { llama: "Q4_K_M · FA on", basalt: "NVFP4 + KV fp8", vllm: "BF16 · Triton attention (no FA)", magnitude: "NVFP4", sglang: "BF16 · Triton attention" },
    inkling: { llama: "Q4_K_M · FA on", basalt: "NVFP4 + KV fp8", vllm: "NVFP4", maya: "Q4_K_M", magnitude: "NVFP4", tensorfold: "NVFP4" } };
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
      const fast = rows.filter(r => r.status === "ok" && r.failed === 0 && r.per_user_tok_s_min >= 20).map(r => r.np);
      const spd = fast.length ? (Math.max(...fast) === 30 ? "30+" : Math.max(...fast)) : "&lt;" + Math.min(...ran.map(r => r.np));
      const both = good.length ? `<b style="color:#6fdc9a;font-size:22px">${Math.max(...good)}</b>` : `<b style="color:#e0a283;font-size:22px">&lt;${Math.min(...ran.map(r => r.np))}</b>`;
      return `${both}<small style="display:block;font-size:16px;color:#cfc8b8">speed only 只看速度 ${spd}</small>`;
    };
    const people = m => table([bi("Engine", "引擎"), "4K", "8K", "16K"], Object.keys(FMT[m]).map(e => [`<b>${NAME[e]}</b><br><small>${FMT[m][e]}</small>`].concat([4096, 8192, 16384].map(n => head(m, e, n)))));
    /* labels: retested cells are marked; cells never run are not timeouts */
    const odd = r => !r.retest ? "" : `<small style="display:block;font-size:16px;color:#e0a283">${r.engine === "sglang" && r.input === 16384 ? bi("retested, still slow", "複測仍偏慢") : bi("retest", "複測")}</small>`;
    const off = r => {
      if (r.model === "inkling" && r.np === 30 && r.engine === "magnitude") return bi("Not run (already collapsed at 20 users: about 1–3 tok/s each)", "未測（20 人時已崩潰：每人約 1～3 tok/s）");
      if (r.status === "啟動失敗") return (r.engine === "tensorfold" ? bi("does not fit", "放不下") : bi("did not start", "啟動失敗")) + odd(r);
      return r.status === "未跑" ? bi("not run", "未測") : r.status;
    };
    const cell = r => !r ? "—" : r.status !== "ok" ? `<span style="color:#8f8b82">${off(r)}</span>` : `<b style="color:${pass(r) ? "#6fdc9a" : "#e0a283"}">${Math.floor(r.per_user_tok_s_min)} · ${r.ttft_p95_s.toFixed(1)}</b>${r.short ? " *" : ""}${odd(r)}`;
    const full = m => Object.keys(FMT[m]).map(e => {
      const nps = [...new Set(D.rows.filter(r => r.model === m && r.engine === e).map(r => r.np))].sort((a, b) => a - b);
      return `<h4 style="font-size:18px;margin:16px 0 4px">${MODEL[m]} · ${NAME[e]}</h4>` + table([bi("People", "人數"), "4K", "8K", "16K"], nps.map(np => [np].concat([4096, 8192, 16384].map(n => cell(get(m, e, np, n))))));
    }).join("");
    const accel = () => {
      const A = D.accel; if (!A) return "";
      const G = [["off", "A", "#cfc8b8"], ["on_q4km", "B", "#f3efe5"], ["on_qat", "C", "#d4bb6a"]];
      const one = (g, np, n) => A.rows.find(r => r.group === g && r.np === np && r.input === n);
      const c = (np, n) => G.map(([g, k, col]) => { const r = one(g, np, n); return `<span style="display:block;color:${col};white-space:nowrap">${k} ${r && r.status === "ok" ? `${Math.round(r.agg_tok_s)} · ${r.ttft_p95_s.toFixed(1)}` : "—"}</span>`; }).join("");
      const range = g => { const v = A.rows.filter(r => r.group === g && r.status === "ok").map(r => r.agg_tok_s / one("off", r.np, r.input).agg_tok_s * 100 - 100); return `${Math.round(Math.min(...v))}% ～ +${Math.round(Math.max(...v))}%`; };
      const sum = g => { const rows = A.rows.filter(r => r.group === g && r.status === "ok");
        const both = rows.filter(r => pass(r)).length;
        const spd = [4096, 8192, 16384].map(n => Math.max(0, ...rows.filter(r => r.input === n && r.per_user_tok_s_min >= 20).map(r => r.np))).join(" / ");
        return [both ? Math.max(...rows.filter(pass).map(r => r.np)) : "&lt;5", spd]; };
      const P = A.draft_acceptance_pct;
      const line = [["off", bi("A · no speed-up", "A 不加速")], ["on_q4km", bi("B · same file + draft", "B 同檔＋草稿")], ["on_qat", bi("C · different model file QAT Q4_0 + draft", "C 不同模型檔 QAT Q4_0＋草稿")]]
        .map(([g, name]) => [name, sum(g)[0], sum(g)[1], g === "off" ? "—" : range(g), g === "off" ? "—" : P[g] + "%"]);
      return `<h3 style="margin-top:26px">${bi("Speed-up settings: no more people", "加速組合：沒有多服務任何人")}</h3>
        <p style="font-size:18px">None of the three reached both bars, even at 5 people. The draft did work.<small class="zhs">三組在 5 人就都沒有兩項達標；草稿模型確實有作用。</small></p>
        ${table([bi("Group", "組別"), bi("People at the bar", "兩項達標人數"), bi("Speed only, 4K / 8K / 16K", "只看速度"), bi("Total output vs A", "總輸出對 A"), bi("Draft accepted", "草稿接受率")], line)}
        <p style="font-size:16px;color:#cfc8b8">4K and 8K at 5–10 people: total output up 6–21%. At 20 or more: mostly down. 100-question score: Q4_K_M 91, QAT 90.<small class="zhs">4K、8K 在 5～10 人時總輸出高 6～21%；20 人以上多為下降。100 題品質：Q4_K_M 91、QAT 90。</small></p>
        <details><summary style="font-size:18px;cursor:pointer">Every cell<small class="zhs">全部數據</small></summary>
          ${table([bi("People", "人數"), "4K", "8K", "16K"], [5, 10, 20, 30].map(np => [np].concat([4096, 8192, 16384].map(n => c(np, n)))))}
          <p style="font-size:16px;color:#cfc8b8">Each line: total output tok/s · first word s. llama.cpp, Gemma 4 26B, one card, 12/15.<small class="zhs">每行：總輸出 · 首字秒。llama.cpp、Gemma 4 26B、單卡、12/15。</small></p>
        </details>`;
    };
    const lmc = () => {
      const L = D.lmcache; if (!L) return "";
      const ns = [4096, 8192, 16384];
      const count = (g, n) => { const rr = L.rows.filter(r => r.group === g && r.phase === "warm" && r.input === n), ok = rr.filter(pass).map(r => r.np), tested = rr.map(r => r.np);
        if (!ok.length) return `<b style="color:#e0a283;font-size:22px">&lt;${Math.min(...tested)}</b>`;
        const m = Math.max(...ok); return `<b style="color:#6fdc9a;font-size:22px">${m === 50 ? "50+" : m}</b>`; };
      const rows = [["off", bi("No reuse", "不重用")], ["builtin", bi("vLLM built-in reuse", "vLLM 內建前綴快取")], ["lmcache", bi("LMCache", "LMCache")]].map(([g, name]) => [`<b>${name}</b>`].concat(ns.map(n => count(g, n))));
      return `<h3 style="margin-top:26px">${bi("Shared documents: reuse lets one card serve more people", "共用文件：重用快取讓一張卡服務更多人")}</h3>
        <p style="font-size:18px">4K: from 20 people to 50 or more.<small class="zhs">4K 由 20 人增為 50 人以上。</small></p>
        ${table([bi("Setting", "設定"), "4K", "8K", "16K"], rows)}
        <p style="font-size:16px;color:#cfc8b8">Second round: everyone asks about the same document (75% of each request) with new questions. Gemma 4 26B BF16 on vLLM (Triton attention, no Flash Attention), one card, same bar.<small class="zhs">第二輪數字：大家問同一份文件（占每個請求 75%）但問題不同。Gemma 4 26B BF16、vLLM（Triton 注意力，未用 Flash Attention）、單卡、同一標準。</small></p>`;
    };
    const eagle = () => {
      const E = D.eagle4; if (!E) return "";
      const one = (g, np, n) => E.rows.find(r => r.group === g && r.np === np && r.input === n);
      const c = (np, n) => ["off", "on"].map((g, i) => { const r = one(g, np, n); return `<span style="display:block;white-space:nowrap;color:${i ? "#f3efe5" : "#cfc8b8"}">${i ? "B" : "A"} ${r && r.status === "ok" ? `${Math.floor(r.per_user_tok_s_min)} · ${r.ttft_p95_s.toFixed(1)}` : "—"}</span>`; }).join("");
      const na = bi("only 8 ran at once, not tested", "實際同時 8 人，未測到");
      const rows = [5, 10, 20, 30].map(np => [np].concat(np > 10 ? [na, na, na] : [4096, 8192, 16384].map(n => c(np, n))));
      return `<h3 style="margin-top:26px">${bi("EAGLE-4 draft: twice as fast, still under 5 people", "EAGLE-4 草稿：快一倍以上，仍不到 5 人")}</h3>
        <p style="font-size:18px">5 people: slowest person 20–24 → 43–60 tok/s; first word stays above 3 s.<small class="zhs">5 人時最慢的人由每秒 20～24 升至 43～60 token；首字仍超過 3 秒。</small></p>
        ${table([bi("Speed only: people", "只看速度的人數"), "4K", "8K", "16K"], [[bi("A · no draft", "A 無草稿"), 10, 5, 5], [bi("B · EAGLE-4", "B 有 EAGLE-4"), 10, 10, 5]])}
        <p style="font-size:16px;color:#cfc8b8">People who all get at least 20 tok/s, all writing at once. With the draft, 16K ran only 5 at once, so it stays at 5.<small class="zhs">大家同時產生且每人至少每秒 20 token 的人數。16K 開草稿時同時只有 5 人，所以列 5。</small></p>
        ${table([bi("People", "人數"), "4K", "8K", "16K"], rows)}
        <p style="font-size:16px;color:#cfc8b8">A without draft, B with EAGLE-4 (8 steps, 12 tokens). Each: slowest tok/s · first word s. Qwen3.8 27B BF16 on SGLang, one card. At 20 and 30, card memory only held 8 at once. At 10 people 16K, at most 5 were writing at once with EAGLE-4.<small class="zhs">A 無草稿、B 有 EAGLE-4（8 步、12 字）。每行：最慢每秒字數 · 首字秒。Qwen3.8 27B BF16、SGLang、單卡。20、30 人時顯存只容得下同時 8 人。10 人 16K 有草稿時同時最多 5 個在產生。</small></p>`;
    };
    host.innerHTML = `<section class="report-section st-std" aria-label="People per card">
      <header><h2>People per card<span class="zh">一張卡能服務幾人</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">Gemma 4 on vLLM: 20 people; llama.cpp: not even 5<small class="zhs">Gemma 4 用 vLLM 可到 20 人；llama.cpp 連 5 人都未達標</small></p>
      <p style="font-size:20px">The wait for the first word limits head count, not writing speed.<small class="zhs">限制人數的是首字等待，不是輸出速度。</small></p>
      <p style="font-size:18px">4K input. A person counts only if everyone gets at least 20 tok/s and 95% start answering within 3 s. Tried at 5, 10, 20, 30 people, all sending at once.<small class="zhs">4K 輸入。標準：每人每秒至少 20 token、95% 的請求 3 秒內開始回答、無失敗。測 5、10、20、30 人，同時送出。</small></p>
      ${["gemma26", "inkling"].map(m => `<h3 style="margin-top:22px">${MODEL[m]}</h3>${people(m)}`).join("")}
      <p style="font-size:16px;color:#e0a283">Engines run different precision: do not read the gap as the engine alone. One round per cell. Retested cells are marked. All sent at once is the hardest case; people arriving one by one was not tested.<small class="zhs">各引擎使用的精度不同，差距不能全歸因於引擎。每格 1 輪。同時送出是最嚴苛的情況；陸續到達尚未測。</small></p>
      ${lmc()}
      ${eagle()}
      ${accel()}
      <details><summary style="font-size:18px;cursor:pointer">Notes and every cell<small class="zhs">備註與全部數據</small></summary>
        <p style="font-size:16px">Each cell: slowest person tok/s · first word s (95%). * = some answers stopped before 1024 tokens.<small class="zhs">每格：最慢的人每秒字數 · 首字秒（95%）。* 代表部分回答未寫滿 1024。</small></p>
        <p style="font-size:16px">Cells marked "retest" were run again on 12/15, with vLLM and SGLang warmed up first. On Inkling + vLLM and Gemma + SGLang the warmed 10-person 4K run passed (first word 1.8 s) where the cold one did not.<small class="zhs">標「複測」的格子 12/15 重跑，vLLM、SGLang 先暖機。暖機後 Inkling × vLLM、Gemma × SGLang 的 10 人 4K 首字 1.8 秒、達標（冷啟動時未達標）。</small></p>
        <p style="font-size:16px">Inkling + vLLM, 4K, 5 people: the earlier 5.5 s first word was a start-up effect; warmed up it is 0.89 s.<small class="zhs">Inkling × vLLM 4K 5 人：原本首字 5.5 秒是啟動效應，暖機後 0.89 秒。</small></p>
        <p style="font-size:16px">TensorFold: 10 people run; 20 do not fit. It still did not start after the context was reduced to input + 2K (8K: the server log says it cannot reserve 20 places; 4K: cause not verified, log overwritten).<small class="zhs">TensorFold 10 人可跑；20 人放不下：上下文縮為「輸入＋2K」仍啟動失敗（8K 紀錄顯示無法保留 20 個位置；4K 原因未核實，紀錄被覆蓋）。</small></p>
        <p style="font-size:16px">Project Maya: at most 8 requests were writing at once at 10, 20 and 30 people; the rest waited. 8 is a limit built into the program, not a setting.<small class="zhs">Project Maya 在 10、20、30 人時同時最多 8 個在產生，其餘排隊。上限 8 寫在程式內，無法用設定調高。</small></p>
        <p style="font-size:16px">SGLang, Gemma 4, 16K, 10 people: slow again on retest (9 tok/s slowest). The first run's server log showed its memory pool full and requests restarted.<small class="zhs">SGLang、Gemma 4、16K、10 人：複測仍慢（最慢 9 token）。首次的伺服器紀錄顯示記憶池滿、請求被撤回重算。</small></p>
        <p style="font-size:16px">Magnitude, Inkling, 20 people: speed collapsed to about 1–3 tok/s per person.<small class="zhs">Magnitude × Inkling 20 人：每人僅剩約 1～3 token，已無法使用。</small></p>
        ${["gemma26", "inkling"].map(full).join("")}
      </details>
      <p class="kv-fine">RTX PRO 6000, one card, 1024 output tokens, 12/14–12/15.<small class="zhs">RTX PRO 6000 單卡、輸出 1024、12/14～12/15。</small></p>
      <p class="kv-fine"><a href="${URL_}" download style="color:#d4bb6a">Download .JSON</a></p>
    </section>`;
  }).catch(() => {});
})();
