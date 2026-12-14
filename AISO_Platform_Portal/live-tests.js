/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   one timeline per GPU, then a cell grid for each running item (filled cells show tok/s). Numbers only, no logs. */
(() => {
  const $ = id => document.getElementById(id);
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const min = t => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const ST = { done: ["Done", "完成"], run: ["Running", "執行中"], wait: ["Queued", "待執行"], fail: ["Failed", "失敗"] };
  const ARM = { llama: "llama.cpp", standard: "Standard", best: "Best setting", batch4096: "Batch 4096" };
  const armName = a => a.split(":").map(p => ARM[p] || ({ inkling: "Inkling 2 Mini", gemma26: "Gemma 4 26B", glimmer: "Muse Glimmer 30B" }[p] || p)).join(" · ");
  const RESULT = { dynamo: "benchmark-result.html#dynamo" };
  const kIn = n => (n >= 1024 ? Math.round(n / 1024) + "K" : n);
  function lane(all, t0, t1, now) {
    const g = { gpu: all.gpu, items: all.items.filter(i => i.status !== "done") };
    const W = t1 - t0, pos = t => Math.max(0, Math.min(100, (min(t) - t0) / W * 100));
    const blks = g.items.map(it => {
      const a = it.start || it.plan[0], b = it.end || it.plan[1];
      const l = pos(a), w = Math.max(1.5, pos(b) - l);
      return `<div class="lt-blk ${it.status}" style="left:${l}%;width:${w}%" title="${esc(it.name_en)} · ${a}–${b}${it.note_zh ? " · " + esc(it.note_zh) : ""}">${esc(it.name_en.replace(/ \(.*\)$/, ""))}</div>`;
    }).join("");
    const ticks = []; for (let h = Math.ceil(t0 / 60); h * 60 <= t1; h++) ticks.push(`<span class="${h % 2 ? "odd" : ""}" style="left:${(h * 60 - t0) / W * 100}%">${h}:00</span>`);
    const nowM = min(now), mark = nowM >= t0 && nowM <= t1 ? `<div class="lt-now" style="left:${(nowM - t0) / W * 100}%"></div>` : "";
    const list = g.items.map(it => {
      const link = it.status === "done" && RESULT[it.key] ? ` · <a href="${RESULT[it.key]}">${bi("Result", "看結果")}</a>` : "";
      const n = (it.cells || []).length ? ` · ${it.cells.length} cells` : "";
      const note = it.note_en || it.note_zh ? `<p class="lt-note">${bi(esc(it.note_en || it.note_zh), esc(it.note_zh || it.note_en))}</p>` : "";
      return `<div class="lt-li ${it.status}" title="${esc(it.note_zh || it.note_en || "")}">${bi(esc(it.name_en), esc(it.name_zh))} <em>${bi(`${ST[it.status][0]} · ${it.start || it.plan[0]}–${it.end || it.plan[1]}${n}`, ST[it.status][1])}</em>${link}${note}</div>`;
    }).join("");
    return `<section class="lt-lane"><h2>${bi("GPU " + g.gpu, "第 " + g.gpu + " 張卡")}</h2><div class="lt-track">${blks}${mark}</div><div class="lt-axis">${ticks.join("")}</div><div class="lt-list">${list}</div></section>`;
  }
  function card(g, it) {
    const cells = it.cells || [], arms = it.arms || [...new Set(cells.map(c => c.arm))];
    const nps = [...new Set([1, 5, ...cells.map(c => c.np)])].sort((a, b) => a - b), ins = [...new Set([4096, 8192, 16384, ...cells.map(c => c.input)])].sort((a, b) => a - b);
    const cols = []; nps.forEach(n => ins.forEach(i => cols.push([n, i])));
    const all = arms.length * cols.length, done = cells.length;
    let firstEmpty = true;
    // rows = people x input, columns = setups (fits a phone: at most 4 setups)
    const rows = cols.map(([n, i]) => `<tr><td>${n} × ${kIn(i)}<small class="zhs">${n} 人・${kIn(i)}</small></td>${arms.map(a => {
      const c = cells.find(x => x.arm === a && x.np === n && x.input === i);
      if (c) {
        // every other setup against the first one of the same model: + = better (more output, or less waiting)
        const first = arms.find(x => model(x) === model(a)), b = first !== a && cells.find(x => x.arm === first && x.np === n && x.input === i);
        const d = v => (b ? ` <i class="${v > 0.05 ? "g" : v < -0.05 ? "r" : ""}">${v > 0.05 ? "+" : v < -0.05 ? "−" : ""}${Math.abs(v).toFixed(0)}%</i>` : "");
        return `<td class="lt-cell done"><b>${c.tok_s}</b>${d(b ? (c.tok_s / b.tok_s - 1) * 100 : 0)}<small>${c.ttft_s} s${d(b ? (1 - c.ttft_s / b.ttft_s) * 100 : 0)}</small></td>`;
      }
      return `<td class="lt-cell wait">—</td>`;
    }).join("")}</tr>`).join("");
    // first comparison: second arm vs first arm on the same cells
    let delta = "";
    if (arms.length >= 2) {
      const base = arms[0], alt = arms[1] === arms[0] ? arms[2] : arms[1];
      const pairs = cols.map(([n, i]) => [cells.find(x => x.arm === base && x.np === n && x.input === i), cells.find(x => x.arm === alt && x.np === n && x.input === i)]).filter(p => p[0] && p[1]);
      if (pairs.length) {
        const r = pairs.map(([b, a]) => (a.tok_s / b.tok_s - 1) * 100), lo = Math.min(...r), hi = Math.max(...r), f = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(0) + "%";
        delta = `<p class="lt-delta">${esc(armName(alt))} vs ${esc(armName(base))}: <b class="${hi >= 0 ? "g" : "r"}">${f(lo)} ～ ${f(hi)}</b> tok/s<small class="zhs">現有 ${pairs.length} 組條件之差異</small></p>`;
      }
    }
    let table = `<table><thead><tr><th>${bi("People × input", "人數 × 輸入")}</th>${arms.map(a => `<th>${esc(armName(a))}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
    if (it.status === "run") { outer: for (const a of arms) for (const [n, i] of cols) if (!cells.find(x => x.arm === a && x.np === n && x.input === i)) { const ci = arms.indexOf(a) + 2, ri = cols.findIndex(c => c[0] === n && c[1] === i) + 1; table = table.replace(new RegExp(`((?:<tr>.*?</tr>){${ri}})`, "s"), m => m); it._now = [ri, ci]; break outer; } }
    return `<div class="lt-card"><h3>${bi(esc(it.name_en), esc(it.name_zh))}</h3><p>${bi(`GPU ${g.gpu} · started ${it.start || "—"} · ${done} / ${all} cells done · tok/s, first word in s · median of 3 runs`, `開始 ${it.start || "—"}・完成 ${done}／${all} 格・tok/s 與首字秒數・3 次中位數`)}</p><div class="lt-grid" data-now="${it._now ? it._now.join(",") : ""}">${table}</div>${delta}</div>`;
  }
  /* David 2026-12-14: charts, one tab per test, one set per model; the table stays one tap away. */
  let tab = location.hash.slice(1) || null, view = "chart", people = null, last = null;
  const COL = ["#5b9bd5", "#6fdc9a", "#e0a040", "#c08bd8"];
  const MET = { tok_s: { short: "Total output", zh: "總輸出", unit: "tok/s", higher: true, d: 0 }, ttft_s: { short: "Wait for first word", zh: "首字等待", unit: "s", higher: false, d: 2 } };
  const model = a => (a.includes(":") ? a.split(":")[0] : "");
  function charts(it) {
    const cells = it.cells || [], arms = it.arms || [...new Set(cells.map(c => c.arm))];
    if (!cells.length || !window.BV) return `<p class="lt-empty">${bi("No finished cell yet", "還沒有跑完的格子")}</p>`;
    const width = Math.max(320, Math.min(1100, ($("ltRun").clientWidth || 800) - 40));
    const nps = [...new Set(cells.map(c => c.np))].sort((a, b) => a - b);
    if (!nps.includes(people)) people = nps[0];
    const picks = `<div class="lt-tabs">${nps.map(n => `<button type="button" class="lt-tab${n === people ? " on" : ""}" aria-pressed="${n === people}" data-np="${n}">${bi(n === 1 ? "1 person" : n + " people", n + " 人")}</button>`).join("")}</div>`;
    return picks + [...new Set(arms.map(model))].map(m => {
      const mine = arms.filter(a => model(a) === m), c2 = cells.filter(c => mine.includes(c.arm) && c.np === people);
      if (!c2.length) return "";
      const ins = [...new Set(c2.map(c => c.input))].sort((a, b) => a - b);
      const label = a => armName(m ? a.slice(m.length + 1) : a);
      const html = window.BV.blocks(Object.entries(MET).map(([k, def]) => ({ k, def, width, context: "input length 輸入長度", rowHead: "Input", xName: mine.length > 1 ? [`Input length · % vs ${label(mine[0])}: green = better`, `輸入長度・百分比相較 ${label(mine[0])}：綠色表示較佳`] : null,
        groups: ins.map(i => ({ label: kIn(i), sub: "", i })), series: mine.map((a, j) => ({ key: a, label: label(a), sum: label(a), color: COL[j % COL.length] })),
        get: (key, g) => c2.find(c => c.arm === key && c.input === g.i) || null, baseline: mine.length > 1 ? mine[0] : null, message: "", noWarn: true, noSummary: true })));
      return (m ? `<h4>${esc(armName(m))}</h4>` : "") + `<div class="ll-charts">${html}</div>`;
    }).join("");
  }
  let scrolled = false, open = location.hash.slice(1) || null;
  const DONE = "__done";
  /* finished items, newest first; the same test on two cards is one row */
  function doneItems(D) {
    const m = new Map();
    D.gpus.forEach(g => g.items.filter(i => i.status === "done").forEach(i => { const x = m.get(i.key); if (x) x.gpus.push(g.gpu); else m.set(i.key, { g, it: i, gpus: [g.gpu] }); }));
    return [...m.values()].sort((a, b) => min(b.it.end || "0:00") - min(a.it.end || "0:00"));
  }
  function donePanel(D) {
    const rows = doneItems(D);
    if (!rows.length) return `<p class="lt-empty">${bi("Nothing finished yet", "尚無完成項目")}</p>`;
    return rows.map(({ g, it, gpus }) => {
      const n = (it.cells || []).length, on = it.key === open;
      const say = it.note_en || it.note_zh ? `<p class="lt-say">${bi(esc(it.note_en || it.note_zh), esc(it.note_zh || it.note_en))}</p>` : "";
      const go = (href, en, zh) => (href ? `<a class="lt-btn" href="${esc(href)}">${bi(en, zh)}</a>` : "");
      let body = "";
      if (on && n) {
        const box = document.createElement("div"); box.innerHTML = card(g, it);
        if (view === "chart") box.querySelector(".lt-grid").outerHTML = charts(it);
        const sw = (val, en, zh) => `<button type="button" class="lt-tab${view === val ? " on" : ""}" aria-pressed="${view === val}" data-view="${val}">${bi(en, zh)}</button>`;
        body = `<div class="lt-tabs lt-view">${sw("chart", "Charts", "圖")}${sw("table", "Table", "表")}</div>${box.innerHTML}`;
      }
      return `<div class="lt-done"><div class="lt-dhead"><div><h3>${bi(esc(it.name_en), esc(it.name_zh))}</h3>
        <p>${bi(`GPU ${gpus.join(" + ")} · ${it.start || "—"}–${it.end || "—"}${n ? ` · ${n} cells` : ""}`, `GPU ${gpus.join("、")}・${it.start || "—"}–${it.end || "—"}${n ? `・${n} 格` : ""}`)}</p>${say}</div>
        <div class="lt-btns">${go(it.result, "Benchmark Result →", "測試結果 →")}${go(it.report, "Research report →", "研究報告 →")}${n ? `<button type="button" class="lt-btn" aria-expanded="${on}" data-open="${esc(it.key)}">${on ? bi("Hide data", "收合數據") : bi("Show data", "展開數據")}</button>` : ""}</div></div>${body}</div>`;
    }).join("");
  }
  function show(D) {
    const list = D.gpus.flatMap(g => g.items.filter(i => i.status !== "done" && (i.status !== "wait" || (i.cells || []).length || i.key === location.hash.slice(1))).map(i => ({ g, it: i })));
    D.gpus.flatMap(g => g.items).forEach(it => { const has = (it.cells || []).some(c => c.arm === "batch4096"); if (has && it.arms) it.arms = it.arms.map(a => (a === "best" ? "batch4096" : a)); });
    const finished = doneItems(D);
    if (finished.some(x => x.it.key === tab)) tab = DONE;   /* a link to a finished test lands on its row */
    if (tab !== DONE && !list.some(x => x.it.key === tab)) tab = list.length ? (list.find(x => x.it.status === "run" && (x.it.cells || []).length) || list[0]).it.key : DONE;
    const cur = list.find(x => x.it.key === tab);
    const btn = (attr, val, on, en, zh) => `<button type="button" class="lt-tab${on ? " on" : ""}" aria-pressed="${on}" ${attr}="${val}">${en === zh ? esc(en) : bi(esc(en), esc(zh))}</button>`;
    const tabs = `<div class="lt-tabs">${list.map(({ g, it }) => btn("data-tab", it.key, it.key === tab, `GPU ${g.gpu} · ${it.name_en}`, it.name_zh === it.name_en ? `GPU ${g.gpu} · ${it.name_en}` : it.name_zh)).join("")}${btn("data-tab", DONE, tab === DONE, `Done (${finished.length})`, `完成（${finished.length}）`)}</div>`;
    if (tab === DONE) { $("ltRun").innerHTML = tabs + donePanel(D); return; }
    $("ltRun").innerHTML = `${tabs}
      <div class="lt-tabs lt-view">${btn("data-view", "chart", view === "chart", "Charts", "圖")}${btn("data-view", "table", view === "table", "Table", "表")}</div><div id="ltBody"></div>`;
    const box = document.createElement("div"); box.innerHTML = card(cur.g, cur.it);
    if (view === "chart") { box.querySelector(".lt-grid").outerHTML = charts(cur.it); }
    $("ltBody").innerHTML = box.innerHTML;
    document.querySelectorAll(".lt-grid[data-now]").forEach(el => { const [r, c] = (el.dataset.now || "").split(",").map(Number); const td = r && el.querySelector(`tbody tr:nth-child(${r}) td:nth-child(${c})`); if (td) { td.classList.add("now"); td.textContent = "running"; } });
  }
  document.addEventListener("click", e => { const t = e.target.closest("[data-tab],[data-view],[data-np],[data-open]"); if (!t || !last) return; if (t.dataset.tab) tab = t.dataset.tab; else if (t.dataset.open) open = open === t.dataset.open ? null : t.dataset.open; else if (t.dataset.np) people = Number(t.dataset.np); else view = t.dataset.view; show(last); });
  function draw(D) {
    const items = D.gpus.flatMap(g => g.items.filter(i => i.key !== "dynamo" || g.gpu === D.gpus[0].gpu));
    const run = D.gpus.filter(g => g.items.some(i => i.status === "run")).length, done = items.filter(i => i.status === "done").length;
    const nowStr = new Date().toTimeString().slice(0, 5), today = new Date().toISOString().slice(0, 10);
    const stale = D.date !== today || min(nowStr) - min(D.updated) > 30;
    $("ltHead").innerHTML = `<b>${bi(`${run} ${run === 1 ? "card" : "cards"} running`, `${run} 張 GPU 執行中`)}</b><span>${bi(`${items.length} items today · ${done} done`, `本日 ${items.length} 項・已完成 ${done}`)}</span><span class="${stale ? "lt-stale" : ""}">${bi(`${esc(D.machine)} · data updated ${esc(D.date)} ${esc(D.updated)}${stale ? " · not live" : ""}`, `${esc(D.machine)}・資料更新 ${esc(D.date)} ${esc(D.updated)}${stale ? "・非即時" : ""}`)}</span>`;
    const shown = D.gpus.map(g => ({ items: g.items.filter(i => i.status !== "done") })).some(g => g.items.length) ? D.gpus.map(g => ({ items: g.items.filter(i => i.status !== "done") })) : D.gpus;
    const starts = shown.flatMap(g => g.items.map(i => min(i.start || i.plan[0]))), ends = shown.flatMap(g => g.items.map(i => min(i.end || i.plan[1])));
    const t0 = Math.floor(Math.min(...starts) / 60) * 60, t1 = Math.ceil(Math.max(...ends) / 60) * 60;
    $("ltLanes").innerHTML = D.gpus.map(g => lane(g, t0, t1, D.updated)).join("");
    last = D; show(D);
    if (location.hash && !scrolled) { scrolled = true; setTimeout(() => $("ltRun").scrollIntoView(), 300); }
  }
  const load = () => fetch("data/live-tests.json?t=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => { if (D) draw(D); }).catch(() => {});
  load(); setInterval(load, 60000);
})();
