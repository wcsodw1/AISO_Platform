/* Today's test report, read from data/test-report-<date>.json.
   Live Tests: <div id="ltReport" data-date="20261221"> → the whole table.
   A study page: <div id="trAddon" data-date="20261221" data-row="3" data-after="#rsExample"> → that row's results and gain, under the conclusion. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bi = (en, zh) => `<span class="lg-en">${en}</span><small class="zhs" data-lg="1">${zh}</small>`;
  const t = (o, k) => bi(esc(o[k + "_en"] || o[k + "_zh"]), esc(o[k + "_zh"]));
  /* PF_UI (R&D 2026-12-22, David 「？？」): a list field (array) is one bullet per line; long details go into folded Notes; numbers sit in small tables */
  const li = (en, zh) => `<ul class="tr-ul">${zh.map((z, i) => `<li>${bi(esc((en || [])[i] || z), esc(z))}</li>`).join("")}</ul>`;
  const tx = (o, k) => Array.isArray(o[k + "_zh"]) ? li(o[k + "_en"], o[k + "_zh"]) : t(o, k);
  const more = o => o.more_zh ? `<details class="tr-nt"><summary>Notes</summary>${li(o.more_en, o.more_zh)}</details>` : "";
  const dtab = d => `<table class="tr-dt"><caption>${t(d, "t")}</caption><thead><tr><th></th>${d.cols.map(c => `<th>${Array.isArray(c) ? bi(esc(c[0]), esc(c[1])) : esc(c)}</th>`).join("")}</tr></thead><tbody>${d.rows.map(x => { const num = v => parseFloat(String(v).replace(/[^\d.]/g, "")), ns = x.v.map(num).filter(v => !isNaN(v)), b = x.best === "lo" ? Math.min(...ns) : x.best === "hi" ? Math.max(...ns) : null; return `<tr><th scope="row">${bi(esc(x.en || x.zh), esc(x.zh))}</th>${x.v.map(v => `<td${b != null && num(v) === b ? ' class="tr-best"' : ""}>${esc(v)}</td>`).join("")}</tr>`; }).join("")}</tbody></table>`;
  const ST = { done: ["Done", "完成"], run: ["Running", "執行中"], queue: ["Queued", "排隊"], stop: ["Stopped", "停止"] };
  const load = day => fetch(`data/test-report-${day}.json?t=${Date.now()}`).then(r => r.json());
  const st = r => {
    const s = ST[r.status] || [r.status, r.status];
    let en = r.status_en || r.status_zh || s[0], zh = r.status_zh || s[1];
    if (r.progress) { const p = Math.round(r.progress[0] / r.progress[1] * 100), a = r.approx ? "about " : "", az = r.approx ? "約 " : ""; en += ` (${a}${r.progress[0]}/${r.progress[1]}, ${p}%)`; zh += `（${az}${r.progress[0]}/${r.progress[1]}，${p}%）`; }
    if (r.start && r.status === "run") { en += `, started ${r.start}`; zh += `，${r.start} 開始`; }
    if (r.time) { en += r.status === "done" ? ` ${r.time}` : `, expected about ${r.time}`; zh += r.status === "done" ? ` ${r.time}` : `，預計 ${r.time}`; }
    if (r.time_note_zh) { en += ` (${r.time_note_en || r.time_note_zh})`; zh += `（${r.time_note_zh}）`; }
    return `<span class="tr-st tr-${esc(r.status)}">${bi(esc(en), esc(zh))}</span>`;
  };
  const data = r => (r.dtables || []).map(dtab).join("") + (r.data_zh ? tx(r, "data") : (r.dtables ? "" : "—")) + more(r);
  const gain = r => {
    const g = r.gain; if (!g) return "—"; if (g.na_zh) return `<span class="tr-na">${t(g, "na")}</span>`;
    const tb = g.table ? `<table class="tr-mt"><thead><tr>${g.table.head_zh.map((z, i) => `<th>${bi(esc(g.table.head_en[i] || z), esc(z))}</th>`).join("")}</tr></thead><tbody>${g.table.rows.map(x => `<tr><td>${esc(x[0])}</td><td>${bi(esc(x[2]), esc(x[1]))}</td><td class="tr-x">${esc(x[3])}</td></tr>`).join("")}</tbody></table>` : "";
    return (g.lead_zh ? `<div class="tr-lead">${tx(g, "lead")}</div>` : "") + tb + (g.lines || []).map(l => `<div class="tr-gl"><b>${t(l, "lab")}${l.pre_zh ? ` <em class="tr-pre">${t(l, "pre")}</em>` : ""}</b>${(l.items || []).map(i => `<span class="tr-gi">${bi(esc(i.en || i.zh), esc(i.zh))}${i.v ? ` <em class="tr-v ${i.good === true ? "up" : i.good === false ? "down" : "flat"}">${esc(i.v)}</em>` : ""}</span>`).join("")}${l.note_zh ? `<small class="tr-gn">${tx(l, "note")}</small>` : ""}${more(l)}</div>`).join("") + (g.tail_zh ? `<small class="tr-gn">${tx(g, "tail")}</small>` : "") + more(g);
  };
  /* first-word p95 by users, one line per engine, dashed bar line (R&D 2026-12-21, Basalt) */
  const lineChart = c => {
    const W = 520, H = 280, L = 50, R = 16, T = 20, B = 34, xs = c.x, n = xs.length;
    const ymax = Math.max(c.thr || 0, ...c.series.flatMap(s => s.v.filter(v => v != null))) * 1.08;
    const X = i => L + (W - L - R) * i / (n - 1), Y = v => T + (H - T - B) * (1 - v / ymax);
    const col = ["#e8b44a", "#9aa3ad", "#6fdc9a"], used = c.thr ? [Y(c.thr) + 20] : [];
    let g = `<line x1="${L}" y1="${Y(0)}" x2="${W - R}" y2="${Y(0)}" stroke="rgba(243,239,229,.3)"/>`;
    xs.forEach((x, i) => { g += `<text x="${X(i)}" y="${H - B + 22}" text-anchor="middle" font-size="16" fill="#cfc8b8">${x}</text>`; });
    if (c.thr) g += `<line x1="${L}" y1="${Y(c.thr)}" x2="${W - R}" y2="${Y(c.thr)}" stroke="#ef8f78" stroke-dasharray="6 4"/><text x="${W - R}" y="${Y(c.thr) + 20}" text-anchor="end" font-size="16" fill="#ef8f78">${esc(c.thrl)}</text>`;
    c.series.forEach((s, k) => {
      const pts = s.v.map((v, i) => v == null ? null : [X(i), Y(v), v]).filter(Boolean);
      g += `<polyline points="${pts.map(p => p[0] + "," + p[1]).join(" ")}" fill="none" stroke="${col[k]}" stroke-width="2.5"/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${col[k]}"/>`).join("");
      const last = pts[pts.length - 1]; const ok = y => y > T + 12 && y < Y(0) - 4 && !used.some(u => Math.abs(u - y) < 18); let ly = [-10, 24, -28, -46, 42, -64].map(d => last[1] + d).find(ok); if (ly == null) ly = last[1] - 10; used.push(ly); g += `<text x="${Math.min(last[0], W - R - 4)}" y="${ly}" text-anchor="end" font-size="16" font-weight="700" fill="${col[k]}">${esc(last[2])}</text>`;
    });
    return `<figure class="tr-ch"><figcaption>${t(c, "t")}</figcaption><p class="tr-key">${c.series.map((s, k) => `<span><i style="background:${col[k]}"></i>${esc(s.name)}</span>`).join("")}</p><div class="tr-chs"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.t_zh)}">${g}</svg></div><p class="tr-xl">${bi("Users at once →", "同時使用人數 →")} · <span style="color:#ef8f78">${bi("dashed = 5 s bar", "虛線＝門檻 5 秒")}</span></p></figure>`;
  };
  const lang = el => { if (window.AISOLang && AISOLang.apply) AISOLang.apply(el); };

  const box = document.getElementById("ltReport");
  if (box) load(box.dataset.date || "20261221").then(D => {
    const md = D.date.slice(5).replace("-", "/"), done = D.rows.filter(r => r.status === "done").length;
    const name = r => `<b>${t(r, "name")}</b>${r.page ? `<br><a href="${esc(r.page)}">${bi("Study page →", "研究報告 →")}</a>` : ""}`;
    box.innerHTML = `<section class="tr">
      <h2>${bi(`Today's test report ${md}`, `今日測試報告 ${md}`)}</h2>
      <p class="tr-sub">${bi(esc(D.machine_en), esc(D.machine_zh))} · ${bi(`${done}/${D.rows.length} done · last updated ${esc(D.updated)}`, `完成 ${done}/${D.rows.length}・最後更新 ${esc(D.updated)}`)}${D.eta_zh ? " · " + t(D, "eta") : ""}</p>
      <div class="tr-wrap"><table class="tr-t"><thead><tr><th>#</th><th>${bi("Study", "研究名稱")}</th><th>${bi("What it answers", "研究功能（要回答什麼）")}</th><th>${bi("Status", "狀態")}</th><th>${bi("Results", "完成數據")}</th><th>${D.gain_head_zh ? t(D, "gain_head") : bi("Gain", "優化效益")}</th></tr></thead><tbody>${
        D.rows.map(r => `<tr class="tr-r-${esc(r.status)}"><td>${r.n}</td><td class="tr-nm">${name(r)}</td><td>${tx(r, "goal")}</td><td>${st(r)}</td><td>${data(r)}</td><td>${gain(r)}</td></tr>`).join("")}</tbody></table></div>
      <details class="tr-notes" open><summary>${bi("Notes · common conditions", "Notes・共同條件")}</summary><ul>${
        D.notes_zh.map((z, i) => `<li>${bi(esc((D.notes_en || [])[i] || z), esc(z))}</li>`).join("")}</ul></details>
    </section>`;
    lang(box);
  }).catch(() => { box.innerHTML = ""; });

  const add = document.getElementById("trAddon");
  if (add) load(add.dataset.date || "20261221").then(D => {
    const r = D.rows.find(x => String(x.n) === add.dataset.row); if (!r || (r.status !== "done" && !r.data_zh)) return;   /* a row still running shows once its first part has verified data */
    const md = D.date.slice(5).replace("-", "/");
    add.innerHTML = `<section class="tr tr-add">
      <h2>${add.dataset.hZh ? bi(add.dataset.hEn, add.dataset.hZh) : bi(`${md} follow-up test (PRO6000 GPU 7)`, `${md} 補測（PRO6000 GPU 7）`)}</h2>${add.dataset.hZh ? `<p class="tr-sub">${bi(`${md} follow-up test (PRO6000 GPU 7)`, `${md} 補測（PRO6000 GPU 7）`)}</p>` : ""}
      <p class="tr-sub">${t(r, "name")} · ${st(r)}</p>
      <div class="tr-sub">${tx(r, "goal")}</div>
      <div class="tr-wrap"><table class="tr-t"><thead><tr><th>${bi("Results", "完成數據")}</th><th>${D.gain_head_zh ? t(D, "gain_head") : bi("Gain", "優化效益")}</th></tr></thead><tbody><tr><td>${data(r)}</td><td>${gain(r)}</td></tr></tbody></table></div>${r.charts ? `<div class="tr-chg">${r.charts.map(lineChart).join("")}</div>${r.charts_note_zh ? `<div class="tr-gn tr-chn">${tx(r, "charts_note")}</div>` : ""}` : ""}
      <p class="tr-src">${bi("Common conditions and the rest of today's tests:", "共同條件與今日其他測試：")} <a href="live-tests.html#ltReport">${bi(`Today's test report ${md} →`, `今日測試報告 ${md} →`)}</a></p>
    </section>`;
    /* David 2026-12-22 「這邊其實是重點」: data-before puts the block above the example instead of under it */
    const place = () => { const a = document.querySelector(add.dataset.before || add.dataset.after || "#rsExample"); if (a && a.parentNode) { add.dataset.before ? a.before(add) : a.after(add); if (add.dataset.foldZh && !a.closest(".tr-fold")) { const d = document.createElement("details"); d.className = "tr-fold"; d.innerHTML = `<summary>${bi(add.dataset.foldEn, add.dataset.foldZh)}</summary>`; a.before(d); d.appendChild(a); lang(d); } return true; } return false; };
    if (!place()) { const mo = new MutationObserver(() => { if (place()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 15000); }
    lang(add);
  }).catch(() => {});
})();
