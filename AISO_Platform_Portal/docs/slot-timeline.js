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
    ".st-seg{stroke:#8b8678;stroke-width:1;stroke-dasharray:4 4}.st-segt{fill:#cfc7b4;font-size:16px}.st-ev{stroke:#e0a283;stroke-width:2}.st-evt{fill:#e0a283;font-size:16px;font-weight:700}"+
    ".st-now{stroke:#f3efe5;stroke-width:2}.st-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.st-ctl button{font:inherit;font-size:16px;padding:6px 12px;background:none;border:1px solid #e8d98a;color:#e8d98a;cursor:pointer}.st-range{flex:1;min-width:160px;accent-color:#e8d98a}.st-tval{font-size:16px;color:#f3efe5;min-width:56px}" +
    ".st-pool{margin:4px 0 6px}.st-pt,.st-ps{font-size:16px;color:#cfc7b4;margin:4px 0}.st-ps{color:#f3efe5}.st-big{color:#e8d98a;font-weight:700}.st-pbar{display:flex;height:26px;background:rgba(255,255,255,.06);border:1px solid #3a3f47}.st-pbar span{display:block;height:100%;border-right:1px solid #14161a;font-size:14px;line-height:26px;text-align:center;color:#14161a;font-weight:700;overflow:hidden}" +
    ".st-none{border:1px dashed #3a3f47;padding:18px;text-align:center;font-size:16px;color:#cfc7b4;margin:8px 0}";
  let idx = null;
  const getIdx = () => idx || (idx = fetch("data/slot-timeline/index.json", { cache: "no-store" }).then(r => r.json()).catch(() => ({ configs: [] })));
  /* a "day" file is the whole 20-minute two-card script; the three scene buttons show its stages */
  const DAYWIN = { normal: [0, 300], peak: [300, 600], fault: [600, 900] };
  const ownFile = (c, scene) => c[scene === "fault" ? "peak" : scene];
  const fileOf = (c, scene) => ownFile(c, scene) || (DAYWIN[scene] && c.day);
  /* three-card files (Benchmark 12/15) name each card: d.cards[c] = {gpu, model, build, slots, trial}; two-card files are GPU 2 and 3 */
  const gpuOf = (d, c) => (d.cards && d.cards[c] && d.cards[c].gpu != null) ? d.cards[c].gpu : c + 2;
  const nCards = d => (d.cards && d.cards.length) || Math.max(2, ...d.R.map(r => r[0] + 1));
  /* script stages of the 20-minute day (SEG from the file when given) and events (EV: card stop / back / surge) drawn as lines */
  const SEG0 = [[0, "A"], [300, "B"], [600, "C"], [780, "D"], [840, "E"], [900, "F"]];
  const SEGN = { A: ["Normal", "一般"], B: ["Peak", "尖峰"], C: ["Surge", "爆量"], D: ["Card stop", "停卡"], E: ["Recovery", "恢復"], F: ["Back to normal", "回一般"] };
  function marks(d, x, t0, t1, h) {
    if (!d._day) return "";
    let g = "";
    const ev = d.EV || [], hasEv = k => ev.some(e => e[1] === k);
    /* event lines carry their own labels: skip the stage label that would sit on the same spot */
    (d.SEG || SEG0).forEach(([t, k]) => { if (t <= t0 || t >= t1 || !SEGN[k] || (k === "C" && hasEv("surge")) || (k === "D" && hasEv("stop")) || (k === "E" && hasEv("back"))) return; g += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${h}" class="st-seg"/><text x="${x(t) + 4}" y="14" class="st-segt">${SEGN[k][1]} ${SEGN[k][0]}</text>`; });
    (d.EV || []).forEach(([t, k, c]) => { if (t < t0 || t > t1) return; const w = k === "stop" ? ["Card stop", "停卡"] : k === "back" ? ["Card back", "恢復"] : ["Surge", "爆量"];
      const end = k === "stop";   /* stop label to the left of its line, back to the right, so the two never overlap */
      g += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${h}" class="st-ev"/><text x="${x(t) + (end ? -4 : 4)}" y="${k === "surge" ? 14 : 36}" text-anchor="${end ? "end" : "start"}" class="st-evt">${w[1]}${c != null ? " GPU " + gpuOf(d, c) : ""}</text>`; });
    return g;
  }
  /* Benchmark 12/16: failed requests (ok = false) get a red outline. The file lists them in F (row indices); without F,
     a request with no first word (null) is the only failure we can tell. r[6] is the row index in card(). */
  const failed = (d, r) => (d._F || (d._F = new Set(d.F || []))).has(r[6]) || r[5] == null;
  /* hand-over partner: the other card running the same model (three-card V6: Gemma on GPU 7 and GPU 2); two-card files: 1 − c */
  const base = m => String(m || "").replace(/\s*\(card \d+\)$/, "");
  const peerOf = (d, c) => { const cs = d.cards || []; if (!cs[c]) return 1 - c; const k = cs.findIndex((o, j) => j !== c && base(o.model) === base(cs[c].model)); return k < 0 ? 1 - c : k; };
  function card(d, c, t0, t1) {
    const T = t1 - t0, x = s => L + (Math.max(t0, Math.min(t1, s)) - t0) / T * RW;
    const rk = new Map((d.RK || []).map(e => [e[0], e[1]])), kmax = Math.max(1, ...[...rk.values()].flatMap(v => v.map(p => p[1])));
    /* keep the request's index as field 7; R may carry queue seconds as field 6 (Benchmark 12/15) */
    const rs = d.R.map((r, i) => [r[0], r[1], r[2], r[3], r[4], r[5], i, r[6] || 0, r[7] == null ? null : r[7]]).filter(r => r[0] === c && r[3] >= t0 && r[2] <= t1), ks = d.K.filter(k => k[0] >= t0 && k[0] <= t1), ka = (d.KA || []).filter(k => k[0] >= t0 && k[0] <= t1);
    /* vLLM has no fixed slots: field 1 is "n-th request in progress on this card" and can pass 7, so the rows follow the data */
    const N = Math.max(8, ...d.R.filter(r => r[0] === c).map(r => r[1] + 1));
    const QH = 44, H = N * ROW + QH + 26 + POOL + 30;
    let g = "";
    for (let s = 0; s < N; s++) g += `<text x="${L - 8}" y="${s * ROW + ROW / 2 + 5}" text-anchor="end" class="st-lab">${s + 1}</text><line x1="${L}" x2="${W - 10}" y1="${(s + 1) * ROW}" y2="${(s + 1) * ROW}" class="st-grid"/>`;
    /* David 「offload 或 switch request」: R field 8 = second the request moved to this card (null = stayed); a white arrow on the bar */
    const sw = r => { if (r[8] == null) return ""; const X = x(r[8]), y = r[1] * ROW + 3, from = gpuOf(d, peerOf(d, c)), to = gpuOf(d, c), up = peerOf(d, c) > c;
      return `<g class="st-sw"><title>從 GPU ${from} 轉到 GPU ${to}，第 ${r[8]} 秒 · moved from GPU ${from} to GPU ${to} at ${r[8]} s</title><line x1="${X}" x2="${X}" y1="${y - 2}" y2="${y + ROW - 4}" stroke="#fff" stroke-width="2"/><path d="${up ? `M${X - 6} ${y + 6}L${X} ${y - 2}L${X + 6} ${y + 6}` : `M${X - 6} ${y + ROW - 12}L${X} ${y + ROW - 4}L${X + 6} ${y + ROW - 12}`}" fill="#fff"/></g>`; };
    /* R&D: KV growth per request (RK, always an estimate) drawn inside its bar, from reading the question to the last word */
    g += rs.map(r => {
      const w = Math.max(2, x(r[3]) - x(r[2])), yb = r[1] * ROW + ROW - 3, curve = rk.get(r[6]), top = curve ? Math.max(...curve.map(p => p[1])) : 0;
      const line = curve ? `<polyline fill="none" stroke="rgba(0,0,0,.55)" stroke-width="2" points="${curve.map(p => x(p[0]).toFixed(1) + "," + (yb - p[1] / kmax * (ROW - 6)).toFixed(1)).join(" ")}"/>` : "";
      return `<g><title>${LEN[r[4]][0]} · ${r[2]}–${r[3]} s · 首字 first word ${r[5] == null ? "none 無" : r[5] + " s"}${failed(d, r) ? " · 失敗 failed" : ""}${r[7] ? ` · 排隊 queued ${r[7]} s` : ""}${curve ? ` · KV 最高 peak ${top.toLocaleString("en-US")} tokens（推算 estimated）` : ""}</title><rect x="${x(r[2]).toFixed(1)}" y="${r[1] * ROW + 3}" width="${w.toFixed(1)}" height="${ROW - 6}" fill="${LEN[r[4]][1]}"${failed(d, r) ? ` stroke="#ff5a4e" stroke-width="2.5" fill-opacity=".45"` : ""}/>${line}${sw(r)}</g>`.replace("<g>", `<g data-s="${r[2]}" data-e="${r[3]}">`);
    }).join("");
    const step = T > 600 ? 120 : T > 200 ? 60 : 20;
    for (let t = t0; t <= t1; t += step) g += `<text x="${x(t)}" y="${N * ROW + QH + 20}" text-anchor="${t + step > t1 ? "end" : t > t0 ? "middle" : "start"}" class="st-lab">${t}s</text>`;
    const y0 = N * ROW + QH + 30, py = p => y0 + POOL - Math.min(110, p) / 110 * POOL;
    g += `<text x="${L - 8}" y="${py(100) + 5}" text-anchor="end" class="st-lab">100%</text><line x1="${L}" x2="${W - 10}" y1="${py(100)}" y2="${py(100)}" class="st-full"/><line x1="${L}" x2="${W - 10}" y1="${py(0)}" y2="${py(0)}" class="st-grid"/><text x="${L - 8}" y="${py(0) + 5}" text-anchor="end" class="st-lab">0%</text>`;
    if (ks.length) g += `<polyline fill="none" stroke="#e8d98a" stroke-width="2" points="${ks.map(k => x(k[0]).toFixed(1) + "," + py(k[1 + c]).toFixed(1)).join(" ")}"/>`;
    if (ka.length) g += `<polyline fill="none" stroke="#5fd4c4" stroke-width="2" points="${ka.map(k => x(k[0]).toFixed(1) + "," + py(k[1 + c]).toFixed(1)).join(" ")}"/>`;
    const peak = ks.length ? Math.max(...ks.map(k => k[1 + c])) : 0, peakA = ka.length ? Math.max(...ka.map(k => k[1 + c])) : null;
    /* R&D 12/16: time spent waiting for a slot (arrival → slot) is not on the bars; a pale strip under the slots shows how many
       requests are waiting at this card each second (from R: arrival = slot start − queue seconds) */
    { const all = d.R.filter(r => r[0] === c && r[6] > 0).map(r => [r[2] - r[6], r[2]]), y = N * ROW + 4, h = QH - 8, pts = [];
      let qm = 0; for (let t = t0; t <= t1; t += Math.max(1, T / 300)) { const n = all.filter(q => q[0] <= t && t < q[1]).length; qm = Math.max(qm, n); pts.push([t, n]); }
      g += `<text x="${L - 8}" y="${y + h / 2 + 5}" text-anchor="end" class="st-lab">排隊</text>`;
      if (qm) g += `<polygon fill="rgba(160,170,190,.35)" points="${x(t0)},${y + h} ${pts.map(p => x(p[0]).toFixed(1) + "," + (y + h - p[1] / qm * h).toFixed(1)).join(" ")} ${x(t1)},${y + h}"/><text x="${W - 14}" y="${y + 12}" text-anchor="end" class="st-lab">最多 ${qm} 筆等 slot · up to ${qm} waiting</text>`;
      else g += `<text x="${L + 6}" y="${y + h / 2 + 5}" class="st-lab">無人等 slot · none waiting</text>`; }
    g += marks(d, x, t0, t1, N * ROW);
    g += `<line class="st-now" x1="${L}" x2="${L}" y1="0" y2="${H}" data-l="${L}" data-rw="${RW}" data-t0="${t0}" data-t1="${t1}"/>`;
    const G = gpuOf(d, c), cd = (d.cards || [])[c], mdl = cd && cd.model ? ` · ${cd.model}${cd.trial ? " (first use after swap)" : ""}` : "", mdz = cd && cd.model ? `・${cd.model}${cd.trial ? "（換列後首次使用）" : ""}` : "";
    return `<div class="st-card" data-c="${c}"><h3>${N > 8 || d.conc ? bi(`GPU ${G}${mdl} · up to ${N} requests at once`, `第 ${G} 張卡${mdz}・同時最多 ${N} 筆`) : bi(`GPU ${G}${mdl} · 8 slots`, `第 ${G} 張卡${mdz}・8 個 slot`)} <small>${bi(`${rs.length} requests · reserved peak ${peak}%` + (peakA !== null ? ` · actually used peak ${peakA}%` : ""), `${rs.length} 筆請求・預留最高 ${peak}%` + (peakA !== null ? `・實際使用最高 ${peakA}%` : ""))}</small></h3>
      <div class="st-w"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="GPU ${G} slot timeline">${g}</svg></div><div class="st-pool"></div></div>`;
  }
  /* David 2026-12-15 「動態？」「要有大input其他被擠得相對、小的範例」: play the run over time; under each card a bar shows how the
     memory pool is split between the requests running at that second (each request's KV is an estimate unless RK is given:
     reading the question grows to its input length, then +1,024 while answering). Opens on an example second where one 64K
     request is running beside several short ones, so the long one takes most of the pool and the others are squeezed. */
  const INP = [4096, 8192, 65536];
  function kvAt(d, i, r, t) {
    const rk = (d._rk || (d._rk = new Map((d.RK || []).map(e => [e[0], e[1]])))).get(i);
    if (rk) { let v = 0; for (const p of rk) { if (p[0] <= t) v = p[1]; else break; } return v; }
    const fw = Math.max(0.1, r[5]), a = t - r[2];
    return a < fw ? INP[r[4]] * a / fw : INP[r[4]] + 1024 * Math.min(1, (a - fw) / Math.max(1, r[3] - r[2] - fw));
  }
  function poolAt(d, c, t) {
    const act = d.R.map((r, i) => [r, i]).filter(([r]) => r[0] === c && r[2] <= t && r[3] > t).map(([r, i]) => ({ r, kv: kvAt(d, i, r, t) }));
    let k = 0; for (const p of d.K) { if (p[0] <= t) k = p[1 + c]; else break; }
    return { act, k };
  }
  function example(d) {
    let best = null;
    d.R.forEach(r => { if (r[4] !== 2) return; for (let t = r[2] + r[5] + 5; t < r[3]; t += 10) { const p = poolAt(d, r[0], t); const n = p.act.filter(a => a.r[4] !== 2).length; if (p.act.some(a => a.r[4] === 2) && (!best || n > best.n)) best = { t: Math.round(t), n }; } });
    return best ? best.t : 0;
  }
  /* David 2026-12-15: V0 must be watched side by side with V1 / V2 / V3. Hosts with the same data-st-sync move together:
     dragging or playing one moves the others to the same second. */
  function paint(host, d, t) {
    paint1(host, d, t);
    const g = host.dataset.stSync; if (!g || host._sy) return;
    document.querySelectorAll(`[data-st-sync="${g}"]`).forEach(o => { if (o === host || !o._d) return; o._sy = 1; const tt = Math.max(o._t0, Math.min(o._t1, t)); const rg = o.querySelector(".st-range"); if (rg) rg.value = tt; paint1(o, o._d, tt); o._sy = 0; });
  }
  function paint1(host, d, t) {
    host.querySelectorAll(".st-now").forEach(l => { const t0 = +l.dataset.t0, t1 = +l.dataset.t1, X = +l.dataset.l + (Math.max(t0, Math.min(t1, t)) - t0) / (t1 - t0) * +l.dataset.rw; l.setAttribute("x1", X); l.setAttribute("x2", X); });
    host.querySelectorAll("g[data-s]").forEach(g => { g.style.opacity = +g.dataset.s > t ? 0.18 : 1; });
    host.querySelectorAll(".st-card").forEach(cd => {
      const c = +cd.dataset.c, p = poolAt(d, c, t), tot = p.act.reduce((a, b) => a + b.kv, 0) || 1, used = Math.min(100, p.k);
      const segs = p.act.sort((a, b) => b.kv - a.kv).map(a => { const w = a.kv / tot * used; return `<span style="width:${w}%;background:${LEN[a.r[4]][1]}" title="${LEN[a.r[4]][0]} · KV ${Math.round(a.kv).toLocaleString("en-US")} tokens">${w > 9 ? LEN[a.r[4]][0] : ""}</span>`; }).join("");
      const big = p.act.filter(a => a.r[4] === 2), bigW = Math.round(big.reduce((a, b) => a + b.kv, 0) / tot * used), rest = p.act.length - big.length;
      const say = big.length && rest ? bi(`${big.length} × 64K take ${bigW}% of the pool; the other ${rest} requests share ${Math.round(used - bigW)}%`, `${big.length} 筆 64K 占記憶體池 ${bigW}%；其他 ${rest} 筆合計 ${Math.round(used - bigW)}%`) : bi(`${p.act.length} requests running · pool ${Math.round(used)}% reserved`, `${p.act.length} 筆處理中・記憶體池預留 ${Math.round(used)}%`);
      /* R&D 12/15: when one long document matches the rest (within 20%), say it in plain words */
      const same = big.length === 1 && rest > 1 && Math.abs(bigW - (used - bigW)) <= 0.2 * Math.max(bigW, used - bigW);
      const plain = same ? `<p class="st-ps st-big">${bi(`One long document takes about as much memory as the other ${rest} users combined`, `一筆長文件占的記憶體≈其他 ${rest} 人加起來`)}</p>` : "";
      cd.querySelector(".st-pool").innerHTML = `<p class="st-pt">${bi(`At ${Math.round(t)} s: memory pool split by request (estimated)`, `第 ${Math.round(t)} 秒：記憶體池各筆占比（推算）`)}</p><div class="st-pbar">${segs}</div><p class="st-ps">${say}</p>${plain}`;
    });
    const r = host.querySelector(".st-range"); if (r && +r.value !== Math.round(t)) r.value = Math.round(t);
    const o = host.querySelector(".st-tval"); if (o) o.textContent = Math.round(t) + " s";
  }
  function player(host, d, t0, t1) {
    host._d = d; host._t0 = t0; host._t1 = t1;
    const ex = Math.max(t0, Math.min(t1, example(d) || t0));
    host.querySelector(".st-play").addEventListener("click", e => {
      const b = e.currentTarget; if (host._raf) { cancelAnimationFrame(host._raf); host._raf = 0; b.innerHTML = bi("▶ Play", "▶ 播放"); return; }
      let t = +host.querySelector(".st-range").value; if (t >= t1) t = t0; let last = performance.now(); const speed = (t1 - t0) / 25;
      b.innerHTML = bi("❚❚ Pause", "❚❚ 暫停");
      const step = now => { t += (now - last) / 1000 * speed; last = now; paint(host, d, Math.min(t, t1)); if (t < t1) host._raf = requestAnimationFrame(step); else { host._raf = 0; b.innerHTML = bi("▶ Play", "▶ 播放"); } };
      host._raf = requestAnimationFrame(step);
    });
    host.querySelector(".st-range").addEventListener("input", e => paint(host, d, +e.target.value));
    host.querySelector(".st-ex").addEventListener("click", () => paint(host, d, ex));
    paint(host, d, ex);
  }
  function mount(host) {
    if (host.dataset.stDone) return; host.dataset.stDone = "1";
    const scene = host.dataset.stScene || "normal", titled = host.dataset.stTitle !== "0";
    const head = titled ? `<h2>${bi("What each card does: every slot serves a different user", "每張卡的實際狀況：每個 slot 同時處理不同使用者")}</h2>` : "";
    getIdx().then(I => {
      /* two-card and three-card configs share the index: a host shows only its own set (data-st-set, default two) and variant */
      const want = host.dataset.stConfig, set = host.dataset.stSet || "two", vr = host.dataset.stVariant, list = (I.configs || []).filter(c => fileOf(c, scene) && (!want || c.id === want) && (c.set || "two") === set && (!vr || c.variant === vr));
      if (!list.length) { host.innerHTML = `<section class="st">${head}<div class="st-none">${bi("Not tested yet: the chart appears when the two-card runs are in", "待測：兩卡測試完成後自動顯示")}</div></section>`; return; }
      let cur = 0;
      const show = () => {
        const c = list[cur];
        fetch("data/slot-timeline/" + fileOf(c, scene), { cache: "no-store" }).then(r => r.json()).then(d => {
          /* R[2] may be the arrival time with R[6] = seconds queued: draw from when the request actually got a slot */
          d.conc = !!c.conc;
          /* three-card files may name the card "a" / "b" / "c" (order of d.cards) instead of 0 / 1 / 2 */
          if (d.R.some(r => typeof r[0] === "string")) d.R = d.R.map(r => typeof r[0] === "string" ? [r[0].charCodeAt(0) - 97, ...r.slice(1)] : r);
          d.R = d.R.map(r => r[6] > 0 ? [r[0], r[1], Math.round((r[2] + r[6]) * 10) / 10, ...r.slice(3), r[2]] : r);
          const fromDay = !ownFile(c, scene) && DAYWIN[scene];
          d._day = !!fromDay || scene === "day";
          const t0 = fromDay ? fromDay[0] : scene === "fault" ? FAULT[0] : 0, t1 = fromDay ? fromDay[1] : scene === "fault" ? FAULT[1] : Math.ceil(Math.max(...d.R.map(r => r[3]), ...d.K.map(k => k[0])) / 60) * 60;
          const note = c["note_" + scene + "_en"] || c.note_en, noteZ = c["note_" + scene + "_zh"] || c.note_zh;
          host.innerHTML = `<section class="st">${head}` +
            (list.length > 1 ? `<div class="st-tabs">${list.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${bi(x.en, x.zh)}</button>`).join("")}</div>` : `<p class="st-cfg">${bi(c.en, c.zh)}</p>`) +
            (note ? `<p class="st-warn">${bi(note, noteZ || note)}</p>` : "") +
            (fromDay ? `<p class="st-cfg">${bi(`Seconds ${t0}–${t1} of the 20-minute script (${scene === "normal" ? "normal, 19 users" : scene === "peak" ? "peak, 38 users" : "three 64K in 10 s, then one card stops 60 s"})`, `20 分鐘劇本第 ${t0}～${t1} 秒（${scene === "normal" ? "一般 19 人" : scene === "peak" ? "尖峰 38 人" : "10 秒內 3 份 64K，接著停一卡 60 秒"}）`)}</p>` : "") +
            (!fromDay && scene === "fault" ? `<p class="st-cfg">${bi(`64K surge, ${t0}–${t1} s of the peak run, enlarged`, `64K 爆量：巔峰測試 ${t0}～${t1} 秒放大`)}</p>` : "") +
            `<p class="st-key">${LEN.map(l => `<i style="background:${l[1]}"></i>${l[0]}`).join("")}<span>${bi("Rows = slot (vLLM: n-th request in progress) · hover a bar for details", "列＝slot（vLLM：同卡同時第幾筆）・滑過橫條看細節")}</span></p>` +
            `<p class="st-key"><i style="background:#e8d98a;height:3px"></i>${d.K_src === "est" ? bi("Reserved (estimated)", "預留（推算）") : bi("Reserved", "預留")}` + ((d.KA || []).length ? `<i style="background:#5fd4c4;height:3px;margin-left:8px"></i>${d.KA_src === "measured" ? bi("Actually used (measured)", "實際使用（量測）") : bi("Actually used (estimated)", "實際使用（推算）")}` : `<span>${bi("Actually used: only in the new tests", "實際使用：新測試才有")}</span>`) +
            `<span>${bi("dashed = 100% of the memory pool", "虛線＝記憶體池 100%")}</span>` + (d.R.some(r => r[7] != null) ? `<span><b style="color:#fff">↕</b> ${bi("Switched card (hover for when)", "轉卡（滑過看時間）")}</span>` : "") + ((d.RK || []).length ? `<span>${bi("dark line in a bar = that request's KV growth (estimated)", "橫條內深色線＝該筆 KV 增長（推算）")}</span>` : "") + `</p>` +
            `<div class="st-ctl"><button type="button" class="st-play">${bi("▶ Play", "▶ 播放")}</button><input type="range" class="st-range" min="${t0}" max="${t1}" step="1" value="${t0}" aria-label="Time"><output class="st-tval"></output><button type="button" class="st-ex">${bi("Example: a 64K request squeezes the others", "範例：64K 進來，其他被擠小")}</button></div>` +
            Array.from({ length: nCards(d) }, (_, k) => card(d, k, t0, t1)).join("") + "</section>";
          player(host, d, t0, t1);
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
