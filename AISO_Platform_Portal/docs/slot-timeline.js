/* R&D 2026-12-15 (David: 「每一張卡片的實際模擬狀況」「大流量跟一般流量都要有模擬圖」): per card, 8 slot rows; one bar per request
   (start → done), 8K blue, 4K green, 64K orange-red; hover shows length, start/end seconds and first-word wait; under each card the
   memory pool: reserved (K) and actually used (KA, KA_src est|measured) %, dashed line = 100%; RK = per-request KV growth [request index, [[s, tokens]…]], drawn inside its bar (estimate).
   Any element with data-st-scene="normal|peak|fault" gets the chart (live tests, slot report). data/slot-timeline/index.json lists the
   setups (S0–S5); each has a file per scene ("normal", "peak"); "fault" is the 64K surge cut from the peak file (t = 300–420 s).
   A scene with no file shows "Not tested". Each data file: R = [card 0/1, slot 0-7, start s, end s, length 0=4K/1=8K/2=64K, first word s],
   K = [s, GPU2 %, GPU3 %]. */
(function () {
  const bi = (en, zh) => `<span class="lg-en">${en}</span><small class="zhs" data-lg="1">${zh}</small>`;
  const LEN = [["4K", "#7fc98f"], ["8K", "#6ea8e6"], ["64K", "#e2734f"]];
  const FAULT = [300, 420];
  const W = 1000, L = 70, RW = W - L - 10, ROW = 22, POOL = 90;
  const CSS = ".st h3{font-size:18px;margin:16px 0 6px;color:#f3efe5}.st h3 small{font-size:16px;color:#cfc7b4;font-weight:400;margin-left:8px}" +
    ".st-w{overflow-x:auto}.st-w svg{display:block;width:100%;min-width:720px;height:auto}.st-lab{fill:#cfc7b4;font-size:16px}.st-grid{stroke:#2a2e35}.st-full{stroke:#e2734f;stroke-dasharray:6 5}" +
    ".st-key{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:16px;color:#e9e2d2;margin:6px 0}.st-key i{display:inline-block;width:22px;height:12px;margin-right:6px;vertical-align:middle}.st-key span{color:#cfc7b4}" +
    ".st-cfg,.st-ax{font-size:16px;color:#cfc7b4;margin:4px 0}.st-warn{font-size:16px;color:#e8d98a;margin:4px 0}.st-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.st-tabs button{font:inherit;font-size:16px;padding:6px 10px;background:none;border:1px solid #3a3f47;color:#e9e2d2;cursor:pointer}.st-tabs button[aria-pressed=true]{border-color:#e8d98a;color:#e8d98a}" +
    ".st-none{border:1px dashed #3a3f47;padding:18px;text-align:center;font-size:16px;color:#cfc7b4;margin:8px 0}";
  let idx = null;
  const getIdx = () => idx || (idx = fetch("data/slot-timeline/index.json", { cache: "no-store" }).then(r => r.json()).catch(() => ({ configs: [] })));
  const fileOf = (c, scene) => c[scene === "fault" ? "peak" : scene];
  function card(d, c, t0, t1) {
    const T = t1 - t0, x = s => L + (Math.max(t0, Math.min(t1, s)) - t0) / T * RW;
    const rk = new Map((d.RK || []).map(e => [e[0], e[1]])), kmax = Math.max(1, ...[...rk.values()].flatMap(v => v.map(p => p[1])));
    /* keep the request's index as field 7; R may carry queue seconds as field 6 (Benchmark 12/15) */
    const rs = d.R.map((r, i) => [r[0], r[1], r[2], r[3], r[4], r[5], i, r[6] || 0]).filter(r => r[0] === c && r[3] >= t0 && r[2] <= t1), ks = d.K.filter(k => k[0] >= t0 && k[0] <= t1), ka = (d.KA || []).filter(k => k[0] >= t0 && k[0] <= t1);
    /* vLLM has no fixed slots: field 1 is "n-th request in progress on this card" and can pass 7, so the rows follow the data */
    const N = Math.max(8, ...d.R.filter(r => r[0] === c).map(r => r[1] + 1));
    const H = N * ROW + 26 + POOL + 30;
    let g = "";
    for (let s = 0; s < N; s++) g += `<text x="${L - 8}" y="${s * ROW + ROW / 2 + 5}" text-anchor="end" class="st-lab">${s + 1}</text><line x1="${L}" x2="${W - 10}" y1="${(s + 1) * ROW}" y2="${(s + 1) * ROW}" class="st-grid"/>`;
    /* R&D: KV growth per request (RK, always an estimate) drawn inside its bar, from reading the question to the last word */
    g += rs.map(r => {
      const w = Math.max(2, x(r[3]) - x(r[2])), yb = r[1] * ROW + ROW - 3, curve = rk.get(r[6]), top = curve ? Math.max(...curve.map(p => p[1])) : 0;
      const line = curve ? `<polyline fill="none" stroke="rgba(0,0,0,.55)" stroke-width="2" points="${curve.map(p => x(p[0]).toFixed(1) + "," + (yb - p[1] / kmax * (ROW - 6)).toFixed(1)).join(" ")}"/>` : "";
      return `<g><title>${LEN[r[4]][0]} · ${r[2]}–${r[3]} s · 首字 first word ${r[5]} s${r[7] ? ` · 排隊 queued ${r[7]} s` : ""}${curve ? ` · KV 最高 peak ${top.toLocaleString("en-US")} tokens（推算 estimated）` : ""}</title><rect x="${x(r[2]).toFixed(1)}" y="${r[1] * ROW + 3}" width="${w.toFixed(1)}" height="${ROW - 6}" fill="${LEN[r[4]][1]}"/>${line}</g>`;
    }).join("");
    const step = T > 600 ? 120 : T > 200 ? 60 : 20;
    for (let t = t0; t <= t1; t += step) g += `<text x="${x(t)}" y="${N * ROW + 20}" text-anchor="${t + step > t1 ? "end" : t > t0 ? "middle" : "start"}" class="st-lab">${t}s</text>`;
    const y0 = N * ROW + 30, py = p => y0 + POOL - Math.min(110, p) / 110 * POOL;
    g += `<text x="${L - 8}" y="${py(100) + 5}" text-anchor="end" class="st-lab">100%</text><line x1="${L}" x2="${W - 10}" y1="${py(100)}" y2="${py(100)}" class="st-full"/><line x1="${L}" x2="${W - 10}" y1="${py(0)}" y2="${py(0)}" class="st-grid"/><text x="${L - 8}" y="${py(0) + 5}" text-anchor="end" class="st-lab">0%</text>`;
    if (ks.length) g += `<polyline fill="none" stroke="#e8d98a" stroke-width="2" points="${ks.map(k => x(k[0]).toFixed(1) + "," + py(k[1 + c]).toFixed(1)).join(" ")}"/>`;
    if (ka.length) g += `<polyline fill="none" stroke="#5fd4c4" stroke-width="2" points="${ka.map(k => x(k[0]).toFixed(1) + "," + py(k[1 + c]).toFixed(1)).join(" ")}"/>`;
    const peak = ks.length ? Math.max(...ks.map(k => k[1 + c])) : 0, peakA = ka.length ? Math.max(...ka.map(k => k[1 + c])) : null;
    return `<div class="st-card"><h3>${N > 8 ? bi(`GPU ${c + 2} · up to ${N} requests at once`, `第 ${c + 2} 張卡・同時最多 ${N} 筆`) : bi(`GPU ${c + 2} · 8 slots`, `第 ${c + 2} 張卡・8 個 slot`)} <small>${bi(`${rs.length} requests · reserved peak ${peak}%` + (peakA !== null ? ` · actually used peak ${peakA}%` : ""), `${rs.length} 筆請求・預留最高 ${peak}%` + (peakA !== null ? `・實際使用最高 ${peakA}%` : ""))}</small></h3>
      <div class="st-w"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="GPU ${c + 2} slot timeline">${g}</svg></div></div>`;
  }
  function mount(host) {
    if (host.dataset.stDone) return; host.dataset.stDone = "1";
    const scene = host.dataset.stScene || "normal", titled = host.dataset.stTitle !== "0";
    const head = titled ? `<h2>${bi("What each card does: every slot serves a different user", "每張卡的實際狀況：每個 slot 同時處理不同使用者")}</h2>` : "";
    getIdx().then(I => {
      const list = (I.configs || []).filter(c => fileOf(c, scene));
      if (!list.length) { host.innerHTML = `<section class="st">${head}<div class="st-none">${bi("Not tested yet: the chart appears when the two-card S0–S5 runs are in", "待測：S0～S5 兩卡測試完成後自動顯示")}</div></section>`; return; }
      let cur = 0;
      const show = () => {
        const c = list[cur];
        fetch("data/slot-timeline/" + fileOf(c, scene), { cache: "no-store" }).then(r => r.json()).then(d => {
          const t0 = scene === "fault" ? FAULT[0] : 0, t1 = scene === "fault" ? FAULT[1] : Math.ceil(Math.max(...d.R.map(r => r[3]), ...d.K.map(k => k[0])) / 60) * 60;
          const note = c["note_" + scene + "_en"] || c.note_en, noteZ = c["note_" + scene + "_zh"] || c.note_zh;
          host.innerHTML = `<section class="st">${head}` +
            (list.length > 1 ? `<div class="st-tabs">${list.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${bi(x.en, x.zh)}</button>`).join("")}</div>` : `<p class="st-cfg">${bi(c.en, c.zh)}</p>`) +
            (note ? `<p class="st-warn">${bi(note, noteZ || note)}</p>` : "") +
            (scene === "fault" ? `<p class="st-cfg">${bi(`64K surge, ${t0}–${t1} s of the peak run, enlarged`, `64K 爆量：巔峰測試 ${t0}～${t1} 秒放大`)}</p>` : "") +
            `<p class="st-key">${LEN.map(l => `<i style="background:${l[1]}"></i>${l[0]}`).join("")}<span>${bi("Rows = slot (vLLM: n-th request in progress) · hover a bar for details", "列＝slot（vLLM：同卡同時第幾筆）・滑過橫條看細節")}</span></p>` +
            `<p class="st-key"><i style="background:#e8d98a;height:3px"></i>${bi("Reserved", "預留")}` + ((d.KA || []).length ? `<i style="background:#5fd4c4;height:3px;margin-left:8px"></i>${d.KA_src === "measured" ? bi("Actually used (measured)", "實際使用（量測）") : bi("Actually used (estimated)", "實際使用（推算）")}` : `<span>${bi("Actually used: only in the new tests", "實際使用：新測試才有")}</span>`) +
            `<span>${bi("dashed = 100% of the memory pool", "虛線＝記憶體池 100%")}</span>` + ((d.RK || []).length ? `<span>${bi("dark line in a bar = that request's KV growth (estimated)", "橫條內深色線＝該筆 KV 增長（推算）")}</span>` : "") + `</p>` +
            [0, 1].map(k => card(d, k, t0, t1)).join("") + "</section>";
        }).catch(() => { host.innerHTML = ""; });
      };
      host.addEventListener("click", e => { const b = e.target.closest(".st-tabs button"); if (b) { cur = +b.dataset.i; show(); } });
      show();
    });
  }
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const scan = () => document.querySelectorAll("[data-st-scene]").forEach(mount);
  scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
