/* Multi-card Slot simulation: live tracking (TPI-Admin 12/16). Source: data/live-tests.json, kept current from the test team's queue. */
(() => {
  const box = document.getElementById("tcTrack"); if (!box) return;
  const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const bi = (en, zh) => `<span class="lg-en">${esc(en)}</span><small class="zhs" data-lg="1">${esc(zh)}</small>`;
  let CUT = 3; const mins = t => { const [h, m] = String(t).split(":").map(Number); return (h < CUT ? h + 24 : h) * 60 + m; };
  fetch("data/live-tests.json", { cache: "no-store" }).then(r => r.json()).then(D => {
    CUT = D.cut ?? 3;
    const seen = new Set(), all = [];
    D.gpus.forEach(g => g.items.forEach(i => {
      if (i.prev || !/^(tc_|c3_|pair_)/.test(i.key) || seen.has(i.key)) return;
      seen.add(i.key); all.push(i);
    }));
    const live = all.filter(i => ["done", "run", "wait"].includes(i.status));
    const done = live.filter(i => i.status === "done"), run = live.filter(i => i.status === "run");
    const wait = live.filter(i => i.status === "wait").sort((a, b) => mins(a.plan[0]) - mins(b.plan[0]));
    const raw = t => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
    let endM = -1, end = "—", next = false;
    [...run, ...wait].forEach(i => { if (!i.plan) return; const a = raw(i.plan[0]), b = raw(i.plan[1]) + (raw(i.plan[1]) < raw(i.plan[0]) ? 1440 : 0); if (b > endM) { endM = b; end = i.plan[1]; next = b >= 1440; } });
    const off = all.filter(i => i.status === "fail" || i.status === "stop");
    const nm = i => bi(i.name_en, i.name_zh), nt = i => (i.note_en || i.note_zh ? bi(i.note_en || "", i.note_zh || "") : "");
    const fig = (v, en, zh) => `<div class="tk-f"><b>${v}</b><span>${bi(en, zh)}</span></div>`;
    box.innerHTML =
      `<div class="tk-figs">${fig(`${done.length} / ${live.length}`, "items done", "已完成／總項")}${fig(esc(end) + (next ? bi(" (tomorrow)", "（明天）") : ""), "expected end of queue", "預計全部完成")}${fig(esc(D.updated || ""), "last update", "最後更新")}</div>` +
      `<dl class="tk-dl"><dt>${bi("Running now", "現在執行")}</dt><dd>${run.length ? run.map(i => `<b>${nm(i)}</b><br>${nt(i)}`).join("<br>") : bi("None", "無")}</dd>` +
      `<dt>${bi("Next", "下一項")}</dt><dd>${wait[0] ? `<b>${nm(wait[0])}</b><br>${nt(wait[0])}` : bi("None", "無")}</dd></dl>` +
      (off.length || (D.later || []).length ? `<details class="tk-off"><summary>${bi(`Stopped, failed or postponed (${off.length + (D.later || []).length})`, `停止、失敗或延後（${off.length + (D.later || []).length}）`)}</summary><ul>` +
        off.map(i => `<li><b>${nm(i)}</b>：${nt(i)}</li>`).join("") + (D.later || []).map(i => `<li><b>${nm(i)}</b>${i.note_en || i.note_zh ? "：" + nt(i) : ""}</li>`).join("") + "</ul></details>" : "") +
      `<p class="tk-src">${bi("Source: test team queue · all figures preliminary", "來源：測試部佇列・所有數字皆為初步")} · <a href="live-tests.html">${bi("Full timeline →", "完整時間軸 →")}</a></p>`;
    if (window.applyLang) window.applyLang();
  }).catch(() => { box.textContent = "—"; });
})();
