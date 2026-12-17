/* Live tests board: reads data/live-tests.json (snapshot of the PRO6000 test queues, refreshed every 10 min) and draws
   the current plan comes from data/research-schedule.json;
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
  /* David 2026-12-16 「這邊也太亂了 先更新成目前的安排 … 之前測的不用呈現 在最下面一個表格可以點擊展開即可」:
     the top is only the current plan (data/research-schedule.json, kept by the platform / test teams); everything already tested sits in one folded table. */
  const timed = r => /\d{1,2}:\d\d/.test(r.time_zh || "");
  const table = (title, rows) => rows.length ? `<section class="lt-lane"><h2>${title}</h2><table class="lt-plan"><thead><tr><th>${bi("Time", "時間")}</th><th>${bi("Test", "測試")}</th><th>${bi("Purpose", "目的")}</th></tr></thead><tbody>` +
    rows.map(r => `<tr><td>${bi(esc(r.time_en), esc(r.time_zh))}</td><td>${bi(esc(r.en), esc(r.zh))}</td><td>${bi(esc(r.what_en), esc(r.what_zh))}</td></tr>`).join("") + "</tbody></table></section>" : "";
  function plan(S, M) {
    /* David 2026-12-17 「要描述下這些測試是測什麼類型」: each test set names what it tests (from the Model Performance column notes, data/model-performance.json); the full note on hover */
    const ty = n => { const c = M && (M.cols || []).find(x => x.en === n); if (!c) return ""; const a = (c.tip_en || "").split(":")[0], b = (c.tip_zh || "").split("：")[0]; return a || b ? `<span class="lt-cap-ty" title="${esc(c.tip_zh || c.tip_en || "")}">${bi(esc(a || b), esc(b || a))}</span>` : ""; };
    const sec = k => ((S.sections || []).find(s => s.key === k) || {}).rows || [];
    /* R&D 2026-12-16 (David 「不是有兩張？？？」): count every GPU named in a running row; rows with "queue" form an ordered 接著跑 block */
    const all = [...sec("run"), ...sec("next")], queue = all.filter(r => r.queue).sort((a, b) => a.queue - b.queue);
    const run = sec("run").filter(r => timed(r) && !r.queue), next = sec("next").filter(r => timed(r) && !r.queue), hold = all.filter(r => !timed(r) && !r.queue);
    const cards = new Set(run.flatMap(r => [...(r.en || "").matchAll(/GPU\s*(\d+)/g)].map(m => m[1]))).size || run.length;
    $("ltHead").innerHTML = `<b>${(run.length ? bi(`${cards} ${cards === 1 ? "card" : "cards"} running`, `${cards} 張 GPU 執行中`) : bi("No GPU running now", "目前沒有 GPU 在跑"))}</b><span>${bi(`PRO6000 · plan updated ${esc(S.as_of)}`, `PRO6000・安排更新 ${esc(S.as_of)}`)}</span>`;
    /* R&D 2026-12-16 (David 「完整的能力測試呢？？？？」): the whole capability test as one grid, one row per test set */
    const C = S.cap, CS = { done: ["✓", "✓"], grade: ["Grading", "評分中"], run: ["Running", "進行中"], queue: ["Queued", "排隊"], dl: ["Awaiting download approval", "待下載同意"], conv: ["Convert, then run", "轉檔後跑"], dling: ["Downloading", "下載中"], conving: ["Converting", "轉檔中"], dlq: ["Downloaded · queued", "已下載・排隊"], cvq: ["Converted · queued", "已轉檔・排隊"], chk: ["Checking an unusual result", "結果異常，排查中"], rerun: ["Retesting", "重測中"] };
    const capCell = c => { const k = c[0], t = c[1] || ""; const zh = t.replace("half each", "各一半").replace("GPU 2, 3", "GPU 2、3").replace("no download needed", "不用下載").replace("original weights on host", "主機原始權重").replace("13 questions, result about 18:50", "13 題，約 18:50 出結果").replace("13-question trial from 18:23", "18:23 起試跑 13 題").replace("done about 18:55", "約 18:55 完成").replace("half each · about 20:30", "各一半・約 20:30").replace("420 questions", "420 題").replace("from 23:29", "23:29 起").replace("from 23:53", "23:53 起").replace("GPU 2 + 3 · from 23:58", "GPU 2＋3・23:58 起").replace("GPU 2, 3 · 50 each", "GPU 2、3 各 50 題").replace("with chat-format text", "改用對話格式文字").replace("GPU 2 · from 01:02", "GPU 2・01:02 起").replace("after the question sets", "跑完題庫後自動接著跑").replace("100 questions", "100 題").replace("question file, 1 MB", "題庫檔 1 MB").replace("after MMLU-Pro and LongBench v2", "排在 MMLU-Pro、LongBench v2 之後"); return `<td class="lt-c lt-c-${k}">${k === "done" ? `✓ ${esc(t)}` : bi(CS[k][0] + (t ? " (" + esc(t) + ")" : ""), CS[k][1] + (zh ? "（" + esc(zh) + "）" : ""))}</td>`; };
    const capTbl = C ? `<section class="lt-lane"><h2>${bi(esc(C.title[0]), esc(C.title[1]))} <small class="lt-cap-at">${esc(C.as_of)}</small></h2><table class="lt-plan lt-cap"><thead><tr><th>${bi("Test set", "測試集")}</th>${C.models.map(m => `<th>${esc(m)}</th>`).join("")}</tr></thead><tbody>` +
      C.tiers.map(t => `<tr class="lt-tier"><td colspan="${C.models.length + 1}">${bi(esc(t.en), esc(t.zh))}</td></tr>` + t.rows.map(r => `<tr><td><span class="lt-cap-nm">${esc(r[0])}</span>${ty(r[0])}${r[3] ? `<small class="lt-cap-rn">${bi(esc(r[3][0]), esc(r[3][1]))}</small>` : ""}</td>${r.slice(1, 3).map(capCell).join("")}</tr>`).join("")).join("") +
      `</tbody></table>${C.note ? `<p class="lt-cap-n">${bi(esc(C.note[0]), esc(C.note[1]))}</p>` : ""}</section>` : "";
    $("ltLanes").innerHTML = capTbl + table(bi("Now", "執行中"), run) + table(bi("Next", "接下來"), next) + table(bi("Scheduled", "已進入排程"), queue) +
      (hold.length ? `<details class="lt-method"><summary>${bi(`Waiting or paused (${hold.length})`, `等決定／暫停（${hold.length}）`)}</summary>${table("", hold)}</details>` : "");
  }
  function history(D) {
    const seen = new Set(), rows = [];
    const add = (date, it) => { const k = date + it.name_zh + it.status; if (!["done", "fail", "stop"].includes(it.status) || seen.has(k)) return; seen.add(k); rows.push({ date, it }); };
    D.gpus.forEach(g => g.items.forEach(i => add(D.date, i)));
    (D.week || []).forEach(d => (d.items || []).forEach(i => add(d.date, { status: "done", ...i })));
    rows.sort((a, b) => b.date.localeCompare(a.date) || min(b.it.end || "0:00") - min(a.it.end || "0:00"));
    const go = (href, en, zh) => (href ? `<a href="${esc(href)}">${bi(en, zh)}</a>` : "");
    const mt = D.method ? `<h3 class="lt-day">${bi(esc(D.method.title[0]), esc(D.method.title[1]))}</h3><table class="lt-plan">${D.method.rows.map(r => `<tr><th>${bi(esc(r[0][0]), esc(r[0][1]))}</th><td>${bi(esc(r[1][0]), esc(r[1][1]))}</td></tr>`).join("")}</table>` : "";
    $("ltRun").innerHTML = D.gpus.flatMap(g => g.items.filter(i => i.status === "run" && (i.arms || []).length).map(i => `<div class="lt-li run">${bi(esc(i.name_en), esc(i.name_zh))}${jump(g.gpu, i)}</div>`)).join("") +
      `<details class="lt-method" id="ltPast"><summary>${bi(`Earlier tests (${rows.length})`, `先前測過的紀錄（${rows.length}）`)}</summary><table class="lt-plan"><thead><tr><th>${bi("Date", "日期")}</th><th>${bi("Test", "測試")}</th><th>${bi("Status", "狀態")}</th></tr></thead><tbody>` +
      rows.map(({ date, it }) => `<tr id="${esc(it.key || "")}" title="${esc(it.note_zh || "")}"><td>${esc(date.slice(5).replace("-", "/"))}</td><td>${bi(esc(it.name_en), esc(it.name_zh))}</td><td class="${it.status}">${bi(...ST[it.status])} ${it.status === "done" ? go(it.result || RESULT[it.key], "Result →", "結果 →") + " " + go(it.report, "Report →", "報告 →") : ""}</td></tr>`).join("") +
      `</tbody></table><p class="lt-link">${go("two-card-sim.html", "Multi-card Slot simulation: script, setups and pass levels →", "多卡 Slot 模擬測試：劇本、配置與判定標準 →")}</p>${mt}</details>`;
  }
  let last = null, scrolled = false;
  function draw(D) {
    last = D;
    CUT = D.cut ?? 12;
    const open = $("ltPast") && $("ltPast").open;
    history(D);
    const hit = location.hash && document.getElementById(location.hash.slice(1));
    if (open || (hit && !scrolled)) $("ltPast").open = true;
    if (hit && !scrolled) { scrolled = true; setTimeout(() => hit.scrollIntoView(), 300); }
  }
  const get = f => fetch(`data/${f}?t=` + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const load = () => { Promise.all([get("research-schedule.json"), get("model-performance.json")]).then(([S, M]) => { if (S) plan(S, M); }); get("live-tests.json").then(D => { if (D) draw(D); }); };
  addEventListener("hashchange", () => { if (last) { const y = scrollY; draw(last); scrollTo(0, y); } });
  load(); setInterval(load, 60000);
})();
