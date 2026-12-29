/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   today's schedule comes from its "today" field (tools/live_tests.py); finished work is grouped by month and week;
   earlier tests sit in one folded table. Finished results are on Research and Benchmark Result. */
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
  /* David 2026-12-18 「請每個完成都更新 live test」「最上面要呈現排成」「完成的放最下面的完成類型 by 月跟週」「每週的選項」:
     top = today's schedule (data/live-tests.json → today; only running and queued, per card; tools/live_tests.py updates it);
     middle = results of what is running now; bottom = finished work by month, then week tabs with the change against the week before. */
  const capOf = (S, M) => {
    /* the 12/17 capability grid, shown inside its finished item */
    const C = S && S.cap; if (!C) return "";
    const ty = n => { const c = M && (M.cols || []).find(x => x.en === n); if (!c) return ""; const a = (c.tip_en || "").split(":")[0], b = (c.tip_zh || "").split("：")[0]; return a || b ? `<span class="lt-cap-ty" title="${esc(c.tip_zh || c.tip_en || "")}">${bi(esc(a || b), esc(b || a))}</span>` : ""; };
    const cell = c => `<td class="lt-c lt-c-${c[0]}">${c[0] === "done" ? "✓ " : ""}${esc(c[1] || "")}</td>`;
    return `<table class="lt-plan lt-cap"><thead><tr><th>${bi("Test set", "測試集")}</th>${C.models.map(m => `<th>${esc(m)}</th>`).join("")}</tr></thead><tbody>` +
      C.tiers.map(t => t.rows.map(r => `<tr><td><span class="lt-cap-nm">${esc(r[0])}</span>${ty(r[0])}${r[3] ? `<small class="lt-cap-rn">${bi(esc(r[3][0]), esc(r[3][1]))}</small>` : ""}</td>${r.slice(1, 3).map(cell).join("")}</tr>`).join("")).join("") + "</tbody></table>";
  };
  const TS = { done: ["Done", "完成"], run: ["Running", "執行中"], queue: ["Queued", "排隊"], hold: ["Awaiting decision", "待決定"] };
  const now = () => new Date();
  const at = (d, t) => new Date(`${d}T${(t || "00:00").padStart(5, "0")}:00+08:00`);
  function today(D) {
    const T = D.today; if (!T) return;
    document.querySelectorAll("[data-today]").forEach(td => { const r = (T.rows || []).find(x => String(x.n) === td.dataset.today); if (r && r.note_zh) td.innerHTML = `<span class="lg-en">${esc(r.note_en || r.note_zh)}</span><small class="zhs" data-lg="1">${esc(r.note_zh)}</small>`; });
    const lk = document.querySelectorAll("[data-live-link]");
    if (lk.length) fetch("_internal-muse-out/progress.json", { cache: "no-store" }).then(r => r.ok ? r : fetch("data/live-run/progress.json", { cache: "no-store" })).then(r => { if (r.ok) lk.forEach(a => a.hidden = false); }).catch(() => {});
    const rows = (T.rows || []).filter(r => r.status !== "done" && r.status !== "skip"), running = rows.filter(r => r.status === "run");
    const cards = new Set(running.map(r => r.gpu)).size;
    const old = running.length && now() - at(T.date, T.updated) > 3600e3;
    $("ltHead").innerHTML = `<b>${running.length ? bi(`${cards} ${cards === 1 ? "card" : "cards"} running`, `${cards} 張 GPU 執行中`) : bi("No GPU running now", "目前沒有 GPU 在跑")}</b>` +
      `<span>${bi(`${esc(T.machine || "PRO6000")} · last updated ${esc(T.date)} ${esc(T.updated)}`, `${esc(T.machine || "PRO6000")}・最後更新 ${esc(T.date)} ${esc(T.updated)}`)}</span>` +
      (old ? `<span class="lt-stale">${bi(`Data may be out of date (last updated ${esc(T.updated)})`, `資料可能過時（最後更新 ${esc(T.updated)}）`)}</span>` : "");
    /* David 12/29「這樣才能區分不同機器」: group by machine + GPU, so PRO6000 and PRO6000-HPE-2 never share a table */
    const mOf = r => r.machine || T.machine || "PRO6000", gk = r => mOf(r) + "|" + r.gpu;
    const gpus = [...new Set(rows.map(gk))].sort((a, b) => a.split("|")[0].localeCompare(b.split("|")[0]) || (+a.split("|")[1]) - (+b.split("|")[1]));
    $("ltToday").innerHTML = `<section class="lt-lane"><h2>${bi(`Today's schedule (${esc(T.date.slice(5).replace("-", "/"))})`, `今日排程（${esc(T.date.slice(5).replace("-", "/"))}）`)}</h2>` +
      (gpus.length ? gpus.map(g => `<h3 class="lt-day">${bi(`${esc(g.split("|")[0])} · GPU ${esc(g.split("|")[1])}`, `${esc(g.split("|")[0])}・GPU ${esc(g.split("|")[1])}`)}</h3><table class="lt-plan lt-today"><thead><tr><th>${bi("Item", "項目")}</th><th>${bi("Status", "狀態")}</th><th>${bi("Start", "開始")}</th><th>${bi("Expected end", "預計完成")}</th></tr></thead><tbody>` +
        rows.filter(r => gk(r) === g).map(r => `<tr><td>${bi(esc(r.en), esc(r.zh))}${r.note_zh ? `<small class="lt-tn">${bi(esc(r.note_en || r.note_zh), esc(r.note_zh))}</small>` : ""}${r.href ? `<a class="lt-live" href="${esc(r.href)}">${bi(r.status === "run" ? "Live results →" : "Results →", r.status === "run" ? "看即時結果 →" : "看結果 →")}</a>` : ""}</td><td class="lt-s-${r.status}">${bi(...TS[r.status])}</td><td>${esc(r.start || "—")}</td><td>${r.end ? bi(`about ${esc(r.end)}`, `約 ${esc(r.end)}`) : "—"}</td></tr>`).join("") + "</tbody></table>").join("")
        : `<p class="lt-note">${bi("Nothing scheduled for today.", "今日沒有排程。")}</p>`) + "</section>";
  }
  /* every finished item: {d: "YYYY-MM-DD", t, zh, en, gpu, res, href, cap} */
  function finished(D, S, M) {
    const out = [], seen = new Set(), put = o => { const k = o.d + (o.zh || "").slice(0, 24); if (seen.has(k)) return; seen.add(k); out.push(o); };
    const T = D.today || {};
    (T.rows || []).filter(r => r.status === "done" || r.status === "skip").forEach(r => put({ d: T.date, t: r.end, zh: r.zh, en: r.en, gpu: r.gpu, m: r.machine, href: r.href, res: r.status === "skip" ? ["Skipped" + (r.note_en ? ": " + r.note_en : ""), "跳過" + (r.note_zh ? "：" + r.note_zh : "")] : [r.note_en || "", r.note_zh || ""], href: r.href }));
    const sec = k => ((S && S.sections || []).find(s => s.key === k) || {}).rows || [];
    sec("done").forEach(r => { const m = (r.time_zh || "").match(/(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}:\d\d))?/); if (!m) return;
      put({ d: `2026-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`, t: m[3] || "", zh: r.zh, en: r.en, gpu: "", res: [r.what_en || "", r.what_zh || ""], href: r.href }); });
    if (S && S.cap) put({ d: "2026-12-17", t: "08:00", zh: S.cap.title[1], en: S.cap.title[0], gpu: "2、3", res: ["", ""], href: "research.html#cat-models", cap: capOf(S, M) });
    D.gpus.forEach(g => g.items.filter(i => i.status === "done").forEach(i => put({ d: D.date, t: i.end, zh: i.name_zh, en: i.name_en, gpu: g.gpu, m: i.machine, res: [i.note_en || "", i.note_zh || ""], href: i.result || RESULT[i.key] })));
    (D.week || []).forEach(w => (w.items || []).forEach(i => put({ d: w.date, t: i.end, zh: i.name_zh, en: i.name_en, gpu: i.gpu || "", m: i.machine, res: [i.note_en || "", i.note_zh || ""], href: i.report || i.result })));
    return out.sort((a, b) => (b.d + (b.t || "")).localeCompare(a.d + (a.t || "")));
  }
  const monday = d => { const x = new Date(d + "T00:00:00+08:00"), w = (x.getUTCDay() + 6) % 7; /* +08:00 midnight is the previous UTC day */
    const y = new Date(x.getTime() + 8 * 3600e3); const k = (y.getUTCDay() + 6) % 7; y.setUTCDate(y.getUTCDate() - k); return y.toISOString().slice(0, 10); };
  const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
  const plus = (s, n) => { const y = new Date(s + "T00:00:00Z"); y.setUTCDate(y.getUTCDate() + n); return y.toISOString().slice(0, 10); };
  let pick = {};
  function done(D, S, M) {
    const all = finished(D, S, M), thisWk = monday(new Date(now().getTime() + 8 * 3600e3).toISOString().slice(0, 10));
    const months = [...new Set(all.map(o => o.d.slice(0, 7)))].sort().reverse();
    const wk = {}; all.forEach(o => (wk[monday(o.d)] = wk[monday(o.d)] || []).push(o));
    const row = o => `<tr><td>${esc(md(o.d))}${o.t ? " " + esc(o.t) : ""}</td><td>${bi(esc(o.en), esc(o.zh))}${o.cap ? `<details class="lt-capd"><summary>${bi("Show the scores", "看各項分數")}</summary>${o.cap}</details>` : ""}</td><td>${o.m ? esc(o.m) : "—"}</td><td>${o.gpu !== "" && o.gpu != null ? esc("GPU " + o.gpu) : "—"}</td><td>${o.res[1] ? bi(esc(o.res[0] || o.res[1]), esc(o.res[1])) : "—"}</td><td>${o.href ? `<a href="${esc(o.href)}">${bi("Report", "報告")}</a>` : ""}</td></tr>`;
    const panel = w => { const items = wk[w] || [], prev = (wk[plus(w, -7)] || []).length, n = items.length, diff = n - prev;
      const reps = [...new Set(items.filter(o => o.href && /report|result/.test(o.href)).map(o => o.zh.split(/[（(：]/)[0]))].slice(0, 6);
      return `<p class="lt-wsum">${prev ? bi(`${n} finished this week · ${diff >= 0 ? "+" : "−"}${Math.abs(diff)} vs the week before`, `本週完成 ${n} 項・和上週比 ${diff >= 0 ? "+" : "−"}${Math.abs(diff)}`) : bi(`${n} finished this week · no record for the week before`, `本週完成 ${n} 項・上週無紀錄`)}${reps.length ? `<br><span class="lg-en">New results: ${esc(reps.join(", "))}</span><small class="zhs" data-lg="1">新增結果：${esc(reps.join("、"))}</small>` : ""}</p>` +
        `<table class="lt-plan lt-done"><thead><tr><th>${bi("Finished", "完成")}</th><th>${bi("Item", "項目")}</th><th>${bi("Machine", "機器")}</th><th>${bi("Card", "卡")}</th><th>${bi("Result", "結果")}</th><th></th></tr></thead><tbody>${items.map(row).join("")}</tbody></table>`; };
    $("ltDone").innerHTML = `<section class="lt-lane"><h2>${bi("Finished", "已完成")}</h2>` + months.map(m => {
      const ws = Object.keys(wk).filter(w => w.slice(0, 7) === m || plus(w, 6).slice(0, 7) === m).filter(w => wk[w].some(o => o.d.slice(0, 7) === m)).sort();
      const cnt = all.filter(o => o.d.slice(0, 7) === m).length, sel = pick[m] || (ws.includes(thisWk) ? thisWk : ws[ws.length - 1]);
      return `<details class="lt-month" data-m="${m}"${m === thisWk.slice(0, 7) || ws.includes(thisWk) ? " open" : ""}><summary>${bi(`${m}: ${cnt} finished`, `${m}：完成 ${cnt} 項`)}</summary><div class="lt-wtabs" role="tablist">` +
        ws.map(w => `<button type="button" role="tab" class="lt-wtab${w === sel ? " on" : ""}" aria-selected="${w === sel}" data-m="${m}" data-w="${w}">${esc(md(w))}–${esc(md(plus(w, 6)))}</button>`).join("") + `</div>${panel(sel)}</details>`;
    }).join("") + "</section>";
    $("ltDone").querySelectorAll(".lt-wtab").forEach(b => b.onclick = () => { pick[b.dataset.m] = b.dataset.w; done(D, S, M); });
  }
  function history(D) {
    const go = (href, en, zh) => (href ? `<a href="${esc(href)}">${bi(en, zh)}</a>` : "");
    const mt = D.method ? `<details class="lt-method"><summary>${bi(esc(D.method.title[0]), esc(D.method.title[1]))}</summary><table class="lt-plan">${D.method.rows.map(r => `<tr><th>${bi(esc(r[0][0]), esc(r[0][1]))}</th><td>${bi(esc(r[1][0]), esc(r[1][1]))}</td></tr>`).join("")}</table><p class="lt-link">${go("two-card-sim.html", "Multi-card Slot simulation: script, setups and pass levels →", "多卡 Slot 模擬測試：劇本、配置與判定標準 →")}</p></details>` : "";
    const runs = D.gpus.flatMap(g => g.items.filter(i => i.status === "run" && (i.arms || []).length).map(i => `<div class="lt-li run">${bi(esc(i.name_en), esc(i.name_zh))}${jump(g.gpu, i)}</div>`)).join("");
    $("ltRun").innerHTML = (runs ? `<section class="lt-lane"><h2>${bi("Results so far (running now)", "今天正在跑的結果")}</h2>${runs}</section>` : "");
    $("ltMethod").innerHTML = mt;
  }
  let last = null, scrolled = false, SM = [null, null];
  function draw(D) {
    last = D;
    CUT = D.cut ?? 12;
    today(D); history(D); done(D, SM[0], SM[1]);
    const hit = location.hash && document.getElementById(location.hash.slice(1));
    if (hit && !scrolled) { scrolled = true; setTimeout(() => hit.scrollIntoView(), 300); }
  }
  const get = f => fetch(`data/${f}?t=` + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const load = () => Promise.all([get("live-tests.json"), get("research-schedule.json"), get("model-performance.json")]).then(([D, S, M]) => { SM = [S, M]; if (D) draw(D); });
  addEventListener("hashchange", () => { if (last) { const y = scrollY; draw(last); scrollTo(0, y); } });
  load(); setInterval(load, 60000);
})();
