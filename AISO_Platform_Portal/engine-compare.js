/* Inference engines side by side (David 2026-12-14: the Optimize block compares inference frameworks: speed, decode tok/s, TTFT and capability).
   Figures: data/AISO_PRO6000_engines_20261214.json. Every percentage is against llama.cpp Q4_K_M on the same card; + means better. */
(function () {
  const host = document.getElementById("brEng"); if (!host) return;
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const MODEL = { inkling: "Inkling 2 Mini", gemma26: "Gemma 4 26B" };
  const ENG = { llama: ["llama.cpp", "Q4_K_M"], maya: ["Project Maya", "Q4_K_M"], magnitude: ["Magnitude", "NVFP4"], basalt: ["Basalt", "NVFP4 + KV fp8"], kyojin: ["Kyojin", "EXL3 4.10 bpw"], vllm: ["vLLM 0.29.0", "BF16, 52 GB"], sglang: ["SGLang", "BF16, 52 GB"], tensorfold: ["TensorFold 1.3.10", "NVFP4"] };
  const DIFF = { magnitude: 1, basalt: 1, kyojin: 1, vllm: 1, sglang: 1, tensorfold: 1 };
  const SAY = { llama: ["Baseline", "基準"], maya: ["Adopt", "導入"], magnitude: ["Adopt with conditions", "有條件導入"], basalt: ["Adopt with conditions", "有條件導入"], kyojin: ["Do not use: garbled answers", "不可用・答案錯亂"], vllm: ["Candidate for many users", "多人服務候選"], sglang: ["Usable; vLLM is faster", "可行・vLLM 較快"], tensorfold: ["Not yet: little speed gain", "暫不導入・速度優勢不足"] };
  const CSS = `#brEng .eg-sw{display:flex;flex-wrap:wrap;gap:8px 28px;margin:14px 0}#brEng .eg-sw div{display:flex;gap:8px;align-items:center;font-size:16px;color:#cfc7b4}
#brEng .eg-sw button{font:inherit;font-size:16px;padding:7px 16px;background:transparent;border:1px solid rgba(216,199,121,.5);color:#f3efe5;cursor:pointer}#brEng .eg-sw button[aria-pressed=true]{background:#d4bb6a;color:#14171c}
#brEng .eg-r{display:grid;grid-template-columns:1.35fr 1.2fr 1.2fr 1.1fr .8fr 1.15fr;gap:4px 10px;align-items:center;padding:11px 6px;border-bottom:1px solid rgba(243,239,229,.12);font-size:16px;color:#f3efe5;min-width:0}
#brEng .eg-r>div{min-width:0;overflow-wrap:anywhere}#brEng .eg-h{color:#d4bb6a;font-weight:700}#brEng .eg-m{font-size:21.33px;font-weight:800;margin:22px 0 2px;color:#f3efe5}
#brEng .eg-r small{display:block;font-size:16px;color:#bdb7a9}#brEng .eg-r b{font-size:18px}#brEng .eg-up{color:#6fdc9a;font-weight:700}#brEng .eg-dn{color:#e0a283;font-weight:700}
#brEng .eg-off,#brEng .eg-off b{color:#8f8b82}#brEng .eg-df{display:block;color:#e0a283;font-size:16px}
@media(max-width:760px){#brEng .eg-r{grid-template-columns:1fr 1fr}#brEng .eg-r.eg-h{display:none}#brEng .eg-r>div:first-child,#brEng .eg-r>div:last-child{grid-column:1/-1}#brEng .eg-r>div[data-l]:before{content:attr(data-l);display:block;color:#d4bb6a;font-size:16px}}`;
  let D = null, np = 5, inp = "16K";
  const pct = (v) => `<span class="${v >= 0 ? "eg-up" : "eg-dn"}">${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v))}%</span>`;
  function metric(label, row, base, key, lower) {
    const v = row[key];
    if (row === base) return `<div data-l="${label}"><b>${v}</b></div>`;
    return `<div data-l="${label}">${base[key]} → <b>${v}</b><br>${pct(lower ? (base[key] - v) / base[key] * 100 : (v - base[key]) / base[key] * 100)}</div>`;
  }
  function line(r, all) {
    const k = `${np}x${inp}`, cur = r.cells[k], g3 = all.find(x => x.model === r.model && x.engine === "llama").cells[k];
    const base = r.engine === "llama" ? cur : r.card === "GPU 2" ? D.baseline_gpu2[r.model][k] : g3;
    const bad = r.engine === "kyojin", name = r.name || ENG[r.engine][0], fmt = r.format || ENG[r.engine][1], score = D.score[r.model][r.engine], ref = D.score[r.model].llama;
    const ms = bad ? ["total", "decode", "ttft"].map(m => `<div data-l="">${cur[m]}</div>`).join("") : metric("總輸出 tok/s", cur, base, "total") + metric("單一請求 decode tok/s", cur, base, "decode") + metric("首字（秒）", cur, base, "ttft", true);
    const sc = score == null ? `<div data-l="答對（100 題）">${bi(...((D.score_note || {})[r.model] || {})[r.engine] || ["Scoring", "評分中"])}</div>` : `<div data-l="答對（100 題）"><b>${score}</b>${r.engine === "llama" ? "" : `<br><span class="${score >= ref ? "eg-up" : "eg-dn"}">${score >= ref ? "+" : "−"}${Math.abs(score - ref)}</span>`}</div>`;
    return `<div class="eg-r${bad ? " eg-off" : ""}"><div><b>${name}</b><small>${fmt}</small>${DIFF[r.engine] ? `<span class="eg-df">${bi("Different precision", "精度不同")}</span>` : ""}</div>${ms}${sc}<div>${score == null ? bi("Pending score", "待評分") : bi(SAY[r.engine][0], SAY[r.engine][1])}</div></div>`;
  }
  function render() {
    const sw = (label, list, cur, attr) => `<div><span>${label}</span>${list.map(([v, t]) => `<button type="button" aria-pressed="${String(v) === String(cur)}" data-${attr}="${v}">${t}</button>`).join("")}</div>`;
    const head = `<div class="eg-r eg-h"><div>${bi("Engine", "引擎")}</div><div>${bi("Total tok/s", "總輸出")}</div><div>${bi("Decode tok/s", "單一請求")}</div><div>${bi("First word s", "首字（秒）")}</div><div>${bi("Correct /100", "答對")}</div><div>${bi("Verdict", "結論")}</div></div>`;
    host.innerHTML = `<section class="report-section st-std" aria-label="Inference engines side by side">
      <header><h2>Inference engines<span class="zh">推論引擎比較</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">${bi("Basalt is fastest; answer quality of the scored engines is on a par with llama.cpp", "Basalt 最快；已評分之引擎，回答能力與 llama.cpp 相當")}</p>
      <div class="eg-sw">${sw(bi("People", "人數"), [[1, "1"], [5, "5"]], np, "np")}${sw(bi("Input", "輸入"), [["4K", "4K"], ["8K", "8K"], ["16K", "16K"]], inp, "in")}</div>
      ${["inkling", "gemma26"].map(m => `<h3 class="eg-m">${MODEL[m]}</h3>${head}${D.rows.filter(r => r.model === m).map(r => line(r, D.rows)).join("")}`).join("")}
      <p style="font-size:16px;color:#bdb7a9">${bi("Each figure reads llama.cpp → engine on the same card; + is better. PRO6000, one card, 1024 output tokens, median of 3 runs, 12/14. Baselines come from separate runs, so a figure may differ by a few points from the engine's research page.", "數字為同一張卡的 llama.cpp → 引擎；+ 代表較佳。PRO6000 單卡、輸出 1024 字、3 次中位數，12/14。基準取自不同次執行，與各引擎研究頁之百分比可能差數個百分點。")}</p>
      <p style="font-size:16px;color:#e0a283">${bi("Inkling score gap: llama.cpp ran out of length on 17 questions. On the other 83 all are level (llama.cpp 80, Maya 79, Magnitude 79, Basalt 78, TensorFold 80, vLLM 80). vLLM answered with reasoning_effort=none (others enable_thinking=False); 7 of 100 hit the length limit with no answer. On Gemma 4, vLLM and SGLang use BF16 weights (3x the size of Q4_K_M), with prefix reuse off, so SGLang's reuse advantage is not shown. SGLang cannot load Inkling 2 Mini.", "Inkling 分數差距來自 llama.cpp 有 17 題超出長度上限未寫完；其餘 83 題各引擎相當（llama.cpp 80、Maya 79、Magnitude 79、Basalt 78、TensorFold 80、vLLM 80），能力無實質差異。vLLM 用 reasoning_effort=none 作答（其他引擎為 enable_thinking=False）；7／100 題寫滿上限沒有輸出答案。Gemma 4 上之 vLLM、SGLang 使用 BF16 權重（大小為 Q4_K_M 的 3 倍），且關閉前綴重用，故 SGLang 之重用優勢未反映。SGLang 無法載入 Inkling 2 Mini。")} <a href="data/AISO_PRO6000_engines_20261214.json" download style="color:#d4bb6a">Download .JSON</a></p>
    </section>`;
  }
  host.addEventListener("click", e => { const b = e.target.closest("[data-np],[data-in]"); if (!b) return; if (b.dataset.np) np = +b.dataset.np; else inp = b.dataset.in; render(); });
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  fetch("data/AISO_PRO6000_engines_20261214.json", { cache: "no-store" }).then(r => r.json()).then(j => { D = j; render(); if (location.hash === "#engines") setTimeout(() => host.scrollIntoView(), 700); }).catch(() => {});
})();
