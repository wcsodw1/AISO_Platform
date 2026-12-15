/* R&D 2026-12-15 (David: 「每一張卡片的實際模擬狀況」): per card, 8 slot rows; one bar per request (start → done),
   8K blue, 4K green, 64K orange-red; hover shows length, start/end seconds and first-word wait.
   Under each card: memory-pool use % (dashed line = 100%). Data: data/slot-timeline/index.json lists configs;
   each file has R = [card 0/1, slot 0-7, start s, end s, length 0=4K/1=8K/2=64K, first word s] and K = [s, GPU2 %, GPU3 %]. */
(function () {
  const host = document.getElementById("ltSlots"); if (!host) return;
  const bi = (en, zh) => `<span class="lg-en">${en}</span><small class="zhs" data-lg="1">${zh}</small>`;
  const LEN = [["4K", "#7fc98f"], ["8K", "#6ea8e6"], ["64K", "#e2734f"]];
  const W = 1000, L = 70, RW = W - L - 10, ROW = 22, POOL = 90;
  let idx = null, cur = 0;
  function card(d, c, T) {
    const x = s => L + s / T * RW;
    const rs = d.R.filter(r => r[0] === c);
    const H = 8 * ROW + 26 + POOL + 30;
    let g = "";
    for (let s = 0; s < 8; s++) g += `<text x="${L - 8}" y="${s * ROW + ROW / 2 + 5}" text-anchor="end" class="st-lab">${s + 1}</text><line x1="${L}" x2="${W - 10}" y1="${(s + 1) * ROW}" y2="${(s + 1) * ROW}" class="st-grid"/>`;
    g += rs.map(r => { const w = Math.max(2, x(r[3]) - x(r[2])); return `<rect x="${x(r[2]).toFixed(1)}" y="${r[1] * ROW + 3}" width="${w.toFixed(1)}" height="${ROW - 6}" fill="${LEN[r[4]][1]}"><title>${LEN[r[4]][0]} · ${r[2]}–${r[3]} s · 首字 first word ${r[5]} s</title></rect>`; }).join("");
    const step = T > 600 ? 120 : 60;
    for (let t = 0; t <= T; t += step) g += `<text x="${x(t)}" y="${8 * ROW + 20}" text-anchor="${t + step > T ? "end" : t ? "middle" : "start"}" class="st-lab">${t}s</text>`;
    const y0 = 8 * ROW + 30, py = p => y0 + POOL - Math.min(110, p) / 110 * POOL;
    g += `<text x="${L - 8}" y="${py(100) + 5}" text-anchor="end" class="st-lab">100%</text><line x1="${L}" x2="${W - 10}" y1="${py(100)}" y2="${py(100)}" class="st-full"/><line x1="${L}" x2="${W - 10}" y1="${py(0)}" y2="${py(0)}" class="st-grid"/>`;
    g += `<polyline fill="none" stroke="#e8d98a" stroke-width="2" points="${d.K.map(k => x(k[0]).toFixed(1) + "," + py(k[1 + c]).toFixed(1)).join(" ")}"/>`;
    g += `<text x="${L - 8}" y="${py(0) + 5}" text-anchor="end" class="st-lab">0%</text>`;
    const peak = Math.max(...d.K.map(k => k[1 + c]));
    return `<div class="st-card"><h3>${bi(`GPU ${c + 2} · 8 slots`, `第 ${c + 2} 張卡・8 個 slot`)} <small>${bi(`${rs.length} requests · memory pool peak ${peak}%`, `${rs.length} 筆請求・記憶體池最高 ${peak}%`)}</small></h3>
      <div class="st-w"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="GPU ${c + 2} slot timeline">${g}</svg></div>
      <p class="st-ax">${bi("Rows = slot 1–8 · bottom line = memory pool use (dashed = 100%)", "列＝slot 1～8・下方折線＝記憶體池使用率（虛線＝100%）")}</p></div>`;
  }
  function draw(d) {
    const T = Math.ceil(Math.max(...d.R.map(r => r[3]), ...d.K.map(k => k[0])) / 60) * 60;
    const cfg = idx.configs[cur];
    host.innerHTML = `<section class="lt-lane st"><h2>${bi("What each card does: every slot serves a different user", "每張卡的實際狀況：每個 slot 同時處理不同使用者")}</h2>` +
      (idx.configs.length > 1 ? `<div class="st-tabs">${idx.configs.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${bi(c.en, c.zh)}</button>`).join("")}</div>` : `<p class="st-cfg">${bi(cfg.en, cfg.zh)}</p>`) +
      `<p class="st-key">${LEN.map(l => `<i style="background:${l[1]}"></i>${l[0]}`).join("")}<span>${bi("Hover a bar: length, start–end, first-word wait", "滑過橫條：長度、起訖秒數、首字等待")}</span></p>` +
      [0, 1].map(c => card(d, c, T)).join("") + "</section>";
  }
  function load() {
    fetch("data/slot-timeline/" + idx.configs[cur].file, { cache: "no-store" }).then(r => r.json()).then(draw).catch(() => { host.innerHTML = ""; });
  }
  host.addEventListener("click", e => { const b = e.target.closest(".st-tabs button"); if (b) { cur = +b.dataset.i; load(); } });
  fetch("data/slot-timeline/index.json", { cache: "no-store" }).then(r => r.json()).then(j => { idx = j; if ((idx.configs || []).length) load(); }).catch(() => {});
})();
