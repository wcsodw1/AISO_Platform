/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   one timeline per GPU: what is running and what is next. Finished results are on Research and Benchmark Result. */
(() => {
  const $ = id => document.getElementById(id);
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const min = t => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const ST = { done: ["Done", "完成"], run: ["Running", "執行中"], wait: ["Queued", "待執行"], fail: ["Failed", "失敗"] };
  const ARM = { llama: "llama.cpp", standard: "Standard", best: "Best setting", batch4096: "Batch 4096" };
  const armName = a => a.split(":").map(p => ARM[p] || ({ inkling: "Inkling 2 Mini", gemma26: "Gemma 4 26B", glimmer: "Muse Glimmer 30B" }[p] || p)).join(" · ");
  const RESULT = { dynamo: "benchmark-result.html#dynamo", optimize: "benchmark-result.html", glimmer: "benchmark-result.html", maya: "maya-report.html", tensorfold: "tensorfold-report.html", basalt: "basalt-report.html", kyojin: "kyojin-report.html" };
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
      return `<div class="lt-li ${it.status}" title="${esc(it.note_zh || it.note_en || "")}">${bi(esc(it.name_en), esc(it.name_zh))} <em>${bi(`${ST[it.status][0]} · ${it.start || it.plan[0]}–${it.end || it.plan[1]}${n}`, ST[it.status][1] + (it.status === "run" && (it.cells || []).length ? `・已完成 ${it.cells.length} 組` : ""))}</em>${link}${note}</div>`;
    }).join("");
    return `<section class="lt-lane"><h2>${bi("GPU " + g.gpu, "第 " + g.gpu + " 張卡")}</h2><div class="lt-track">${blks}${mark}</div><div class="lt-axis">${ticks.join("")}</div><div class="lt-list">${list}</div></section>`;
  }
  /* David 2026-12-14: 「重點是目前測試狀況跟安排 完成的結果還是要到 research 以及 benchmark result」. Finished items are one line each with links, no figures here. */
  let scrolled = false;
  function finished(D) {
    const m = new Map();
    D.gpus.forEach(g => g.items.filter(i => i.status === "done").forEach(i => { if (!m.has(i.key)) m.set(i.key, i); }));
    if (!m.size) return "";
    const go = (href, en, zh) => (href ? `<a class="lt-btn" href="${esc(href)}">${bi(en, zh)}</a>` : "");
    const rows = [...m.values()].sort((a, b) => min(b.end || "0:00") - min(a.end || "0:00")).map(it =>
      `<div class="lt-done" id="${esc(it.key)}"><div class="lt-dhead"><h3>${bi(esc(it.name_en), esc(it.name_zh))}</h3><div class="lt-btns">${go(it.result || RESULT[it.key], "Benchmark Result →", "測試結果 →")}${go(it.report, "Research report →", "研究報告 →")}</div></div></div>`).join("");
    return `<section class="lt-lane"><h2>${bi("Finished today", "本日完成")}</h2>${rows}</section>`;
  }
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
    $("ltRun").innerHTML = finished(D);
    const hit = location.hash && document.getElementById(location.hash.slice(1));
    if (hit && !scrolled) { scrolled = true; setTimeout(() => hit.scrollIntoView(), 300); }
  }
  const load = () => fetch("data/live-tests.json?t=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => { if (D) draw(D); }).catch(() => {});
  load(); setInterval(load, 60000);
})();
