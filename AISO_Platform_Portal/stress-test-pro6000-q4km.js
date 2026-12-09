"use strict";
/* PRO6000 Q4_K_M (llama.cpp) results, GB10-style: Standard (baseline KV f16) and Optimize · KV cache (KV q8_0 / KV q4_0, same conditions).
   Data: data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json (scripts/export_pro6000_q4km.py), median of 3 repeats per case.
   Difference in % is against KV f16 (baseline). Nothing is estimated. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v, d) => (Number.isFinite(v) ? v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
  const kn = i => `${Math.round(i / 1024)}K`;
  const MODELS = [["gemma26", "Gemma 4 26B", "#4fd1b0"], ["gemma31", "Gemma 4 31B", "#8f9bff"], ["laguna", "Laguna XS 2.1", "#e0a283"], ["nemotron", "Nemotron 3.5 30B", "#d8c779"]];
  const KVC = { baseline: "#4fd1b0", kv_q8: "#8f9bff", kv_q4: "#e0a283", qat: "#8f9bff", mtp_q4km: "#e0a283", mtp: "#d8c779", dflash: "#e0a283", g7_baseline: "#4fd1b0", ngram_simple: "#8f9bff", ngram_map_k: "#d8c779", ngram_mod: "#e0a283", ngram_cache: "#c792ea", dflash_g: "#8f9bff", eagle3: "#d8c779", fa_off: "#8f9bff", nograph: "#d8c779", batch2048: "#e0a283", w_q4: "#c792ea", w_q8: "#d8c779" , qat_dflash: "#4fd1b0", qat_dflash_b2048: "#e0a283", mtp_b8192: "#8f9bff", mtp_bb_ngram: "#d8c779", qat_dflash_bb: "#e0a283", q4_mtp_bb: "#4fd1b0", mtp_b2048_n2: "#d8c779", mtp_b2048_n4: "#e0a283", mtp_b2048_n6: "#c792ea", mtp_b4096: "#8f9bff", qat_b2048: "#8f9bff", mtp_q4km_b2048: "#e0a283", dflash_g_b2048: "#d8c779", mtp_b2048: "#c792ea"};
  /* David 2026-12-06: one short line per method. */
  const DESC = {"baseline": {"en": "No optimization: the reference.", "zh": "沒有優化，比較基準。"}, "kv_q8": {"en": "KV cache in 8 bits.", "zh": "KV 快取壓成 8 位元。"}, "kv_q4": {"en": "KV cache in 4 bits.", "zh": "KV 快取壓成 4 位元。"}, "qat": {"en": "Google QAT Q4_0 weights.", "zh": "Google QAT Q4_0 權重。"}, "mtp_q4km": {"en": "MTP draft guesses ahead.", "zh": "MTP 草稿先猜字。"}, "mtp": {"en": "MTP draft on QAT weights.", "zh": "MTP 草稿＋QAT 權重。"}, "ngram_simple": {"en": "Copies repeated phrases.", "zh": "抄重複片語來猜。"}, "ngram_map_k": {"en": "Phrase lookup table.", "zh": "片語對照表。"}, "ngram_mod": {"en": "Longer-repeat matching.", "zh": "比對較長重複。"}, "ngram_cache": {"en": "Phrase cache across requests.", "zh": "跨請求片語快取。"}, "fa_off": {"en": "Flash Attention off.", "zh": "關閉 Flash Attention。"}, "nograph": {"en": "CUDA graphs off.", "zh": "關閉 CUDA Graphs。"}, "batch2048": {"en": "Batch size doubled.", "zh": "批次加倍。"}, "dflash_g": {"en": "DFlash draft guesses many words at once.", "zh": "DFlash 草稿一次猜多字。"}, "eagle3": {"en": "EAGLE3 draft guesses from model states.", "zh": "EAGLE3 草稿看模型狀態猜字。"}, "w_q4": {"en": "Q4_0 weights (not QAT).", "zh": "Q4_0 權重（非 QAT）。"}, "w_q8": {"en": "Q8_0 weights.", "zh": "Q8_0 權重。"}};
  const OT = { ngram: ["N-gram speculative", "N-gram 推測解碼", ["ngram_simple", "ngram_map_k", "ngram_mod", "ngram_cache"]], draft: ["Draft models", "草稿模型", ["dflash_g", "eagle3"]], engine: ["Engine settings", "引擎設定", ["fa_off", "nograph", "batch2048"]], weights: ["Weight quantization", "權重量化", ["w_q4", "w_q8"]], combo: ["Combinations", "組合", ["qat_dflash", "qat_b2048", "mtp_q4km_b2048", "dflash_g_b2048", "mtp_b2048", "qat_dflash_b2048", "mtp_b2048_n2", "mtp_b2048_n4", "mtp_b2048_n6", "mtp_b4096", "mtp_b8192", "mtp_bb_ngram", "qat_dflash_bb", "q4_mtp_bb"]] };
  /* David 2026-11-30: only two test types - Standard and Optimize. In New input every method (KV, QAT & MTP too) was rerun against the same c_baseline, so they all live in one Optimize tab. Old input keeps its own tabs (other baseline / protocol). */
  /* David 2026-12-06: one dimension per group in New input (QAT is a weight quantization, MTP is a draft model, QAT + MTP is a combination). Old input keeps OT as it was. */
  const OTG = () => (VER === "new" ? { weights: [OT.weights[0], OT.weights[1], ["qat"].concat(OT.weights[2])], draft: [OT.draft[0], OT.draft[1], ["mtp_q4km"].concat(OT.draft[2])], combo: [OT.combo[0], OT.combo[1], ["mtp"].concat(OT.combo[2])], ngram: OT.ngram, kv: ["KV cache", "KV 快取", ["kv_q8", "kv_q4"]], engine: OT.engine } : OT);
  const grpKey = g => (VER === "new" && g === "wt" ? "weights" : g);   // old links (#wt, #ot-wt) keep working
  const GROUPS = { kv: ["baseline", "kv_q8", "kv_q4"], wt: ["baseline", "qat", "mtp_q4km", "mtp", "dflash"] }, WTM = ["gemma26", "gemma31"];
  const M = { ttft_s: { short: "TTFT", zh: "首字延遲", unit: "s", higher: false, d: 2 }, tpot_ms: { short: "TPOT", zh: "每個字的間隔", unit: "ms/token", higher: false, d: 1 },
    normalized_tps: { short: "TPS (Normalized)", zh: "每請求每秒輸出 token", unit: "tok/s", higher: true, d: 2 }, aggregate_tps: { short: "TPS (Aggregate)", zh: "NP 個請求合計每秒輸出 token", unit: "tok/s", higher: true, d: 2 } };
  const NOTE = { kv_q8: ["Saves VRAM, not speed", "省顯存，不是加速"], kv_q4: ["Saves VRAM, not speed", "省顯存，不是加速"], qat: ["Different weight file (Google QAT)", "換了權重檔（Google QAT）"], mtp_q4km: ["Overstated: test text too easy to guess", "被高估：測試文字太好猜"], mtp: ["Overstated: test text too easy to guess", "被高估：測試文字太好猜"],
      ngram_simple: ["Overstated: test text repeats a lot", "被高估：測試文字很重複"], ngram_map_k: ["Overstated: test text repeats a lot", "被高估：測試文字很重複"], ngram_mod: ["Overstated: test text repeats a lot", "被高估：測試文字很重複"], ngram_cache: ["Overstated: test text repeats a lot", "被高估：測試文字很重複"],
      dflash_g: ["Overstated: test text too easy to guess", "被高估：測試文字太好猜"], eagle3: ["Slower with 5 users (6% guessed right)", "五人同時反而變慢（只猜中 6%）"], fa_off: ["Gemma 26B only; 5 users wait minutes", "只測 Gemma26；五人同時要等好幾分鐘"], nograph: ["Keep CUDA graphs on", "建議開著"],
      batch2048: ["Only big model, long input, many users", "只在大模型、長輸入、多人時有幫助"], w_q4: ["Quality not measured", "品質未測"], w_q8: ["Bigger file, quality not measured", "檔案較大，品質未測"] };
  /* one conclusion line = what a reader needs: method, verdict, average TPS change, the one thing to watch (TTFT / TPOT stay in the charts and the table) */
  const CLS = [["Excellent", "效果好", "#19e07a", v => v >= 20, "+20% or more", "+20% 以上"], ["Better", "微優", "#a5e6c1", v => v >= 5 && v < 20, "+5 to +20%", "+5 到 +20%"], ["No impact", "無差別", "#98a0ad", v => v > -5 && v < 5, "−3 to +3%", "−3 到 +3%"], ["Worsen", "變差", "#ee7d6c", v => v <= -5, "−5% or worse", "−5% 以下"]];
  const VERD = v => { const c = CLS.find(x => x[3](v)) || CLS[2]; return [c[0], c[1], c[2]]; };
  /* David 2026-11-30: conclusion lists grouped by class (same four classes as the Summary), best first inside each class. */
  /* David 2026-11-30: in the grouped lists the class title must read as the heading - methods smaller than the class title */
  try { document.head.insertAdjacentHTML("beforeend", '<style>.st .ob-rows{display:flex;flex-direction:column;gap:10px;margin:12px 0 16px}.st .ob-r{display:grid;grid-template-columns:minmax(210px,290px) 1fr;gap:6px 22px;align-items:start;padding:14px 18px;border:1px solid rgba(244,239,228,.22);background:#16181d}.st .ob-r.ob-c{border-color:var(--gold,#d8c779);background:rgba(200,184,117,.10)}.st .ob-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px}.st .ob-n{margin:0;flex:1 0 100%;font-size:18px;font-weight:700}.st .ob-n small{display:block;font-size:16px;font-weight:500;color:var(--muted,#98a0ad)}.st .ob-v{margin:0;font-size:44px;font-weight:700;line-height:1.1}.st .ob-c .ob-v{font-size:52px}.st .ob-m{margin:0;font-size:16px;color:var(--muted,#98a0ad)}.st .ob-m small{margin-left:8px}.st .ob-l,.st .ob-l2{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}.st .ob-l2{margin-top:8px;flex:1 0 100%}.st .ob-chip{display:inline-flex;gap:10px;align-items:baseline;padding:6px 12px;border:1px solid rgba(244,239,228,.22);font-size:17px;overflow-wrap:anywhere}.st .ob-chip b{white-space:nowrap}.st .ob-more{flex:1 0 100%}.st .ob-more>summary{cursor:pointer;list-style:none;font-size:16px;color:#d4bb6a}.st .ob-more>summary::-webkit-details-marker{display:none}.st .ob-more .ob-hd,.st .ob-more[open] .ob-s{display:none}.st .ob-more[open] .ob-hd{display:inline}@media(max-width:760px){.st .ob-r{grid-template-columns:minmax(0,1fr)}}.st .ob-det>summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;padding:14px 18px;border:1px solid rgba(244,239,228,.28);font-size:20px;font-weight:700}.st .ob-det>summary::-webkit-details-marker{display:none}.st .ob-det>summary small{font-size:16px;font-weight:500;color:var(--muted,#98a0ad)}.st .ob-det>summary em{margin-left:auto;font-style:normal;font-size:16px;color:#d4bb6a}.st .ob-det[open]>summary{margin-bottom:14px}.st .cg-det>summary::-webkit-details-marker{display:none}.st .cg-det[open]>summary .cg-s{display:none}.st .cg-det[open]>summary .cg-h{display:inline!important}.st .kvx ul.kv-list:has(>li.kv-col){display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;align-items:start}.st .kvx .kv-list>li.kv-col{display:block;list-style:none;border:1px solid rgba(255,255,255,.12);background:#16181d;padding:10px 14px 12px}.st .kvx .kv-ch{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:0 0 8px}.st .kvx .kv-ch b{font-size:24px;font-weight:700}.st .kvx .kv-sub{margin:0;gap:8px}.st .kvx .kv-sub li{font-size:18px;gap:4px 10px}.st .kvx .kv-sub .kv-pill{padding:1px 10px;font-weight:600}.st .kvx .kv-sub .kv-vd{display:none}.st .kvx .kv-more>summary{cursor:pointer;list-style:none;margin-top:8px;font-size:16px;color:#d4bb6a}.st .kvx .kv-more>summary::-webkit-details-marker{display:none}.st .kvx .kv-more .hid,.st .kvx .kv-more[open] .shw{display:none}.st .kvx .kv-more[open] .hid{display:inline}.st .kvx .kv-more>.kv-sub{margin-top:8px}</style>'); } catch (e) {}
  /* David 2026-12-08 「這邊用一行表示即可」: each class is ONE line (name, best %, top 3 chips, +N More); the rest opens under it. Stacks on narrow screens. */
  try { document.head.insertAdjacentHTML("beforeend", '<style>.st .ob-r{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;padding:8px 14px}.st .ob-h{flex:0 0 auto;display:flex;align-items:baseline;gap:6px 16px;flex-wrap:nowrap}.st .ob-n{flex:0 0 190px;font-size:17px}.st .ob-n small{display:inline;margin-left:8px;font-size:16px}.st .ob-v,.st .ob-c .ob-v{flex:0 0 auto;min-width:84px;font-size:26px}.st .ob-m{display:none}.st .ob-l{flex:1 1 0;min-width:0;gap:6px}.st .ob-chip{padding:3px 10px;font-size:16px;gap:8px}.st .ob-more{flex:0 0 auto}.st .ob-more[open]{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.st .ob-more[open]>summary{order:2}.st .ob-more[open]>.ob-l2{order:1;display:contents}.st .ob-r{min-height:58px}.st .ob-h{flex:0 0 400px}.st .ob-n{flex:1 1 auto;white-space:nowrap}.st .ob-n small{display:inline;white-space:nowrap}.st .ob-v,.st .ob-c .ob-v{flex:0 0 96px;min-width:96px;text-align:right}.st .ob-chip{white-space:nowrap}.st .ob-more>summary{white-space:nowrap}@media(max-width:1100px){.st .ob-h{flex:1 0 100%}.st .ob-n{white-space:normal}}@media(max-width:760px){.st .ob-r{display:block}.st .ob-h{flex-wrap:wrap;margin-bottom:6px}.st .ob-n{flex:1 0 100%}}</style>'); } catch (e) { }
  /* David 2026-12-04: classes side by side (Excellent | Better | No impact | Worsen), top three per class by TPS change, the rest behind a click on "More" (no hover); notes stay on every line. */
  const cg = items => { const li = items.filter(Boolean).map(h => ({ h, t: Number((h.match(/data-t="([^"]+)"/) || [])[1]) })); if (!li.length) return "";
    return CLS.map(c => { const g = li.filter(x => Number.isFinite(x.t) && c[3](x.t)).sort((a, b) => b.t - a.t); if (!g.length) return ""; const rest = g.slice(3);
      return `<li class="kv-col" style="border-top:4px solid ${c[2]}"><p class="kv-ch"><b style="color:${c[2]}">${c[0]}<small class="zhs">${c[1]}</small></b><span class="kv-fine">${c[4]}<small class="zhs">${c[5]}</small> · ${g.length}</span></p><ul class="kv-list kv-sub">${g.slice(0, 3).map(x => x.h).join("")}</ul>`
        + (rest.length ? `<details class="kv-more"><summary><span class="shw">+${rest.length} More<small class="zhs">更多</small></span><span class="hid">Show less<small class="zhs">收起</small></span></summary><ul class="kv-list kv-sub">${rest.map(x => x.h).join("")}</ul></details>` : "") + `</li>`; }).join(""); };
  /* Input version (David 2026-11-30): "New input" = every test redone with real chat requests (a different manual passage for every input length, round and request);
     it replaces the old way. "Old input" = the first runs, where the input was one sentence repeated (guess-ahead methods overstated). Default: New. */
  let VER = /#old\b/.test(location.hash) ? "old" : "new", top = "sum";   // top = the first row: "new" / "old" / "sum" (Summary sits on the same level as New / Old input; David 2026-11-30)
  const NOTE_NEW = { qat: ["Different weight file (Google QAT)", "換了權重檔（Google QAT）"], mtp: ["Different weight file (Google QAT)", "換了權重檔（Google QAT）"], fa_off: ["Gemma 26B only", "只測 Gemma26"], w_q4: ["Quality not measured", "品質未測"], w_q8: ["Bigger file, quality not measured", "檔案較大，品質未測"] };
  const NT = k => (VER === "old" ? NOTE : NOTE_NEW)[k];
  const cline = (k, name, ds) => { if (!ds.length) return ""; const t = mean(ds.map(x => x[0])), V = VERD(t), n = NT(k);
    return `<li data-t="${t}"><span class="kv-pill" title="${esc((DESC[k] || {}).en || "")} ${esc((DESC[k] || {}).zh || "")}" style="border-color:${KVC[k]};color:${KVC[k]}">${esc(name)}</span><span class="kv-d"><span class="kv-vd"><b style="color:${V[2]}">${V[0]}<small class="zhs">${V[1]}</small></b> · </span>TPS ${dl(t)}${n ? ` · ${esc(n[0])}<small class="zhs">${esc(n[1])}</small>` : ""}</span></li>`; };
  const gain = (v, b, hi) => (Number.isFinite(v) && Number.isFinite(b) && b ? 100 * (hi ? v / b - 1 : 1 - v / b) : null);
  const mean = a => { a = a.filter(Number.isFinite); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
  const dl = v => (Number.isFinite(v) ? `<span class="wq-d ${v > 0.05 ? "up" : v < -0.05 ? "dn" : ""}">${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}%</span>` : "");
  try { document.head.insertAdjacentHTML("beforeend", '<style>.st .ob-d{margin:0}.st .ob-d>summary{list-style:none;cursor:pointer;position:relative;padding-right:44px}.st .ob-d>summary::-webkit-details-marker{display:none}.st .ob-car{position:absolute;right:16px;top:50%;transform:translateY(-50%) rotate(-90deg);font-style:normal;color:#d9b45a;font-size:20px;transition:transform .15s}.st .ob-d[open]>summary .ob-car{transform:translateY(-50%)}.st .ob-body{margin:-6px 0 4px;padding:14px 16px;border:1px solid rgba(255,255,255,.1);border-top:0;background:rgba(255,255,255,.02)}.st .ob-ch{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}.st .ob-cr{display:grid;grid-template-columns:130px 1fr 80px;gap:12px;align-items:center;font-size:16px}.st .ob-cl{color:#98a0ad}.st .ob-cb{position:relative;height:14px;background:rgba(255,255,255,.05)}.st .ob-cb::before{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:rgba(255,255,255,.3)}.st .ob-cb i{position:absolute;top:0;bottom:0}.st .ob-cr b{text-align:right}</style>'); } catch (e) { }
  try { document.head.insertAdjacentHTML("beforeend", '<style>#qwenopt .report-section>header h2{font-size:22px!important;line-height:1.3}#qwenopt .report-section>header h2 .zh{font-size:16px!important}#qwenopt .cmp-pick{margin:0 0 14px}.st .ob-cmp{padding:8px 0;border-top:1px solid rgba(255,255,255,.08)}.st .ob-cn{margin:0 0 4px;font-weight:700;font-size:17px}.st .ob-cmp .ob-cr{grid-template-columns:90px 1fr 80px}</style>'); } catch (e) { }
  const S = (h, zh, body) => `<section class="report-section kvx"><header><h2>${h}<span class="zh">${zh}</span></h2></header>${body}</section>`;
  /* David 2026-12-06: choices sit together; parameters and details open on click */
  const C = (h, zh, body) => `<section class="report-section kvx"><details class="kv-click"><summary><h2>${h}<span class="zh">${zh}</span></h2><em>Click to open<small class="zhs">點開</small></em></summary>${body}</details></section>`;
  let EN = null;
  const F = (h, zh, body) => `<section class="report-section kvx hv-fold hv-closed"><header><h2>${h}<span class="zh">${zh}</span></h2></header>${body}</section>`;
  let D = null, BYK = {}, view = "sum", sel = { input: 4096, model: "gemma26", grp: "ngram", snp: 0 };
  const row = (k, m, np, i) => ((BYK[k] || {}).rows || []).find(r => r.model === m && r.np === np && r.input === i);
  /* New input starts with Gemma 26B and 31B only (David 2026-11-30: 「new input 先從兩個 model 開始，全部完成後再補其他的」); Laguna / Nemotron come at the end. */
  const MODS = () => (VER === "new" ? MODELS.filter(x => WTM.includes(x[0])) : MODELS);
  const mname = m => (MODELS.find(x => x[0] === m) || [0, m])[1];
  const pick = (list, key, label) => `<div class="cmp-pick"><span>${label}</span><div class="st-tabs cmp-tabs">${list.map(([v, t]) => `<button type="button" class="has${String(v) === String(sel[key]) ? " on" : ""}" data-qsel="${key}" data-v="${v}">${esc(t)}</button>`).join("")}</div></div>`;
  const SHORT = () => VER === "new" && (view !== "std" || !BYK.baseline_full);   // Standard falls back to the short new-input baseline until the full grid exists
  const inputs = () => (SHORT() ? [4096, 16384] : D.protocol.inputs), nps = () => (SHORT() ? [1, 5] : D.protocol.nps);
  /* David 2026-11-30: model size, MoE or dense, active weights. From the GGUF headers on the host (Q4_K_M files): size label, expert_count / expert_used_count, file size.
     Active GB = file size x active / total params, an estimate (shared layers and embeddings make the real number a little higher). Laguna has no total / active label in its header. */
  const MINFO = { gemma26: ["MoE", "混合專家", "26B total · 4B active", "128 experts, 8 used", 17.0, 2.6], gemma31: ["Dense", "密集", "31B · all active", "—", 19.6, 19.6],
    laguna: ["MoE", "混合專家", "256 experts × 2.2B label", "256 experts, 8 used", 20.3, null], nemotron: ["MoE", "混合專家", "30B total · 3B active", "128 experts, 6 used", 25.3, 2.5] };
  /* Model sources (David 2026-12-02: 「benchmark 平台都要補充來源」). Checked against Hugging Face file size / sha256 on the PRO6000. Default source from 2026-12-02 = unsloth; bartowski is the fallback. */
  const MSRC = { gemma26: ["bartowski", "google_gemma-4-26B-A4B-it-Q4_K_M.gguf"], gemma31: ["bartowski", "google_gemma-4-31B-it-Q4_K_M.gguf"],
    laguna: ["poolside (official)", "Laguna-XS-2.1-Q4_K_M.gguf"], nemotron: ["unsloth", "NVIDIA-Nemotron-3.5-Lightning-30B-A3B-UD-Q4_K_M.gguf"] };
  const srcNote = () => `<p class="kv-fine"><span class="in-tip" tabindex="0">Other weights 其他權重來源<i><b>Sources of the files used by the optimizations 優化測試用到的檔案來源</b><br>
    • QAT Q4_0 (Gemma): Google official 官方 · google/gemma-4-*-qat-q4_0-gguf<br>
    • Plain Q4_0 / Q8_0 weights: source not recorded 來源未記錄 (not the Google QAT file)<br>
    • MTP draft (Gemma): magnitudedev · gemma-4-*-it-qat-MTP-Q4_0.gguf<br>
    • DFlash draft: Alittlehammmer (Gemma) · Laguna DFlash community GGUF<br>
    • EAGLE3 draft: williamliao conversions of the RedHatAI speculators<br>
    • BF16 (framework comparison): llama.cpp = unsloth BF16 GGUF; vLLM / SGLang = Gemma 4 BF16 safetensors (repo not recorded 未記錄)<br>
    • From 2026-12-02 new baselines use unsloth; results from different sources are not compared. 12/02 起新基準改用 unsloth，不同來源不直接比較。</i></span></p>`;
  const minfo = () => `<div class="table-wrap" style="margin-top:12px"><table class="v2-table wq-tab"><thead><tr><th>Model<small>模型</small></th><th>Type<small>架構</small></th><th>Parameters<small>參數</small></th><th>File (Q4_K_M)<small>檔案大小</small></th><th>Active / token<small>每 token 讀取（估）</small></th><th>Source<small>來源</small></th></tr></thead><tbody>${MODS().map(m => { const i = MINFO[m[0]]; return i ? `<tr><td><b>${esc(m[1])}</b></td><td>${i[0]}<small class="zhs">${i[1]}</small></td><td>${esc(i[2])}${i[3] !== "—" ? `<br><small class="zhs">${esc(i[3])}</small>` : ""}</td><td>${num(i[4], 1)} GB</td><td>${i[5] == null ? "—" : `~${num(i[5], 1)} GB`}</td><td>${MSRC[m[0]] ? `<span class="in-tip" tabindex="0"><b>${esc(MSRC[m[0]][0])}</b><i>File 檔案: ${esc(MSRC[m[0]][1])}</i></span>` : "UNVERIFIED"}</td></tr>` : ""; }).join("")}</tbody></table></div>${srcNote()}`;
  /* What each input length is (David 2026-12-01: 「要能看到三種不同的 input 各自是什麼」), from the runner on the PRO6000 (pro6000_llamacpp_smoke.py):
     new = chat template + a passage of the Vim help files (/usr/share/vim/vim91/doc) + one request; each length reads its own part of the manual,
     15 different passages per length (3 rounds x 5 requests). File ranges are estimated from the token offsets (about 3.3 characters per token). */
  /* Fixed inputs (David 2026-12-02: 「四種 input 都固定，不要用同篇文章」): one fixed text per length, each from its OWN Vim 9.1 manual chapter, identical in every request and run. Texts: data/benchmark-pro6000/inputs/ (made by the PRO6000 session, PR 414). Results measured so far used the earlier 15-passage input, no run with the fixed texts exists yet. */
  const FIXED_IN = {"1024": ["usr_01: About the manuals", 989, "input_1k.txt", "*usr_01.txt* For Vim version 9.1. Last change: 2025 Nov 09\nVIM USER MANUAL by Bram Moolenaar\nAbout the manuals\nThis chapter introduces the manuals available with Vim. Read this to know the\nconditions under which the commands are explained.\n|01.1| Two manuals\n|01.2| Vim installed\n|01.3| Using the Vim tutor\n|01.4| Copyright\nNext chapter: |usr_02.txt| The first steps in Vim\nTable of contents: |usr_toc.txt|\n==============================================================================\n*01.1* Two manuals\nThe Vim documen", "1K"], "4096": ["usr_02: The first steps in Vim", 4061, "input_4k.txt", "*usr_02.txt* For Vim version 9.1. Last change: 2025 Nov 09\nVIM USER MANUAL by Bram Moolenaar\nThe first steps in Vim\nThis chapter provides just enough information to edit a file with Vim. Not\nwell or fast, but you can edit. Take some time to practice with these\ncommands, they form the base for what follows.\n|02.1| Running Vim for the First Time\n|02.2| Inserting text\n|02.3| Moving around\n|02.4| Deleting characters\n|02.5| Undo and Redo\n|02.6| Other editing commands\n|02.7| Getting out\n|02.8| Finding help\nNext chapter: ", "4K"], "8192": ["usr_05: Set your settings", 8157, "input_8k.txt", "*usr_05.txt* For Vim version 9.1. Last change: 2025 Dec 15\nVIM USER MANUAL by Bram Moolenaar\nSet your settings\nVim can be tuned to work like you want it to. This chapter shows you how to\nmake Vim start with options set to different values. Add plugins to extend\nVim's capabilities. Or define your own macros.\n|05.1| The vimrc file\n|05.2| The example vimrc file explained\n|05.3| The defaults.vim file explained\n|05.4| Simple mappings\n|05.5| Adding a package\n|05.6| Adding a plugin\n|05.7| Adding a help file\n|05.8| The opt", "8K"], "16384": ["usr_41: Write a Vim script", 16349, "input_16k.txt", "*usr_41.txt* For Vim version 9.1. Last change: 2025 Dec 13\nVIM USER MANUAL by Bram Moolenaar\nWrite a Vim script\nThe Vim script language is used for the startup vimrc file, syntax files, and\nmany other things. This chapter explains the items that can be used in a Vim\nscript. There are a lot of them, therefore this is a long chapter.\n|41.1| Introduction\n|41.2| Variables\n|41.3| Expressions\n|41.4| Conditionals\n|41.5| Executing an expression\n|41.6| Using functions\n|41.7| Defining a function\n|41.8| Lists and Dictionaries", "16K"]};
  const inTip = i => {
    const n = i.toLocaleString("en-US");
    if (VER !== "new") return `${n} tokens of one sentence repeated: "Explain how a local language model processes a prompt, step by step."<small>${n} tokens，同一句話一直重複；並發請求內容完全一樣（已由標準輸入取代）。</small>`;
    const f = FIXED_IN[i]; return f ? `${n} tokens · fixed text: ${esc(f[0])}<small>固定文字，內容見下方「Input 輸入」框。</small>` : `${n} tokens`;
  };
  /* Visual input boxes (David 2026-12-02: 「用可視化的框框秀出文字」): one card per length with the real text. */
  /* Inputs (David 2026-12-04: 「不用全部露出來」「滑鼠點擊再秀即可」): one closed row per length; a click on the row shows the text, a second click hides it; Full text link kept. No hover. */
  const inputCards = () => VER !== "new" ? "" : `<p class="on-sec" style="margin:18px 0 8px"><b>Input Token Detail<small class="zhs">輸入 Token 明細</small></b><span>Four fixed texts, each from its own chapter, same in every request<small class="zhs">四份固定文字，各用不同章節，每個請求都一樣</small></span></p><div class="in-list">${[1024, 4096, 8192, 16384].map(i => { const f = FIXED_IN[i]; return f ? `<details class="in-row"><summary><b>${f[4]}</b><span>${esc(f[0])}</span><small title="text + chat template 文字 + 模板">${f[1].toLocaleString("en-US")} + 35 = ${i.toLocaleString("en-US")} tokens</small><a class="in-full" href="input-view.html?f=${f[2]}" target="_blank" rel="noopener">Full text<small class="zhs">全文</small></a><em><i class="shw">Click to show<small class="zhs">點擊顯示</small></i><i class="hid">Click to hide<small class="zhs">點擊收起</small></i></em></summary><pre class="in-box">${esc(f[3])}…</pre></details>` : ""; }).join("")}</div><p class="kv-fine">Results so far were measured with the earlier 15-passage input; fixed-input runs are not made yet.<small class="zhs">目前結果用先前的 15 段內容測的，固定輸入尚未重測。</small></p>`;
  const params = () => `<dl class="st-params"><div><dt>Machine <small class="zhs">機器</small></dt><dd>RTX PRO 6000 Blackwell · 96 GB</dd></div><div><dt>Models <small class="zhs">模型</small></dt><dd>${view === "std" && VER === "new" ? "Gemma 4 26B · Gemma 4 31B · Inkling 2 Mini" + (LAD ? " · Qwen3.6-35B-A3B · Qwen3.8-27B (ladder 階梯)" : "") : MODS().map(m => m[1]).join(" · ")}</dd></div><div><dt>Framework <small class="zhs">框架</small></dt><dd>llama.cpp CUDA<small>Version: Gemma 4 26B / 31B · b11561<br>Version: Inkling 2 Mini · b12887<br>版本號（llama.cpp 官方 release）</small></dd></div>
    <div><dt>Weights <small class="zhs">權重</small></dt><dd>${view === "wt" ? "see below" : "Q4_K_M"}<small>GGUF from bartowski (baseline measured so far) · unsloth from 2026-12-02 · 目前基準用 bartowski，12/02 起改用 unsloth，兩者不直接比較</small></dd></div><div><dt>KV cache type <small class="zhs">KV 型別</small></dt><dd>${view === "kv" ? "f16 (baseline) / q8_0 / q4_0" : "f16"}</dd></div>${view === "wt" ? '<div><dt>Weights <small class="zhs">權重（變數）</small></dt><dd>Q4_K_M (baseline) / QAT (Gemma) / Q4_K_M + MTP draft / QAT + MTP draft (Gemma) / DFlash draft (Laguna)</dd></div>' : ""}
    <div><dt>NP <small class="zhs">並發</small></dt><dd>${nps().join(" / ")}</dd></div><div><dt>Input <small class="zhs">輸入</small></dt><dd>${inputs().map(i => `<span class="in-tip" tabindex="0">${kn(i)}<i>${inTip(i)}</i></span>`).join(" / ")}</dd></div>
    <div><dt>Output <small class="zhs">輸出</small></dt><dd>1024 tokens</dd></div><div><dt>Repeat <small class="zhs">重複</small></dt><dd>3 runs, median</dd></div>
    <div><dt>Batch / ubatch</dt><dd>1024 / 512</dd></div><div><dt>Context <small class="zhs">上下文</small></dt><dd>18432 / slot</dd></div></dl>${inputCards()}${minfo()}`;
  const legend = L => `<p class="wq-leg">${L.map(t => `<span><i style="background:${t[2]}"></i>${esc(t[1])}</span>`).join("")}</p>`;
  const groups = () => nps().map(np => ({ label: "NP" + np, sub: "", np }));
  const width = () => Math.max(320, ($("qBody").clientWidth || 860) - 100);

  /* Inkling 2 Mini vs Gemma 4 26B, same llama.cpp build b12887 (David 2026-12-08: Inkling joins Standard). Data: data/benchmark-pro6000/AISO_PRO6000_inkling_standard_20261208.json
     (scripts/export_inkling_standard.py). It is a separate group: the Gemma 4 26B rows above were measured on b11561, these on b12887 (about 30% faster), so the two are never mixed. */
  let INK = null;
  const INKS = [["inkling_m", "Inkling 2 Mini", "#e0a283"], ["gemma26_b12887", "Gemma 4 26B · b12887", "#4fd1b0"]];
  const irow = (k, np, i) => (((INK.groups || []).find(g => g.key === k) || {})[sel.itext === "fixed" ? "rows_fixed" : "rows"] || []).find(r => r.np === np && r.input === i && Number.isFinite(r.aggregate_tps));
  const inkRows = k => ((((INK && INK.groups) || []).find(g => g.key === k) || {}).rows || []).filter(r => Number.isFinite(r.aggregate_tps));
  const inkCell = (np, i) => inkRows("inkling_m").find(r => r.np === np && r.input === i);
  function inkNote() {
    return `<p class="kv-fine"><span class="in-tip" tabindex="0">Inkling uses a newer engine version 引擎版本不同<i><b>Why 為什麼</b><br>Inkling only runs on a newer llama.cpp (b12887). The two Gemma lines use the older one (b11561), which is about 30% slower. On the same newer engine, Inkling is 0.25x to 0.46x of Gemma 4 26B in total speed.<br>Inkling 只能用較新的 llama.cpp（b12887）。兩條 Gemma 用舊版（b11561），舊版約慢 30%。同樣用新版時，Inkling 的總速度是 Gemma 4 26B 的 0.25 到 0.46 倍。</i></span></p>`;
  }
  let QW = null;
  /* Qwen3.6 35B and Qwen3.8 27B on PRO6000, llama.cpp b11561, Q4_K_M (David 2026-12-09). Data: data/benchmark-pro6000/AISO_PRO6000_qwen_20261209.json.
     models[].std = Standard rows; models[].opt = Optimize methods, each {key,en,zh,label_en,label_zh,mean_pct,rows[]} (the test dept appends more methods here). */
  const qSg = v => `${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
  const qCol = v => v >= 5 ? "#6fdc9a" : v < 0 ? "#e0a283" : "#d8c779";
  const qHead = '<thead><tr><th>NP</th><th>Input</th><th>TTFT s</th><th>TPOT ms</th><th>TPS (Agg.)</th>';
  function qwenStd() {
    if (VER !== "new" || !QW) return "";
    const tab = m => `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab">${qHead}</tr></thead><tbody>${m.std.map(r => `<tr><td>${r.np}</td><td>${kn(r.input)}</td><td>${num(r.ttft_s, 2)}</td><td>${num(r.tpot_ms, 1)}</td><td><b>${num(r.aggregate_tps, 1)}</b></td></tr>`).join("")}</tbody></table></div>`;
    return `<div id="qwen">` + S("Qwen3.6 35B / Qwen3.8 27B · Standard", "Qwen3.6 35B / Qwen3.8 27B 基準", `<p class="kv-fine">${QW.note_en}<small class="zhs">${QW.note_zh}</small></p><p class="kv-fine">llama.cpp b11561 · Q4_K_M · KV f16 · ${esc(QW.gpu.split(" / ")[0])}</p>`)
      + QW.models.map(m => F(m.name + " · 6 scenarios", m.name + " · 6 組情境", tab(m))).join("") + `</div>`;
  }
  /* bar chart: TPS change vs Standard for each of the 6 cells (NP x input), green = faster, orange = slower */
  const qBars = o => { const mx = Math.max(5, ...o.rows.map(x => Math.abs(x.tps_pct))); return `<div class="ob-ch">${o.rows.map(x => `<div class="ob-cr"><span class="ob-cl">NP ${x.np} · ${kn(x.input)}</span><span class="ob-cb"><i style="width:${(50 * Math.abs(x.tps_pct) / mx).toFixed(1)}%;${x.tps_pct < 0 ? "right:50%;" : "left:50%;"}background:${qCol(x.tps_pct)}"></i></span><b style="color:${qCol(x.tps_pct)}">${qSg(x.tps_pct)}</b></div>`).join("")}</div>`; };
  function qwenOpt() {
    if (VER !== "new" || !QW) return "";
    const tab = r => `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab">${qHead}<th>TPS vs base</th><th>TTFT vs base</th><th>TPOT vs base</th></tr></thead><tbody>${r.rows.map(x => `<tr><td>${x.np}</td><td>${kn(x.input)}</td><td>${num(x.ttft_s, 2)}</td><td>${num(x.tpot_ms, 1)}</td><td><b>${num(x.aggregate_tps, 1)}</b></td><td>${qSg(x.tps_pct)}</td><td>${qSg(x.ttft_pct)}</td><td>${qSg(x.tpot_pct)}</td></tr>`).join("")}</tbody></table></div>`;
    const mk = ["36", "38"], cmp = () => { const A = QW.models[0], B = QW.models[1]; return S("Qwen3.6 35B vs Qwen3.8 27B · Optimize", "Qwen3.6 35B 對 Qwen3.8 27B 優化比較", `<p class="kv-fine">Mean change in total speed vs each model's own Standard (NP1 / NP5 × 4K / 8K / 16K).<small class="zhs">各自相對自己基準的總速度平均變化。</small></p><div class="ob-ch">${A.opt.map(o => { const q = B.opt.find(z => z.key === o.key) || {}, mx = 30, bar = (v, c) => Number.isFinite(v) ? `<span class="ob-cb"><i style="width:${(50 * Math.min(Math.abs(v), mx) / mx).toFixed(1)}%;${v < 0 ? "right:50%;" : "left:50%;"}background:${qCol(v)}"></i></span><b style="color:${qCol(v)}">${qSg(v)}</b>` : "<span></span><b>—</b>"; return `<div class="ob-cmp"><p class="ob-cn">${esc(o.en)}<small class="zhs">${esc(o.zh)}</small></p><div class="ob-cr"><span class="ob-cl">Qwen3.6</span>${bar(o.mean_pct)}</div><div class="ob-cr"><span class="ob-cl">Qwen3.8</span>${bar(q.mean_pct)}</div></div>`; }).join("")}</div>`); };
    const picker = `<div class="cmp-pick"><span>View <small class="zhs">檢視</small></span><div class="st-tabs cmp-tabs">${[["36", "Qwen3.6 35B", "Qwen3.6 35B"], ["38", "Qwen3.8 27B", "Qwen3.8 27B"], ["cmp", "Compare", "兩者比較"]].map(([v, t, z], i) => `<button type="button" class="has${i ? "" : " on"}" data-qw="${v}">${t}<small class="zhs">${z}</small></button>`).join("")}</div></div>`;
    return `<div id="qwenopt">` + picker + QW.models.map((m, mi) => `<div class="qw-pane" data-qwp="${mk[mi]}"${mi ? " hidden" : ""}>` + S(m.name + " · Optimize", m.name + " 優化", `<p class="kv-fine">Mean change in total speed over NP1 / NP5 × 4K / 8K / 16K against ${esc(m.name)} Q4_K_M Standard, same engine (llama.cpp b11561).<small class="zhs">NP1 / NP5 × 4K / 8K / 16K 相對 ${esc(m.name)} Q4_K_M 基準的總速度平均變化，同一個引擎版本。</small></p><div class="ob-rows">${m.opt.map(o => `<details class="ob-d${o.key === "combo" ? " ob-dc" : ""}"><summary class="ob-r${o.key === "combo" ? " ob-c" : ""}"><div class="ob-h"><p class="ob-n">${esc(o.en)}<small class="zhs">${esc(o.zh)}</small></p><p class="ob-v" style="color:${qCol(o.mean_pct)}">${qSg(o.mean_pct)}</p></div><div class="ob-l"><span class="ob-chip" style="flex-wrap:wrap;white-space:normal;max-width:100%;height:auto"><span style="white-space:normal">${esc(o.label_en)}</span><b style="color:#98a0ad;white-space:normal">${esc(o.label_zh)}</b></span></div><i class="ob-car" aria-hidden="true">▾</i></summary><div class="ob-body">${qBars(o)}${tab(o)}</div></details>`).join("")}</div>`) + `</div>`).join("") + `<div class="qw-pane" data-qwp="cmp" hidden>` + cmp() + `</div></div>`;
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-qw]"); if (!b) return; const root = b.closest("#qwenopt"); if (!root) return; root.querySelectorAll("[data-qw]").forEach(x => x.classList.toggle("on", x === b)); root.querySelectorAll(".qw-pane").forEach(x => { x.hidden = x.dataset.qwp !== b.dataset.qw; }); });
  let INKO = null;
  function inkOpt() {
    if (VER !== "new" || !INKO) return "";
    const sg = v => `${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
    const col = v => v >= 5 ? "#6fdc9a" : v < 0 ? "#e0a283" : "#d8c779";
    const chip = x => `<span class="ob-chip"><span>${esc(x.label)}</span><b style="color:${col(x.pct)}">${sg(x.pct)}</b></span>`;
    const cards = INKO.rows.map(r => { const has = Number.isFinite(r.pct), dn = has && r.pct < 0;
      return `<div class="ob-r${r.key === "combo" ? " ob-c" : ""}"><div class="ob-h"><p class="ob-n">${esc(r.en)}<small class="zhs">${esc(r.zh)}</small></p><p class="ob-v" style="color:${has ? col(r.pct) : "#98a0ad"}">${has ? sg(r.pct) : "—"}</p>${dn ? `<p class="ob-m">沒有變快<small class="zhs">none faster</small></p>` : ""}</div><div class="ob-l">${has ? r.chips.map(chip).join("") : `<span class="ob-chip" style="flex-wrap:wrap;white-space:normal;max-width:100%;height:auto"><span style="white-space:normal">${esc(r.none_en)}</span><b style="color:#98a0ad;white-space:normal">${esc(r.none_zh)}</b></span>`}</div></div>`; }).join("");
    const trs = rs => rs.map(r => `<tr><td>${r.np}</td><td>${kn(r.input)}</td><td>${num(r.ttft_s, 2)}</td><td>${num(r.tpot_ms, 1)}</td><td><b>${num(r.aggregate_tps, 1)}</b></td><td>${sg(r.tps_pct)}</td><td>${sg(r.ttft_pct)}</td><td>${sg(r.tpot_pct)}</td></tr>`).join("");
    const rows = INKO.batch_rows.map(r => `<tr><td>${r.np}</td><td>${kn(r.input)}</td><td>${num(r.ttft_s, 2)}</td><td>${num(r.tpot_ms, 1)}</td><td><b>${num(r.aggregate_tps, 1)}</b></td><td>${sg(r.tps_pct)}</td><td>${sg(r.ttft_pct)}</td><td>${sg(r.tpot_pct)}</td></tr>`).join("");
    const tab = `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>NP</th><th>Input</th><th>TTFT s</th><th>TPOT ms</th><th>TPS (Agg.)</th><th>TPS vs base</th><th>TTFT vs base</th><th>TPOT vs base</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const tab2 = `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>NP</th><th>Input</th><th>TTFT s</th><th>TPOT ms</th><th>TPS (Agg.)</th><th>TPS vs base</th><th>TTFT vs base</th><th>TPOT vs base</th></tr></thead><tbody>${trs(INKO.q4_rows)}</tbody></table></div>`;
    return `<div id="inkopt">` + S("Inkling 2 Mini · Optimize", "Inkling 2 Mini 優化", `<p class="kv-fine">Mean change in total speed over NP1 / NP5 × 4K / 16K against Inkling Q4_K_M Standard, same engine (llama.cpp b12887), real chat input.<small class="zhs">NP1 / NP5 × 4K / 16K 相對 Inkling Q4_K_M 基準的總速度平均變化，同一個引擎版本、真實對話輸入。</small></p><div class="ob-rows">${cards}</div>`) + F("Batch 2048 · all 12 cells (mean " + sg(INKO.batch_full_mean_pct) + ")", "Batch 2048 全 12 格（平均 " + sg(INKO.batch_full_mean_pct) + "）", tab) + (INKO.q4_rows ? F("Q4_0 weights · all 12 cells (mean " + sg(INKO.q4_full_mean_pct) + ")", "Q4_0 權重 全 12 格（平均 " + sg(INKO.q4_full_mean_pct) + "）", tab2) : "") + `</div>`;
  }
  function inkStd() {
    if (VER !== "new" || !INK || !(INK.groups || []).length) return "";
    if (sel.itext !== "fixed") sel.itext = "chat";
    const ins = [4096, 8192, 16384], npl = [1, 2, 4, 5], i = ins.includes(sel.input) ? sel.input : 4096;
    const rat = []; npl.forEach(np => ins.forEach(x => { const a = irow("inkling_m", np, x), b = irow("gemma26_b12887", np, x); if (a && b) rat.push(a.aggregate_tps / b.aggregate_tps); }));
    const lo = rat.length ? Math.min(...rat) : null, hi = rat.length ? Math.max(...rat) : null;
    const concl = rat.length ? `<p class="kv-big">Inkling 2 Mini runs at ${num(lo, 2)}× to ${num(hi, 2)}× of Gemma 4 26B (aggregate TPS, same build)<small>同一個引擎版本下，Inkling 的總吞吐是 Gemma 4 26B 的 ${num(lo, 2)} 到 ${num(hi, 2)} 倍</small></p>` : `<p class="kv-big">Queued<small>排隊中，完成後出現數據</small></p>`;
    const charts = BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: nps().length ? npl.map(np => ({ label: "NP" + np, sub: "", np })) : [], width: width(), context: `${kn(i)} in · 1024 out · b12887`, rowHead: "NP",
      series: INKS.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = irow(key, g.np, i); return r && Number.isFinite(r[k]) ? r : null; }, baseline: null, message: "" })));
    const rows = [];
    npl.forEach(np => ins.forEach(x => INKS.forEach(t => { const r = irow(t[0], np, x); if (r) rows.push(`<tr><td>${esc(t[1])}</td><td>${np}</td><td>${kn(x)}</td><td>${num(r.ttft_s, 2)}</td><td>${num(r.tpot_ms, 1)}</td><td>${num(r.normalized_tps, 2)}</td><td><b>${num(r.aggregate_tps, 1)}</b></td></tr>`); })));
    const tab = `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Model<small>模型</small></th><th>NP</th><th>Input</th><th>TTFT s</th><th>TPOT ms</th><th>TPS (Norm.)</th><th>TPS (Agg.)</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
    const src = (INK.groups || []).map(g => `• ${esc(g.label)}: ${esc(g.gguf_source || "")}`).join("<br>");
    return `<div id="inkling">` + S("Inkling 2 Mini vs Gemma 4 26B", "Inkling 2 Mini 對照 Gemma 4 26B", concl
      + `<p class="kv-fine"><span class="in-tip" tabindex="0">Build b12887, not b11561 above 版本與上面不同<i><b>Why a separate group 為什麼獨立一組</b><br>Inkling needs llama.cpp b12887; the Gemma rows above were measured on b11561, and b12887 is about 30% faster. So Gemma 4 26B was measured again on b12887 and only that Gemma is compared with Inkling.<br>Inkling 需要 b12887；上面的 Gemma 是 b11561 測的，b12887 約快 30%，所以 Gemma 4 26B 在 b12887 上重測，只拿它和 Inkling 比。<br><br>${src}</i></span></p>`
      + pick([["chat", "Real chat 真實對話"], ["fixed", "Fixed text 固定文字"]], "itext", 'Text <small class="zhs">文字</small>')
      + pick(ins.map(x => [x, "Input " + kn(x)]), "input", 'Input <small class="zhs">輸入</small>')
      + legend(INKS) + `<div>${charts}</div>`) + F("Values by scenario", `逐情境數值（${rows.length} 組）`, tab) + `</div>`;
  }

  /* David 2026-12-08 「standard」: the single-card capacity ladder (Customize runs) sits in the Standard view, right after the Conclusion. Values and status come from the data file. */
  let LAD = null;
  function ladder() {
    if (!LAD) return "";
    const LM = [["gemma26", "Gemma 4 26B"], ["qwen36", "Qwen3.6-35B-A3B"], ["qwen38", "Qwen3.8-27B"]], NPS = [10, 20, 30, 50, 100], INS = [4096, 8192, 16384];
    const rows = (LAD.kv_types && LAD.kv_types[0] ? LAD.kv_types[0].rows : []);
    const nt = `<small class="zhs">未測</small>`;
    const cell = (m, np, i) => {
      const r = rows.find(x => x.model === m && x.np === np && x.input === i), k = `${i / 1024}K`;
      if (!r) return `<span class="ld-c off"><i>${k}</i>Not tested${nt}</span>`;
      if (r.status === "PASS") { const v = r.normalized_tps; return `<span class="ld-c ${v >= 20 ? "ok" : v >= 10 ? "mid" : "no"}" title="ctx ${r.ctx_total} · batch ${r.batch} · load ${r.load_s}s · TTFT ${r.ttft_s}s · TPOT ${r.tpot_ms}ms"><i>${k}</i><b>${v.toFixed(1)}</b></span>`; }
      if (r.status === "SKIPPED") return `<span class="ld-c off" title="${esc(r.note || "")}"><i>${k}</i>Skipped<small class="zhs">略過</small></span>`;
      return `<span class="ld-c off" title="${esc(r.note || "")}"><i>${k}</i>Not tested${nt}</span>`;
    };
    const style = '<style>.st .ld-w{overflow-x:auto}.st .ld-t{border-collapse:collapse;width:100%;font-size:16px}.st .ld-t th,.st .ld-t td{border:1px solid rgba(244,239,228,.2);padding:8px 10px;text-align:left;vertical-align:top}.st .ld-t thead th{color:#d4bb6a}.st .ld-t tbody th{white-space:nowrap}.st .ld-c{display:flex;gap:8px;align-items:baseline;white-space:nowrap}.st .ld-c i{font-style:normal;color:var(--muted,#98a0ad);min-width:2.4em}.st .ld-c.ok b{color:#6fdc9a}.st .ld-c.mid b{color:#d8c779}.st .ld-c.no b{color:#e0a283}.st .ld-c.off{color:var(--muted,#98a0ad)}</style>';
    return S("Single-card ladder · many users", "單卡階梯 · 多人同時", `${style}<p class="kv-fine">Tokens per second for each of the N users (median of 3); green = 20 or more, yellow = 10 to 20, orange = under 10. llama.cpp b11561, one GPU, Q4_K_M, KV f16. Different protocol from the Standard test above.<small class="zhs">每位使用者每秒 token（3 次中位數），綠色 = 20 以上、黃色 = 10 到 20、橘色 = 10 以下。協定與上面的標準測試不同。</small></p><div class="ld-w"><table class="ld-t"><thead><tr><th></th>${NPS.map(n => `<th>NP ${n}</th>`).join("")}</tr></thead><tbody>${LM.map(([m, n]) => `<tr><th>${esc(n)}</th>${NPS.map(np => `<td>${INS.map(i => cell(m, np, i)).join("")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
  }
  function std() {
    const SK = VER === "new" && BYK.baseline_full ? "baseline_full" : "baseline";
    if (!BYK[SK]) return S("Standard", "標準測試", `<p class="kv-big">Queued<small>排隊中，完成後出現數據</small></p>`);
    /* David 2026-11-30 (Standard was empty): until the full grid runs, show the short new-input baseline (NP 1 / 5, input 4K / 16K) that every method is compared with */
    const fallNote = VER === "new" && !BYK.baseline_full ? `<p class="kv-fine" style="border-left:4px solid #d4bb6a;padding-left:10px">Showing the short baseline (NP 1 and 5, input 4K and 16K) - the one every method is compared with. The full grid (NP 1 / 2 / 4 / 5, input 4K / 8K / 16K) is queued after the methods.<small class="zhs">目前顯示短協定基準（NP 1、5，輸入 4K、16K），也就是所有方法對照的基準。完整格測試排在所有方法之後。</small></p>` : "";
    const L = MODS().map(m => [m[0], m[1], m[2]]);
    const base = (BYK[SK] || {}).rows || [], ok = (BYK[SK].results ? Object.values(BYK[SK].results).reduce((s, r) => s + r.pass, 0) : base.length);
    const fail = Object.values(BYK[SK].results || {}).reduce((s, r) => s + r.fail, 0);
    const best = MODS().map(m => [m[1], Math.max(...base.filter(r => r.model === m[0]).map(r => r.aggregate_tps))]);
    const inkOn = VER === "new" && SK === "baseline_full" && INK && inkRows("inkling_m").length;
    if (inkOn) best.push([INKS[0][1], Math.max(...inkRows("inkling_m").map(r => r.aggregate_tps))]);
    best.sort((a, b) => b[1] - a[1]);
    const inkCases = inkOn ? inkRows("inkling_m").reduce((s, r) => s + (r.repeats || 3), 0) : 0, nMod = MODS().length + (inkOn ? 1 : 0);
    const withInk = VER === "new" && SK === "baseline_full" && INK && inkRows("inkling_m").length;
    const L3 = withInk ? L.concat([INKS[0]]) : L;
    const charts = BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: groups(), width: width(), context: `${kn(sel.input)} in · 1024 out`, rowHead: "NP",
      series: L3.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = key === "inkling_m" ? inkCell(g.np, sel.input) : row(SK, key, g.np, sel.input); return r && Number.isFinite(r[k]) ? r : null; }, baseline: null, message: "" })));
    const inkTab = withInk ? inkRows("inkling_m").map(r => ({ model: "inkling_m", np: r.np, input: r.input, ttft_s: r.ttft_s, tpot_ms: r.tpot_ms, normalized_tps: r.normalized_tps, aggregate_tps: r.aggregate_tps })) : [];
    const tab = `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Model<small>模型</small></th><th>NP</th><th>Input</th><th>TTFT s</th><th>TPOT ms</th><th>TPS (Norm.)</th><th>TPS (Agg.)</th></tr></thead><tbody>${base.concat(inkTab).map(r => `<tr><td>${esc(r.model === "inkling_m" ? INKS[0][1] : mname(r.model))}</td><td>${r.np}</td><td>${kn(r.input)}</td><td>${num(r.ttft_s, 2)}</td><td>${num(r.tpot_ms, 1)}</td><td>${num(r.normalized_tps, 2)}</td><td><b>${num(r.aggregate_tps, 1)}</b></td></tr>`).join("")}</tbody></table></div>`;
    return fallNote
      + ladder()
      + S("Select conditions", "選擇條件", pick(inputs().map(i => [i, "Input " + kn(i)]), "input", 'Input <small class="zhs">輸入</small>') + `<p class="kv-fine">NP ${nps().join(" / ")} are on the x axis of the charts.<small class="zhs">NP 在圖的橫軸。</small></p>`)
      + S("TTFT · TPOT · TPS", "四項指標", legend(L3) + `<div>${charts}</div>`) + F("Values by scenario", `逐情境數值（${base.length + inkTab.length} 組）`, tab);
  }

  function kv() {
    const g = view === "wt" ? "wt" : "kv", mSel = sel.model, T = GROUPS[g].filter(k => BYK[k]).map(k => Object.assign({}, BYK[k], { key: k })).filter(t => (g === "kv" || t.key === "baseline" || (t.rows || []).some(r => r.model === (MODELS.some(x => x[0] === mSel) ? mSel : "gemma26")))).map(t => [t.key, t.label[0], KVC[t.key]]), ML = MODS(), m = ML.some(x => x[0] === sel.model) ? sel.model : ML[0][0], ins = inputs();
    const line = (name, k, ref) => {
      const ds = []; nps().forEach(np => ins.forEach(i => { const a = row(k, m, np, i), b = row(ref || "baseline", m, np, i); if (a && b) ds.push([gain(a.aggregate_tps, b.aggregate_tps, true), gain(a.ttft_s, b.ttft_s, false), gain(a.tpot_ms, b.tpot_ms, false)]); }));
      return cline(ref ? "mtp_on_qat" : k, name, ds);
    };
    const charts = BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: groups(), width: width(), context: `${mname(m)} · ${kn(sel.input)} in · 1024 out`, rowHead: "NP",
      series: T.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = row(key, m, g.np, sel.input); return r && Number.isFinite(r[k]) ? r : null; }, baseline: "baseline", message: "" })));
    const cs = []; nps().forEach(np => ins.forEach(i => cs.push([np, i])));
    const cols = Object.entries(M);
    const head = `<tr><th rowspan="2">Case<small>情境</small></th>${cols.map(([, x]) => `<th class="l" colspan="${T.length}">${x.short}<small>${x.unit}</small></th>`).join("")}</tr><tr>${cols.map(() => T.map(t => `<th><i class="v2-sw" style="background:${t[2]}"></i>${esc(t[1])}</th>`).join("")).join("")}</tr>`;
    const body = cs.map(([np, i]) => `<tr><td>NP${np} · ${kn(i)} · 1024</td>${cols.map(([k, x]) => T.map(t => { const r = row(t[0], m, np, i), b = row("baseline", m, np, i); if (!r) return `<td class="wq-g">—</td>`; return `<td><b>${num(r[k], x.d)}</b>${t[0] !== "baseline" && b ? " " + dl(gain(r[k], b[k], x.higher)) : t[0] === "baseline" ? ' <span class="wq-d">baseline</span>' : ""}</td>`; }).join("")).join("")}</tr>`).join("");
    const NA = mm => { const has = k => ((BYK[k] || {}).rows || []).some(r => r.model === mm), no = []; const pend = []; if (!has("qat")) (VER === "new" && WTM.includes(mm) ? pend : no).push(VER === "new" && WTM.includes(mm) ? "QAT" : "QAT (no QAT weights published for this model)"); if (VER === "new" && WTM.includes(mm)) ["mtp_q4km", "mtp"].filter(k => !has(k)).forEach(k => pend.push(((BYK[k] || {}).label || [k === "mtp" ? "QAT + MTP" : "MTP (Q4_K_M)"])[0])); if (mm === "nemotron" && !has("mtp_q4km")) pend.push("MTP");  const pn = pend.length ? `<p class="kv-fine">Not run yet: ${pend.join(", ")}.<small class="zhs">未測完：${pend.join("、")}（進行中）。</small></p>` : ""; const fl = (D.failed || []).filter(f => f.model === mm && f.key === "dflash").map(f => `<p class="kv-fine">${esc(f.key === "dflash" ? "DFlash" : f.key)}: tried, did not run (${esc(f.error)})<small class="zhs">已嘗試，無法執行：這個 llama.cpp 版本載入不了 Laguna 的 DFlash 草稿模型。</small></p>`).join(""); return pn + fl + (no.length ? `<p class="kv-fine">Not available: ${esc(no.join("; "))}.<small class="zhs">沒有可測的版本：${no.length > 1 ? "QAT 與 MTP／DFlash" : "此模型沒有公開的 QAT 權重"}。</small></p>` : ""); };
    const concl = g === "wt" ? `<p class="kv-big">Weights and speculative decoding against Q4_K_M (${esc(mname(m))})<small>權重與推測解碼對照 Q4_K_M 基準（${esc(mname(m))}）</small></p><ul class="kv-list">${cg([line("QAT (Q4_0)", "qat"), line("MTP (Q4_K_M)", "mtp_q4km"), line("QAT + MTP", "mtp"), line("DFlash (Laguna)", "dflash")])}</ul>${(h => { const t = Number((h.match(/data-t="([^"]+)"/) || [])[1]); return Number.isFinite(t) ? `<p class="kv-fine" style="border-left:4px solid #d8c779;padding-left:10px;font-size:18px">MTP on top of QAT: <b>${dl(t)}</b> vs QAT alone.<small class="zhs">MTP 疊在 QAT 上：比單用 QAT ${t >= 0 ? "快 +" : "慢 −"}${Math.abs(t).toFixed(1)}%。</small></p>` : ""; })(line("MTP on QAT", "mtp", "qat"))}${NA(m)}
      <p class="kv-fine" title="Gemma: Q4_K_M baseline, QAT, MTP, QAT + MTP. Nemotron: baseline and MTP. Laguna: baseline only (its DFlash draft would not load). MTP draft: community GGUF, draft length 3, temperature 0.">Average TPS change against the baseline; + is better.<small class="zhs">相對基準的平均 TPS 變化，+ 表示較好。</small></p>`
      : `<p class="kv-big">KV q8_0 and KV q4_0 against KV f16 (${esc(mname(m))})<small>KV q8_0、KV q4_0 對照 KV f16（${esc(mname(m))}）</small></p><ul class="kv-list">${cg([line("KV q8_0", "kv_q8"), line("KV q4_0", "kv_q4")])}</ul>
      <p class="kv-fine">Average TPS change against the baseline; KV quantization saves memory, not speed.<small class="zhs">相對基準的平均 TPS 變化；KV 量化省的是顯存，不是速度。</small></p>`;
    return S("Conclusion", "結論", concl)
      + S("Select conditions", "選擇條件", pick(ML.map(x => [x[0], x[1]]), "model", 'Model <small class="zhs">模型</small>') + pick(ins.map(i => [i, "Input " + kn(i)]), "input", 'Input <small class="zhs">輸入</small>'))
      + S("TTFT · TPOT · TPS", "四項指標", legend(T) + `<div>${charts}</div>`)
      + F("Values by scenario", `逐情境數值（${cs.length} 組）`, `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead>${head}</thead><tbody>${body}</tbody></table></div>`);
  }

  /* David 2026-12-06 「草稿跟草稿比較 用同樣基準」: EAGLE-4 has no Gemma 4 draft, so drafts are compared on Qwen3.8 27B with one identical grid. Never mixed with the Gemma / llama.cpp numbers. */
  let E4G = null;
  const E4T = [["none", "No draft", "#4fd1b0"], ["mtp", "MTP", "#e0a283"], ["eagle4", "EAGLE-4", "#8f9bff"]];
  function draftSame() {
    const rows = (E4G && E4G.rows) || [], at = (k, np) => rows.find(r => r.key === k && r.np === np && r.input === sel.input) || null;
    const T = E4T.filter(t => rows.some(r => r.key === t[0]));
    const body = E4G && E4G.status === "done" && T.length > 1
      ? `<p class="kv-big">${esc(E4G.headline_en)}<small>${esc(E4G.headline_zh)}</small></p>${legend(T)}<div>${BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: [1, 5].map(np => ({ label: "NP" + np, sub: "", np })), width: width(), context: `Qwen3.8 27B · ${kn(sel.input)} in · 1024 out`, rowHead: "NP",
        series: T.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = at(key, g.np); return r && Number.isFinite(r[k]) ? r : null; }, baseline: "none", message: "", perCase: true })))}</div>`
      : `<p class="kv-big">EAGLE-4 tested: 1 user 3.1× faster · 32 users 43% slower<small>EAGLE-4 已測（對無草稿）：單人快 3.1 倍・32 人慢 43%</small></p><p class="kv-fine">Not in the Gemma chart: EAGLE-4 has no Gemma 4 version. MTP on the same grid is being measured.<small class="zhs">不在 Gemma 那張圖：EAGLE-4 沒有 Gemma 4 版。同條件加測 MTP 中。</small></p>`;
    return S("Same model: draft vs draft", "同模型比草稿 · Qwen3.8 27B · SGLang", body + `<p class="kv-fine"><a href="benchmark-result.html#eagle4">EAGLE-4 details<small class="zhs">EAGLE-4 完整結果</small></a></p>${E4G && E4G.attribution_short ? `<p class="kv-fine" style="opacity:.7">${esc(E4G.attribution_short)}</p>` : ""}`);
  }

  /* Other methods (short protocol, GPU 7): NP 1 / 5 x input 4K / 16K x output 1024 x 3 repeats, Gemma 26B / 31B. Baseline = the GPU 7 baseline run (same conditions, same card). */
  /* Other inference engines on the same card, each against llama.cpp run beside it (data/AISO_PRO6000_engines.json). Not comparable with A Standard. */
  function engines(pickG) {
    if (!EN) return S("Select conditions", "選擇條件", pickG) + `<p class="kv-fine">Data loading.<small class="zhs">資料載入中</small></p>`;
    const E = EN.engines.find(x => x.id === sel.eng) || EN.engines[0]; sel.eng = E.id;
    const bi = (a, b) => `${esc(a)} <small class="zhs">${esc(b)}</small>`;
    const kvt = rows => `<div class="table-wrap"><table class="v2-table en-tab"><tbody>${rows.map(r => `<tr><td>${bi(r[0], r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></div>`;
    const tech = `<h3>${bi("Engines", "兩邊設定")}</h3><div class="table-wrap"><table class="v2-table en-tab"><thead><tr><th>${bi("Item", "項目")}</th><th>${esc(E.a)}</th><th>${esc(E.b)}</th></tr></thead><tbody>${E.tech.map(r => `<tr><td>${bi(r.en, r.zh)}</td><td>${esc(r.a)}</td><td>${esc(r.b)}</td></tr>`).join("")}<tr><td>${bi("Prompts", "提示")}</td><td colspan="2">${bi(E.prompt[0], E.prompt[1])}</td></tr></tbody></table></div>`
      + `<h3>${bi("Start commands", "啟動指令")}</h3>${E.cmd.map(c => `<p class="kv-fine">${esc(c[0])}</p><code class="en-cmd">${esc(c[1])}</code>`).join("")}<h3>${bi("Machine", "機器")}</h3>${kvt(EN.machine)}<h3>${bi("How it was measured", "量測方法")}</h3>${kvt(EN.method)}`;
    const ps = E.cases.map(c => Math.round((c.a.tok_s / c.b.tok_s - 1) * 100));
    const concl = `<p class="kv-big">${esc(E.name)}: +${Math.min(...ps)}% to +${Math.max(...ps)}% tokens/s against llama.cpp<small>每秒輸出比 llama.cpp 多 ${Math.min(...ps)}% 到 ${Math.max(...ps)}%</small></p><p class="kv-fine">${bi(E.warn[0], E.warn[1])}</p><p class="kv-fine">${bi("Do not compare with A Standard: different model, prompts and output length.", "不能和 A Standard 直接比：模型、提示、輸出長度不同")}</p>`;
    const cell = x => `<b>${x.tok_s.toFixed(1)}</b><br><small>${x.min.toFixed(1)}–${x.max.toFixed(1)}</small>`;
    const tab = `<div class="table-wrap"><table class="v2-table en-tab"><thead><tr><th>${bi("Case", "情境")}</th><th>${esc(E.a)}<br>tokens/s</th><th>llama.cpp<br>tokens/s</th><th>${bi("Change", "差異")}</th><th>${bi("First token", "首字")}</th><th>${bi("After first, per user", "首字之後")}</th><th>${bi("GPU memory", "顯存")}</th></tr></thead><tbody>${E.cases.map((c, i) => `<tr><td>${bi(c.en, c.zh)}</td><td>${cell(c.a)}</td><td>${cell(c.b)}</td><td>${dl(gain(c.a.tok_s, c.b.tok_s, true))}</td><td>${c.a.ttft_s.toFixed(2)} / ${c.b.ttft_s.toFixed(2)} s</td><td>${c.a.decode_per_user.toFixed(0)} / ${c.b.decode_per_user.toFixed(0)}</td><td>${(c.a.gpu_mib / 1024).toFixed(1)} / ${(c.b.gpu_mib / 1024).toFixed(1)} GiB</td></tr>`).join("")}</tbody></table></div>
      <p class="kv-fine">${bi("Small numbers: lowest–highest of 3 runs. Pairs: " + E.name + " / llama.cpp.", "小字：3 次最低–最高；成對數字為 " + E.name + "／llama.cpp")}</p><p class="kv-fine"><a href="${esc(E.report)}" style="color:var(--gold,#d8c779);font-weight:700">${bi("Research summary", "研究摘要")} →</a> &nbsp; <a href="${esc(E.data)}" style="color:var(--gold,#d8c779);font-weight:700">Download .JSON</a></p>`;
    return S("Select conditions", "選擇條件", pickG + pick(EN.engines.map(x => [x.id, x.name]), "eng", 'Engine <small class="zhs">引擎</small>'))
      + C("Parameters", "技術細節與啟動指令", tech) + S("Conclusion", "結論", concl) + S("TTFT · TPS", "實測數字", tab);
  }
  function other() {
    const OM = MODELS.filter(x => WTM.includes(x[0])), m = WTM.includes(sel.model) ? sel.model : "gemma26", OI = [4096, 16384], ONP = [1, 5];
    if (!OI.includes(sel.input)) sel.input = 4096;
    const BK = "g7_baseline", have = k => ((BYK[k] || {}).rows || []).some(r => r.model === m), lab = k => ((BYK[k] || {}).label || [k])[0];
    const OG = OTG(), want = grpKey(sel.grp), gk = OG[want] ? want : Object.keys(OG)[0], keys = OG[gk][2].filter(have), T = [BK].concat(keys).filter(k => BYK[k]).map(k => [k, lab(k), KVC[k]]);
    const line = k => { const ds = []; ONP.forEach(np => OI.forEach(i => { const a = row(k, m, np, i), b = row(BK, m, np, i); if (a && b) ds.push([gain(a.aggregate_tps, b.aggregate_tps, true), gain(a.ttft_s, b.ttft_s, false), gain(a.tpot_ms, b.tpot_ms, false)]); }));
      return cline(k, lab(k), ds); };
    const all = Object.values(OG).flatMap(g => g[2]), done = all.filter(have), todo = all.filter(k => !have(k) && !(D.failed || []).some(f => f.model === m && f.key === k));
    const concl = S("Conclusion", "結論", BYK[BK] ? `<p class="kv-big">Other optimization methods against the baseline (${esc(mname(m))})<small>其他優化方法對照基準（${esc(mname(m))}）</small></p><ul class="kv-list">${cg(done.map(line))}</ul>
      <p class="kv-fine" title="Short protocol: NP 1 and 5, input 4K and 16K, output 1024, 3 repeats, Gemma 26B and 31B, Q4_K_M weights, KV f16.">Average TPS change against the baseline; + is better.<small class="zhs">相對基準的平均 TPS 變化，+ 表示較好。</small></p>${(D.failed || []).filter(f => f.model === m && all.includes(f.key)).map(f => `<p class="kv-fine">${esc(lab(f.key))}: ${f.kind === "skipped" ? "not tested" : "tried, did not run"} (${esc(f.error)})<small class="zhs">${f.kind === "skipped" ? "未測（見說明）。" : "已嘗試，無法執行。"}</small></p>`).join("")}${todo.length ? `<p class="kv-fine" title="${esc(todo.map(lab).join(", "))}">${todo.length} more to run.<small class="zhs">還有 ${todo.length} 個待測。</small></p>` : ""}` : `<p class="kv-big">Running now<small>測試進行中，完成後出現數據</small></p>`);
    const descs = `<ul class="kv-list">${[BK].concat(OG[gk][2]).filter(k => DESC[k] || k === BK).map(k => `<li><span class="kv-pill" style="border-color:${KVC[k]};color:${KVC[k]}">${esc(k === BK ? "Baseline (Q4_K_M)" : lab(k))}</span><span class="kv-d">${esc((DESC[k === BK ? "baseline" : k] || {}).en || "")}<small class="zhs">${esc((DESC[k === BK ? "baseline" : k] || {}).zh || "")}</small></span></li>`).join("")}${gk === "draft" ? `<li><span class="kv-pill" style="border-color:#8f9bff;color:#8f9bff">EAGLE-4</span><span class="kv-d">Newer draft, Qwen3.8 only: compared below.<small class="zhs">新草稿，只有 Qwen3.8 版：在下面比。</small></span></li>` : ""}</ul>`;
    const pickG = `<div class="cmp-pick"><span>Method <small class="zhs">方法</small></span><div class="st-tabs cmp-tabs">${Object.entries(OG).map(([k, v]) => `<button type="button" class="has${k === gk ? " on" : ""}" data-qsel="grp" data-v="${k}">${esc(v[0])}<small class="zhs">${esc(v[1])}</small></button>`).join("")}${VER === "new" ? `<button type="button" class="has${sel.grp === "engines" ? " on" : ""}" data-qsel="grp" data-v="engines">Other engines<small class="zhs">其他推論引擎</small></button>` : ""}</div></div>`;
    if (VER === "new" && sel.grp === "engines") return engines(pickG.replace(/class="has on" data-qsel="grp" data-v="(?!engines)/g, 'class="has" data-qsel="grp" data-v="'));
    const charts = T.length > 1 ? BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: ONP.map(np => ({ label: "NP" + np, sub: "", np })), width: width(), context: `${mname(m)} · ${kn(sel.input)} in · 1024 out`, rowHead: "NP",
      series: T.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = row(key, m, g.np, sel.input); return r && Number.isFinite(r[k]) ? r : null; }, baseline: BK, message: "", perCase: true }))) : `<p class="kv-fine">No data for this method yet.<small class="zhs">這個方法還沒有數據。</small></p>`;
    const cols = Object.entries(M), cs = []; ONP.forEach(np => OI.forEach(i => cs.push([np, i])));
    const head = `<tr><th rowspan="2">Case<small>情境</small></th>${cols.map(([, x]) => `<th class="l" colspan="${T.length}">${x.short}<small>${x.unit}</small></th>`).join("")}</tr><tr>${cols.map(() => T.map(t => `<th><i class="v2-sw" style="background:${t[2]}"></i>${esc(t[1])}</th>`).join("")).join("")}</tr>`;
    const body = cs.map(([np, i]) => `<tr><td>NP${np} · ${kn(i)} · 1024</td>${cols.map(([k, x]) => T.map(t => { const r = row(t[0], m, np, i), b = row(BK, m, np, i); if (!r) return `<td class="wq-g">—</td>`; return `<td><b>${num(r[k], x.d)}</b>${t[0] !== BK && b ? " " + dl(gain(r[k], b[k], x.higher)) : t[0] === BK ? ' <span class="wq-d">baseline</span>' : ""}</td>`; }).join("")).join("")}</tr>`).join("");
    const prm = `<dl class="st-params"><div><dt>Machine <small class="zhs">機器</small></dt><dd>RTX PRO 6000 Blackwell · 96 GB</dd></div><div><dt>Framework <small class="zhs">框架</small></dt><dd>llama.cpp CUDA<small>Version b11561 版本號（llama.cpp 官方 release）</small></dd></div><div><dt>Models <small class="zhs">模型</small></dt><dd>Gemma 4 26B / 31B</dd></div>
      <div><dt>Weights <small class="zhs">權重</small></dt><dd>Q4_K_M (QAT Q4_0, Q4_0, Q8_0 only where named)</dd></div><div><dt>KV cache type <small class="zhs">KV 型別</small></dt><dd>f16</dd></div><div><dt>NP <small class="zhs">並發</small></dt><dd>1 / 5</dd></div><div><dt>Input <small class="zhs">輸入</small></dt><dd>4K / 16K</dd></div>
      <div><dt>Output <small class="zhs">輸出</small></dt><dd>1024 tokens</dd></div><div><dt>Repeat <small class="zhs">重複</small></dt><dd>3 runs, mean</dd></div><div><dt>Batch / ubatch</dt><dd>1024 / 512</dd></div><div><dt>Context <small class="zhs">上下文</small></dt><dd>18432 / slot</dd></div></dl>`;
    return S("Select conditions", "選擇條件", pickG + pick(OM.map(x => [x[0], x[1]]), "model", 'Model <small class="zhs">模型</small>') + pick(OI.map(i => [i, "Input " + kn(i)]), "input", 'Input <small class="zhs">輸入</small>')) + C("Parameters", "測試參數", prm) + C("What each method does", "方法說明", descs) + concl
      + (gk === "draft" ? draftSame() : "")
      + (T.length > 1 ? S("TTFT · TPOT · TPS", "四項指標", legend(T) + `<div>${charts}</div>`) + F("Values by scenario", `逐情境數值（${cs.length} 組）`, `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead>${head}</thead><tbody>${body}</tbody></table></div>`) : S("TTFT · TPOT · TPS", "四項指標", charts));
  }

  /* Summary table (David 2026-11-30: 「好壞的 table 也要」): every method against its own baseline on the SAME 24 conditions (Gemma 26B / 31B, NP 1 and 5, input 4K and 16K), best first. + is better. Verdict: Good >= +10% TPS, Bad <= -5%, otherwise Flat. */
  /* Old vs new input (David 2026-11-30: 「我要看差異，舊方法我猜一定有問題」): the same method, the same 24 conditions, once with the old repeated input and once with the new
     chat requests, each against its own baseline. Baseline row = absolute tok/s of the two baselines (GPU 7), to show the machine itself did not change. */
  function oldNew(SUM, MS, NPS, INS, dc) {
    const T = {}; D.kv_types.forEach(t => { T[t.key] = t; });
    const r0 = (k, m, np, i) => ((T[k] || {}).rows || []).find(r => r.model === m && r.np === np && r.input === i);
    const avg = (k, bk) => { const v = []; MS.forEach(m => NPS.forEach(np => INS.forEach(i => { const a = r0(k, m, np, i), b = r0(bk, m, np, i); if (a && b) v.push(gain(a.aggregate_tps, b.aggregate_tps, true)); }))); return v.length ? mean(v) : null; };
    const abs = k => { const v = []; MS.forEach(m => NPS.forEach(np => INS.forEach(i => { const a = r0(k, m, np, i); if (a) v.push(a.aggregate_tps); }))); return v.length === 8 ? mean(v) : null; };
    const lab = k => ((T[k] || T["c_" + k] || {}).label || [COMBO_LAB[k] || k])[0];
    const b0 = abs("g7_baseline"), b1 = abs("c_baseline");
    const pp = (o, n) => (Number.isFinite(o) && Number.isFinite(n) ? `<b>${n - o > 0 ? "+" : "−"}${Math.abs(n - o).toFixed(0)} pt</b>` : "");
    const lr = SNAP && (SNAP.runs || []).find(r => r.page === "pro6000" && r.engine === "llama.cpp" && r.busy), cur = lr ? (lr.job || lr.variant) : null, qq = (lr && lr.queue) || [];
    const rows = SUM.map(([k, bk]) => ({ k, o: avg(k, bk), n: avg("c_" + k, "c_baseline") })).filter(x => Number.isFinite(x.o) || (COMBO_LAB[x.k] && qq.includes(x.k)) || T["c_" + x.k] || x.k === cur || qq.includes(x.k));   // keep a method that is running / queued / has new data even if its old run is missing      // a combination has no old-input run: it is new-input only
    /* David 2026-11-30: group by the NEW-input gain - Excellent / Better / No impact / Worsen on top, still-to-test at the bottom. */
    const G = [["ex", "Excellent", "效果好", "+20% or more", "+20% 以上", "#19e07a", x => x.n >= 20], ["bt", "Better", "微優", "+5 to +20%", "+5 到 +20%", "#a5e6c1", x => x.n >= 5 && x.n < 20],
      ["no", "No impact", "無差別", "−3 to +3%", "−3 到 +3%", "#98a0ad", x => x.n > -5 && x.n < 5], ["wo", "Worsen", "變差", "−5% or worse", "−5% 以下", "#ee7d6c", x => x.n <= -5]];
    const fin = x => Number.isFinite(x.n) && !!T["c_" + x.k] && !T["c_" + x.k].running;   // a method still running already has a partial n: keep it in "to be tested"
    const done = rows.filter(fin), todo = rows.filter(x => !fin(x));
    const qi = k => { const i = qq.indexOf(k); return k === cur ? -1 : i < 0 ? 999 : i; };
    todo.sort((a, b) => qi(a.k) - qi(b.k));
    /* David 2026-11-30: Old input is no longer the point. Only the New input column is shown; the old number, the pt change and why it was high (repeated text the guess-ahead methods could copy; KV cache was NOT reused) appear on hover. */
    const tip = (main, o, x) => !o || o === "—" ? main : `<span class="on-tip" tabindex="0">${main}<i>Old<small class="zhs">舊</small> ${o}${x ? ` · ${x}` : ""}</i></span>`;
    /* David 2026-11-30: a long table hid which method sits in which class. Now one coloured column per class, method name and value side by side. */
    const val = x => tip(fin(x) ? dc(x.n) : x.k === cur ? '<span class="wq-d" style="color:#d4bb6a;font-weight:700">▶ Testing now<small class="zhs">正在測</small></span>' : '<span class="wq-g">queued<small class="zhs">待測</small></span>', dc(x.o) || "—", fin(x) ? pp(x.o, x.n) : "");
    const card = (en, zh, ren, rzh, c, list) => `<div class="on-card" tabindex="0" style="border-top:4px solid ${c}"><p class="on-h"><b style="color:${c}">${en}<small class="zhs">${zh}</small></b><span>${ren}<small class="zhs">${rzh}</small> · ${list.length}</span></p>${list.length ? `<ul>${list.map(x => `<li data-jump="${x.k}" title="Open in Standard input · 到標準輸入查看" style="cursor:pointer${!fin(x) && (x.k === cur) ? ";background:rgba(212,187,106,.16);border-left:4px solid #d4bb6a;padding-left:8px;margin-left:-12px" : ""}"><span style="text-decoration:underline;text-decoration-color:rgba(255,255,255,.25);text-underline-offset:4px">${esc(lab(x.k))}${(T["c_" + x.k] || {}).partial ? ` <small style="color:#d4bb6a;font-size:16px" title="Stopped at the 30-minute limit; the finished conditions are shown. 超過 30 分鐘停止，顯示已跑完的條件。">${T["c_" + x.k].partial.have} / ${T["c_" + x.k].partial.of} · 30 min</small>` : ""}</span>${val(x)}</li>`).join("")}</ul>${list.length > 5 ? `<p class="on-more">+${list.length - 5} More<small class="zhs">更多</small></p>` : ""}` : '<p class="on-none">—</p>'}</div>`;
    /* David 2026-11-30: 「不同刻意的排列組合，放一塊在下面」「區隔」: single methods on top; the deliberate combinations (weights x speculative decoding x batch, QAT + MTP included) in their own block below, same classes. */
    const isCombo = x => !!COMBO_LAB[x.k] || x.k === "mtp";
    /* David 2026-11-30: the combinations have their own, higher classes (they are all built on the best base): Excellent +70% or more, Great +50 to +70%, Good +20 to +50%; anything lower goes to "Under +20%". */
    const GC = [["ex", "Excellent", "效果極佳", "+70% or more", "+70% 以上", "#19e07a", x => x.n >= 70], ["gr", "Great", "很好", "+50 to +70%", "+50 到 +70%", "#4fe08d", x => x.n >= 50 && x.n < 70],
      ["gd", "Good", "好", "+20 to +50%", "+20 到 +50%", "#8fdcaa", x => x.n >= 20 && x.n < 50], ["lo", "Under +20%", "未達 +20%", "less than +20%", "低於 +20%", "#98a0ad", x => x.n < 20]];
    const gridOf = (isIn, GR) => GR.map(([, en, zh, ren, rzh, c, f]) => card(en, zh, ren, rzh, c, done.filter(x => isIn(x) && f(x)).sort((a, b) => b.n - a.n))).join("") + card("To be tested", "待測", "not measured yet", "還沒測", "#6b7280", todo.filter(isIn));
    const cards = gridOf(x => !isCombo(x), G);
    const comboCards = gridOf(isCombo, GC);
    /* David 2026-11-30: a combination that cannot start is shown too (own red class); the reason is in a hover. Tried on PRO6000, Gemma 26B, 1 case each way. */
    const FAILS = [["QAT + MTP + DFlash", "MTP and DFlash cannot run together", "MTP 和 DFlash 無法同時啟用",
      ["Only one draft-model file fits; MTP and DFlash each need their own.", "• MTP file → DFlash model has no target_layer_ids", "• DFlash file → failed to create MTP context"],
      ["只能放一個草稿模型檔，MTP 和 DFlash 各要自己的檔。"]]];
    /* David 2026-11-30: make it visible that same-type options are one-of-a-kind: a combination takes ONE option per row (e.g. MTP or DFlash, both are draft models). */
    const SLOTS = [["Weights", "權重", ["Q4_K_M", "Q4_0", "QAT"]], ["Draft model", "草稿模型", ["MTP", "DFlash", "EAGLE3"]], ["Batch", "批次", ["1024", "2048", "4096", "8192"]], ["KV cache", "KV 快取", ["f16", "q8_0", "q4_0"]]];
    const slotsBox = `<div class="on-slots"><p class="on-sh">Pick one per row<small class="zhs">同一行只能選一個</small></p>${SLOTS.map(r => `<div class="on-sr"><b>${r[0]}<small class="zhs">${r[1]}</small></b><span>${r[2].map(x => `<em>${esc(x)}</em>`).join('<u>or</u>')}</span></div>`).join("")}<p class="on-sn">N-gram needs no draft model, so it can be added to MTP<small class="zhs">N-gram 不需要草稿模型，可以加在 MTP 上</small></p></div>`;
    const failCard = `<div class="on-card" style="border-top:4px solid #ee7d6c"><p class="on-h"><b style="color:#ee7d6c">Failed to start<small class="zhs">啟用失敗</small></b><span>${FAILS.length} combination<small class="zhs">${FAILS.length} 個組合</small></span></p><ul>${FAILS.map(f => `<li><span class="on-tip on-why" tabindex="0"><span style="text-decoration:underline;text-decoration-color:rgba(255,255,255,.25);text-underline-offset:4px">${esc(f[0])}</span><i>${f[3].map(x => esc(x)).join("<br>")}<br><br>${f[4].map(x => esc(x)).join("<br>")}</i></span><span class="wq-g" style="color:#ee7d6c">failed<small class="zhs">失敗</small></span></li>`).join("")}</ul></div>`;
    const base = `<p class="on-base"><b>Baseline (Q4_K_M)</b><small class="zhs">基準</small> ${tip(Number.isFinite(b1) ? `<b>${num(b1, 1)}</b> tok/s` : '<span class="wq-g">running<small class="zhs">測試中</small></span>', Number.isFinite(b0) ? `<b>${num(b0, 1)}</b> tok/s` : "—", Number.isFinite(b0) && Number.isFinite(b1) ? dc(gain(b1, b0, true)) : "")}<span class="on-note">every value below is % vs this baseline<small class="zhs">下面每個數字都是相對它的 %</small></span></p>`;
    const CSS = `<style>.on-tip{position:relative;display:inline-flex;align-items:center;cursor:default}.on-tip>i{position:absolute;box-shadow:0 6px 18px rgba(0,0,0,.6);left:100%;top:50%;margin-left:10px;white-space:nowrap;font-style:normal;font-size:16px;padding:3px 10px;border-left:2px solid rgba(224,160,64,.7);background:#15130f;color:#c9c2ad;opacity:0;pointer-events:none;transform:translate(-8px,-50%);transition:opacity .18s,transform .18s;z-index:5}.on-tip:hover>i,.on-tip:focus>i{opacity:1;transform:translate(0,-50%)}.on-tip>i small{margin:0 4px}.on-card li{position:relative}.on-tip.on-why{position:static}.on-tip.on-why>i{white-space:normal;width:auto;left:0;right:0;top:100%;margin:6px 0 0;padding:10px 14px;line-height:1.5;transform:translate(0,-6px)}.on-card li .wq-g{white-space:nowrap;margin-left:12px}.on-tip.on-why:hover>i,.on-tip.on-why:focus>i{transform:translate(0,0)}.on-slots{margin:12px 0 4px;padding:12px 16px;border:1px solid rgba(255,255,255,.12);background:#14161a}.on-sh{margin:0 0 8px;font-size:18px;color:#d4bb6a;font-weight:700}.on-sr{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;padding:5px 0;border-top:1px solid rgba(255,255,255,.06);font-size:16px}.on-sr b{min-width:190px;color:#f3efe5}.on-sr em{font-style:normal;color:#c9c2ad;padding:1px 10px;border:1px solid rgba(255,255,255,.18)}.on-sr u{text-decoration:none;color:#6b7280;margin:0 8px}.on-sn{margin:8px 0 0;font-size:16px;color:#98a0ad}.on-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:12px}.on-card{position:relative;border:1px solid rgba(255,255,255,.12);background:#16181d;padding:12px 14px}.on-card:hover,.on-card:focus-within{z-index:30}.on-h{margin:0 0 8px;display:flex;flex-direction:column;gap:2px}.on-h b{font-size:20px}.on-h span{font-size:16px;color:#98a0ad}.on-card ul{list-style:none;margin:0;padding:0}.on-card li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);font-size:16px}.on-none{margin:0;color:#6b7280}.on-base{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:18px;margin:8px 0}.on-note{color:#98a0ad;font-size:16px}.on-sec{margin:22px 0 4px;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;font-size:24px;color:#f3efe5}.on-sec small{font-size:18px;color:#c9c2ad;margin-left:8px}.on-sec span{font-size:16px;color:#98a0ad}.on-sec2{margin-top:44px;padding-top:22px;border-top:2px solid rgba(212,187,106,.4)}</style>`;
    return S("Standard input results", "標準輸入結果", `${CSS}<p class="kv-fine" title="Old input was one sentence repeated, with identical parallel requests, so guess-ahead methods could copy it and the old gain was overstated. The KV cache was not reused in either test. 舊輸入是同一句話重複、並發請求也一模一樣，猜字方法可以照抄，所以舊增益被高估。兩次測試都沒有重用 KV cache。">Each method against its own baseline; hover a value to see the old input.<small class="zhs">各自對照自己的基準；滑到數字上看舊輸入。</small></p>
      ${base}<p class="on-sec"><b>Single methods<small class="zhs">單一方法</small></b></p><div class="on-grid">${cards}</div>
      <p class="on-sec on-sec2"><b>Combinations<small class="zhs">排列組合</small></b><span>weights × speculative decoding × batch<small class="zhs">權重 × 推測解碼 × 批次</small></span></p>${slotsBox}<div class="on-grid">${comboCards}${failCard}</div>`);
  }

  /* Full grid of the best combinations (David 2026-12-01: 「先跑完整矩陣」): NP 1/2/4/5 x input 4K/8K/16K for both Gemma models,
     each cell against the full-grid baseline with the same chat requests. Shown once it is queued, running or has data. */
  const FULL = [["mtp_b4096_pmin3_full", "QAT + MTP + Batch 4096 · confidence 0.3"], ["mtp_b4096_full", "QAT + MTP + Batch 4096"]];
  function fullGrid(dc) {
    const sr = SNAP && (SNAP.runs || []).find(x => x.page === "pro6000" && x.engine === "llama.cpp" && x.busy), cj = sr ? (sr.job || sr.variant) : null, qq = (sr && sr.queue) || [];
    const FN = [1, 2, 4, 5], FI = [4096, 8192, 16384], FM = ["gemma26", "gemma31"];
    const blocks = FULL.map(([k, name]) => {
      const t = BYK[k], has = t && (t.rows || []).length;
      const st = k === cj ? '<span class="wq-d" style="color:#d4bb6a;font-weight:700">▶ Testing now<small class="zhs">正在測</small></span>' : qq.includes(k) ? '<span class="wq-g">queued<small class="zhs">待測</small></span>' : "";
      if (!has) return st ? `<p class="kv-big" style="font-size:20px">${esc(name)} ${st}</p>` : "";
      const gs = [];
      const body = FM.map(m => FN.map((np, j) => `<tr>${j ? "" : `<td rowspan="${FN.length}"><b>${esc(mname(m))}</b></td>`}<td>NP ${np}</td>${FI.map(i => {
        const a = row(k, m, np, i), b = row("baseline_full", m, np, i), g = a && b ? gain(a.aggregate_tps, b.aggregate_tps, true) : null;
        if (Number.isFinite(g)) gs.push(g);
        return a ? `<td><b>${num(a.aggregate_tps, 0)}</b> ${dc(g)}</td>` : `<td class="wq-g">—</td>`; }).join("")}</tr>`).join("")).join("");
      const avg = mean(gs);
      return `<p class="kv-big" style="font-size:20px">${esc(name)} ${Number.isFinite(avg) ? dc(avg) : ""} ${st}<small>${gs.length} / 24 cases · TPS tok/s vs baseline 對照基準</small></p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Model<small>模型</small></th><th>NP</th>${FI.map(i => `<th>Input ${kn(i)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
    }).join("");
    return blocks ? S("Full grid", "完整矩陣", `<p class="kv-fine">NP 1 / 2 / 4 / 5 × input 4K / 8K / 16K, each cell against the full baseline with the same requests.<small class="zhs">每一格都對照同條件的完整基準。</small></p>${blocks}`) : "";
  }

  /* Framework comparison (David 2026-12-01): the same Gemma models on vLLM, SGLang and llama.cpp, all BF16 (no Q4 safetensors exist for Gemma 4),
     identical token ids on every framework, NP 1/5 x 4K/16K x 1024 out x 3. A run over 30 minutes is skipped. */
  const FWK = [["fw_vllm_bf16", "vLLM"], ["fw_sglang_bf16", "SGLang"], ["fw_llamacpp_bf16", "llama.cpp"]];
  function fwCompare() {
    const sr = SNAP && (SNAP.runs || []).find(x => x.page === "pro6000" && x.engine === "llama.cpp" && x.busy), cj = sr ? (sr.job || sr.variant) : null, qq = (sr && sr.queue) || [];
    if (!FWK.some(([k]) => ((BYK[k] || {}).rows || []).length || k === cj || qq.includes(k))) return "";
    const CS = [[1, 4096], [1, 16384], [5, 4096], [5, 16384]];
    const st = k => k === cj ? ' <span class="wq-d" style="color:#d4bb6a;font-weight:700">▶ Testing now<small class="zhs">正在測</small></span>' : qq.includes(k) ? ' <span class="wq-g">queued<small class="zhs">待測</small></span>' : "";
    const blocks = ["gemma26", "gemma31"].map(m => {
      const vals = FWK.map(([k]) => CS.map(([np, i]) => (row(k, m, np, i) || {}).aggregate_tps));
      const avgs = vals.map(v => (v.every(Number.isFinite) ? mean(v) : null));
      const ok = avgs.filter(Number.isFinite), best = ok.length ? Math.max(...ok) : null;
      const winner = ok.length === FWK.length ? FWK[avgs.indexOf(best)][1] : null;
      const body = CS.map(([np, i]) => `<tr><td>NP ${np} · ${kn(i)}</td>${FWK.map(([k]) => { const r = row(k, m, np, i); return r ? `<td><b>${num(r.aggregate_tps, 1)}</b> tok/s<br><small class="zhs">TTFT ${num(r.ttft_s, 2)} s · TPOT ${num(r.tpot_ms, 1)} ms</small></td>` : `<td class="wq-g">—</td>`; }).join("")}</tr>`).join("");
      const avgRow = `<tr><td><b>Average</b><small class="zhs">平均</small></td>${avgs.map(v => `<td>${Number.isFinite(v) ? `<b style="${v === best && winner ? "color:#19e07a" : ""}">${num(v, 1)}</b> tok/s` : '<span class="wq-g">—</span>'}</td>`).join("")}</tr>`;
      return `<p class="kv-big" style="font-size:20px">${esc(mname(m))}${winner ? ` · fastest: ${winner}<small>最快</small>` : ""}</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Case<small>條件</small></th>${FWK.map(([k, n]) => `<th>${n}${st(k)}</th>`).join("")}</tr></thead><tbody>${body}${avgRow}</tbody></table></div>`;
    }).join("");
    return S("Framework comparison", "框架比較", `<p class="kv-fine">Same model, BF16 on every framework, the same requests token for token; TPS = output tokens per second of all requests together. Weights: llama.cpp = unsloth BF16 GGUF; vLLM / SGLang = Gemma 4 BF16 safetensors.<small class="zhs">同一個模型，三個框架都用 BF16 原精度，請求逐 token 相同；TPS 是所有請求合計的輸出速度。權重：llama.cpp 用 unsloth BF16 GGUF，vLLM／SGLang 用 Gemma 4 BF16 safetensors。</small></p>${blocks}`);
  }

  const SUM = [["kv_q8", "baseline", "KV cache", "KV 快取"], ["kv_q4", "baseline", "KV cache", "KV 快取"], ["qat", "baseline", "Weights", "權重"], ["mtp_q4km", "baseline", "Speculative", "推測解碼"], ["mtp", "baseline", "Weights + speculative", "權重＋推測解碼"],
      ["ngram_simple", "g7_baseline", "Speculative", "推測解碼"], ["ngram_map_k", "g7_baseline", "Speculative", "推測解碼"], ["ngram_mod", "g7_baseline", "Speculative", "推測解碼"], ["ngram_cache", "g7_baseline", "Speculative", "推測解碼"],
      ["dflash_g", "g7_baseline", "Speculative", "推測解碼"], ["eagle3", "g7_baseline", "Speculative", "推測解碼"], ["fa_off", "g7_baseline", "Engine setting", "引擎設定"], ["nograph", "g7_baseline", "Engine setting", "引擎設定"], ["batch2048", "g7_baseline", "Engine setting", "引擎設定"],
      ["w_q4", "g7_baseline", "Weights", "權重"], ["w_q8", "g7_baseline", "Weights", "權重"],
      ["qat_dflash", "g7_baseline", "Combination", "組合"], ["qat_b2048", "g7_baseline", "Combination", "組合"], ["mtp_q4km_b2048", "g7_baseline", "Combination", "組合"], ["dflash_g_b2048", "g7_baseline", "Combination", "組合"], ["mtp_b2048", "g7_baseline", "Combination", "組合"], ["qat_dflash_b2048", "g7_baseline", "Combination", "組合"], ["mtp_b2048_n2", "g7_baseline", "Combination", "組合"], ["mtp_b2048_n4", "g7_baseline", "Combination", "組合"], ["mtp_b2048_n6", "g7_baseline", "Combination", "組合"], ["mtp_b4096", "g7_baseline", "Combination", "組合"], ["mtp_b8192", "g7_baseline", "Combination", "組合"], ["mtp_bb_ngram", "g7_baseline", "Combination", "組合"], ["qat_dflash_bb", "g7_baseline", "Combination", "組合"], ["q4_mtp_bb", "g7_baseline", "Combination", "組合"], ["mtp_pmin3", "g7_baseline", "Combination", "組合"], ["mtp_pmin6", "g7_baseline", "Combination", "組合"], ["mtp_dkv8", "g7_baseline", "Combination", "組合"], ["mtp_b2048_ngram", "g7_baseline", "Combination", "組合"], ["q4_mtp_b2048", "g7_baseline", "Combination", "組合"], ["mtp_b4096_pmin3", "g7_baseline", "Combination", "組合"], ["mtp_b4096_dkv8", "g7_baseline", "Combination", "組合"], ["mtp_b4096_n6", "g7_baseline", "Combination", "組合"], ["mtp_b4096_n4", "g7_baseline", "Combination", "組合"], ["mtp_b4096_n6_pmin3", "g7_baseline", "Combination", "組合"], ["mtp_b4096_pmin2", "g7_baseline", "Combination", "組合"], ["mtp_b4096_pmin4", "g7_baseline", "Combination", "組合"], ["mtp_b4096_pmin5", "g7_baseline", "Combination", "組合"], ["mtp_b4096_nograph", "g7_baseline", "Combination", "組合"], ["mtp_b4096_ngmod", "g7_baseline", "Combination", "組合"], ["mtp_b4096_ngsimple", "g7_baseline", "Combination", "組合"], ["mtp_b4096_ngmapk", "g7_baseline", "Combination", "組合"]];
  /* David 2026-12-08 「上面有好幾塊不同的測試對於 baseline 的改善，以及一個 Combine 的最佳調參」: the top of Optimize = one block per test class (best change vs baseline, all 8 cases) and one Combine block; the long Conclusion / Select conditions sit in a click-to-open details. */
  let optOpen = false;
  function topBlocks() {
    const lab = k => ((BYK[k] || {}).label || [k])[0];
    const MS2 = ["gemma26", "gemma31"], NP2 = [1, 5], IN2 = [4096, 16384], NEED = MS2.length * NP2.length * IN2.length;
    const catOf = k => /^kv_/.test(k) ? "kv" : ["qat", "w_q4", "w_q8"].includes(k) ? "wq" : ["mtp_q4km", "dflash_g", "eagle3"].includes(k) ? "draft" : /^ngram_/.test(k) ? "ng" : ["fa_off", "nograph", "batch2048"].includes(k) ? "eng" : "combo";
    const best = {}, all = {};
    SUM.forEach(([k, bk]) => {
      const t = []; MS2.forEach(m => NP2.forEach(np => IN2.forEach(i => { const a = row(k, m, np, i), b = row(bk, m, np, i); if (a && b) t.push(gain(a.aggregate_tps, b.aggregate_tps, true)); })));
      if (t.length !== NEED) return;                      // a method still running or with fewer cases is not listed
      const c = catOf(k), v = mean(t); (all[c] = all[c] || []).push({ k, v }); if (!best[c] || v > best[c].v) best[c] = { k, v };
    });
    const B = [["combo", "Combine", "組合最佳調參"], ["wq", "Weight quantization", "權重量化"], ["draft", "Draft models", "草稿模型"], ["ng", "N-gram", "N-gram 推測解碼"], ["kv", "KV cache", "KV 快取"], ["eng", "Engine settings", "引擎設定"]];
    const sg = v => `${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}%`;
    /* David 2026-12-08 「這邊要一排一排的每排是一類」: one row per test class - the class and its best change on the left, every test of the class as a chip on the right (a long list keeps five and folds the rest behind +N More). */
    const col = v => v >= 5 ? "#6fdc9a" : v < 0 ? "#e0a283" : "#d8c779";
    const chip = x => `<span class="ob-chip"><span>${esc(lab(x.k))}</span><b style="color:${col(x.v)}">${sg(x.v)}</b></span>`;
    /* David 2026-12-08 「aiDAPTIV」: aiDAPTIV is one of the optimisation classes, same one-line row as the others; its two result pages open from the chips. */
    const aiv = (v, d, h) => `<a class="ob-chip" href="${h}" target="_top" style="text-decoration:none;color:inherit"><span>${v} · ${esc(d)}</span><b style="color:#d4bb6a">→</b></a>`;
    const aivRow = `<div class="ob-r"><div class="ob-h"><p class="ob-n">aiDAPTIV<small class="zhs">無／冷／熱快取</small></p><p class="ob-v" style="color:#d4bb6a;font-size:16px;white-space:nowrap">Cold / Warm</p></div><div class="ob-l">${aiv("3.03", "Llama-3.3-70B · GPT-OSS-120B", "stress-test-pro6000.html")}${aiv("3.05", "GPT-OSS-20B · Gemma4-26B", "stress-test-pro6000-305.html")}</div></div>`;
    return `<div class="ob-rows">${B.map(([c, en, zh]) => { const bb = best[c]; if (!bb) return ""; const dn = bb.v < 0, list = all[c].slice().sort((a, z) => z.v - a.v), KEEP = 2, rest = list.slice(KEEP);
      return `<div class="ob-r${c === "combo" ? " ob-c" : ""}"><div class="ob-h"><p class="ob-n">${en}<small class="zhs">${zh}</small></p><p class="ob-v" style="color:${col(bb.v)}">${sg(bb.v)}</p>${dn ? `<p class="ob-m">沒有變快<small class="zhs">none faster</small></p>` : ""}</div><div class="ob-l">${list.slice(0, KEEP).map(chip).join("")}${rest.length ? `<details class="ob-more"><summary><span class="ob-s">+${rest.length} More<small class="zhs">更多</small></span><span class="ob-hd">Show less<small class="zhs">收起</small></span></summary><div class="ob-l2">${rest.map(chip).join("")}</div></details>` : ""}</div></div>`; }).join("")}${aivRow}</div>`;
  }

  function summary() {
    const MS = ["gemma26", "gemma31"], NPS0 = [1, 5], INS = [4096, 16384];
    /* David 2026-12-01: 「也有分開的數據嗎」: All / NP 1 / NP 5 switch for the Good/Bad groups and the All methods table. */
    const NPS = sel.snp === 1 ? [1] : sel.snp === 5 ? [5] : NPS0;
    const npPick = pick([[0, "All NP 全部"], [1, "NP 1"], [5, "NP 5"]], "snp", 'Concurrency <small class="zhs">並發數</small>');
    const rows = SUM.map(([k, bk, type, tz]) => {
      const ds = [];
      MS.forEach(m => NPS.forEach(np => INS.forEach(i => { const a = row(k, m, np, i), b = row(bk, m, np, i); if (a && b) ds.push({ tps: gain(a.aggregate_tps, b.aggregate_tps, true), ttft: gain(a.ttft_s, b.ttft_s, false) }); })));
      if (!ds.length) return null;
      const t = ds.map(x => x.tps), avg = mean(t);
      return { k, bk, type, tz, n: ds.length, avg, best: Math.max(...t), worst: Math.min(...t), ttft: mean(ds.map(x => x.ttft)), v: avg >= 5 ? "good" : avg <= -5 ? "bad" : "flat" };
    }).filter(Boolean).sort((a, b) => b.avg - a.avg);
    const lab = k => ((BYK[k] || {}).label || [k])[0], VL = { good: ["Good", "好", "up"], bad: ["Bad", "差", "dn"], flat: ["Flat", "持平", ""] };
    /* Three green and three red levels (David 2026-11-30): by % change vs baseline. Green: +10..+30 light, +30..+100 medium, >= +100 strong. Red: -5..-15 light, -15..-30 medium, <= -30 strong. Between -5 and +10 = flat (grey). */
    const LVL = v => !Number.isFinite(v) ? null : v >= 100 ? ["#19e07a", .30, "G3"] : v >= 30 ? ["#5fdc95", .20, "G2"] : v >= 10 ? ["#a5e6c1", .12, "G1"] : v <= -30 ? ["#ff4d3d", .30, "R3"] : v <= -15 ? ["#ee7d6c", .20, "R2"] : v <= -5 ? ["#dba397", .12, "R1"] : null;
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(",");
    const dc = v => { if (!Number.isFinite(v)) return ""; const L = LVL(v), t = `${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(1)}%`; return L ? `<span class="wq-d" style="color:${L[0]};background:rgba(${rgb(L[0])},${L[1]});padding:2px 8px">${t}</span>` : `<span class="wq-d">${t}</span>`; };
    /* Baseline rows first (David 2026-11-30: 「好壞總表一開始要有 baseline」, rows below are all relative to it): absolute values of the reference runs on the same 24 conditions. */
    const bsum = bk => { const v = [], t = []; MS.forEach(m => NPS.forEach(np => INS.forEach(i => { const r = row(bk, m, np, i); if (r && Number.isFinite(r.aggregate_tps)) { v.push(r.aggregate_tps); t.push(r.ttft_s); } }))); return v.length ? { n: v.length, avg: mean(v), best: Math.max(...v), worst: Math.min(...v), ttft: mean(t) } : null; };
    const bu = (v, d, u) => `<span style="color:var(--muted,#98a0ad)"><b>${num(v, d)}</b> ${u}</span>`;
    const baseRows = (VER === "new" ? [["baseline", "Original Q4_K_M, KV f16 · standard input", "原始 Q4_K_M、KV f16 · 標準輸入"]] : [["baseline", "Original Q4_K_M, KV f16 · for KV cache and weights", "原始 Q4_K_M、KV f16 · 用於 KV 快取與權重"], ["g7_baseline", "Original Q4_K_M, KV f16 · for the other methods", "原始 Q4_K_M、KV f16 · 用於其他方法"]]).map(([k, en, zh]) => { const b = bsum(k); return b ? `<tr style="background:rgba(212,187,106,.10)"><td><b>${esc(lab(k))}</b><br><small class="zhs">${esc(en)} · ${esc(zh)}</small></td><td><span class="wq-d" style="font-size:18px">Baseline<small class="zhs">基準</small></span></td><td>${bu(b.avg, 1, "tok/s")}</td><td>${bu(b.best, 1, "tok/s")}</td><td>${bu(b.worst, 1, "tok/s")}</td><td>${bu(b.ttft, 2, "s")}</td><td>${b.n}</td><td>The reference: every row below is a % change against its baseline<small class="zhs">基準：下面每列都是相對它的 % 變化</small></td></tr>` : ""; }).join("");
    /* a method still running has only part of its conditions: mark it, keep it out of the good / bad counts (David 2026-11-30, KV q8_0 showed 3 cases) */
    const sr = SNAP && (SNAP.runs || []).find(x => x.page === "pro6000" && x.engine === "llama.cpp" && x.busy), cj = sr ? (sr.job || sr.variant) : null;
    const part = r => VER === "new" && (!!(BYK[r.k] || {}).running || r.k === cj);
    const body = rows.map(r => `<tr><td><b>${esc(lab(r.k))}</b><br><small class="zhs">${esc(r.type)} · ${esc(r.tz)}</small></td><td>${part(r) ? '<span class="wq-d" style="font-size:18px;color:#d4bb6a">Running<small class="zhs">測試中</small></span>' : `<span class="wq-d" style="font-size:18px;${(LVL(r.avg) ? `color:${LVL(r.avg)[0]}` : "")}">${VL[r.v][0]}<small class="zhs">${VL[r.v][1]}</small></span>`}</td><td><b>${dc(r.avg)}</b></td><td>${dc(r.best)}</td><td>${dc(r.worst)}</td><td>${dc(r.ttft)}</td><td>${part(r) ? `${r.n} / ${(r.k === "fa_off" ? 1 : 2) * MS.length * NPS.length * INS.length / 2}<br><small class="zhs">partial 部分</small>` : r.n}</td><td>${esc((NT(r.k) || [""])[0])}<small class="zhs">${esc((NT(r.k) || ["", ""])[1])}</small></td></tr>`).join("");
    /* Conclusion lists: one block per verdict, methods grouped by type (one line per type), one chip per method with its % (David 2026-12-01: run-on "a · b · c" line was unreadable). */
    /* David 2026-12-08 「這邊平常露前三就好」: by default only the three biggest changes show; the full list, grouped by type, opens behind "+N More" */
    const cgrp = (v, en, zh, col) => { const rs = rows.filter(r => !part(r) && r.v === v); const g = {}; rs.forEach(r => (g[r.type] = g[r.type] || []).push(r)); const ks = Object.keys(g).sort((a, b) => Math.max(...g[b].map(r => Math.abs(r.avg))) - Math.max(...g[a].map(r => Math.abs(r.avg))));
      const chip = r => `<span class="cg-chip" style="border-color:${col}55"><span>${esc(lab(r.k))}</span>${dc(r.avg)}</span>`;
      const top = rs.slice().sort((a, b) => Math.abs(b.avg) - Math.abs(a.avg)).slice(0, 3), rest = rs.length - top.length;
      const full = ks.map(k => `<div class="cg-row"><span class="cg-t">${esc(k)}</span><span class="cg-c">${g[k].map(chip).join("")}</span></div>`).join("");
      return `<div class="cg"><span class="kv-pill" style="border-color:${col};color:${col}">${en} ${zh}<small> · ${rs.length}</small></span>${top.length ? `<div class="cg-row"><span class="cg-t">Top ${top.length}<small class="zhs">前 ${top.length}</small></span><span class="cg-c">${top.map(chip).join("")}</span></div>` : '<div class="cg-row"><span class="cg-t">—</span></div>'}`
        + (rest > 0 ? `<details class="cg-det"><summary style="cursor:pointer;list-style:none;margin-top:8px;font-size:16px;color:#d4bb6a"><span class="cg-s">+${rest} More<small class="zhs">更多</small></span><span class="cg-h" style="display:none">Show less<small class="zhs">收起</small></span></summary>${full}</details>` : "") + `</div>`; };
    const good = rows.filter(r => !part(r) && r.v === "good").map(r => lab(r.k)), bad = rows.filter(r => !part(r) && r.v === "bad").map(r => lab(r.k)), nPart = rows.filter(part).length;
    return S("Conclusion", "結論", `${npPick}${cgrp("good", "Good", "好", "#6fdc9a")}${cgrp("bad", "Bad", "差", "#e0a283")}
        <p class="kv-fine">Average TPS change against each method's own baseline, over ${MS.length * NPS.length * INS.length} cases (${sel.snp ? "NP " + sel.snp : "NP 1 + NP 5"} × 2 models × 2 inputs).<small class="zhs">相對各方法自己基準的平均 TPS 變化，共 ${MS.length * NPS.length * INS.length} 個條件。</small></p>`)
      + (VER === "new" ? oldNew(SUM, MS, NPS, INS, dc) : "")
      + (VER === "new" ? fullGrid(dc) : "")
      + (VER === "new" ? fwCompare() : "")
      + S(VER === "new" ? "All methods · Standard input" : "All methods · Old input", VER === "new" ? "全部方法 · 標準輸入" : "全部方法 · 舊輸入", `<p class="kv-fine" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${[["#19e07a",.30,"+100% or more","+100% 以上"],["#5fdc95",.20,"+30 to +100%","+30 到 +100%"],["#a5e6c1",.12,"+10 to +30%","+10 到 +30%"],["#dba397",.12,"−5 to −15%","−5 到 −15%"],["#ee7d6c",.20,"−15 to −30%","−15 到 −30%"],["#ff4d3d",.30,"−30% or worse","−30% 以下"]].map(x => `<span class="wq-d" style="color:${x[0]};background:rgba(${rgb(x[0])},${x[1]});padding:2px 8px">${x[2]}<small class="zhs">${x[3]}</small></span>`).join("")}</p><p class="v2-hint">← 左右滑動 →</p><div class="table-wrap wq-cap" tabindex="0"><p class="wq-more">5 of ${rows.length + (VER === "new" ? 1 : 2)} · More<small class="zhs">更多</small></p><table class="v2-table v2-sc wq-tab"><thead><tr><th>Method<small>方法</small></th><th>Verdict<small>好壞</small></th><th>TPS avg<small>平均吞吐</small></th><th>TPS best<small>最好</small></th><th>TPS worst<small>最差</small></th><th>TTFT avg<small>首字平均</small></th><th>Cases<small>條件數</small></th><th>Note<small>備註</small></th></tr></thead><tbody>${baseRows}${body}</tbody></table></div>`);
  }

  /* Token flow (David 2026-11-30: 「可視化我的 input (token) 跟 output」, step A): for one method / model / NP / input, two bars on the same scale as its baseline:
     tokens (input tokens vs 1024 output tokens) and time per request (prefill = TTFT, generate = 1024 x TPOT). Measured values only (means of 3 runs). */
  function flow() {
    const BASE = { baseline: ["kv_q8", "kv_q4", "qat", "mtp_q4km", "mtp"], g7_baseline: ["ngram_simple", "ngram_map_k", "ngram_mod", "ngram_cache", "dflash_g", "eagle3", "fa_off", "nograph", "batch2048", "w_q4", "w_q8"] };
    const keys = Object.entries(BASE).flatMap(([b, ks]) => [b].concat(ks)).filter(k => BYK[k] && (BYK[k].rows || []).length);
    const mk = keys.includes(sel.fk) ? sel.fk : "mtp_q4km", bk = Object.keys(BASE).find(b => b === mk || BASE[b].includes(mk)), lab = k => ((BYK[k] || {}).label || [k])[0];
    const rs = (BYK[mk].rows || []), ms = MODELS.filter(x => rs.some(r => r.model === x[0])), m = ms.some(x => x[0] === sel.model) ? sel.model : ms[0][0];
    const npl = [...new Set(rs.filter(r => r.model === m).map(r => r.np))].sort((a, b) => a - b), np = npl.includes(sel.fnp) ? sel.fnp : npl[0];
    const inl = [...new Set(rs.filter(r => r.model === m && r.np === np).map(r => r.input))].sort((a, b) => a - b), inp = inl.includes(sel.input) ? sel.input : inl[0];
    sel.fk = mk; sel.model = m; sel.fnp = np; sel.input = inp;
    const a = row(mk, m, np, inp), b = mk === bk ? null : row(bk, m, np, inp), out = 1024;
    const tm = r => r ? [r.ttft_s, out * r.tpot_ms / 1000] : null, ta = tm(a), tb = tm(b), tmax = Math.max(ta[0] + ta[1], tb ? tb[0] + tb[1] : 0);
    const bar = (parts, max) => `<div class="tf-bar">${parts.map(p => `<span class="tf-seg" style="width:${(100 * p[0] / max).toFixed(2)}%;background:${p[2]}" title="${esc(p[1])}"><b>${esc(p[1])}</b></span>`).join("")}</div>`;
    const IN = "#8f9bff", OUT = "#4fd1b0";
    const lane = (name, r, t) => `<div class="tf-lane"><p class="tf-name">${esc(name)}</p>${bar([[t[0], `Prefill ${num(t[0], 2)} s`, IN], [t[1], `Generate ${num(t[1], 2)} s`, OUT]], tmax)}<p class="tf-fine">TTFT ${num(r.ttft_s, 2)} s · TPOT ${num(r.tpot_ms, 2)} ms/token · total ${num(t[0] + t[1], 2)} s per request<small class="zhs">首字 ${num(r.ttft_s, 2)} 秒、每字 ${num(r.tpot_ms, 2)} 毫秒、每個請求共 ${num(t[0] + t[1], 2)} 秒</small></p></div>`;
    const d = tb ? gain(ta[0] + ta[1], tb[0] + tb[1], false) : null;
    const concl = `<p class="kv-big">${kn(inp)} in → 1024 out: ${num(ta[0] + ta[1], 1)} s per request${tb ? ` ${dl(d)}` : ""}<small>輸入 ${kn(inp)}、輸出 1024：每個請求 ${num(ta[0] + ta[1], 1)} 秒${tb ? `，對照基準 ${num(tb[0] + tb[1], 1)} 秒` : ""}</small></p>
      <p class="kv-fine">${esc(lab(mk))} · ${esc(mname(m))} · NP ${np} (${np} requests at once, each one like this). Input is read in one go (prefill); output comes one token after another (generate).<small class="zhs">${np} 個請求同時進行，每個都如下圖。輸入一次讀完（prefill），輸出一個字一個字產生（generate）。</small></p>`;
    const picks = pick(keys.map(k => [k, lab(k) + (k === "g7_baseline" && VER === "old" ? " · other methods" : "")]), "fk", 'Method <small class="zhs">方法</small>') + pick(ms.map(x => [x[0], x[1]]), "model", 'Model <small class="zhs">模型</small>')
      + pick(npl.map(n => [n, "NP" + n]), "fnp", 'NP <small class="zhs">並發</small>') + pick(inl.map(i => [i, "Input " + kn(i)]), "input", 'Input <small class="zhs">輸入</small>');
    const tok = `<div class="tf-lane"><p class="tf-name">Tokens per request <small class="zhs">每個請求的 token 數</small></p>${bar([[inp, `Input ${inp.toLocaleString("en-US")}`, IN], [out, `Output ${out}`, OUT]], inp + out)}</div>`;
    return S("Conclusion", "結論", concl) + S("Select conditions", "選擇條件", picks)
      + S("Tokens", "Token 數量", tok)
      + S("Time per request", "每個請求的時間", lane(lab(mk), a, ta) + (b ? lane(lab(bk) + " (baseline 基準)", b, tb) : "") + `<p class="wq-leg"><span><i style="background:${IN}"></i>Prefill (input) 讀輸入</span><span><i style="background:${OUT}"></i>Generate (output) 產生輸出</span></p>`);
  }

  /* Chat requests (David 2026-11-30): the guess-ahead methods again, on real requests - a Vim manual passage + "explain it in detail" in the chat template,
     a different passage per request, so the model writes a normal answer (no repeated text). Own baseline (same requests, same GPU 7). Then the standalone DFlash full test. */
  function chat() {
    const BK = "c_baseline", KS = ["ngram_simple", "ngram_map_k", "ngram_mod", "ngram_cache", "mtp_q4km", "mtp", "dflash_g", "eagle3", "qat", "kv_q8", "kv_q4", "nograph", "batch2048", "w_q4", "w_q8", "fa_off"].map(k => "c_" + k), ONP = [1, 5], OI = [4096, 16384], lab = k => ((BYK[k] || BYK[k.slice(2)] || {}).label || [k])[0];
    const m = WTM.includes(sel.model) ? sel.model : "gemma26"; if (!OI.includes(sel.input)) sel.input = 4096;
    const has = k => ((BYK[k] || {}).rows || []).some(r => r.model === m), todo = KS.filter(k => !has(k));
    const avgOf = k => mean(ONP.flatMap(np => OI.map(i => { const a = row(k, m, np, i), b = row(BK, m, np, i); return a && b ? gain(a.aggregate_tps, b.aggregate_tps, true) : null; })));
    const done = KS.filter(has).sort((a, b) => (avgOf(b) ?? -1e9) - (avgOf(a) ?? -1e9));      // best first
    if (!has(BK)) return S("Chat requests", "真實對話請求", `<p class="kv-big">Running now<small>測試進行中，完成後出現數據</small></p>`);
    const acc = (k, mm, np) => { const a = ((BYK[k] || {}).acceptance || {})[mm + "|" + np]; return Number.isFinite(a) ? `${Math.round(a * 100)}%` : "—"; };
    const line = k => { const ds = []; ONP.forEach(np => OI.forEach(i => { const a = row(k, m, np, i), b = row(BK, m, np, i); if (a && b) ds.push([gain(a.aggregate_tps, b.aggregate_tps, true)]); })); return cline(k, lab(k), ds); };
    const concl = S("Conclusion", "結論", `<p class="kv-big">Every method on real chat requests (${esc(mname(m))})<small>所有方法在真實對話請求上的表現（${esc(mname(m))}）</small></p><ul class="kv-list">${cg(done.map(line))}</ul>
      <p class="kv-fine">Real requests: a Vim manual passage + "explain it in detail", a different passage for every input length, round and request, so nothing can be copied or reused. TPS = average over NP 1 / 5 and 4K / 16K against the same requests without the method. Replaces the overstated repeated-text numbers.${todo.length ? ` Running: ${todo.length} more.` : ""}<small class="zhs">真實請求：Vim 手冊段落加「請詳細解說」，每個輸入長度、每輪、每個請求都讀不同段落，沒有東西可以複製或重用。TPS 為 NP 1／5、4K／16K 對照同樣請求不加方法的平均，取代被高估的重複文字數字。${todo.length ? `還有 ${todo.length} 個測試中。` : ""}</small></p>`);
    const T = [BK].concat(done).map(k => [k, lab(k), KVC[k.slice(2)] || "#4fd1b0"]);
    const charts = BV.blocks(Object.entries(M).map(([k, def]) => ({ k, def, groups: ONP.map(np => ({ label: "NP" + np, sub: "", np })), width: width(), context: `${mname(m)} · ${kn(sel.input)} in · 1024 out`, rowHead: "NP",
      series: T.map(t => ({ key: t[0], label: t[1], sum: t[1], color: t[2] })), get: (key, g) => { const r = row(key, m, g.np, sel.input); return r && Number.isFinite(r[k]) ? r : null; }, baseline: BK, message: "" })));
    const accTab = done.length ? `<div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Method<small>方法</small></th>${ONP.map(np => `<th>NP ${np}</th>`).join("")}</tr></thead><tbody>${done.filter(k => Object.keys((BYK[k] || {}).acceptance || {}).length).map(k => `<tr><td>${esc(lab(k))}</td>${ONP.map(np => `<td><b>${acc(k, m, np)}</b></td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
    const cs = []; ONP.forEach(np => OI.forEach(i => cs.push([np, i])));
    const body = cs.map(([np, i]) => `<tr><td>NP${np} · ${kn(i)} · 1024</td>${T.map(t => { const r = row(t[0], m, np, i), b = row(BK, m, np, i); return r ? `<td><b>${num(r.aggregate_tps, 1)}</b>${t[0] !== BK && b ? " " + dl(gain(r.aggregate_tps, b.aggregate_tps, true)) : ""}</td>` : `<td class="wq-g">—</td>`; }).join("")}</tr>`).join("");
    let full = "";
    if (has("c_dflash_full") && has("c_baseline_full")) {
      const fi = [4096, 8192, 16384], fn = [1, 2, 4, 5];
      const fb = fn.map(np => `<tr><td>NP ${np}</td>${fi.map(i => { const a = row("c_dflash_full", m, np, i), b = row("c_baseline_full", m, np, i); return a && b ? `<td><b>${num(a.aggregate_tps, 0)}</b> ${dl(gain(a.aggregate_tps, b.aggregate_tps, true))}<br><small class="zhs">base ${num(b.aggregate_tps, 0)}</small></td>` : `<td class="wq-g">—</td>`; }).join("")}<td><b>${acc("c_dflash_full", m, np)}</b></td></tr>`).join("");
      full = S("DFlash full test", "DFlash 完整測試", `<p class="kv-fine">Every NP and input against its own baseline (same chat requests), TPS in tok/s; the last column is how often its guesses were right.<small class="zhs">每個 NP 與輸入都對照同條件的基準，TPS 單位 tok/s；最後一欄是草稿猜中率。</small></p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>NP</th>${fi.map(i => `<th>Input ${kn(i)}</th>`).join("")}<th>Guessed right<small>猜中率</small></th></tr></thead><tbody>${fb}</tbody></table></div>`);
    } else if (has("c_dflash_full") || has("c_baseline_full")) full = S("DFlash full test", "DFlash 完整測試", `<p class="kv-big">Running now<small>測試進行中（基準與 DFlash 都跑完才比較）</small></p>`);
    return concl + S("Select conditions", "選擇條件", pick(MODELS.filter(x => WTM.includes(x[0])).map(x => [x[0], x[1]]), "model", 'Model <small class="zhs">模型</small>') + pick(OI.map(i => [i, "Input " + kn(i)]), "input", 'Input <small class="zhs">輸入</small>'))
      + (accTab ? S("Guessed right", "草稿猜中率", `<p class="kv-fine">How often the draft's guesses were accepted, from the server logs (repeated text gave 99% to 100%).<small class="zhs">草稿猜中的比例，取自伺服器紀錄（之前重複文字是 99% 到 100%）。</small></p>` + accTab) : "")
      + S("TTFT · TPOT · TPS", "四項指標", legend(T) + `<div>${charts}</div>`) + full
      + F("Values by scenario", `逐情境數值（${cs.length} 組）`, `<p class="v2-hint">← 左右滑動 →</p><div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Case<small>情境</small></th>${T.map(t => `<th><i class="v2-sw" style="background:${t[2]}"></i>${esc(t[1])}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`);
  }

  /* Live status strip (David 2026-11-30: 「這一面也看得到目前在測試跟排隊的狀況」): reads data/run-snapshot.json (the runner writes it live, so local is live; the GitHub copy moves when it is pushed).
     Now = the busy llama.cpp run; Queue = snapshot.queue if the runner writes one, else the planned methods that have no new-input data yet; Done = methods with new-input data. */
  const PLAN = ["baseline", "ngram_simple", "ngram_map_k", "ngram_mod", "ngram_cache", "dflash_g", "eagle3", "fa_off", "nograph", "batch2048", "kv_q8", "kv_q4", "qat", "mtp_q4km", "mtp", "w_q4", "w_q8"];
  let SNAP = null;
  /* Combinations of the methods that worked on the new input (David 2026-11-30): weights x speculative decoding x batch; labels known before the first data row exists. */
  const COMBO_LAB = { fw_vllm_bf16: "vLLM · BF16", fw_sglang_bf16: "SGLang · BF16", fw_llamacpp_bf16: "llama.cpp · BF16", qat_dflash: "QAT + DFlash", qat_b2048: "QAT + Batch 2048", mtp_q4km_b2048: "MTP + Batch 2048", dflash_g_b2048: "DFlash + Batch 2048", mtp_b2048: "QAT + MTP + Batch 2048", qat_dflash_b2048: "QAT + DFlash + Batch 2048", mtp_b2048_n2: "QAT + MTP + Batch 2048 · draft 2", mtp_b2048_n4: "QAT + MTP + Batch 2048 · draft 4", mtp_b2048_n6: "QAT + MTP + Batch 2048 · draft 6", mtp_b4096: "QAT + MTP + Batch 4096", mtp_pmin3: "QAT + MTP + Batch 2048 · confidence 0.3", mtp_pmin6: "QAT + MTP + Batch 2048 · confidence 0.6", mtp_dkv8: "QAT + MTP + Batch 2048 · draft KV q8_0", mtp_b2048_ngram: "QAT + MTP + Batch 2048 + N-gram", q4_mtp_b2048: "Q4_0 + MTP + Batch 2048", mtp_b4096_n6: "QAT + MTP + Batch 4096 · draft 6", mtp_b4096_pmin3: "QAT + MTP + Batch 4096 · confidence 0.3", mtp_b4096_pmin2: "QAT + MTP + Batch 4096 · confidence 0.2", mtp_b4096_pmin4: "QAT + MTP + Batch 4096 · confidence 0.4", mtp_b4096_pmin5: "QAT + MTP + Batch 4096 · confidence 0.5", mtp_b4096_dkv8: "QAT + MTP + Batch 4096 · draft KV q8_0", mtp_b4096_nograph: "QAT + MTP + Batch 4096 · CUDA graphs off", mtp_b4096_ngmod: "QAT + MTP + Batch 4096 + N-gram mod", mtp_b4096_ngsimple: "QAT + MTP + Batch 4096 + N-gram simple", mtp_b4096_ngmapk: "QAT + MTP + Batch 4096 + N-gram map-k", mtp_b4096_n4: "QAT + MTP + Batch 4096 · draft 4", mtp_b4096_n6_pmin3: "QAT + MTP + Batch 4096 · draft 6 · confidence 0.3", mtp_b8192: "QAT + MTP + Batch 8192", mtp_bb_ngram: "QAT + MTP + N-gram · best batch", qat_dflash_bb: "QAT + DFlash · best batch", q4_mtp_bb: "Q4_0 + MTP · best batch" };
  const nm = k => { const t = D && D.kv_types.find(x => x.key === "c_" + k || x.key === k); return ((t && t.label) || [COMBO_LAB[k] || k])[0]; };
  const nj = k => k.startsWith("ln:") ? (k === "ln:mtp_q4km" ? nm("mtp_q4km") + " · Nemotron only" : nj(k.slice(3)) + " · Laguna + Nemotron") : k === "baseline_full" ? "Baseline · full grid" : k === "dflash_g_full" ? "DFlash · full test" : k.endsWith("_full") ? nm(k.slice(0, -5)) + " · full grid" : nm(k);
  const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  function liveHTML() {
    if (!SNAP || !D) return "";
    const run = (SNAP.runs || []).find(r => r.page === "pro6000" && r.engine === "llama.cpp" && r.busy), cur = run ? (run.job || run.variant) : null;
    const doneJ = run && Array.isArray(run.done_jobs) ? run.done_jobs : D.kv_types.filter(t => t.key.startsWith("c_") && (t.rows || []).length).map(t => t.key.slice(2)).filter(k => k !== cur);
    const queue = ((run && run.queue) || SNAP.queue || PLAN.filter(k => !doneJ.includes(k))).filter(k => k !== cur && !doneJ.includes(k));
    const ST = { pass: ["done", "完成", "#6fdc9a"], loading: ["running", "測試中", "#d4bb6a"], waiting: ["waiting", "等待中", "#98a0ad"] };
    /* David 2026-11-30: the 28-chip wall was unreadable. Main view = Now (big) + Next 2 + one count line; the full queue and per-model state go into the Notes 備註 hover corner. */
    const models = run ? run.models.map(m => { const t = ST[m.state] || [m.state, "", "#98a0ad"]; return `<p>${esc(mname(m.id))} · <span style="color:${t[2]}">${t[0]} ${t[1]}</span>${m.done == null ? "" : " · " + m.done + " / " + m.total}</p>`; }).join("") : "";
    const st = run && run.started ? new Date(run.started).getTime() : NaN;
    const isShort = k => !k.startsWith("ln:") && !k.endsWith("_full");
    const nSh = queue.findIndex(k => !isShort(k)), left = nSh < 0 ? queue.length : nSh;
    const eta = Number.isFinite(st) ? hm(st + 17 * 60000 * (1 + left)) : "";
    const grp = { sh: queue.filter(isShort), fu: queue.filter(k => k.endsWith("_full") && !k.startsWith("ln:")), ln: queue.filter(k => k.startsWith("ln:")) };
    const base = k => (k.startsWith("ln:") ? k.slice(3) : k);
    const list = (en, zh, ks, suffix) => ks.length ? `<p><b>${en}</b> ${zh} (${ks.length})<br>${esc(ks.map(k => (k === "ln:mtp_q4km" ? nm("mtp_q4km") + " (Nemotron)" : suffix ? nj(base(k)) : nj(k))).join(" → "))}</p>` : "";
    const notes = `<div class="kv-notes" tabindex="0"><b>Notes<small>備註</small></b><div>${models}${list("Short", "短測試 · Gemma 26B / 31B", grp.sh)}${list("Full grid", "完整測試", grp.fu)}${list("Laguna + Nemotron", "另兩個模型", grp.ln, true)}<p>Done 已完成: ${esc(doneJ.map(nj).join(", ") || "—")} · updated ${esc(String(SNAP.updated || "").slice(-5))}</p></div></div>`;
    /* Stuck warning (David 2026-11-30: 「15 分鐘警告、20 分鐘深度警告、25 分鐘嚴重警告，基本上很可能已經卡死」): by minutes the CASE being run now has taken
       (a healthy case takes 1 to 5 minutes; a whole job is capped at 30). Colour of the bar follows the level. */
    const cs = run && run.case_now && run.case_now.started ? Math.max(0, Date.now() / 1000 - run.case_now.started) : 0, cmin = Math.floor(cs / 60);
    const WL = cmin >= 25 ? ["#ff4d3d", "Severe warning", "嚴重警告", "likely stuck", "很可能已卡死"] : cmin >= 20 ? ["#ee7d3d", "Deep warning", "深度警告", "far too slow", "慢到不正常"] : cmin >= 15 ? ["#e0b94a", "Warning", "警告", "taking too long", "測太久了"] : null;
    const warn = WL ? `<p class="kv-fine" style="color:${WL[0]};font-weight:700;margin:-4px 0 10px"><span style="border:1px solid ${WL[0]};padding:2px 10px;margin-right:10px">${WL[1]}<small class="zhs">${WL[2]}</small></span>${cmin} min on one case · ${WL[3]}<small class="zhs">一個案例已 ${cmin} 分鐘 · ${WL[4]}</small></p>` : "";
    const now = run ? `<p class="kv-big">Now: ${esc(nj(cur))} · ${run.percent}%<small>目前測試 · 開始 ${esc(String(run.started || "").slice(-5))}</small></p><div style="height:10px;background:rgba(255,255,255,.12);margin:10px 0 14px"><div style="width:${run.percent}%;height:100%;background:${WL ? WL[0] : "#d4bb6a"}"></div></div>${warn}`
      : "";      /* idle: no text, the lamp beside the heading turns red (David 2026-12-01: 「這邊不用寫，紅色綠色閃爍發亮即可」) */
    const next = queue.length ? `<p class="kv-big" style="font-size:20px">Next: ${esc(queue.slice(0, 2).map(nj).join(" → "))}<small>下一個</small></p>` : "";
    const cnt = `<p class="kv-fine">Queue ${queue.length}<small class="zhs">排隊</small> · short ${grp.sh.length} · full grid ${grp.fu.length} · Laguna + Nemotron ${grp.ln.length}${eta ? ` · short jobs done ~${eta} (est.)<small class="zhs">短測試預估完成</small>` : ""} · done ${doneJ.length}<small class="zhs">已完成</small></p>`;
    return `<section class="report-section kvx" style="position:relative"><header><h2>Test status<span class="zh">測試狀態</span>${`<span class="kv-lamp ${run ? "on" : "off"}" role="img" aria-label="${run ? "Running" : "Idle"}" title="${run ? "Running 測試中" : "Idle 目前沒有測試在跑"}"></span>`}</h2></header>${notes}${now}${next}${cnt}</section>`;
  }
  const paintLive = () => { const el = $("qLive"); if (el) el.innerHTML = liveHTML(); };
  let lastJob = null;
  const pollSnap = () => fetch("data/run-snapshot.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { if (j) SNAP = j; paintLive();
    const r = SNAP && (SNAP.runs || []).find(x => x.page === "pro6000" && x.engine === "llama.cpp" && x.busy), job = r ? (r.job || r.variant) : null;
    if (job !== lastJob) { lastJob = job; if (view === "sum") render(); } }).catch(() => {});

  /* David 2026-12-08: Benchmark Result > Optimize shows these six rows. ?embed=1 = only the rows (no header, cards, parameters), height sent to the parent page. */
  if (/[?&]embed=1/.test(location.search)) {
    document.head.insertAdjacentHTML("beforeend", "<style>.site-header,.v2-hero,.pro-sw,#qVer,#qView,#qWhat,#qParamsSec,#qLive,#qAiv,#stErr,.rp-alert,.ob-det,.ob-rows~*,#qBody>.kv-fine,footer,.update-bar{display:none!important}main.v2{padding:0!important;margin:0!important;max-width:none!important}body{background:transparent!important}.report-section.kvx,.st .report-section{border:0!important;background:transparent!important;padding:0!important;box-shadow:none!important}.st .report-section>header{margin:0 0 10px}.st .report-section>header h2{font-size:22px!important;color:#8f9bff!important}.st .report-section>header h2 .zh,.st .report-section>header h2 small{color:#98a0ad!important;font-size:16px!important}.st-ver,.st .kv-fine{margin-top:6px!important}</style>");
    const tell = () => { try { parent.postMessage({ aisoEmbedH: Math.ceil((document.querySelector(".ob-rows") || document.body).getBoundingClientRect().bottom + window.scrollY) }, "*"); } catch (e) { } };
    new MutationObserver(tell).observe(document.body, { childList: true, subtree: true, attributes: true }); window.addEventListener("load", tell); window.addEventListener("resize", tell); document.addEventListener("toggle", tell, true); setInterval(tell, 1000);
    location.hash = "#ot";
  }
  function build() {      // the tabs read keys like "baseline" / "kv_q8"; in the new version those point at the new-input runs (c_<key>)
    BYK = {};
    D.kv_types.forEach(t => { if (VER === "old" && !t.key.startsWith("c_")) BYK[t.key] = t; if (VER === "new" && t.key.startsWith("c_")) BYK[t.key.slice(2)] = t; });
    if (VER === "new" && BYK.baseline) BYK.g7_baseline = BYK.baseline;
  }
  const verNav = () => `<nav class="st-ver" aria-label="Input version" style="display:flex;justify-content:flex-end;margin:6px 0 10px"><button type="button" data-top="${VER === "old" ? "new" : "old"}" style="display:flex;align-items:baseline;gap:10px;padding:6px 14px;border:1px solid rgba(244,239,228,.28);background:transparent;color:var(--muted,#98a0ad);font-size:16px;cursor:pointer">${VER === "old" ? "← Standard input<small>回標準輸入</small>" : "Old input<small>舊輸入 · 僅供參考</small>"}</button></nav>`;
  /* English first, the Chinese replaces it on hover (PF_Research rule): a note holds ONE sentence. Only notes with exactly one trailing <small class="zhs">. */
  function wrapEn() {
    document.querySelectorAll("#qBody .kv-fine").forEach(p => {
      const z = p.querySelectorAll(":scope > small.zhs");
      if (z.length !== 1 || p.lastElementChild !== z[0] || p.querySelector(":scope > span.en")) return;
      const en = document.createElement("span"); en.className = "en";
      while (p.firstChild && p.firstChild !== z[0]) en.appendChild(p.firstChild);
      p.insertBefore(en, z[0]); p.classList.add("en-zh");
    });
  }
  /* Key parameters always at the top, on every tab (David 2026-12-01) */
  function keyParams() {
    $("qParams").innerHTML = params();
    const w = $("qWhat"); if (!w) return;
    const ms = MODS().map(m => m[1]); if (VER === "new" && INK && inkRows("inkling_m").length) ms.push(INKS[0][1]);
    w.hidden = view === "ot" || VER !== "new";
    w.innerHTML = `<b>What we test<small class="zhs">測什麼</small></b> ${esc(ms.join(" · "))} · llama.cpp · Q4_K_M · NP ${nps().join(" / ")} · Input ${inputs().map(kn).join(" / ")}<small class="zhs">每個模型在不同並發與輸入長度下，測首字延遲、每字延遲與吞吐</small>`;
  }
  function render() {
    if (top === "sum") view = "sum"; else if (view === "sum") view = "std";
    $("qVer").innerHTML = verNav();
    $("qView").hidden = top === "sum" || VER === "new";   // David 2026-12-04: in New input the A Standard / B Optimize cards at the top are the only switch (one Optimize, not two)
    if (VER === "new" && (view === "kv" || view === "wt")) { sel.grp = view; view = "ot"; }
    document.querySelectorAll('#qView button[data-view="kv"], #qView button[data-view="wt"]').forEach(b => { b.hidden = VER === "new"; });
    const ob = document.querySelector('#qView button[data-view="ot"]'); if (ob) ob.innerHTML = VER === "new" ? "Optimize<small>優化測試 · 所有有變化的方法</small>" : "Optimize · Other methods<small>優化測試 · 其他方法</small>";
    keyParams();
    $("qParamsSec").hidden = view === "ot";   // the Optimize view has its own click-to-open parameters under the choices
    $("qBody").innerHTML = view === "chat" ? chat() : view === "flow" ? flow() : view === "sum" ? summary() :view === "ot" ? (VER === "new" ? `<p class="kv-fine"><a href="optimize-report.html" style="color:var(--gold,#d8c779);font-weight:700">Research summary<small class="zhs">研究摘要</small> →</a></p>` + (INKO || QW ? pick([["gemma", "Gemma 4 26B / 31B"], ["inkling", "Inkling 2 Mini"]].concat(QW ? [["qwen", "Qwen3.6 35B / Qwen3.8 27B"]] : []), "omodel", 'Model <small class="zhs">模型</small>') : "") + (sel.omodel === "qwen" && QW ? qwenOpt() : sel.omodel === "inkling" && INKO ? inkOpt() : S("Gemma 4 26B / 31B · Optimize", "Gemma 4 26B / 31B 優化", `<p class="kv-fine">Answer quality, 100 questions (same scorer, b12887): Q4_K_M 92 → best Combine 90 (−2, about the same); 100 answers 24% faster.<small class="zhs">回答品質（100 題，同一評分、b12887）：Q4_K_M 92 → 最佳 Combine 90（差 2 題，幾乎一樣）；100 題回答快 24%。</small></p>` + topBlocks())) + `<details class="ob-det" id="optDet"${optOpen ? " open" : ""}><summary>Details<small class="zhs">明細：好壞清單與選擇條件</small><em>Click to open<small class="zhs">點開</small></em></summary>` + summary() + other() + `</details>` : other()) : view === "kv" || view === "wt" ? kv() : std();
    if (view === "std" && QW) $("qBody").insertAdjacentHTML("beforeend", qwenStd());
    wrapEn();
    document.querySelectorAll(".pro-sw a[data-pro]").forEach(a => { const on = view !== "sum" && (a.dataset.pro === "std") === (view === "std"); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.querySelectorAll("#qView button").forEach(b => { const on = b.dataset.view === view; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    if (window.HoverFold) HoverFold.init(document);
    if (location.hash === "#inkling" && view === "std") { const ik = $("inkling"); if (ik) setTimeout(() => ik.scrollIntoView({ block: "start" }), 50); }
  }
  document.addEventListener("toggle", e => { if (e.target && e.target.id === "optDet") optOpen = e.target.open; }, true);
  document.addEventListener("click", e => {
    /* David 2026-11-30: a method in the Summary class cards opens New input on the tab that holds it */
    const jp = e.target.closest("[data-jump]"); if (jp && D) { const k = jp.dataset.jump; top = "new"; VER = "new"; build();
      { const OG = OTG(), g = Object.keys(OG).find(x => OG[x][2].includes(k)); view = "ot"; if (g) sel.grp = g; }
      render(); const v = $("qVer"); if (v) v.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const pro = e.target.closest(".pro-sw a[data-pro]"); if (pro && D && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); view = pro.dataset.pro; top = VER; try { history.replaceState(null, "", "#" + view); } catch (err) { } render(); return; }
    const vb = e.target.closest("#qVer button"); if (vb && D) { top = vb.dataset.top; VER = top === "old" ? "old" : "new"; build(); render(); return; }
    const b = e.target.closest("#qView button"); if (b && D) { view = b.dataset.view; render(); return; }
    const s = e.target.closest("[data-qsel]"); if (s && D) { sel[s.dataset.qsel] = ["model", "grp", "fk", "eng", "itext", "omodel"].includes(s.dataset.qsel) ? s.dataset.v : Number(s.dataset.v); render(); }
  });
  fetch("data/AISO_PRO6000_draft_grid_qwen.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { E4G = j; if (D) render(); }).catch(() => {});
  fetch("data/benchmark-pro6000/AISO_PRO6000_inkling_optimize_20261208.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { INKO = j; if (D) render(); }).catch(() => {});
  fetch("data/benchmark-pro6000/AISO_PRO6000_qwen_20261209.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { QW = j; if (D) render(); }).catch(() => {});
  fetch("data/benchmark-pro6000/customize-ladder-20261208.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { LAD = j; if (D) render(); }).catch(() => {});
  fetch("data/benchmark-pro6000/AISO_PRO6000_inkling_standard_20261208.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => { INK = j; if (D) render(); }).catch(() => {});
  fetch("data/AISO_PRO6000_engines.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { EN = d; if (D && view === "ot" && sel.grp === "engines") render(); }).catch(() => { });
  fetch("data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => {
    D = d; build(); if (location.hash === "#kv") view = "kv"; if (location.hash === "#wt") view = "wt"; if (location.hash === "#ot") view = "ot"; if (/^#ot-\w+$/.test(location.hash)) { view = "ot"; sel.grp = location.hash.slice(4); const em = sel.grp.match(/^engines(?:_(\w+))?$/); if (em) { sel.grp = "engines"; sel.eng = em[1]; } } if (location.hash === "#std" || location.hash === "#inkling" || location.hash === "#qwen") view = "std"; if (location.hash === "#sum") view = VER === "old" ? "std" : "ot"; if (location.hash === "#flow") view = "flow"; if (location.hash === "#chat") view = "chat"; top = VER; if (top === "old" && view === "sum") view = "std"; render(); if (/^#ot-\w+$/.test(location.hash)) setTimeout(function () { var f = [].filter.call(document.querySelectorAll("#qBody .hv-fold"), function (s) { return /Values by scenario/.test(s.textContent); })[0]; if (!f) return; var h = f.querySelector("header"); if (f.classList.contains("hv-closed") && h) h.click(); f.scrollIntoView(); window.scrollBy(0, -90); var w = f.querySelector(".table-wrap"); if (w) w.scrollLeft = w.scrollWidth; }, 600); pollSnap(); setInterval(pollSnap, 20000);
  }).catch(e => { console.error(e); $("stErr").textContent = "Data not available. 資料暫時無法顯示。"; });
})();
