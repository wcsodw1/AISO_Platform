/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   one timeline per GPU: what is running and what is next. Finished results are on Research and Benchmark Result. */
(() => {
  const $ = id => document.getElementById(id);
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* the day runs past midnight: 00:00–05:59 counts as the next day */
  let CUT = 12; /* D.cut: hours before it count as the next day; 0 = one plain day */
  const min = t => { const [h, m] = String(t).split(":").map(Number); return (h < CUT ? h + 24 : h) * 60 + m; };  /* overnight runs reach about 07:00 (three-card V6), so morning hours count as the next day */
  const ST = { done: ["Done", "完成"], run: ["Running", "執行中"], wait: ["Queued", "待執行"], fail: ["Failed", "失敗"], stop: ["Stopped", "已停止"] };
  const ARM = { llama: "llama.cpp", standard: "Standard", best: "Best setting", batch4096: "Batch 4096" };
  const armName = a => a.split(":").map(p => ARM[p] || ({ inkling: "Inkling 2 Mini", gemma26: "Gemma 4 26B", glimmer: "Muse Glimmer 30B" }[p] || p)).join(" · ");
  const RESULT = { arrive8k_basalt: "benchmark-result.html#engines", arrive8k_vllm_sglang: "benchmark-result.html#engines", rand_arrive_inkling: "benchmark-result.html#engines", rand_arrive_gemma: "benchmark-result.html#engines", coshare: "benchmark-result.html#engines", inkling_vllm_warm: "benchmark-result.html#engines", maya_multi: "benchmark-result.html#engines", dynamo: "benchmark-result.html#dynamo", optimize: "benchmark-result.html", glimmer: "benchmark-result.html", maya: "maya-report.html", tensorfold: "tensorfold-report.html", basalt: "basalt-report.html", kyojin: "kyojin-report.html" };
  const kIn = n => (n >= 1024 ? Math.round(n / 1024) + "K" : n);
  /* David 2026-12-14: 「有在測試時能直接跳入(機器 model 測試類型)確認」. A running item opens one view per model and engine: #key/arm, so the address can be shared. */
  const ENGINE = { llama: "llama.cpp", tensorfold: "TensorFold", basalt: "Basalt", magnitude: "Magnitude", maya: "Maya" };
  const armParts = a => { const [m, e] = String(a).split(":"); return [armName(m), e ? (ENGINE[e] || ARM[e] || e) : "llama.cpp"]; };
  const picked = () => location.hash.slice(1).split("/").map(decodeURIComponent);
  function jump(g, it) {
    if (it.status !== "run" || !(it.arms || []).length) return "";
    const [key, arm] = picked(), cells = it.cells || [];
    const btns = it.arms.map(a => { const [m, e] = armParts(a), n = cells.filter(c => c.arm === a).length, on = key === it.key && arm === a;
      return `<a class="lt-arm${on ? " on" : ""}" href="#${esc(on ? "" : it.key + "/" + a)}"><b>${esc(m)}</b><span>${esc(e)}</span><em>${bi(n ? `${n} done` : "no result yet", n ? `完成 ${n} 組` : "尚無結果")}</em></a>`; }).join("");
    return `<div class="lt-arms">${btns}</div>` + (key === it.key && it.arms.includes(arm) ? view(g, it, arm) : "");
  }
  function view(g, it, arm) {
    const [m, e] = armParts(arm), cells = it.cells || [], mine = cells.filter(c => c.arm === arm);
    const uniq = k => [...new Set(cells.map(c => c[k]))].sort((a, b) => a - b), nps = uniq("np"), ins = uniq("input");
    const table = !cells.length ? `<p class="lt-note">${bi("No result yet.", "尚無結果。")}</p>` :
      `<table class="lt-grid"><thead><tr><th>${bi("Requests at once", "併發數")}</th>${ins.map(n => `<th>${bi(`${kIn(n)} input`, `輸入 ${kIn(n)}`)}</th>`).join("")}</tr></thead><tbody>` +
      nps.map(p => `<tr><th>${p}</th>${ins.map(n => { const c = mine.find(x => x.np === p && x.input === n);
        return c ? `<td><b>${c.tok_s} tok/s</b><small>${bi(`first word ${c.ttft_s} s`, `首字 ${c.ttft_s} 秒`)}</small></td>` : `<td class="no">${bi("not yet", "尚未完成")}</td>`; }).join("")}</tr>`).join("") + "</tbody></table>";
    return `<div class="lt-view"><h3><span>${bi(`PRO 6000 · GPU ${g}`, `PRO 6000・第 ${g} 張卡`)}</span><i>｜</i>${esc(m)}（${esc(e)}）<i>｜</i><span>${bi("Speed test", "速度測試")}</span></h3>${table}</div>`;
  }
  function lane(all, t0, t1, now) {
    const g = { gpu: all.gpu, items: all.items.filter(i => i.status !== "done") };
    const W = t1 - t0, pos = t => Math.max(0, Math.min(100, (min(t) - t0) / W * 100));
    /* queued items without times (waiting for David's go) appear in the list only, not on the time line */
    const blks = g.items.filter(it => it.plan && !it.prev).map(it => {
      const a = it.start || it.plan[0], b = it.end || it.plan[1];
      const l = pos(a), w = Math.max(1.5, pos(b) - l);
      return `<div class="lt-blk ${it.status}" style="left:${l}%;width:${w}%" title="${esc(it.name_zh)} · ${a}–${b}${it.note_zh ? " · " + esc(it.note_zh) : ""}">${bi(esc(it.blk_en || it.name_en.replace(/ · .*$/, "").replace(/ \(.*\)$/, "")), esc(it.blk_zh || it.name_zh.replace(/・.*$/, "").replace(/（.*）$/, "")))}</div>`;
    }).join("");
    const ticks = []; for (let h = Math.ceil(t0 / 60); h * 60 <= t1; h++) ticks.push(`<span class="${h % 2 ? "odd" : ""}" style="left:${(h * 60 - t0) / W * 100}%">${h % 24}:00</span>`);
    const nowM = min(now), mark = nowM >= t0 && nowM <= t1 ? `<div class="lt-now" style="left:${(nowM - t0) / W * 100}%"></div>` : "";
    const list = g.items.map(it => {
      const link = it.status === "done" && RESULT[it.key] ? ` · <a href="${RESULT[it.key]}">${bi("Result", "看結果")}</a>` : "";
      const n = (it.cells || []).length ? ` · ${it.cells.length} cells` : "";
      const note = it.note_en || it.note_zh ? `<p class="lt-note">${bi(esc(it.note_en || it.note_zh), esc(it.note_zh || it.note_en))}</p>` : "";
      return `<div class="lt-li ${it.status}" title="${esc(it.note_zh || it.note_en || "")}">${bi(esc(it.name_en), esc(it.name_zh))} <em>${bi(`${ST[it.status][0]}${it.plan ? ` · ${it.start || it.plan[0]}–${it.end || it.plan[1]}` : ""}${n}`, ST[it.status][1] + (it.status === "run" && (it.cells || []).length ? `・已完成 ${it.cells.length} 組` : ""))}</em>${link}${note}${jump(all.gpu, it)}</div>`;
    }).join("");
    return `<section class="lt-lane"><h2>${bi("GPU " + g.gpu, "第 " + g.gpu + " 張卡")}</h2><div class="lt-track">${blks || `<p class="lt-idle">${g.items.some(i => i.status === "run") ? bi("Running; end time not given", "執行中；結束時間未提供") : g.items.length ? bi("Queued; starts when David gives the go", "已排，待 David 核准起跑") : bi("No test scheduled", "目前無排程")}</p>`}${mark}</div><div class="lt-axis">${ticks.join("")}</div><div class="lt-list">${list}</div></section>`;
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
  /* David 2026-12-15 「加上本週」: earlier days of this week, from D.week (one entry per day, newest first) */
  function week(D) {
    const days = (D.week || []).filter(d => d.date !== D.date && (d.items || []).length);
    if (!days.length) return "";
    const go = (href, en, zh) => (href ? `<a class="lt-btn" href="${esc(href)}">${bi(en, zh)}</a>` : "");
    const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], WZ = "日一二三四五六";
    return `<section class="lt-lane"><h2>${bi("Earlier this week", "本週完成")}</h2>` + days.map(d => {
      const w = new Date(d.date + "T12:00").getDay(), md = d.date.slice(5).replace("-", "/");
      return `<h3 class="lt-day">${bi(`${WD[w]} ${md}`, `${md}（${WZ[w]}）`)}</h3>` + d.items.map(it =>
        `<div class="lt-done${it.status === "fail" ? " fail" : ""}"><div class="lt-dhead"><h3>${bi(esc(it.name_en), esc(it.name_zh))}${it.status === "fail" ? ` <em class="lt-fail">${bi("Failed", "失敗")}</em>` : ""}</h3><div class="lt-btns">${go(it.result, "Benchmark Result →", "測試結果 →")}${go(it.report, "Research report →", "研究報告 →")}</div></div></div>`).join("");
    }).join("") + "</section>";
  }
  let last = null;
  function draw(D) {
    last = D;
    const items = D.gpus.flatMap(g => g.items.filter(i => (i.key !== "dynamo" && !i.pair) || g.gpu === D.gpus[0].gpu));
    const run = D.gpus.filter(g => g.items.some(i => i.status === "run")).length, done = items.filter(i => i.status === "done").length;
    const nowStr = new Date().toTimeString().slice(0, 5), today = new Date().toLocaleDateString("sv-SE");
    CUT = D.cut ?? 12;
    const stale = D.date !== today || min(nowStr) - min(D.updated) > 30;
    $("ltHead").innerHTML = `<b>${bi(`${run} ${run === 1 ? "card" : "cards"} running`, `${run} 張 GPU 執行中`)}</b><span>${bi(`${items.length} items today · ${done} done`, `本日 ${items.length} 項・已完成 ${done}`)}</span><span class="${stale ? "lt-stale" : ""}">${bi(`${esc(D.machine)} · data updated ${esc(D.date)} ${esc(D.updated)}${stale ? " · not live" : ""}`, `${esc(D.machine)}・資料更新 ${esc(D.date)} ${esc(D.updated)}${stale ? "・非即時" : ""}`)}</span>`;
    const shown = D.gpus.map(g => ({ items: g.items.filter(i => i.status !== "done") })).some(g => g.items.length) ? D.gpus.map(g => ({ items: g.items.filter(i => i.status !== "done") })) : D.gpus;
    const timed = shown.flatMap(g => g.items.filter(i => i.plan && !i.prev)), nowMin = min(D.updated);
    const starts = timed.map(i => min(i.start || i.plan[0])), ends = timed.map(i => min(i.end || i.plan[1]));
    const t0 = timed.length ? Math.floor(Math.min(...starts) / 60) * 60 : Math.floor(nowMin / 60) * 60, t1 = timed.length ? Math.ceil(Math.max(...ends) / 60) * 60 : t0 + 360;
    const mt = D.method ? `<details class="lt-method"><summary>${bi(esc(D.method.title[0]), esc(D.method.title[1]))}</summary><table>${D.method.rows.map(r => `<tr><th>${bi(esc(r[0][0]), esc(r[0][1]))}</th><td>${bi(esc(r[1][0]), esc(r[1][1]))}</td></tr>`).join("")}</table></details>` : "";
    $("ltLanes").innerHTML = mt + D.gpus.map(g => lane(g, t0, t1, D.updated)).join("");
    $("ltRun").innerHTML = ((D.later || []).length ? `<section class="lt-lane"><h2>${bi(...(D.later_title || ["Queued after these", "後續排隊"]))}</h2><div class="lt-list">${D.later.map(it => `<div class="lt-li ${it.tag ? "stop" : "wait"}">${bi(esc(it.name_en), esc(it.name_zh))} <em>${bi(...(it.tag || ["Queued", "待執行"]))}</em>${it.note_en || it.note_zh ? `<p class="lt-note">${bi(esc(it.note_en || it.note_zh), esc(it.note_zh || it.note_en))}</p>` : ""}</div>`).join("")}</div></section>` : "") + finished(D) + week(D);
    const hit = location.hash && document.getElementById(location.hash.slice(1));
    if (hit && !scrolled) { scrolled = true; setTimeout(() => hit.scrollIntoView(), 300); }
  }
  const load = () => fetch("data/live-tests.json?t=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => { if (D) draw(D); }).catch(() => {});
  addEventListener("hashchange", () => { if (last) { const y = scrollY; draw(last); scrollTo(0, y); } });
  load(); setInterval(load, 60000);
})();
