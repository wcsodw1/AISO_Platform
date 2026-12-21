/* Today's test report: reads data/test-report-<date>.json, renders at the top of Live Tests */
(function () {
  const box = document.getElementById("ltReport"); if (!box) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bi = (en, zh) => `<span class="lg-en">${en}</span><small class="zhs" data-lg="1">${zh}</small>`;
  const t = (o, k) => bi(esc(o[k + "_en"] || o[k + "_zh"]), esc(o[k + "_zh"]));
  const ST = { done: ["Done", "完成"], run: ["Running", "執行中"], queue: ["Queued", "排隊"], stop: ["Stopped", "停止"] };
  const day = (box.dataset.date || "20261221");
  fetch(`data/test-report-${day}.json?t=${Date.now()}`).then(r => r.json()).then(D => {
    const md = D.date.slice(5).replace("-", "/");
    const st = r => {
      const s = ST[r.status] || [r.status, r.status];
      let en = r.status_en || r.status_zh || s[0], zh = r.status_zh || s[1];
      if (r.progress) { const p = Math.round(r.progress[0] / r.progress[1] * 100); const a = r.approx ? "about " : "", az = r.approx ? "約 " : ""; en += ` (${a}${r.progress[0]}/${r.progress[1]}, ${p}%)`; zh += `（${az}${r.progress[0]}/${r.progress[1]}，${p}%）`; }
      if (r.time) { en += r.status === "done" ? ` ${r.time}` : `, about ${r.time}`; zh += r.status === "done" ? ` ${r.time}` : `，約 ${r.time}`; }
      if (r.start && r.status === "run") { en += `, started ${r.start}`; zh += `，${r.start} 開始`; }
      if (r.time_note_zh) { en += ` (${r.time_note_en || r.time_note_zh})`; zh += `（${r.time_note_zh}）`; }
      return `<span class="tr-st tr-${esc(r.status)}">${bi(esc(en), esc(zh))}</span>`;
    };
    const data = r => r.data_zh ? t(r, "data") + (r.href ? ` <a class="tr-lk" href="${esc(r.href)}">${bi("Report →", "報告 →")}</a>`: "") : "—";
    const gain = r => { const g = r.gain; if (!g) return "—"; if (g.na_zh) return `<span class="tr-na">${t(g, "na")}</span>`;
      return (g.lines || []).map(l => `<div class="tr-gl"><b>${t(l, "lab")}</b>${(l.items || []).map(i => `<span class="tr-gi">${bi(esc(i.en || i.zh), esc(i.zh))}${i.v ? ` <em class="tr-v ${i.good === true ? "up" : i.good === false ? "down" : "flat"}">${esc(i.v)}</em>` : ""}</span>`).join("")}${l.note_zh ? `<small class="tr-gn">${t(l, "note")}</small>` : ""}</div>`).join("") + (g.tail_zh ? `<small class="tr-gn">${t(g, "tail")}</small>` : ""); };
    const done = D.rows.filter(r => r.status === "done").length;
    box.innerHTML = `<section class="tr">
      <h2>${bi(`Today's test report ${md}`, `今日測試報告 ${md}`)}</h2>
      <p class="tr-sub">${bi(esc(D.machine_en), esc(D.machine_zh))} · ${bi(`${done}/${D.rows.length} done · last updated ${esc(D.updated)}`, `完成 ${done}/${D.rows.length}・最後更新 ${esc(D.updated)}`)}${D.eta_zh ? " · " + t(D, "eta") : ""}</p>
      <div class="tr-wrap"><table class="tr-t"><thead><tr><th>#</th><th>${bi("Study", "研究名稱")}</th><th>${bi("What it answers", "研究功能（要回答什麼）")}</th><th>${bi("Status", "狀態")}</th><th>${bi("Results", "完成數據")}</th><th>${D.gain_head_zh ? t(D, "gain_head") : bi("Gain", "優化效益")}</th></tr></thead><tbody>${
        D.rows.map(r => `<tr class="tr-r-${esc(r.status)}"><td>${r.n}</td><td><b>${t(r, "name")}</b></td><td>${t(r, "goal")}</td><td>${st(r)}</td><td>${data(r)}</td><td>${gain(r)}</td></tr>`).join("")}</tbody></table></div>
      <details class="tr-notes" open><summary>${bi("Notes · common conditions", "Notes・共同條件")}</summary><ul>${
        D.notes_zh.map((z, i) => `<li>${bi(esc((D.notes_en || [])[i] || z), esc(z))}</li>`).join("")}</ul></details>
    </section>`;
    if (window.AISOLang && AISOLang.apply) AISOLang.apply(box);
  }).catch(() => { box.innerHTML = ""; });
})();
