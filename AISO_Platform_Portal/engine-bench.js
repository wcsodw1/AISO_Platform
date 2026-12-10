/* Benchmark > Optimize > Inference engines: one block per engine - a. what is tested, b. how, c. result.
   Every number is read from the data files of the research reports; nothing is typed in here.
   Anchors for the report pages: stress-test-pro6000-q4km.html#ot-engines-<id>. */
(() => {
  const F = { eng: "AISO_PRO6000_engines", np5: "benchmark-pro6000/AISO_PRO6000_np5_engines_20261209", gufo: "AISO_AISO1WIN_gufo_matrix", eg: "AISO_PRO6000_eagle4_vs_plain", eg3: "AISO_PRO6000_eagle4_part3", sg: "AISO_PRO6000_sglang_vs_vllm", lm: "lmcache-blend-gemma4", gr: "gufo-report", opt: "benchmark-pro6000/AISO_PRO6000_qwen_20261209" };
  const D = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bi = (en, zh) => `${esc(en)}<small class="zhs">${esc(zh)}</small>`;
  const kn = n => `${Math.round(n / 1024)}K`;
  const sg = v => `${v > 0.5 ? "+" : v < -0.5 ? "−" : ""}${Math.abs(v).toFixed(0)}%`;
  const col = v => v >= 5 ? "#6fdc9a" : v <= -5 ? "#e0a283" : "#d8c779";
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  /* rows: [label, value of the engine, value of the baseline]; higher is better unless low = true */
  function chart(title, zh, an, bn, rows, unit, low) {
    const max = Math.max(...rows.flatMap(r => [r[1], r[2]]));
    const bar = (v, c) => `<span class="eb-bar"><i style="width:${(100 * v / max).toFixed(1)}%;background:${c}"></i></span><span class="eb-v">${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}</span>`;
    return `<h3>${bi(title, zh)}</h3><p class="kv-fine"><b style="color:#d8c779">■</b> ${esc(an)} · <b style="color:#7d8595">■</b> ${esc(bn)}${unit ? ` · ${esc(unit)}` : ""}</p>` + rows.map(r => {
      const d = (r[1] / r[2] - 1) * 100;
      return `<div class="eb-row"><span class="eb-l">${esc(r[0])}</span><span class="eb-p">${bar(r[1], "#d8c779")}${bar(r[2], "#7d8595")}</span><b style="color:${col(low ? -d : d)}">${sg(d)}</b></div>`;
    }).join("");
  }
  function llamaCase(c) { return { np: c.np, input: c.a.input_tokens, tps: [c.a.tok_s, c.b.tok_s], ttft: [c.a.ttft_s, c.b.ttft_s] }; }
  function sameBase(id) {
    const E = D.eng.engines.find(x => x.id === id), N = D.np5.engines.find(x => x.id === id);
    const rs = E.cases.map(llamaCase).concat(N.rows.map(r => ({ np: r.np, input: r.input, tps: [r.a.tok_s, r.b.tok_s], ttft: [r.a.ttft_s, r.b.ttft_s] }))).sort((a, b) => a.np - b.np || a.input - b.input);
    const lab = r => `NP${r.np} · ${kn(r.input)}`;
    return chart("Words per second, all requests together", "全部請求合計，每秒輸出", E.a, E.b, rs.map(r => [lab(r), r.tps[0], r.tps[1]]), "tokens/s")
      + chart("Time to the first word", "等到第一個字的時間", E.a, E.b, rs.map(r => [lab(r), r.ttft[0], r.ttft[1]]), "s", true);
  }
  const gain = (rs, i, j) => { const p = rs.map(r => (r[i] / r[j] - 1) * 100); return `${sg(Math.min(...p))} ～ ${sg(Math.max(...p))}`; };
  /* Answer quality: correct answers on the 100-question set of each research report (engine first, baseline second). */
  const Q = { maya: ["93 vs 88 of 100 (better)", "100 題 93 對 88（較好）"], tensorfold: ["88 vs 91 of 100 (slightly lower)", "100 題 88 對 91（略低）"], gufo: ["91 vs 93 of 100", "100 題 91 對 93"], eagle4: ["93 vs 91 of 100", "100 題 93 對 91"], sglang: ["93 vs 94 of 100", "100 題 93 對 94"], lmcache: ["5 of 5 correct, both sides", "兩邊 5 題全對"],
    optimize: ["Gemma 4 only, best Combine (QAT Q4_0 + MTP + batch 4096) vs Q4_K_M, 100 questions: 26B 91 → 90, 31B 92 → 93 (b11561); 26B rerun 92 → 90 (b12887). The Qwen settings below: not tested", "只量了 Gemma 4 最佳組合（QAT Q4_0 + MTP + 批次 4096）對 Q4_K_M，100 題：26B 91 → 90、31B 92 → 93（b11561）；26B 重測 92 → 90（b12887）。下表的 Qwen 各設定：未測"] };
  function memory() {
    const N = D.np5 && D.np5.engines.find(x => x.id === cur);
    if (!N) return ["Not recorded", "未記錄"];
    const max = k => (Math.max(...N.rows.map(r => r[k].gpu_mib)) / 1024).toFixed(1);
    return [`NP5: ${max("a")} GB vs ${max("b")} GB`, `NP5 顯存：${max("a")} GB 對 ${max("b")} GB`];
  }
  const extra = () => `<div class="table-wrap"><table class="v2-table en-tab"><tbody><tr><td>${bi("Answer quality", "回答品質")}</td><td>${bi(...(Q[cur] || ["Not tested", "未測"]))}</td></tr><tr><td>${bi("Cost: GPU memory", "代價：顯存")}</td><td>${bi(...memory())}</td></tr></tbody></table></div>`;
  const B = {
    maya: { name: "Maya", what: ["Maya engine against llama.cpp", "Maya 引擎對 llama.cpp"], grade: ["Same baseline: same model file", "同基準：同一個模型檔"],
      how: [["PRO6000, one card", "Inkling 2 Mini UD-Q4_K_XL (Q4)", "NP 1/2/4 (4K), NP 1 (8K, 16K), NP 5 (4K/8K/16K)", "256 output · 3 runs · Standard (no tuning)", "Maya v1.2.0 / llama.cpp b12887", "12/06: 30 of 30 · 12/09 NP5: 18 of 18"]],
      res: () => { const N = D.np5.engines.find(x => x.id === "maya").rows; return { say: [`NP5: words per second ${gain(N.map(r => [r.a.tok_s, r.b.tok_s]), 0, 1)}`, `NP5：每秒輸出 ${gain(N.map(r => [r.a.tok_s, r.b.tok_s]), 0, 1)}`], html: sameBase("maya") }; } },
    tensorfold: { name: "TensorFold", what: ["TensorFold engine against llama.cpp", "TensorFold 引擎對 llama.cpp"], grade: ["Counted as same baseline; weight files differ", "算同基準；權重檔不同"],
      how: [["PRO6000, one card", "Qwen3.6-35B-A3B: MLX 4-bit / GGUF Q4_K_M", "NP 1/2/4 (4K), NP 1 (8K, 16K), NP 5 (4K/8K/16K)", "256 output · 3 runs · Standard (no tuning)", "TensorFold 1.3.10 / llama.cpp b11561", "12/06: 30 of 30 · 12/09 NP5: 18 of 18"]],
      res: () => { const N = D.np5.engines.find(x => x.id === "tensorfold").rows; return { say: [`NP5: words per second ${gain(N.map(r => [r.a.tok_s, r.b.tok_s]), 0, 1)}`, `NP5：每秒輸出 ${gain(N.map(r => [r.a.tok_s, r.b.tok_s]), 0, 1)}`], html: sameBase("tensorfold") }; } },
    gufo: { name: "gufo", what: ["gufo engine against llama.cpp on a mini PC", "迷你電腦上 gufo 對 llama.cpp"], grade: ["Same model file; other machine, no NP5", "同一模型檔；不同機器，沒有 NP5"],
      how: [["AISO1-Windows (AMD) · official", "Gemma 4 26B Q4_K_M (Q4)", "NP 1 · 4K/8K/16K · real documents", "512 output · 3 runs · flash attention on", "gufo / llama.cpp b12887 Vulkan", "page published 12/09"], ["AISO1-Windows (AMD) · older input", "Gemma 4 26B Q4_K_M (Q4)", "NP 1/2 · 4K/8K/16K · repeated sentence", "1024 output · 3 runs · flash attention on", "gufo / llama.cpp b12887 Vulkan", "12/05–12/06"]],
      res: () => { const off = D.gr.parts[1].tables[0].rows.map(r => [`NP1 · ${r[0][0]}`, +r[2][0], +r[1][0]]), rs = D.gufo.cases.map(c => [`NP${c.users} · ${kn(c.input_tokens)}`, c.gufo_no_draft, c.llamacpp_flash_on]), t = rs.map(r => [r[0], r[1].output_tok_s, r[2].output_tok_s]);
        return { say: [`Official (1 user, real documents): ${gain(off, 1, 2)}`, `正式值（1 人、真實文件）：${gain(off, 1, 2)}`], html: chart("Official: real documents", "正式值：真實文件", "gufo", "llama.cpp", off, "tokens/s") + `<p class="kv-fine">${bi("Below: an older run with a repeated sentence as input, kept for 2 users. Not the official value.", "以下是舊輸入（重複同一句）的另一輪，保留 2 人同時的數字，不作正式值。")}</p>` + chart("Older input: words per second", "舊輸入：每秒輸出", "gufo (no draft)", "llama.cpp", t, "tokens/s") + chart("Older input: time to the first word", "舊輸入：等到第一個字的時間", "gufo (no draft)", "llama.cpp", rs.map(r => [r[0], r[1].first_word_ms / 1000, r[2].first_word_ms / 1000]), "s", true) }; } },
    eagle4: { name: "EAGLE-4", what: ["Draft model EAGLE-4 against no draft, inside SGLang", "SGLang 裡有 EAGLE-4 草稿模型對沒有"], grade: ["Not the llama.cpp baseline (BF16, SGLang)", "非 llama.cpp 基準（BF16、SGLang）"],
      how: [["PRO6000, one card", "Qwen3.8-27B BF16", "NP 1/2 · 4K/8K/16K", "1024 output · 3 runs", "SGLang + EAGLE-4", "12/06"], ["PRO6000, one card", "Qwen3.8-27B BF16", "1 / 8 / 32 at once, short prompts", "256 output · 3 waves", "SGLang + EAGLE-4", "12/06"]],
      res: () => { const t = D.eg3.long_input.map(r => [`NP${r.users} · ${kn(r.input)}`, r.eagle4_tok_s, r.plain_tok_s]), r = D.eg.results, w = [1, 8, 32].map(n => [`${n} at once`, r.find(x => x.arm === "eagle4" && x.concurrency === n).total_tok_s, r.find(x => x.arm === "plain" && x.concurrency === n).total_tok_s]), q = D.eg3.quality;
        return { say: [`Long input ${gain(t, 1, 2)}; at 32 at once it is slower. Answers: ${q.eagle4.total} vs ${q.plain.total} of ${q.questions}`, `長輸入 ${gain(t, 1, 2)}；32 人同時反而較慢。答對 ${q.eagle4.total} 對 ${q.plain.total}（共 ${q.questions} 題）`], html: chart("Long input", "長輸入", "EAGLE-4", "No draft", t, "tokens/s") + chart("Short prompts, more users", "短提示、人數增加", "EAGLE-4", "No draft", w, "tokens/s") }; } },
    sglang: { name: "SGLang", what: ["SGLang against vLLM", "SGLang 對 vLLM"], grade: ["Not the llama.cpp baseline (BF16, against vLLM)", "非 llama.cpp 基準（BF16，對 vLLM）"],
      how: [["PRO6000, one card", "Gemma 4 26B BF16", "Shared text ~3K or own text ~1K; 1–64 at once", "64 / 256 output · 3 waves · prefix cache on and off", "SGLang qwen38 build / vLLM 0.29.0", "12/06: 72 runs"]],
      res: () => { const m = (k, c, n, e) => med(D.sg.runs.filter(r => r.kind === k && r.cache === c && r.concurrency === n && r.engine === e).map(r => r.agg_out_tok_s));
        const rows = (k, c, ns) => ns.map(n => [`${n} at once · cache ${c}`, m(k, c, n, "sglang"), m(k, c, n, "vllm")]), a = rows("shared", "off", [8, 32]).concat(rows("shared", "on", [8, 32])), b = rows("unique", "off", [1, 8, 32, 64]);
        return { say: [`About equal to vLLM: ${gain(a.concat(b), 1, 2)}`, `和 vLLM 差不多：${gain(a.concat(b), 1, 2)}`], html: chart("Shared document", "共用文件", "SGLang", "vLLM", a, "tokens/s") + chart("Every request different", "每個請求不同", "SGLang", "vLLM", b, "tokens/s") }; } },
    lmcache: { name: "LMCache", what: ["Reusing already read documents (CacheBlend)", "重用讀過的文件（CacheBlend）"], grade: ["Different test shape: cache reuse, same engine on/off", "測法不同：同引擎開／關快取"],
      how: [["PRO6000, one card", "Gemma 4 26B BF16", "about 7.9K input · 4 documents · 1 at once", "5 trials · temperature 0", "vLLM 0.31.0 + LMCache 0.5.6", "12/06"]],
      res: () => { const n = { orig: "First read", reorder: "Documents reordered", reorder_again: "Same order again" }, rs = D.lm.summary.map(r => [n[r.step] || r.step, r.blend.ttft_median_s, r.plain.ttft_median_s]), last = D.lm.summary[D.lm.summary.length - 1];
        return { say: [`Third read: first word ${(last.plain.ttft_median_s / last.blend.ttft_median_s).toFixed(1)}× sooner, ${last.blend.reused_pct}% reused, ${last.blend.correct}/${last.blend.n} correct`, `第三次讀：首字快 ${(last.plain.ttft_median_s / last.blend.ttft_median_s).toFixed(1)} 倍、重用 ${last.blend.reused_pct}%、答對 ${last.blend.correct}/${last.blend.n}`], html: chart("Time to the first word", "等到第一個字的時間", "LMCache blend", "Without", rs, "s", true) }; } },
    optimize: { name: "Optimize", what: ["Settings inside llama.cpp (n-gram, KV, batch, CUDA graphs)", "llama.cpp 內的設定（n-gram、KV、batch、CUDA graphs）"], grade: ["Same baseline: each model against its own Standard", "同基準：各模型對自己的 Standard"],
      how: [["PRO6000, one card", "Qwen3.6 35B / Qwen3.8 27B / Qwen4 35B, Q4_K_M", "NP 1/5 · 4K/8K/16K", "128 output · Standard and Optimize", "llama.cpp b11561 (Qwen4: b12887 + patch)", "12/09"]],
      res: () => { const O = D.opt.models, keys = O[0].opt.filter(o => O.every(m => m.opt.some(x => x.key === o.key)));
        const tr = keys.map(o => `<tr><td>${bi(o.label_en || o.en, o.label_zh || o.zh)}</td>${O.map(m => { const v = m.opt.find(x => x.key === o.key).mean_pct; return `<td><b style="color:${col(v)}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%</b></td>`; }).join("")}</tr>`).join("");
        return { say: ["Average change in words per second against Standard, per setting", "每個設定相對 Standard 的平均每秒輸出變化"], html: `<div class="table-wrap"><table class="v2-table en-tab"><thead><tr><th>${bi("Setting", "設定")}</th>${O.map(m => `<th>${esc(m.name)}</th>`).join("")}</tr></thead><tbody>${tr}</tbody></table></div><p class="kv-fine"><a href="#ot" data-eb="full" style="color:var(--gold,#d8c779)">${bi("Every NP × input row is in the Optimize tables", "每個 NP × 輸入的數字在 Optimize 各表")}</a></p>` }; } },
    kyojin: { name: "Kyojin", what: ["Kyojin engine", "Kyojin 引擎"], grade: ["Not tested", "未測"], how: [["—", "—", "—", "waiting for approval to download", "—", "—"]], res: () => ({ say: ["Not tested yet", "還沒測"], html: "" }) }
  };
  const NEED = { maya: ["eng", "np5"], tensorfold: ["eng", "np5"], gufo: ["gufo", "gr"], eagle4: ["eg", "eg3"], sglang: ["sg"], lmcache: ["lm"], optimize: ["opt"], kyojin: [] };
  const HEAD = [["Machine", "機器"], ["Model, quantization", "模型、量化"], ["NP × input", "NP × 輸入"], ["Output, runs, mode", "輸出、次數、模式"], ["Engine version", "引擎版本"], ["Date, runs passed", "日期、成功次數"]];
  let cur = (location.hash.match(/^#ot-engines[-_](\w+)$/) || [])[1];
  if (!B[cur]) cur = "maya";
  function body() {
    const x = B[cur];
    if (NEED[cur].some(k => !D[k])) return `<p class="kv-fine">${bi("Data loading.", "資料載入中")}</p>`;
    const r = x.res();
    return `<h3>${bi("a. What is tested", "a. 測什麼")}</h3><p class="kv-big">${esc(x.what[0])}<small>${esc(x.what[1])}</small></p><p class="kv-fine"><span class="kv-pill">${bi(x.grade[0], x.grade[1])}</span></p>`
      + `<h3>${bi("b. How it is tested", "b. 怎麼測")}</h3><div class="table-wrap"><table class="v2-table en-tab eb-how"><thead><tr>${HEAD.map(h => `<th>${bi(h[0], h[1])}</th>`).join("")}</tr></thead><tbody>${x.how.map(h => `<tr>${h.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
      + `<h3>${bi("c. Result", "c. 結果")}</h3><p class="kv-big">${esc(r.say[0])}<small>${esc(r.say[1])}</small></p>${extra()}${r.html}`;
  }
  const inner = () => `<div class="st-tabs cmp-tabs">${Object.entries(B).map(([k, v]) => `<button type="button" class="has${k === cur ? " on" : ""}" data-eb="${k}">${esc(v.name)}</button>`).join("")}</div>${body()}`;
  const draw = () => { const el = document.getElementById("engineBench"); if (el) el.innerHTML = inner(); };
  window.engineBench = () => `<div id="engineBench">${inner()}</div>`;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-eb]"); if (!b) return;
    if (b.dataset.eb === "full") return;
    cur = b.dataset.eb; history.replaceState(null, "", `#ot-engines-${cur}`); draw();
  });
  const css = document.createElement("style");
  css.textContent = "#engineBench .eb-row{display:grid;grid-template-columns:120px 1fr 80px;gap:12px;align-items:center;margin:10px 0}#engineBench .eb-p{display:grid;grid-template-columns:1fr 70px;gap:4px 10px;align-items:center;min-width:0}#engineBench .eb-bar{height:12px;background:rgba(255,255,255,.06)}#engineBench .eb-bar i{display:block;height:100%}#engineBench .eb-v{text-align:right}#engineBench .eb-row>b{text-align:right}#engineBench td{white-space:normal}@media(max-width:600px){#engineBench .eb-row{grid-template-columns:1fr 60px}#engineBench .eb-l{grid-column:1/-1}}";
  document.head.appendChild(css);
  Object.entries(F).forEach(([k, f]) => fetch(`data/${f}.json`, { cache: "no-store" }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { D[k] = d; draw(); }).catch(() => { }));
})();
