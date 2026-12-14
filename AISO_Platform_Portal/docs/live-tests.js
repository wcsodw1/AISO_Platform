/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   one timeline per GPU, then a cell grid for each running item (filled cells show tok/s). Numbers only, no logs. */
(() => {
  const $ = id => document.getElementById(id);
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const min = t => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const ST = { done: ["Done", "完成"], run: ["Running", "跑中"], wait: ["Queued", "排隊"], fail: ["Failed", "未通過"] };
  const ARM = { llama: "llama.cpp", standard: "Standard", best: "Best setting" };
  const armName = a => a.split(":").map(p => ARM[p] || ({ inkling: "Inkling 2 Mini", gemma26: "Gemma 4 26B", glimmer: "Muse Glimmer 30B" }[p] || p)).join(" · ");
  const RESULT = { dynamo: "benchmark-result.html#dynamo" };
  const kIn = n => (n >= 1024 ? Math.round(n / 1024) + "K" : n);
  function lane(g, t0, t1, now) {
    const W = t1 - t0, pos = t => Math.max(0, Math.min(100, (min(t) - t0) / W * 100));
    const blks = g.items.map(it => {
      const a = it.start || it.plan[0], b = it.end || it.plan[1];
      const l = pos(a), w = Math.max(1.5, pos(b) - l);
      return `<div class="lt-blk ${it.status}" style="left:${l}%;width:${w}%" title="${esc(it.name_en)} · ${a}–${b}">${esc(it.name_en.replace(/ \(.*\)$/, ""))}</div>`;
    }).join("");
    const ticks = []; for (let h = Math.ceil(t0 / 60); h * 60 <= t1; h++) ticks.push(`<span class="${h % 2 ? "odd" : ""}" style="left:${(h * 60 - t0) / W * 100}%">${h}:00</span>`);
    const nowM = min(now), mark = nowM >= t0 && nowM <= t1 ? `<div class="lt-now" style="left:${(nowM - t0) / W * 100}%"></div>` : "";
    const list = g.items.map(it => {
      const link = it.status === "done" && RESULT[it.key] ? ` · <a href="${RESULT[it.key]}">${bi("Result", "看結果")}</a>` : "";
      const n = (it.cells || []).length ? ` · ${it.cells.length} cells` : "";
      return `<div class="lt-li ${it.status}">${bi(esc(it.name_en), esc(it.name_zh))} <em>${bi(`${ST[it.status][0]} · ${it.start || it.plan[0]}–${it.end || it.plan[1]}${n}`, ST[it.status][1])}</em>${link}</div>`;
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
      if (c) return `<td class="lt-cell done"><b>${c.tok_s}</b><small>${c.ttft_s} s</small></td>`;
      return `<td class="lt-cell wait">—</td>`;
    }).join("")}</tr>`).join("");
    // first comparison: second arm vs first arm on the same cells
    let delta = "";
    if (arms.length >= 2) {
      const base = arms[0], alt = arms[1] === arms[0] ? arms[2] : arms[1];
      const pairs = cols.map(([n, i]) => [cells.find(x => x.arm === base && x.np === n && x.input === i), cells.find(x => x.arm === alt && x.np === n && x.input === i)]).filter(p => p[0] && p[1]);
      if (pairs.length) {
        const r = pairs.map(([b, a]) => (a.tok_s / b.tok_s - 1) * 100), lo = Math.min(...r), hi = Math.max(...r), f = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(0) + "%";
        delta = `<p class="lt-delta">${esc(armName(alt))} vs ${esc(armName(base))}: <b class="${hi >= 0 ? "g" : "r"}">${f(lo)} ～ ${f(hi)}</b> tok/s<small class="zhs">目前 ${pairs.length} 格的差異</small></p>`;
      }
    }
    let table = `<table><thead><tr><th>${bi("People × input", "人數 × 輸入")}</th>${arms.map(a => `<th>${esc(armName(a))}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
    if (it.status === "run") { outer: for (const a of arms) for (const [n, i] of cols) if (!cells.find(x => x.arm === a && x.np === n && x.input === i)) { const ci = arms.indexOf(a) + 2, ri = cols.findIndex(c => c[0] === n && c[1] === i) + 1; table = table.replace(new RegExp(`((?:<tr>.*?</tr>){${ri}})`, "s"), m => m); it._now = [ri, ci]; break outer; } }
    return `<div class="lt-card"><h3>${bi(esc(it.name_en), esc(it.name_zh))}</h3><p>${bi(`GPU ${g.gpu} · started ${it.start || "—"} · ${done} / ${all} cells done · tok/s, first word in s · median of 3 runs`, `開始 ${it.start || "—"}・完成 ${done}／${all} 格・tok/s 與首字秒數・3 次中位數`)}</p><div class="lt-grid" data-now="${it._now ? it._now.join(",") : ""}">${table}</div>${delta}</div>`;
  }
  function draw(D) {
    const items = D.gpus.flatMap(g => g.items.filter(i => i.key !== "dynamo" || g.gpu === D.gpus[0].gpu));
    const run = D.gpus.filter(g => g.items.some(i => i.status === "run")).length, done = items.filter(i => i.status === "done").length;
    const nowStr = new Date().toTimeString().slice(0, 5), today = new Date().toISOString().slice(0, 10);
    const stale = D.date !== today || min(nowStr) - min(D.updated) > 30;
    $("ltHead").innerHTML = `<b>${bi(`${run} ${run === 1 ? "card" : "cards"} running`, `${run} 張卡在跑`)}</b><span>${bi(`${items.length} items today · ${done} done`, `今天 ${items.length} 項・完成 ${done}`)}</span><span class="${stale ? "lt-stale" : ""}">${bi(`${esc(D.machine)} · data updated ${esc(D.date)} ${esc(D.updated)}${stale ? " · not live" : ""}`, `${esc(D.machine)}・資料更新 ${esc(D.date)} ${esc(D.updated)}${stale ? "・非即時" : ""}`)}</span>`;
    const starts = D.gpus.flatMap(g => g.items.map(i => min(i.start || i.plan[0]))), ends = D.gpus.flatMap(g => g.items.map(i => min(i.end || i.plan[1])));
    const t0 = Math.floor(Math.min(...starts) / 60) * 60, t1 = Math.ceil(Math.max(...ends) / 60) * 60;
    $("ltLanes").innerHTML = D.gpus.map(g => lane(g, t0, t1, D.updated)).join("");
    $("ltRun").innerHTML = D.gpus.flatMap(g => g.items.filter(i => i.status === "run" && (i.cells || i.arms)).map(i => card(g, i))).join("");
    document.querySelectorAll(".lt-grid[data-now]").forEach(el => { const [r, c] = (el.dataset.now || "").split(",").map(Number); const td = r && el.querySelector(`tbody tr:nth-child(${r}) td:nth-child(${c})`); if (td) { td.classList.add("now"); td.textContent = "running"; } });
  }
  const load = () => fetch("data/live-tests.json?t=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => { if (D) draw(D); }).catch(() => {});
  load(); setInterval(load, 60000);
})();
