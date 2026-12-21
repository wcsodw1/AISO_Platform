/* Today's test report, read from data/test-report-<date>.json.
   Live Tests: <div id="ltReport" data-date="20261221"> → the whole table.
   A study page: <div id="trAddon" data-date="20261221" data-row="3" data-after="#rsExample"> → that row's results and gain, under the conclusion. */
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bi = (en, zh) => `<span class="lg-en">${en}</span><small class="zhs" data-lg="1">${zh}</small>`;
  const t = (o, k) => bi(esc(o[k + "_en"] || o[k + "_zh"]), esc(o[k + "_zh"]));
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
  const data = r => r.data_zh ? t(r, "data") : "—";
  const gain = r => {
    const g = r.gain; if (!g) return "—"; if (g.na_zh) return `<span class="tr-na">${t(g, "na")}</span>`;
    const tb = g.table ? `<table class="tr-mt"><thead><tr>${g.table.head_zh.map((z, i) => `<th>${bi(esc(g.table.head_en[i] || z), esc(z))}</th>`).join("")}</tr></thead><tbody>${g.table.rows.map(x => `<tr><td>${esc(x[0])}</td><td>${bi(esc(x[2]), esc(x[1]))}</td><td class="tr-x">${esc(x[3])}</td></tr>`).join("")}</tbody></table>` : "";
    return (g.lead_zh ? `<p class="tr-lead">${t(g, "lead")}</p>` : "") + tb + (g.lines || []).map(l => `<div class="tr-gl"><b>${t(l, "lab")}${l.pre_zh ? ` <em class="tr-pre">${t(l, "pre")}</em>` : ""}</b>${(l.items || []).map(i => `<span class="tr-gi">${bi(esc(i.en || i.zh), esc(i.zh))}${i.v ? ` <em class="tr-v ${i.good === true ? "up" : i.good === false ? "down" : "flat"}">${esc(i.v)}</em>` : ""}</span>`).join("")}${l.note_zh ? `<small class="tr-gn">${t(l, "note")}</small>` : ""}</div>`).join("") + (g.tail_zh ? `<small class="tr-gn">${t(g, "tail")}</small>` : "");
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
        D.rows.map(r => `<tr class="tr-r-${esc(r.status)}"><td>${r.n}</td><td class="tr-nm">${name(r)}</td><td>${t(r, "goal")}</td><td>${st(r)}</td><td>${data(r)}</td><td>${gain(r)}</td></tr>`).join("")}</tbody></table></div>
      <details class="tr-notes" open><summary>${bi("Notes · common conditions", "Notes・共同條件")}</summary><ul>${
        D.notes_zh.map((z, i) => `<li>${bi(esc((D.notes_en || [])[i] || z), esc(z))}</li>`).join("")}</ul></details>
    </section>`;
    lang(box);
  }).catch(() => { box.innerHTML = ""; });

  const add = document.getElementById("trAddon");
  if (add) load(add.dataset.date || "20261221").then(D => {
    const r = D.rows.find(x => String(x.n) === add.dataset.row); if (!r || r.status !== "done") return;
    const md = D.date.slice(5).replace("-", "/");
    add.innerHTML = `<section class="tr tr-add">
      <h2>${bi(`${md} follow-up test (PRO6000 GPU 7)`, `${md} 補測（PRO6000 GPU 7）`)}</h2>
      <p class="tr-sub">${t(r, "name")} · ${st(r)}</p>
      <p class="tr-sub">${t(r, "goal")}</p>
      <div class="tr-wrap"><table class="tr-t"><thead><tr><th>${bi("Results", "完成數據")}</th><th>${D.gain_head_zh ? t(D, "gain_head") : bi("Gain", "優化效益")}</th></tr></thead><tbody><tr><td>${data(r)}</td><td>${gain(r)}</td></tr></tbody></table></div>
      <p class="tr-src">${bi("Common conditions and the rest of today's tests:", "共同條件與今日其他測試：")} <a href="live-tests.html#ltReport">${bi(`Today's test report ${md} →`, `今日測試報告 ${md} →`)}</a></p>
    </section>`;
    const place = () => { const a = document.querySelector(add.dataset.after || "#rsExample"); if (a && a.parentNode) { a.after(add); return true; } return false; };
    if (!place()) { const mo = new MutationObserver(() => { if (place()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 15000); }
    lang(add);
  }).catch(() => {});
})();
