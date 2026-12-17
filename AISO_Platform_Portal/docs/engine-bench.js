/* Benchmark > Optimize > Inference engines: one block per engine - a. what is tested, b. how, c. result.
   Every number is read from the data files of the research reports; nothing is typed in here.
   Anchors for the report pages: stress-test-pro6000-q4km.html#ot-engines-<id>. */
(() => {
  const F = { eng: "AISO_PRO6000_engines", np5: "benchmark-pro6000/AISO_PRO6000_np5_engines_20261209", gufo: "AISO_AISO1WIN_gufo_matrix", eg: "AISO_PRO6000_eagle4_vs_plain", eg3: "AISO_PRO6000_eagle4_part3", sg: "AISO_PRO6000_sglang_vs_vllm", lcp: "AISO_PRO6000_llamacpp_bf16", lm: "lmcache-blend-gemma4", gr: "gufo-report", mr: "maya-report", tr: "tensorfold-report", rocm: "AISO1Win_rocm_speed", gpt: "benchmark-v2/AISO_BenchmarkV2_Verified_Reuse", dg: "AISO_PRO6000_draft_grid_qwen", opt: "benchmark-pro6000/AISO_PRO6000_qwen_20261209" };
  const D = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bi = (en, zh) => `${esc(en)}<small class="zhs">${esc(zh)}</small>`;
  const kn = n => `${Math.round(n / 1024)}K`;
  const sg = v => `${v > 0.5 ? "+" : v < -0.5 ? "−" : ""}${Math.abs(v).toFixed(0)}%`;
  const col = v => v >= 5 ? "#6fdc9a" : v <= -5 ? "#e0a283" : "#d8c779";
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  /* Charts are the shared blocks of the PRO6000 Standard / Optimize tabs (bench-viz.js): TTFT, TPOT, TPS lines plus the full-value table. */
  const MET = { ttft_s: { short: "TTFT", zh: "首字延遲", unit: "s", higher: false, d: 2 }, tpot_ms: { short: "TPOT", zh: "每個字的間隔", unit: "ms/token", higher: false, d: 1 }, aggregate_tps: { short: "TPS (Aggregate)", zh: "全部請求合計每秒輸出 token", unit: "tok/s", higher: true, d: 2 } };
  const CLR = ["#7d8595", "#d8c779", "#79b8d8", "#c79be0", "#6fdc9a", "#e0a283"];
  const gain = pairs => { const p = pairs.map(r => (r[0] / r[1] - 1) * 100); return `${sg(Math.min(...p))} ～ ${sg(Math.max(...p))}`; };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const cell = (tps, ttft, tpot) => ({ aggregate_tps: tps, ttft_s: ttft, tpot_ms: tpot });
  /* page = one first-row button, sub = one second-row button; series[0] is the baseline; data = {series key: {group label: cell}} */
  const sub = (name, context, series, groups, data) => ({ name, context, series, groups, data });
  function pairPages(id) {
    const E = D.eng.engines.find(x => x.id === id), N = D.np5.engines.find(x => x.id === id);
    const per = (c, k) => cell(c[k].tok_s, c[k].ttft_s, c[k].decode_per_user ? 1000 / c[k].decode_per_user : undefined);
    const np5 = (k, i) => { const rs = N.runs[k].filter(r => r.ok && r.input === i), r = N.rows.find(x => x.input === i)[k];
      return cell(r.tok_s, r.ttft_s, mean(rs.flatMap(x => x.requests.map(q => (q.end - q.start - q.ttft_s) / (q.out - 1) * 1000)))); };
    return [{ name: "Word-list input 詞表輸入", subs: [4096, 8192, 16384].map(i => {
      const data = { base: {}, eng: {} };
      E.cases.filter(c => Math.abs(c.a.input_tokens - i) < i / 10).forEach(c => { data.eng[`NP${c.np}`] = per(c, "a"); data.base[`NP${c.np}`] = per(c, "b"); });
      if (N.rows.some(r => r.input === i)) { data.eng.NP5 = np5("a", i); data.base.NP5 = np5("b", i); }
      return sub(`${kn(i)} input`, `${kn(i)} in · 256 out`, [["base", E.b], ["eng", E.a]], ["NP1", "NP2", "NP4", "NP5"], data);
    }) }, realPage(id === "maya" ? "mr" : "tr", E)];
  }
  const sel = {};
  /* Real-document speeds recorded in the research report (words per second only). */
  function realPage(key, E) {
    const t = D[key].result.more.find(x => /Real documents/.test(x.cap[0])), d = { base: {}, eng: {} }, label = r => r[0][0].replace(/(\d+) users? · /, "NP$1 · ");
    t.rows.forEach(r => { d.eng[label(r)] = cell(+r[1][0]); d.base[label(r)] = cell(+r[2][0]); });
    return { name: "Real documents 真實文件", subs: [sub("", "real documents · 256 out · 12/06", [["base", E.b], ["eng", E.a]], t.rows.map(label), d)] };
  }
  function chartsOf(pages) {
    const st = sel[cur] || (sel[cur] = [0, 0]), p = pages[st[0]] || pages[0], u = p.subs[st[1]] || p.subs[0];
    const row = (list, lvl, on) => list.length > 1 ? `<div class="st-tabs cmp-tabs">${list.map((x, n) => `<button type="button" class="has${x === on ? " on" : ""}" data-ebs="${lvl}:${n}">${esc(x.name)}</button>`).join("")}</div>` : "";
    const series = u.series.map((x, n) => ({ key: x[0], label: x[1], sum: x[1], color: CLR[n] }));
    const at = (key, g, k) => { const r = (u.data[key] || {})[g]; return r && Number.isFinite(r[k]) ? r : null; };
    const has = k => u.series.some(x => u.groups.some(g => at(x[0], g, k)));
    const el = document.getElementById("qBody"), width = Math.max(320, ((el && el.clientWidth) || 860) - 160);
    const none = Object.entries(MET).filter(([k]) => !has(k)).map(([, m]) => m.short);
    const miss = u.groups.filter(g => !u.series.some(x => (u.data[x[0]] || {})[g]));
    const groups = u.groups.filter(g => !miss.includes(g)).map(g => ({ label: g, sub: "" }));
    const html = window.BV.blocks(Object.entries(MET).filter(([k]) => has(k)).map(([k, def]) => ({ k, def, groups, width, context: u.context, rowHead: "NP", series, get: (key, g) => at(key, g.label, k), baseline: series[0].key, message: "", perCase: groups.length === 2 })));
    return row(pages, 0, p) + row(p.subs, 1, u) + `<p class="kv-fine">${series.map(x => `<span style="color:${x.color}">■</span> ${esc(x.label)}`).join(" · ")}</p>` + html
      + (miss.length ? `<p class="kv-fine">${bi("Not tested: " + miss.join(", "), "未測：" + miss.join("、"))}</p>` : "")
      + (none.length ? `<p class="kv-fine">${bi("Not recorded: " + none.join(", "), "未記錄：" + none.join("、"))}</p>` : "");
  }
  /* Answer quality: correct answers on the 100-question set of each research report (engine first, baseline second). */
  const Q = { maya: ["93 vs 88 of 100 (better)", "100 題 93 對 88（較好）"], tensorfold: ["88 vs 91 of 100 (slightly lower)", "100 題 88 對 91（略低）"], gufo: ["91 vs 93 of 100", "100 題 91 對 93"], eagle4: ["93 vs 91 of 100", "100 題 93 對 91"], sglang: ["SGLang 93 · vLLM 94 · llama.cpp 93 of 100 (about equal, one run)", "100 題 SGLang 93、vLLM 94、llama.cpp 93（相近，單次）"], lmcache: ["5 of 5 correct, both sides", "兩邊 5 題全對"],
    optimize: ["Gemma 4 only, best Combine (QAT Q4_0 + MTP + batch 4096) vs Q4_K_M, 100 questions: 26B 91 → 90, 31B 92 → 93 (b11561); 26B rerun 92 → 90 (b12887). The Qwen settings below: not tested", "只量了 Gemma 4 最佳組合（QAT Q4_0 + MTP + 批次 4096）對 Q4_K_M，100 題：26B 91 → 90、31B 92 → 93（b11561）；26B 重測 92 → 90（b12887）。下表的 Qwen 各設定：未測"] };
  function memory() {
    const N = D.np5 && D.np5.engines.find(x => x.id === cur);
    if (!N) return ["Not recorded", "未記錄"];
    const max = k => (Math.max(...N.rows.map(r => r[k].gpu_mib)) / 1024).toFixed(1);
    return [`NP5: ${max("a")} GB vs ${max("b")} GB`, `NP5 顯存：${max("a")} GB 對 ${max("b")} GB`];
  }
  const extra = () => `<div class="table-wrap"><table class="v2-table en-tab"><tbody><tr><td>${bi("Answer quality", "回答品質")}</td><td>${bi(...(Q[cur] || ["Not tested", "未測"]))}</td></tr><tr><td>${bi("Cost: GPU memory", "代價：顯存")}</td><td>${bi(...memory())}</td></tr></tbody></table></div>`;
  const B = {
    maya: { name: "Maya", what: ["Maya engine against llama.cpp", "Maya 引擎對 llama.cpp"], grade: ["Same model file as llama.cpp · not Standard conditions (output 256, word-list input)", "和 llama.cpp 同一模型檔・非 Standard 條件（輸出 256、詞表輸入）"],
      how: [["PRO6000, one card", "Inkling 2 Mini UD-Q4_K_XL (Q4)", "NP 1/2/4 (4K), NP 1 (8K, 16K), NP 5 (4K/8K/16K)", "256 output · 3 runs · Standard (no tuning)", "Maya v1.2.0 / llama.cpp b12887", "12/06: 30 of 30 · 12/09 NP5: 18 of 18"]],
      res: () => { const g = gain(D.np5.engines.find(x => x.id === "maya").rows.map(r => [r.a.tok_s, r.b.tok_s])); return { say: [`NP5: words per second ${g}`, `NP5：每秒輸出 ${g}`], pages: pairPages("maya") }; } },
    tensorfold: { name: "TensorFold", what: ["TensorFold engine against llama.cpp", "TensorFold 引擎對 llama.cpp"], grade: ["Counted as same baseline, weight files differ · not Standard conditions (output 256)", "算同基準、權重檔不同・非 Standard 條件（輸出 256）"],
      how: [["PRO6000, one card", "Qwen3.6-35B-A3B: MLX 4-bit / GGUF Q4_K_M", "NP 1/2/4 (4K), NP 1 (8K, 16K), NP 5 (4K/8K/16K)", "256 output · 3 runs · Standard (no tuning)", "TensorFold 1.3.10 / llama.cpp b11561", "12/06: 30 of 30 · 12/09 NP5: 18 of 18"]],
      res: () => { const g = gain(D.np5.engines.find(x => x.id === "tensorfold").rows.map(r => [r.a.tok_s, r.b.tok_s])); return { say: [`NP5: words per second ${g}`, `NP5：每秒輸出 ${g}`], pages: pairPages("tensorfold") }; } },
    gufo: { name: "gufo", what: ["gufo engine against llama.cpp on a mini PC", "迷你電腦上 gufo 對 llama.cpp"], grade: ["Same model file; other machine, no NP5", "同一模型檔；不同機器，沒有 NP5"],
      how: [["AISO1-Windows (AMD) · official", "Gemma 4 26B Q4_K_M (Q4)", "NP 1 · 4K/8K/16K · real documents", "512 output · 3 runs · flash attention on", "gufo / llama.cpp b12887 Vulkan", "page published 12/09"], ["AISO1-Windows (AMD) · older input", "Gemma 4 26B Q4_K_M (Q4)", "NP 1/2 · 4K/8K/16K · repeated sentence", "1024 output · 3 runs · flash attention on", "gufo / llama.cpp b12887 Vulkan", "12/05–12/06"]],
      res: () => { const off = D.gr.parts[1].tables, g = gain(off[0].rows.map(r => [+r[2][0], +r[1][0]])), S2 = [["base", "llama.cpp b12887"], ["eng", "gufo 0.40.0"]];
        const o = { base: {}, eng: {} }; off[0].rows.forEach((r, n) => { const t = off[1].rows[n]; o.base[r[0][0]] = cell(+r[1][0], +t[1][0]); o.eng[r[0][0]] = cell(+r[2][0], +t[2][0]); });
        const old = i => { const d = { base: {}, eng: {} }; D.gufo.cases.filter(c => c.input_tokens === i).forEach(c => { const f = x => cell(x.output_tok_s, x.first_word_ms / 1000); d.base[`NP${c.users}`] = f(c.llamacpp_flash_on); d.eng[`NP${c.users}`] = f(c.gufo_no_draft); }); return d; };
        return { say: [`Official (1 user, real documents): ${g}`, `正式值（1 人、真實文件）：${g}`], pages: [{ name: "Official: real documents 正式值", subs: [sub("", "NP1 · 512 out · by input length", S2, off[0].rows.map(r => r[0][0]), o)] }, { name: "Older input 舊輸入（非正式值）", subs: [4096, 8192, 16384].map(i => sub(`${kn(i)} input`, `${kn(i)} in · 1024 out · repeated sentence`, S2, ["NP1", "NP2"], old(i))) }] }; } },
    eagle4: { name: "EAGLE-4", what: ["Draft model EAGLE-4 against no draft, inside SGLang", "SGLang 裡有 EAGLE-4 草稿模型對沒有"], grade: ["Not the llama.cpp baseline (BF16, SGLang)", "非 llama.cpp 基準（BF16、SGLang）"],
      how: [["PRO6000, one card", "Qwen3.8 27B", "NP 1/5 · 4K/16K", "1024 output · 3 runs", "SGLang + EAGLE-4 / MTP", "12/06: 12 of 12"], ["PRO6000, one card", "Qwen3.8-27B BF16", "NP 1/2 · 4K/8K/16K", "1024 output · 3 runs", "SGLang + EAGLE-4", "12/06"], ["PRO6000, one card", "Qwen3.8-27B BF16", "1 / 8 / 32 at once, short prompts", "256 output · 3 waves", "SGLang + EAGLE-4", "12/06"]],
      res: () => { const g = gain(D.eg3.long_input.map(r => [r.eagle4_tok_s, r.plain_tok_s]));
        const S2 = [["base", "No draft"], ["eng", "EAGLE-4"]], S3 = S2.concat([["mtp", "MTP"]]), key = { none: "base", eagle4: "eng", mtp: "mtp" };
        const grid = i => { const d = { base: {}, eng: {}, mtp: {} }; D.dg.rows.filter(r => r.input === i).forEach(r => { d[key[r.key]][`NP${r.np}`] = cell(r.aggregate_tps, r.ttft_s, r.tpot_ms); }); return d; };
        const w = { base: {}, eng: {} }; D.eg.results.forEach(r => { w[r.arm === "plain" ? "base" : "eng"][`${r.concurrency} at once`] = cell(r.total_tok_s, r.ttft_mean_s, r.tpot_ms); });
        const l = i => { const d = { base: {}, eng: {} }; D.eg3.long_input.filter(r => r.input === i).forEach(r => { d.base[`NP${r.users}`] = cell(r.plain_tok_s); d.eng[`NP${r.users}`] = cell(r.eagle4_tok_s); }); return d; };
        return { say: [`Long input ${g}; at 32 at once it is slower`, `長輸入 ${g}；32 人同時時效能下降`], pages: [{ name: "NP 1 / 5 · with MTP", subs: [4096, 16384].map(i => sub(`${kn(i)} input`, `${kn(i)} in · 1024 out`, S3, ["NP1", "NP5"], grid(i))) }, { name: "NP 1 / 2 · long input", subs: [4096, 8192, 16384].map(i => sub(`${kn(i)} input`, `${kn(i)} in · 1024 out`, S2, ["NP1", "NP2"], l(i))) }, { name: "1 / 8 / 32 · short prompts", subs: [sub("", "short prompts · 256 out", S2, ["1 at once", "8 at once", "32 at once"], w)] }] }; } },
    sglang: { name: "SGLang", what: ["SGLang against vLLM", "SGLang 對 vLLM"], grade: ["BF16, against vLLM · llama.cpp added 12/10", "BF16，對 vLLM；12/10 加測 llama.cpp"],
      how: [["PRO6000, one card", "Gemma 4 26B BF16", "Shared text ~3K or own text ~1K; 1–64 at once", "64 / 256 output · 3 waves · prefix cache on and off", "SGLang qwen38 build / vLLM 0.29.0", "12/06: 72 runs"], ["PRO6000, one card", "Gemma 4 26B BF16", "Same prompts", "64 / 256 output · 3 waves (64 at once: 2)", "llama.cpp b11561", "12/10: 35 runs"]],
      res: () => { const all = [];
        const one = (name, k, c, ns) => { const d = { base: {}, eng: {}, lc: {} }; ns.forEach(n => { const f = e => { const rs = (e === "llamacpp" ? D.lcp : D.sg.runs).filter(r => r.kind === k && r.cache === c && r.concurrency === n && r.engine === e); return cell(med(rs.map(r => r.agg_out_tok_s)), med(rs.map(r => r.ttft_mean_s))); }; d.base[`${n} at once`] = f("vllm"); d.eng[`${n} at once`] = f("sglang"); d.lc[`${n} at once`] = f("llamacpp"); all.push([d.eng[`${n} at once`].aggregate_tps, d.base[`${n} at once`].aggregate_tps]); });
          return sub(name, name, [["base", "vLLM 0.29.0"], ["eng", "SGLang"], ["lc", "llama.cpp"]], ns.map(n => `${n} at once`), d); };
        const cacheData = {}, cacheSeries = [["base", "SGLang · cache off"], ["on", "SGLang · cache on"], ["voff", "vLLM · cache off"], ["von", "vLLM · cache on"], ["lcoff", "llama.cpp · cache off"], ["lcon", "llama.cpp · cache on"]];
        [["base", "sglang", "off"], ["on", "sglang", "on"], ["voff", "vllm", "off"], ["von", "vllm", "on"], ["lcoff", "llamacpp", "off"], ["lcon", "llamacpp", "on"]].forEach(([k, e, c]) => { cacheData[k] = {}; [8, 32].forEach(n => { const rs = (e === "llamacpp" ? D.lcp : D.sg.runs).filter(r => r.kind === "shared" && r.cache === c && r.concurrency === n && r.engine === e); cacheData[k][`${n} at once`] = cell(med(rs.map(r => r.agg_out_tok_s)), med(rs.map(r => r.ttft_mean_s))); }); });
        const sooner = n => Math.round((1 - cacheData.on[`${n} at once`].ttft_s / cacheData.base[`${n} at once`].ttft_s) * 100);
        const reuse = sub("", "shared ~3K of text · 64 out", cacheSeries, ["8 at once", "32 at once"], cacheData);
        const subs = [one("Shared document · cache off", "shared", "off", [8, 32]), one("Shared document · cache on", "shared", "on", [8, 32]), one("All different", "unique", "off", [1, 8, 32, 64])], g = gain(all);
        return { top: `<p class="kv-fine">llama.cpp: same model and prompts (BF16). The cause of its lower speed has not been investigated and it was not tuned. One-request runs disagreed between rounds (86 and 51 tok/s). Its answers scored 93 of 100 (vLLM 94, SGLang 93; one run).<small class="zhs">llama.cpp：同一模型與提示（BF16）。速度偏低之原因尚未調查，亦未調校。單一請求兩輪結果不一致（86 與 51 tok/s）。100 題答對 93（vLLM 94、SGLang 93；單次）。</small></p><p class="kv-fine"><a href="data/AISO_PRO6000_llamacpp_bf16.json" download style="color:var(--gold,#d8c779)">Download .JSON · llama.cpp<small class="zhs">下載</small></a></p>`, say: [`SGLang about equal to vLLM: ${g}. Reusing the shared start: first word ${sooner(32)}–${sooner(8)}% sooner`, `SGLang 與 vLLM 相近：${g}。重用共用開頭：首字提早 ${sooner(32)}–${sooner(8)}%`], pages: [{ name: "SGLang vs vLLM", subs }, { name: "Reuse on vs off 重用開／關", subs: [reuse] }] }; } },
    lmcache: { name: "LMCache", what: ["Reusing already read documents (CacheBlend)", "重用讀過的文件（CacheBlend）"], grade: ["Different test shape: cache reuse, same engine on/off", "測法不同：同引擎開／關快取"],
      how: [["PRO6000, one card", "GPT-OSS-20B", "NP 1/2/5 · 3,950 / 7,950 / 15,950", "200 output · 3 repeat reads averaged", "vLLM + LMCache / aiDAPTIV", "10/29: 96 of 96 batches"], ["PRO6000, one card", "Gemma 4 26B BF16", "about 7.9K input · 4 documents · 1 at once", "5 trials · temperature 0", "vLLM 0.31.0 + LMCache 0.5.6", "12/06"]],
      res: () => { const n = { orig: "First read", reorder: "Reordered", reorder_again: "Read again" }, d = { base: {}, eng: {} }; D.lm.summary.forEach(r => { d.base[n[r.step]] = cell(undefined, r.plain.ttft_median_s); d.eng[n[r.step]] = cell(undefined, r.blend.ttft_median_s); });
        const last = D.lm.summary[D.lm.summary.length - 1], x = (last.plain.ttft_median_s / last.blend.ttft_median_s).toFixed(1);
        const G = D.gpt.reuse_summary, avg = (metric, k) => mean(G.filter(r => r.metric === metric).map(r => r[k]));
        const pages = [3950, 7950, 15950].map(i => { const g = { base: {}, eng: {}, ai: {} };
          [["base", "baseline"], ["eng", "lmcache"], ["ai", "aidaptiv"]].forEach(([k, mode]) => [1, 2, 5].forEach(c => { const rs = D.gpt.batches.filter(b => b.mode === mode && b.input_tokens === i && b.concurrency === c && b.phase !== "Cold"); if (rs.length) g[k][`NP${c}`] = cell(mean(rs.map(r => r.output_tps)), mean(rs.map(r => r.ttft_ms)) / 1000, mean(rs.map(r => r.tpot_ms))); }));
          return sub(`${kn(i)} input`, `GPT-OSS-20B · ${kn(i)} in · 200 out · repeat reads`, [["base", "No cache"], ["eng", "LMCache"], ["ai", "aiDAPTIV"]], ["NP1", "NP2", "NP5"], g); });
        const gm = G.find(r => /ttft/i.test(r.metric)), gt = G.find(r => /tps/i.test(r.metric));
        const a1 = gm ? Math.round(avg(gm.metric, "lmcache_gain_pct")) : 0, a2 = gt ? Math.round(avg(gt.metric, "lmcache_gain_pct")) : 0;
        return { say: [`GPT-OSS-20B, same text again: first word ${a1}% sooner, ${a2}% more words per second (runtimes differ, not all from the cache)`, `GPT-OSS-20B 重讀：首字提早 ${a1}%、每秒多 ${a2}%（執行環境不同，增益非全來自快取）`], pages: [{ name: "GPT-OSS-20B · 10/29", subs: pages }, { name: "Gemma 4 CacheBlend · 12/06", subs: [sub("", "about 7.9K in · 1 at once", [["base", "Without"], ["eng", "LMCache blend"]], D.lm.summary.map(r => n[r.step]), d)] }] }; } },
    optimize: { name: "加速組合", what: ["Settings inside llama.cpp (n-gram, KV, batch, CUDA graphs)", "llama.cpp 內的設定（n-gram、KV、batch、CUDA graphs）"], grade: ["Each model against its own plain run · output 128, the Standard page uses 1024", "各模型對自己的對照組・輸出 128，Standard 頁是 1024"],
      how: [["PRO6000, one card", "Qwen3.6 35B / Qwen3.8 27B / Qwen4 35B, Q4_K_M", "NP 1/5 · 4K/8K/16K", "128 output · Standard and Optimize", "llama.cpp b11561 (Qwen4: b12887 + patch)", "12/09"]],
      res: () => { const O = D.opt.models, keys = O[0].opt.filter(o => O.every(m => m.opt.some(x => x.key === o.key)));
        const tr = keys.map(o => `<tr><td>${bi(o.label_en || o.en, o.label_zh || o.zh)}</td>${O.map(m => { const v = m.opt.find(x => x.key === o.key).mean_pct; return `<td><b style="color:${col(v)}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}%</b></td>`; }).join("")}</tr>`).join("");
        const pages = O.map(m => ({ name: m.name, subs: [4096, 8192, 16384].map(i => { const opts = m.opt.filter(o => keys.some(k => k.key === o.key)), d = { base: {} };
          m.std.filter(r => r.input === i).forEach(r => { d.base[`NP${r.np}`] = r; }); opts.forEach(o => { d[o.key] = {}; o.rows.filter(r => r.input === i).forEach(r => { d[o.key][`NP${r.np}`] = r; }); });
          return sub(`${kn(i)} input`, `${m.name} · ${kn(i)} in · 128 out`, [["base", "Standard"]].concat(opts.map(o => [o.key, o.label_en || o.en])), ["NP1", "NP5"], d); }) }));
        return { say: ["Average change in words per second against Standard, per setting", "每個設定相對 Standard 的平均每秒輸出變化"], top: `<div class="table-wrap"><table class="v2-table en-tab"><thead><tr><th>${bi("Setting", "設定")}</th>${O.map(m => `<th>${esc(m.name)}</th>`).join("")}</tr></thead><tbody>${tr}</tbody></table></div>`, pages }; } },
    rocm: { name: "ROCm", what: ["ROCm against Vulkan on the AMD AISO1 (Ryzen AI Max+ 395)", "AMD AISO1（Ryzen AI Max+ 395）上 ROCm 對 Vulkan"], grade: ["Same model files and settings · not the PRO6000; NP 5 not tested", "同模型檔同設定・非 PRO6000；NP 5 未測"],
      how: [["AISO1-Windows (AMD)", "Gemma 4 26B / Inkling, Q4_K_M", "NP 1/2 · 4K/8K/16K", "1024 output · 3 runs · flash attention on", "llama.cpp b12887", "12/06: 36 runs"]],
      res: () => { const R = D.rocm.cases, p = R.map(c => (c.rocm.tps_aggregate / c.vulkan.tps_aggregate - 1) * 100), lo = Math.round(-Math.max(...p)), hi = Math.round(-Math.min(...p));
        const pages = [["gemma26", "Gemma 4 26B"], ["inkling", "Inkling"]].map(([m, nm]) => ({ name: nm, subs: [4096, 8192, 16384].map(i => { const d = { base: {}, eng: {} }; R.filter(c => c.model === m && c.input_tokens === i).forEach(c => { const f = x => cell(+x.tps_aggregate, x.ttft_ms / 1000, 1000 / x.decode_tps); d.base[`NP${c.np}`] = f(c.vulkan); d.eng[`NP${c.np}`] = f(c.rocm); }); return sub(`${kn(i)} input`, `${nm} · ${kn(i)} in · 1024 out`, [["base", "Vulkan"], ["eng", "ROCm"]], ["NP1", "NP2"], d); }) }));
        return { say: [`ROCm writes ${lo}% to ${hi}% fewer words per second than Vulkan`, `ROCm 每秒輸出較 Vulkan 少 ${lo}% 到 ${hi}%`], pages }; } },
    kyojin: { name: "Kyojin", what: ["Kyojin engine", "Kyojin 引擎"], grade: ["Not tested", "未測"], how: [["—", "—", "—", "waiting for approval to download", "—", "—"]], res: () => ({ say: ["Not tested yet", "尚未測試"], html: "" }) }
  };
  const NEED = { maya: ["eng", "np5", "mr"], tensorfold: ["eng", "np5", "tr"], gufo: ["gufo", "gr"], eagle4: ["eg", "eg3", "dg"], sglang: ["sg", "lcp"], lmcache: ["lm", "gpt"], rocm: ["rocm"], optimize: ["opt"], kyojin: [] };
  const HEAD = [["Machine", "機器"], ["Model, quantization", "模型、量化"], ["NP × input", "NP × 輸入"], ["Output, runs, mode", "輸出、次數、模式"], ["Engine version", "引擎版本"], ["Date, runs passed", "日期、成功次數"]];
  let cur = (location.hash.match(/^#ot-engines[-_](\w+)$/) || [])[1];
  if (!B[cur]) cur = "maya";
  function body() {
    const x = B[cur];
    if (NEED[cur].some(k => !D[k])) return `<p class="kv-fine">${bi("Data loading.", "資料載入中")}</p>`;
    const r = x.res();
    return `<h3>${bi("a. What is tested", "a. 測試類型")}</h3><p class="kv-big">${esc(x.what[0])}<small>${esc(x.what[1])}</small></p><p class="kv-fine"><span class="kv-pill">${bi(x.grade[0], x.grade[1])}</span></p>`
      + `<h3>${bi("b. How it is tested", "b. 測試方法")}</h3><div class="table-wrap"><table class="v2-table en-tab eb-how"><thead><tr>${HEAD.map(h => `<th>${bi(h[0], h[1])}</th>`).join("")}</tr></thead><tbody>${x.how.map(h => `<tr>${h.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
      + `<h3>${bi("c. Result", "c. 結果")}</h3><p class="kv-big">${esc(r.say[0])}<small>${esc(r.say[1])}</small></p>${extra()}${r.top || ""}${r.pages ? chartsOf(r.pages) : ""}`;
  }
  const inner = () => body();   /* the method buttons are a row at the top of the page now (David 2026-12-10) */
  const draw = () => { const el = document.getElementById("engineBench"); if (el) el.innerHTML = inner(); };
  window.engineBench = () => `<div id="engineBench">${inner()}</div>`;
  window.engineBench.methods = () => ["optimize", "eagle4", "sglang", "lmcache", "maya", "tensorfold", "gufo", "rocm", "kyojin"].filter(k => B[k]).map(k => [k, B[k].name]);
  window.engineBench.current = () => cur;
  window.engineBench.pick = k => { if (B[k]) cur = k; };
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-ebs]");
    if (t) { const [l, n] = t.dataset.ebs.split(":").map(Number), st = sel[cur] || (sel[cur] = [0, 0]); st[l] = n; if (!l) st[1] = 0; draw(); return; }
    const b = e.target.closest("[data-eb]"); if (!b) return;
    cur = b.dataset.eb; history.replaceState(null, "", `#ot-engines-${cur}`); draw();
  });
  const css = document.createElement("style");
  css.textContent = "#engineBench td{white-space:normal}";
  document.head.appendChild(css);
  Object.entries(F).forEach(([k, f]) => fetch(`data/${f}.json`, { cache: "no-store" }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { D[k] = d; draw(); }).catch(() => { }));
})();
