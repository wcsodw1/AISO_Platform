"use strict";
/* Benchmark Result: pick ONE machine (left: vendors, each with its machines and a photo), the right side shows that machine and opens its result.
   Machines come from MachinePicker.vendors, so a new machine added there shows up here by itself. English large, Chinese small beside it. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const A = "assets/products/";
  const PHOTO = { pro6000: "pro6000-server-chassis-cutout.png", gb10: "gb10-ai-workstation-cutout.png", aiso1: "aiso1-ai-max395.png", aiso1win: "aiso1-ai-max395.png", rog395: "rog-flow-z13-gz302.webp", tuf392: "tuf-gaming-a14-fa401ea.webp", b70: "sparkle-arc-pro-b70-blower.webp", b60: "sparkle-arc-pro-b60-blower.webp" };
  const TIER = { c: ["Consumer", "消費級"], m: ["Mini-workstation", "迷你工作站"], s: ["Server", "伺服器"] };
  const V = window.MachinePicker.vendors;
  const all = V.flatMap(v => v.models.map(m => ({ ...m, vendor: v.name })));
  const first = (all.find(m => m.id === (location.hash || "").slice(1)) || all.find(m => m.result) || all[0]).id;
  let TS = {};
  let cur = first, mode = location.hash === "#tier" ? "t" : location.hash === "#models" ? "k" : /^#gufo(Smoke)?$/.test(location.hash) ? "g" : /^#dynamo$/.test(location.hash) ? "d" : /^#eagle4$/.test(location.hash) ? "e" : /^#aidaptiv$/.test(location.hash) ? "a" : /^#inkling-opt$/.test(location.hash) ? "i" : /^#maya-inkling$/.test(location.hash) ? "y" : /^#qwen38-single$/.test(location.hash) ? "x" : /^#membudget(-[\w-]+)?$/.test(location.hash) ? "b" : /^#magnitude$/.test(location.hash) ? "z" : /^#glimmer$/.test(location.hash) ? "q" : /^#kyojin$/.test(location.hash) ? "j" : /^#basalt$/.test(location.hash) ? "s" : /^#engines$/.test(location.hash) ? "n" : /^#gateway2$/.test(location.hash) ? "w" : /^#optimize(-(pro6000|aiso1|other))?$/.test(location.hash) ? "l" : "m";
  const img = (m, cls) => PHOTO[m.id] ? `<img class="${cls}" src="${A}${PHOTO[m.id]}" alt="${esc(m.n)}" loading="lazy">` : `<span class="${cls} br-noimg" aria-hidden="true"></span>`;
  const STW = { wait: ["Waiting", "待測"], run: ["Running", "測試中"], done: ["Done", "完成"] };
  function status(id, full) {
    const t = TS[id]; if (!t) return "";
    const line = `<p class="br-ts">${bi("Step " + t.step + " / " + t.of + " · " + t.stage_en, "步驟 " + t.step + " / " + t.of + " · " + t.stage_zh)}</p>`;
    if (!full) return line;
    return `<div class="br-tsb"><h3>${bi("Test status", "測試狀態")}</h3>${line}<p class="br-ts">${bi(t.detail_en, t.detail_zh)}</p><ul class="br-tl">${t.tests.map(x => `<li class="${x.state}"><b>${bi(x.en, x.zh)}</b><span>${bi(STW[x.state][0], STW[x.state][1])}</span></li>`).join("")}</ul>${(t.tests.find(x => x.scores && x.scores.length) || { scores: [] }).scores.length ? `<table class="br-sc"><thead><tr><th>${bi("Capability score", "能力分數")}</th><th>Gemma 4 26B</th><th>Inkling 2 Mini</th></tr></thead><tbody>${t.tests.flatMap(x => x.scores || []).map(s => `<tr><td>${bi(s.en, s.zh)}</td><td>${esc(s.gemma)}</td><td>${esc(s.inkling)}</td></tr>`).join("")}</tbody></table>` : ""}</div>`;
  }
  function side() {
    return V.map(v => `<div class="br-v"><h2>${esc(v.name)}<small>${esc(v.stack)}</small></h2>${v.models.map(m => {
      const has = !!m.result;
      return `<button type="button" class="br-m${m.id === cur ? " on" : ""}${has ? "" : " off"}" data-id="${m.id}">${img(m, "br-ph")}<span class="br-mt"><b>${esc(m.n)}</b><small>${has ? bi("Result", "有結果") : bi("No result yet", "尚無結果")}</small>${status(m.id, false)}</span></button>`;
    }).join("")}</div>`).join("");
  }
  function pane() {
    const m = all.find(x => x.id === cur), t = TIER[m.t] || ["", ""];
    const open = m.result ? `<a class="br-go" href="${m.result}">${bi("Open result", "開啟結果")} →</a>` : `<p class="br-none">${bi("No result yet", "尚無結果")}</p>`;
    return `${img(m, "br-big")}<div class="br-info"><p class="br-k">${esc(m.vendor)} · ${bi(t[0], t[1])}</p><h2>${esc(m.n)}</h2>
      ${m.spec ? `<p class="br-spec">${esc(m.spec)}</p>` : ""}${m.fw ? `<p class="br-fw">${bi("Frameworks", "框架")} · ${esc(m.fw)}</p>` : ""}
      ${TS[m.id] ? "" : `<p class="br-st ${m.online ? "on" : ""}">${m.online ? bi("● Online", "可連線") : bi("○ Offline", "離線")}${m.note ? " · " + esc(m.note) : ""}</p>`}
      ${status(m.id, true)}<div class="br-act">${open}</div></div>`;
  }
  /* David 2026-12-08: choosing Standard shows the machines that have a Standard result right away (one click opens it), no picker. PRO6000 opens its Q4_K_M Standard page. */
  const STD_LINK = { pro6000: "stress-test-pro6000-q4km.html#std" };
  const STD_SHOW = ["pro6000", "aiso1win"];
  const STD_TAG = { pro6000: ["Q4_K_M · llama.cpp", "Q4_K_M · llama.cpp"] };
  function standard() {
    const ms = STD_SHOW.map(id => all.find(m => m.id === id)).filter(m => m && m.result);   // David 2026-12-08: for now only PRO6000 and AISO1-Windows have a Standard result
    const rest = all.filter(m => !STD_SHOW.includes(m.id));
    const card = m => {
      const t = TIER[m.t] || ["", ""], tag = STD_TAG[m.id];
      return `<a class="br-sc" href="${STD_LINK[m.id] || m.result}">${img(m, "br-scp")}<span class="br-sct"><b>${esc(m.n)}</b><small>${esc(m.vendor)} · ${bi(t[0], t[1])}</small>${tag ? `<small class="br-sctag">${esc(tag[0])}</small>` : ""}${status(m.id, false)}</span><span class="br-scg">${bi("Open result", "開啟結果")} →</span></a>`;
    };
    const dim = m => {
      const t = TIER[m.t] || ["", ""];
      return `<${m.result ? `a href="${m.result}"` : "div"} class="br-sc br-sd">${img(m, "br-scp")}<span class="br-sct"><b>${esc(m.n)}</b><small>${esc(m.vendor)} · ${bi(t[0], t[1])}</small></span><span class="br-scg">${m.result ? bi("No Standard yet · older result", "尚無標準測試・舊結果") + " →" : bi("No result yet", "尚無結果")}</span></${m.result ? "a" : "div"}>`;
    };
    return `<section class="br-std">${ms.map(card).join("")}</section>` + (rest.length ? `<p class="br-k br-sh">${bi("Other machines", "其他機器")}</p><section class="br-std">${rest.map(dim).join("")}</section>` : "");
  }

  const LV = [["m", "Workstation · Mini", "工作站 · 入門"], ["a", "Workstation · Advanced", "工作站 · 進階"], ["s", "Server", "伺服器"], ["d", "Data center", "資料中心"]];
  function levels() {
    return `<section class="br-lv"><div class="br-lvs">${LV.map(([k, en, zh]) => {
      const ms = all.filter(m => m.t === k && m.result), cm = ms.filter(m => m.compare), ok = cm.length >= 2;
      const chips = ms.length ? ms.map(m => `<span class="br-chip${m.compare ? "" : " off"}" title="${m.compare ? "" : "Different test conditions, not compared 測試條件不同，不納入比對"}">${esc(m.n)}</span>`).join("") : `<span class="br-chip off">${bi("No machine yet", "尚無機型")}</span>`;
      const go = ok ? `<a class="br-go br-lvgo" href="stress-test-compare.html">${bi("Compare " + cm.length, "比對 " + cm.length + " 台")} →</a>` : `<p class="br-need">${bi("Needs 2+ comparable machines", "需兩台以上可比對機型")}</p>`;
      return `<div class="br-lc${ok ? "" : " off"}"><h3>${bi(en, zh)}</h3><div class="br-chips">${chips}</div>${go}</div>`;
    }).join("")}</div></section>`;
  }
  /* David 2026-12-08: two classes - A Standard (per machine, PRO6000 stays clickable) and B Optimize (every comparison, aiDAPTIV included) */
  const OPT = [["t", "Tool Comparison", "工具比較"], ["k", "Model comparison", "模型比較・能力與效率"], ["g", "gufo vs llama.cpp", "推論引擎比較・AISO1-Windows"], ["d", "Dynamo routing", "雙卡路由・PRO6000"], ["e", "EAGLE-4", "草稿加速・PRO6000"], ["a", "aiDAPTIV", "Without / Cold / Warm・PRO6000"], ["i", "Speed-up set · Inkling", "加速組合・PRO6000"], ["y", "Project Maya · Inkling", "推論引擎比較・PRO6000"], ["z", "Magnitude", "推論引擎比較・PRO6000"], ["q", "Muse Glimmer 30B", "新模型驗測・PRO6000"], ["j", "Kyojin", "推論引擎比較・PRO6000"], ["s", "Basalt", "推論引擎比較・PRO6000"], ["x", "Qwen3.8 · one card", "單卡人數・PRO6000"], ["b", "Three models · one card", "記憶體驗證・PRO6000"]];
  const CATS = [["推論能力", "Inference capability", ["k"]], ["推論引擎與加速", "Inference acceleration", ["y", "z", "s", "j", "q", "i", "e", "g", "a"]], ["記憶體與 MoE 優化", "Memory & MoE optimisation", ["b"]], ["部署與服務管理", "Deployment & serving", ["x", "d"]], ["其他", "Others", ["t"]]];
  const GRP = [["s", "A", "Standard", "標準測試・依機台看結果"], ["o", "B", "Optimize", "優化測試・所有有變化的比較"]];
  let lastOpt = "l";   /* David 2026-12-14: B opens the shared list */
  const AIV = [["3.03", "Llama-3.3-70B · GPT-OSS-120B · vLLM", "stress-test-pro6000.html"], ["3.05 Beta", "GPT-OSS-20B · Gemma4-26B · vLLM", "stress-test-pro6000-305.html"], ["3.05.1 Release（正式版）", "Muse-Glimmer-1.5-30B · vLLM", "stress-test-pro6000-3051.html"]];
  function aidaptiv() {
    return `<section class="br-aiv"><p class="br-k">${bi("Without / Cold / Warm", "無／冷／熱快取")}</p><div class="br-aivs">${AIV.map(([v, d, h]) => `<a class="br-aivc" href="${h}"><b>${v}</b><small>${esc(d)}</small><span>${bi("Open result", "開啟結果")} →</span></a>`).join("")}</div></section>`;
  }
  const EMB = `<div class="br-emb"><p class="br-k">${bi("PRO6000 · Performance optimisation", "PRO6000 · 效能優化")} <a class="br-el" href="stress-test-pro6000-q4km.html#ot">${bi("Open full page", "開啟完整頁")} →</a></p><iframe class="br-ef" src="stress-test-pro6000-q4km.html?embed=1#ot" title="PRO6000 Optimize" loading="lazy" scrolling="no"></iframe></div>`;
  /* David 2026-12-09 「之後都會加進來」: finished research reports of the acceleration category join the list. Conclusion sentence = rd-list.json now.zh (kept in sync by the R&D head). */
  const REPS = ["sglang-report.html", "maya-report.html", "tensorfold-report.html", "lmcache-report.html"];
  const DIFF = { e: 1, z: 1, j: 1, s: 1 }, DIFFH = { "sglang-report.html": 1 };
  let REPL = [];
  /* David 2026-12-09: the PRO6000 optimisation block is ONE clickable line like the others; the six classes live on its own page. */
  const TUNE = `<a class="br-or br-rep" href="stress-test-pro6000-q4km.html#ot"><span class="br-on">PRO6000 Tuning<small>參數調校・llama.cpp Q4_K_M</small></span><span class="br-cl">${bi("Weights · draft · N-gram · KV · engine", "權重・草稿・N-gram・KV・引擎")}</span><span class="br-ov">${bi("Open", "開啟")} →</span></a>`;
  function repRows() {
    return TUNE + REPL.map(it => `<a class="br-or br-rep" href="${esc(it.href)}"><span class="br-on">${esc(it.task)}<small>${esc(it.zh || "")}</small>${DIFFH[it.href] ? `<em class="br-df">${bi("Different conditions", "條件不同")}</em>` : ""}</span><span class="br-cl">${esc(((it.now || {}).zh || "").replace(/^四階段完成：/, ""))}</span><span class="br-ov">${bi("Open report", "開啟報告")} →</span></a>`).join("");
  }
  const OPENC = new Set(); if (mode !== "m") { const c = CATS.find(x => x[2].includes(mode)); if (c) OPENC.add(c[0]); }
  function render() {
    const grp = mode === "m" ? "s" : "o";
    const top = `<div class="br-groups" role="tablist" aria-label="Class">${GRP.map(([k, n, en, zh]) => `<button type="button" role="tab" class="br-grp${k === grp ? " on" : ""}" aria-selected="${k === grp}" data-grp="${k}"><i>${n}</i><b>${en}</b><small>${zh}</small></button>`).join("")}</div>`;
    /* David 2026-12-08: same category together, one row per category, categories as in the research sheet (歸屬). */
    const OPTM = Object.fromEntries(OPT.map(o => [o[0], o])), btn = k => { const [, en, zh] = OPTM[k]; return `<button type="button" role="tab" class="br-mode br-or${k === mode ? " on" : ""}" aria-selected="${k === mode}" data-mode="${k}"><span class="br-on">${en}<small>${zh}</small>${DIFF[k] ? `<em class="br-df">${bi("Different conditions", "條件不同")}</em>` : ""}</span><span class="br-ov">${bi("Open", "開啟")} →</span></button>`; };
    const subs = grp !== "o" ? "" : mode === "l" ? '<div class="br-list"></div>' : `<a class="br-back" href="#optimize">← ${bi("Back to the list", "回清單")}</a>`;
    document.getElementById("brRoot").innerHTML = top + subs + (mode === "l" || mode === "k" || mode === "g" || mode === "d" || mode === "e" || mode === "i" || mode === "y" || mode === "x" || mode === "b" || mode === "z" || mode === "q" || mode === "j" || mode === "s" || mode === "n" || mode === "w" ? "" : mode === "a" ? aidaptiv() : mode === "t" ? levels() : standard());
    if (mode === "l" && window.aisoList) window.aisoList(document.querySelector("#brRoot .br-list"));
    document.getElementById("brModels").hidden = mode !== "k";
    document.getElementById("brGufo").hidden = mode !== "g";
    document.getElementById("brDynamo").hidden = mode !== "d";
    document.getElementById("brEagle").hidden = mode !== "e";
    document.getElementById("brInk").hidden = mode !== "i";
    document.getElementById("brMaya").hidden = mode !== "y";
    document.getElementById("brQ38").hidden = mode !== "x";
    document.getElementById("brMem").hidden = mode !== "b";
    document.getElementById("brMag").hidden = mode !== "z";
    document.getElementById("brGlim").hidden = mode !== "q";
    document.getElementById("brKyo").hidden = mode !== "j";
    document.getElementById("brBas").hidden = mode !== "s";
    document.getElementById("brEng").hidden = mode !== "n";
    document.getElementById("brNp").hidden = mode !== "n";
    document.getElementById("brArrive").hidden = mode !== "n";
    document.getElementById("brGw").hidden = mode !== "w";
  }
  document.getElementById("brRoot").addEventListener("click", e => { const ch = e.target.closest(".br-ch"); if (ch) { const k = ch.dataset.cat; if (OPENC.has(k)) OPENC.delete(k); else OPENC.add(k); render(); return; } const gb = e.target.closest(".br-grp"); if (gb) { mode = gb.dataset.grp === "s" ? "m" : "l"; history.replaceState(null, "", mode === "m" ? "#" + cur : mode === "l" ? (/^#optimize-/.test(location.hash) ? location.hash : "#optimize") : mode === "t" ? "#tier" : mode === "k" ? "#models" : mode === "g" ? "#gufo" : mode === "e" ? "#eagle4" : mode === "d" ? "#dynamo" : "#aidaptiv"); render(); return; } const t = e.target.closest(".br-mode"); if (t) { mode = t.dataset.mode; lastOpt = mode; history.replaceState(null, "", mode === "a" ? "#aidaptiv" : mode === "t" ? "#tier" : mode === "k" ? "#models" : mode === "g" ? "#gufo" : mode === "e" ? "#eagle4" : mode === "d" ? "#dynamo" : "#" + cur); render(); return; } const b = e.target.closest(".br-m"); if (b) { cur = b.dataset.id; history.replaceState(null, "", "#" + cur); render(); } });
  window.addEventListener("message", e => { if (e.data && e.data.aisoEmbedH) { const f = document.querySelector(".br-ef"); if (f) f.style.height = Math.min(4000, e.data.aisoEmbedH + 8) + "px"; } });
  render();
  addEventListener("hashchange", () => location.reload());   /* a row in the list links to a result on this same page */
  /* a link to one result (#eagle4, #dynamo, #gufo) lands on that result, not on the overview list above it */
  const deep = { e: "brEagle", d: "brDynamo", g: "brGufo", i: "brInk", y: "brMaya", x: "brQ38", b: "brMem", z: "brMag", q: "brGlim", j: "brKyo", s: "brBas", n: "brNp", w: "brGw" }[mode];
  if (deep) setTimeout(() => { const sub = mode === "b" && (location.hash.match(/^#membudget-([\w-]+)$/) || [])[1]; const el = (sub && document.getElementById(sub)) || document.getElementById(deep); if (el) { el.scrollIntoView({ block: el.tagName === "TR" ? "center" : "start" }); if (el.tagName === "TR") { el.classList.add("hp-flash"); setTimeout(() => el.classList.remove("hp-flash"), 4000); } } }, 700);
  fetch("data/rd-list.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).then(j => { if (j && j.items) { REPL = REPS.map(h => j.items.find(i => i.href === h)).filter(Boolean); render(); } }).catch(() => {});
  fetch("data/test-status.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).then(j => { if (j && j.machines) { TS = j.machines; render(); } }).catch(() => {});
  /* a test in progress shows one line under the title; the finished results stay in the lists below */
  fetch("data/live-tests.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).then(j => {
    const run = ((j && j.gpus) || []).flatMap(g => g.items.filter(i => i.status === "run").map(i => i.name_en)), hero = document.querySelector("main .v2-hero");
    if (run.length && hero) hero.insertAdjacentHTML("afterend", `<a class="br-live" href="live-tests.html"><span><b>● ${bi("Testing now", "測試中")}</b>PRO 6000 ｜ ${run.map(esc).join("、")}</span><span>${bi("See progress →", "看進度 →")}</span></a>`);
  }).catch(() => {});
  window.addEventListener("hashchange", () => location.reload());
})();
