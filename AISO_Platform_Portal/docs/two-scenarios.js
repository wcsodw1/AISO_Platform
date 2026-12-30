/* Two scenarios (R&D 12/30): one source, data/two-scenarios.json, and one download bundle (benchmark/two-scenarios/),
   drawn into every [data-two-scenarios] box: the Research page, Benchmark Result (PRO6000-HPE-2) and the HPE-2 retest report.
   data-here names the page, so its buttons lead to the other two. */
(() => {
  const boxes = document.querySelectorAll("[data-two-scenarios]");
  if (!boxes.length) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const bi = p => `${esc(p[0])}<small class="zhs">${esc(p[1])}</small>`;
  /* request-log summary used by the report cells: per round totals (tok/s only for answers ≥100 tokens), a chart every 10 s from each round's start, and the newest input/output samples */
  const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const pq = (a, q) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.max(0, Math.ceil(q * b.length) - 1))]; };
  const cS = x => (x == null ? "#c9bfa9" : x >= 20 ? "#6fdc9a" : x >= 12 ? "#e8c46a" : "#ef8f78"), cT = x => (x == null ? "#c9bfa9" : x <= 5 ? "#6fdc9a" : "#e8c46a"), f1 = x => (x == null ? "—" : (Math.round(x * 10) / 10).toFixed(1));
  const liveHTML = (R, nm) => {
    const rnds = [...new Set(R.map(x => String(x.rnd || "1")))].sort(), RC = ["#9fd8ff", "#e8d98a", "#c9a0ff", "#6fdc9a"];
    const rows = rnds.map(rd => { const c = R.filter(x => String(x.rnd || "1") === rd), ok = c.filter(x => x.ok !== false), lg = ok.filter(x => (x.out_tokens || 0) >= 100 && x.tok_s != null).map(x => x.tok_s), tf = ok.map(x => x.ttft_s).filter(x => x != null);
      const m = med(lg), mn = lg.length ? Math.min(...lg) : null, g = lg.length ? Math.round(lg.filter(x => x >= 20).length / lg.length * 100) : null, a = pq(tf, 0.5), z = pq(tf, 0.95);
      return [bi(["Round " + rd, "第 " + rd + " 輪"]), `<b style="color:${cS(m)}">${f1(m)}</b> / <b style="color:${cS(mn)}">${f1(mn)}</b>`, g == null ? "—" : g + "%", `<b style="color:${cT(a)}">${f1(a)}</b> / <b style="color:${cT(z)}">${f1(z)} s</b>`, ok.length + " / " + (c.length - ok.length), lg.length + " / " + ok.length]; });
    const T = R.filter(x => x.t_send != null && x.t_end != null), T0 = {}; T.forEach(x => { const k = String(x.rnd || "1"); if (T0[k] == null || x.t_send < T0[k]) T0[k] = x.t_send; });
    let ch = "";
    if (T.length) { const SZ = 10, Bk = {}; T.forEach(x => { const k = String(x.rnd || "1"), m = Math.floor((x.t_end - T0[k]) / SZ), id = k + "|" + m; (Bk[id] = Bk[id] || { k, m, ts: [], tf: [] }); if ((x.out_tokens || 0) >= 100 && x.tok_s != null) Bk[id].ts.push(x.tok_s); if (x.ttft_s != null) Bk[id].tf.push(x.ttft_s); });
      const P = Object.values(Bk).map(b => ({ k: b.k, m: b.m, v1: med(b.ts), v2: pq(b.tf, 0.95) })), maxM = Math.max(1, ...P.map(q => q.m));
      const svg = (key, en, zh, u, lines) => { const vs = P.map(q => q[key]).filter(v => v != null), top = Math.max(...lines, pq(vs, 0.9) || 0) * 1.2 || 1, W = 640, H = 170, L = 40, Rr = 10, Tt = 10, Bb = 26, X = m => L + (W - L - Rr) * m / maxM, Y = v => Tt + (H - Tt - Bb) * (1 - Math.min(v, top) / top);
        return `<div><small>${bi([en, zh])}</small><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"><line x1="${L}" x2="${L}" y1="${Tt}" y2="${H - Bb}" stroke="#555"/><line x1="${L}" x2="${W - Rr}" y1="${H - Bb}" y2="${H - Bb}" stroke="#555"/>` +
          lines.map(v => `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e8c46a" stroke-dasharray="4 4" opacity=".6"/><text x="${W - Rr}" y="${Y(v) - 4}" fill="#e8c46a" font-size="13" text-anchor="end">${v}${u}</text>`).join("") +
          `<text x="${L}" y="${H - 7}" fill="#c9bfa9" font-size="13">0</text><text x="${W - Rr}" y="${H - 7}" fill="#c9bfa9" font-size="13" text-anchor="end">${maxM * SZ} s</text><text x="2" y="${Tt + 12}" fill="#c9bfa9" font-size="13">${Math.round(top * 10) / 10}</text>` +
          rnds.map((rd, i) => { const q = P.filter(x => x.k === rd && x[key] != null).sort((a, c) => a.m - c.m), c = RC[i % 4]; return `<polyline fill="none" stroke="${c}" stroke-width="2" points="${q.map(x => X(x.m) + "," + Y(x[key])).join(" ")}"/>` + q.map(x => `<circle cx="${X(x.m)}" cy="${Y(x[key])}" r="3.5" fill="${c}"><title>round ${rd} · ${x.m * SZ} s · ${f1(x[key])}${u}</title></circle>`).join(""); }).join("") + `</svg></div>`; };
      ch = `<p><small>${rnds.map((rd, i) => `<span style="color:${RC[i % 4]}">● ${bi(["round " + rd, "第 " + rd + " 輪"])}</span>`).join("　")}</small></p>` + svg("v1", "tok/s per user, median (answers ≥100 tokens), every 10 s from each round's start; dashed = 20 / 12", "每人 tok/s 中位數（輸出 ≥100 token），每輪從開始起算每 10 秒；虛線＝20／12", "", [20, 12]) + svg("v2", "First token p95 (s); dashed = 5 s", "首字 p95（秒）；虛線＝5 秒", " s", [5]); }
    const io = R.filter(x => x.input || x.output).slice(-3).reverse();
    const ex = io.length ? io.map(x => `<details><summary>${bi(["GPU " + x.gpu + " · round " + x.rnd, "第 " + x.gpu + " 張卡・第 " + x.rnd + " 輪"])}：${esc(String(x.input || "").split("\n")[0].slice(0, 80))}</summary><p><small>${esc([x.in_tokens + " in", x.out_tokens + " out", "TTFT " + x.ttft_s + " s", x.tok_s + " tok/s"].join(" · "))}</small></p><pre class="ts-pre">${esc(x.input || "")}</pre><pre class="ts-pre">${esc(x.output || "")}</pre></details>`).join("") : `<p><small>${bi(["Input/output text was not recorded for this run.", "這一版沒有記錄輸入／輸出全文。"])}</small></p>`;
    return `<h4 class="ts-h4">${bi(nm)}</h4>` + tab([["Round", "輪"], ["tok/s per user: median / slowest", "每人 tok/s：中位數／最慢"], ["Share ≥20 tok/s", "≥20 tok/s 的比例"], ["First token p50 / p95", "首字 p50／p95"], ["Done / failed", "完成／失敗"], ["Counted for tok/s (≥100 tokens)", "列入 tok/s（≥100 token）"]], rows) + ch +
      `<p><b>${bi(["Latest input / output", "最新輸入／輸出"])}</b></p>` + ex;
  };
  /* request replay: 8 lanes (GPUs), each request a bar from send to end, a cursor sweeps the round; the right column counts requests in flight per GPU */
  const initFlow = b => {
    const box = b.querySelector(".ts-rp"); if (!box || box.dataset.on) return; box.dataset.on = 1;
    const src = box.closest("[data-two-scenarios]"), cv = box.querySelector("canvas"), g = cv.getContext("2d"), btn = box.querySelector(".ts-fl-btn"), tl = box.querySelector(".ts-fl-t");
    fetch(box.dataset.src, { cache: "no-store" }).then(r => r.text()).then(t => {
      const R = t.split("\n").filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(x => x && x.rnd === box.dataset.rnd && x.t_send != null && x.t_end != null);
      if (!R.length) { box.querySelector("small").insertAdjacentHTML("beforeend", " — no timing data"); return; }
      const t0 = Math.min(...R.map(x => x.t_send)), t1 = Math.max(...R.map(x => x.t_end)), span = t1 - t0, W = cv.width, H = cv.height, L = 90, RW = 110, T = 10, B = 30, lh = (H - T - B) / 8;
      const lanes = [...Array(8)].map((_, k) => R.filter(x => x.gpu === k).sort((a, c) => a.t_send - c.t_send));
      lanes.forEach(ln => { const end = []; ln.forEach(x => { let j = end.findIndex(e => e <= x.t_send + 1e-6); if (j < 0) { j = end.length; end.push(0); } end[j] = x.t_end; x._row = j; }); ln._rows = Math.max(1, end.length); });
      const X = tt => L + (W - L - RW) * (tt - t0) / span; let cur = 0, run = true, last = performance.now(); const LOOP = 14000;
      btn.onclick = () => { run = !run; const en = document.documentElement.getAttribute("data-lang") === "en"; btn.textContent = run ? (en ? "Pause" : "暫停") : (en ? "Play" : "播放"); };
      const draw = now => {
        if (run) cur = (cur + (now - last) / LOOP) % 1.08; last = now; const tc = t0 + span * Math.min(cur, 1);
        g.clearRect(0, 0, W, H); g.fillStyle = "#14161c"; g.fillRect(0, 0, W, H); g.font = "18px sans-serif"; g.textBaseline = "middle";
        lanes.forEach((ln, k) => { const y0 = T + k * lh, rh = (lh - 6) / ln._rows; let fly = 0, kl = 0, kt = 0;
          g.fillStyle = "#c9bfa9"; g.fillText("GPU " + k, 8, y0 + lh / 2);
          g.strokeStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(L, y0 + lh - 2); g.lineTo(W - RW, y0 + lh - 2); g.stroke();
          ln.forEach(x => { if (x.t_send > tc) return; const e = Math.min(x.t_end, tc), on = x.t_end > tc; if (on) { fly++; x.kind === "long" ? kl++ : kt++; }
            g.fillStyle = x.kind === "long" ? (on ? "#e8c46a" : "rgba(232,196,106,.35)") : (on ? "#9fd8ff" : "rgba(159,216,255,.35)");
            g.fillRect(X(x.t_send), y0 + 2 + x._row * rh, Math.max(1.5, X(e) - X(x.t_send)), Math.max(1, rh - 1)); });
          g.fillStyle = "#f3ead8"; g.fillText(fly + "", W - RW + 14, y0 + lh / 2); g.fillStyle = "#e8c46a"; g.fillText(kl + "", W - RW + 52, y0 + lh / 2); g.fillStyle = "#9fd8ff"; g.fillText(kt + "", W - RW + 80, y0 + lh / 2); });
        g.strokeStyle = "#f3ead8"; g.beginPath(); g.moveTo(X(tc), T); g.lineTo(X(tc), H - B); g.stroke();
        g.fillStyle = "#c9bfa9"; g.fillText("0 s", L, H - 12); g.fillText(Math.round(span) + " s", W - RW - 40, H - 12);
        const fl = R.filter(x => x.t_send <= tc && x.t_end > tc).length, dn = R.filter(x => x.t_end <= tc).length;
        tl.textContent = document.documentElement.getAttribute("data-lang") === "en" ? Math.round(tc - t0) + " s · in flight " + fl + " · done " + dn + " / " + R.length : Math.round(tc - t0) + " 秒・在途 " + fl + " 筆・已完成 " + dn + "／" + R.length + " 筆";
        requestAnimationFrame(draw); };
      requestAnimationFrame(draw);
    }).catch(() => {});
  };
  const css = `.ts-w table{width:100%;border-collapse:collapse}.ts-w th,.ts-w td{font-size:16px!important;text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid rgba(243,239,229,.12);white-space:normal!important;min-width:72px}
.ts-w th{color:#b9b2a3;font-weight:600}.ts-w .ts-o{color:#e8c46a;font-weight:700}.ts-w h3,.ts-w h4.ts-h{font-size:24px;color:#e8d98a;margin:24px 0 8px}.ts-w p,.ts-w li{font-size:16px;line-height:1.7}
.ts-w .ts-warn{margin:14px 0;padding:10px 14px;border:1px solid rgba(232,196,106,.45);border-radius:8px;color:#e9e5da}.ts-w .table-wrap{overflow-x:auto}
.ts-w small.zhs{white-space:normal!important}.ts-w code{font-size:16px;overflow-wrap:anywhere}.ts-w a{color:#9fd8ff;overflow-wrap:anywhere}
.ts-nav{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 14px}.ts-nav a,.ts-zip{display:inline-block;padding:8px 14px;border:1px solid rgba(159,216,255,.45);border-radius:8px;font-size:16px;font-weight:700;text-decoration:none}
.ts-zip{margin:4px 0 10px}.ts-w details{margin:6px 0}.ts-w summary{cursor:pointer;font-size:16px;color:#9fd8ff}.ts-w details ul{margin:6px 0;padding-left:20px}.ts-w td>details ul{columns:2 220px}
.ts-w h4.ts-h4{font-size:21px;color:#9fd8ff;margin:18px 0 6px}.ts-w .ts-cell{border:1px solid rgba(243,239,229,.14);border-radius:8px;padding:8px 12px;margin:8px 0}.ts-w .ts-cell>summary{font-size:17px;color:#f3efe5}.ts-w .ts-pre{white-space:pre-wrap;font-size:16px;line-height:1.6;max-height:420px;overflow:auto;background:rgba(0,0,0,.25);padding:10px;border-radius:6px}
.ts-w .ts-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin:10px 0 16px}.ts-w .ts-card{display:flex;flex-direction:column;gap:6px;text-align:left;padding:18px;border:1px solid rgba(159,216,255,.4);border-radius:12px;background:rgba(159,216,255,.06);color:#f3efe5;font:inherit;cursor:pointer;transition:transform .2s,border-color .2s}.ts-w .ts-card:hover{transform:translateY(-3px);border-color:#9fd8ff}.ts-w .ts-cn{font-size:24px;font-weight:800;color:#e8d98a}.ts-w .ts-cl,.ts-w .ts-cm{font-size:16px;line-height:1.5}.ts-w .ts-cm{color:#bdb7a9}.ts-w .ts-go{margin-top:6px;font-size:16px;font-weight:700;color:#9fd8ff}
.ts-dw{position:fixed;inset:0;z-index:90;pointer-events:none}.ts-dw .ts-bg{position:absolute;inset:0;background:rgba(0,0,0,.55);opacity:0;transition:opacity .3s}.ts-dw .ts-pn{position:absolute;top:0;right:0;bottom:0;width:min(860px,100%);overflow:auto;background:#111419;border-left:1px solid rgba(243,239,229,.18);padding:18px 22px 40px;transform:translateX(100%);transition:transform .35s ease}.ts-dw.on{pointer-events:auto}.ts-dw.on .ts-bg{opacity:1}.ts-dw.on .ts-pn{transform:none}
.ts-pn .ts-ph{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:-18px;background:#111419;padding:8px 0;z-index:1}.ts-pn h3{font-size:24px;color:#e8d98a;margin:0}.ts-pn h3 small{font-size:18px;color:#bdb7a9}.ts-pn .ts-x{font-size:22px;background:none;border:1px solid rgba(243,239,229,.3);border-radius:8px;color:#f3efe5;padding:4px 12px;cursor:pointer}
.ts-gpus{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}.ts-gpu{border:1px solid rgba(243,239,229,.14);border-radius:8px;padding:8px}.ts-gpu b{font-size:16px;color:#9fd8ff}.ts-sl{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ts-sl i,.ts-leg i{display:inline-block;width:14px;height:14px;border-radius:3px}.ts-sl i{animation:tsPulse 2.2s ease-in-out infinite}.ts-sl i.e{animation:none}
i.l{background:#e8c46a}i.c{background:#9fd8ff}i.e{background:transparent;border:1px dashed rgba(243,239,229,.4)}.ts-leg i{vertical-align:middle;margin-right:4px}@keyframes tsPulse{50%{opacity:.45}}
.ts-main{width:100%;border-collapse:separate;border-spacing:8px}.ts-main th{font-size:17px;color:#c9bfa9;text-align:left;font-weight:600}.ts-main td.ts-mc{border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:10px 14px;cursor:pointer;vertical-align:top}.ts-main td.ts-mc:hover,.ts-main td.ts-mc.on{border-color:#9fd8ff;background:rgba(159,216,255,.07)}.ts-main .bn{font-size:34px;font-weight:800;line-height:1.1}.ts-main .gw{font-size:17px;font-weight:700;margin-left:8px}.ts-main .sm{display:block;font-size:16px;color:#c9bfa9;margin-top:4px}.ts-main th.mn{font-size:19px;color:#f3ead8;white-space:nowrap}.ts-mhead{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.ts-notes{position:relative;display:inline-block;border:1px solid rgba(232,217,138,.5);border-radius:8px;padding:4px 12px;color:#e8d98a;font-size:16px;cursor:help;outline:none}.ts-notes .ts-nl{display:none;position:absolute;right:0;top:110%;z-index:20;width:min(560px,86vw);background:#1b1e26;border:1px solid rgba(232,217,138,.5);border-radius:10px;padding:10px 14px 10px 30px;color:#f3ead8;font-size:16px;line-height:1.5}.ts-notes:hover .ts-nl,.ts-notes:focus .ts-nl,.ts-notes:focus-within .ts-nl{display:block}.ts-mdet{border:1px solid #9fd8ff;border-radius:10px;padding:10px 14px;margin:4px 0 12px}.ts-mconcl{font-size:19px;font-weight:700;margin:8px 0 14px}@media(max-width:640px){.ts-main .bn{font-size:26px}.ts-main{border-spacing:4px}}.ts-flow{display:flex;gap:10px;align-items:stretch}.ts-flow .ts-src{writing-mode:vertical-rl;font-size:16px;font-weight:700;color:#e8d98a;border:1px solid rgba(232,217,138,.4);border-radius:8px;padding:8px 4px;text-align:center}.ts-lanes{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}.ts-lane{display:flex;align-items:center;gap:8px}.ts-lane span{font-size:16px;color:#9fd8ff;width:52px;flex:none}.ts-track{position:relative;flex:1;height:16px;border-bottom:1px solid rgba(243,239,229,.15);overflow:hidden}.ts-track i{position:absolute;top:3px;left:-40px;height:10px;border-radius:5px;animation:tsGo 3.6s linear infinite}@keyframes tsGo{0%{left:-40px;opacity:0}10%{opacity:1}90%{opacity:1}100%{left:100%;opacity:0}}
@media (prefers-reduced-motion:reduce){.ts-sl i,.ts-track i{animation:none}.ts-track i{left:40%}}
@media(max-width:600px){.ts-w th,.ts-w td{padding:8px 6px}.ts-w table{min-width:600px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  const tab = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${bi(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  fetch("data/two-scenarios.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    const prep = `<b class="ts-o">${bi(D.prep)}</b>`, res = `<b class="ts-o">${bi(D.result)}</b>`, B = D.base || "";
    const files = f => (f.status && !f.list ? `<b class="ts-o">${bi(f.status)}</b>` : f.list ? `<details><summary>${bi(["Files (" + f.list.length + ")", "檔案（" + f.list.length + " 個）"])}</summary><ul>${f.list.map(x => `<li><a href="${esc(B + x[0])}" target="_blank" rel="noopener">${esc(x[1])}</a></li>`).join("")}</ul></details>` : prep);
    boxes.forEach(b => {
      const here = b.getAttribute("data-here") || "";
      const nav = D.links ? `<div class="ts-nav">${D.links.filter(l => l.k !== here).map(l => `<a href="${esc(l.href)}">${bi(l.label)}</a>`).join("")}</div>` : "";
      const H = b.getAttribute("data-h") || "h3", h = t => `<${H} class="ts-h">${bi(t)}</${H}>`;
      b.classList.add("ts-w");
      const two = x => (Array.isArray(x) ? bi(x) : esc(x));
      const cell = (m, r) => `<code>${esc(m.cell + r.cell)}</code><br>${res}`;
      const mode = b.getAttribute("data-mode") || "";
      setTimeout(() => { initFlow(b); if (D.main) wireMain(b); }, 60);
      const qlink = `<a href="scenarios-report.html#question-samples">${bi(["Questions →", "題目 →"])}</a>`;
      const navq = here === "research" ? nav : nav.replace('<div class="ts-nav">', '<div class="ts-nav">' + qlink);
      const status = D.status ? `<p>${bi(D.status)}</p>` : `<p>${bi(["Not run yet — question set being generated (question types approved). 4 models × typical / extreme, one model at a time on 8 GPUs, 100 users at once.", "尚未開跑：題庫產生中（題目方向已核准）。4 個模型 × 一般／極端，一次一個模型放滿 8 卡、同時 100 人。"])}</p>`;
      /* measured typical results (test team, relayed by R&D 12/30); grades: tok/s ≥20 green, 12–20 amber, <12 red; first token ≤5 s green, else amber */
      const RS = D.results, gC = x => (x >= 20 ? "#6fdc9a" : x >= 12 ? "#e8c46a" : "#ef8f78"), gW = x => (x >= 20 ? ["Good", "良好"] : x >= 12 ? ["Acceptable", "可接受"] : ["Not acceptable", "不合格"]), tC = x => (x <= 5 ? "#6fdc9a" : "#e8c46a");
      const GR = D.grid, gcol = c => (c[1] === "完成" ? "#6fdc9a" : c[1] === "未跑" || c[1] === "—" ? "#9a9a9a" : "#e8c46a");
      const gridHTML = () => !GR ? "" : `<h4 class="ts-h4">${bi(GR.title)}</h4>` + tab([["", ""]].concat(GR.models.map(m => [m, m])), GR.rows.map(r => [bi(r.name)].concat(r.c.map(c => c.v ? `<b style="color:${gC(c.lo)}">${esc(c.v)}</b>` : `<b style="color:${gcol(c)}">${bi(c)}</b>`)))) + `<p><small>${bi(GR.note)}</small></p>`;
      /* David 12/30 「描述清楚每個問題如何進行到哪幾張卡 需要一張圖呈現 可以是動態的」: replay of one measured round (send/end time and GPU of every request) */
      const FL = D.flow, replayHTML = () => !FL ? "" : `<h4 class="ts-h4">${bi(FL.title)}</h4><ul>${FL.how.map(x => `<li>${bi(x)}</li>`).join("")}</ul>` +
        `<div class="ts-rp" data-src="${esc(FL.file)}" data-rnd="${esc(FL.rnd)}"><canvas width="1200" height="430" style="width:100%;height:auto;display:block;background:#14161c !important;border-radius:8px"></canvas>` +
        `<p class="ts-flow-ctl"><button type="button" class="ts-fl-btn">${bi(["Pause", "暫停"])}</button> <span class="ts-fl-t"></span></p>` +
        `<p><small><span style="color:#e8c46a">■</span> ${bi(["long text (look up the SOP)", "長文本（查 SOP）"])}　<span style="color:#9fd8ff">■</span> ${bi(["general chat (tool call)", "一般對話（工具呼叫）"])}　${bi(FL.src)}</small></p></div>`;
      /* R&D 12/30 (David 「請呈現清楚四個 model 兩個情境」「這個視覺看不懂」): one 4 × 2 main table, one big number per cell; click a cell for its details; explanations in the Notes corner */
      const MN = D.main, gw = x => (x >= 20 ? ["Good", "優"] : x >= 12 ? ["Acceptable", "可接受"] : ["Not acceptable", "不合格"]);
      const mainHTML = () => !MN ? "" : `<div class="ts-mhead"><h4 class="ts-h4" style="margin:0">${bi(MN.title)}</h4><span class="ts-notes" tabindex="0">${bi(["Notes ⓘ", "Notes 備註 ⓘ"])}<ul class="ts-nl">${MN.notes.map(x => `<li>${bi(x)}</li>`).join("")}</ul></span></div>` +
        `<div class="table-wrap"><table class="ts-main"><thead><tr><th>${bi(["Model", "模型"])}</th>${MN.cols.map(c => `<th>${bi(c)}</th>`).join("")}</tr><tr><th></th><th colspan="2" style="font-size:16px;font-weight:400">${bi(MN.big)}</th></tr></thead><tbody>` +
        MN.rows.map((r, i) => `<tr><th class="mn">${esc(r.name)}</th>` + [r.typ, r.ext].map((c, j) => c.pending ? `<td class="ts-mc" data-i="${i}" data-j="${j}"><b style="color:#9a9a9a;font-size:19px">${bi(c.pending)}</b></td>` :
          `<td class="ts-mc" data-i="${i}" data-j="${j}"><span class="bn" style="color:${gC(c.v)}">${c.v.toFixed(1)}</span><span class="gw" style="color:${gC(c.v)}">${bi(gw(c.v))}</span>${c.warn ? `<span class="sm" style="color:#e8c46a">${bi(c.warn)}</span>` : ""}<span class="sm">${bi(["First token p95 " + c.ttft + " s · about " + c.users + " users per machine (≥12 tok/s, estimate)", "首字 p95 " + c.ttft + " 秒・一台約 " + c.users + " 人（≥12 tok/s，推估）"])}</span></td>`).join("") + "</tr>").join("") +
        `</tbody></table></div>` + MN.rows.map((r, i) => [0, 1].map(j => `<div class="ts-mdet" data-k="${i}-${j}" hidden>${mainDet(i, j)}</div>`).join("")).join("") + `<p class="ts-mconcl">${bi(MN.concl)}</p>`;
      const mainDet = (i, j) => { const r = MN.rows[i], c = j ? r.ext : r.typ; if (c.pending) return `<b>${esc(r.name)}・${bi(MN.cols[j])}</b><p>${bi(c.pending)}</p>`;
        const Lr = (RS.long.rows || []).find(x => x.name === r.name), Sr = (RS.rows || []).find(x => x.name === r.name), rw = [];
        if (Lr && Lr.tok) rw.push([bi(["Long answers", "長回答版"]), Lr.tok.map((x, k) => `${esc(Lr.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("　"), Lr.p95.map((x, k) => `${esc(Lr.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(1)} s</b>`).join("　"), esc(Lr.outlen) + " · " + esc(Lr.cut)]);
        if (Sr && Sr.tok) rw.push([bi(["Short answers", "短回答版"]), Sr.tok.map((x, k) => `${esc(Sr.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("　"), Sr.p95.map((x, k) => `${esc(Sr.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(1)} s</b>`).join("　"), "—"]);
        return `<b style="font-size:19px">${esc(r.name)}・${bi(MN.cols[j])}</b>` + tab([["Version", "版本"], ["Per-user tok/s by round", "每人 tok/s（各輪）"], ["First token p95 by round", "首字 p95（各輪）"], ["Long-text output · cut at 512", "長文本輸出・寫到 512"]], rw) +
          `<p>${bi(["GPU memory peak per card: ", "每卡顯存高峰："])}${Lr && Lr.vram ? esc(Lr.vram) : "—"}${Sr ? `　${bi(["predicted (before run) ", "預測（開跑前）"])}${Sr.pred.toFixed(1)} GB　<span style="color:#6fdc9a">${bi(["12/28 load fit ", "12/28 載入實測擬合 "])}${Sr.fit.toFixed(1)} GB</span>` : ""}</p>` +
          (Lr && Lr.warn ? `<p style="color:#e8c46a">${bi(Lr.warn)}</p>` : "") + `<p><a href="hpe2-retest-report.html#two-scenarios">${bi(["Example questions and answers, charts per round →", "範例題目與回答、各輪圖表 →"])}</a></p>`; };
      const wireMain = b => b.querySelectorAll(".ts-main td.ts-mc").forEach(td => td.onclick = () => { const on = td.classList.contains("on"); b.querySelectorAll(".ts-main td.on").forEach(x => x.classList.remove("on")); b.querySelectorAll(".ts-mdet").forEach(x => (x.hidden = true)); if (on) return; td.classList.add("on"); const p = b.querySelector(`.ts-mdet[data-k="${td.dataset.i}-${td.dataset.j}"]`); if (p) p.hidden = false; });
      const resHTML = () => !RS ? "" : `<div class="ts-res" id="ts-results"><h4 class="ts-h4">${bi(RS.title)}</h4>` + tab([["Model", "模型"], ["Per-user tok/s p50 by round", "每人 tok/s 中位數（各輪）"], ["Grade", "分級"], ["First token p95 by round", "首字 p95（各輪）"], ["GPU memory peak per card (GB): measured / predicted (before run) / 12/28 load fit", "每卡顯存高峰（GB）：實測／預測（開跑前）／12/28 載入實測擬合"]],
        RS.rows.map(r => r.running || r.pending ? [r.pname ? bi(r.pname) : esc(r.name), bi(r.pending || ["Running", "測試中"]), "—", "—", "—"] : (() => { const lo = Math.min.apply(null, r.tok), dv = Math.round((r.vram - r.pred) / r.pred * 100);
          return [esc(r.name) + (r.note ? `<br><small>${bi(r.note)}</small>` : ""), r.tok.map((x, k) => `${esc(r.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("<br>"), `<b style="color:${gC(lo)}">${bi(gW(lo))}</b>`,
            r.p95.map((x, k) => `${esc(r.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(1)} s</b>`).join("<br>"), `<b>${r.vram.toFixed(1)}</b> / ${r.pred.toFixed(1)} GB <b style="color:${Math.abs(dv) > 15 ? "#ef8f78" : "#6fdc9a"}">(${dv > 0 ? "+" : ""}${dv}%)</b>` + (r.fit != null ? `<br><span style="color:#6fdc9a"><span>${bi(["12/28 load fit", "12/28 載入實測擬合"])}</span> ${r.fit.toFixed(1)} GB (${r.fitd > 0 ? "+" : ""}${r.fitd}%)</span>` : "")]; })())) + `<p><small>${bi(RS.src)}</small></p>` + (() => { const L = RS.long; if (!L) return ""; const C = L.concl; return `<h4 class="ts-h4">${bi(L.title)}</h4>` + (C ? `<p class="ts-concl"><b>${bi(C.head)}</b></p><ul>${C.items.map(x => `<li>${bi(x)}</li>`).join("")}</ul>` : "") + `<p>${bi(L.started)}</p>` + tab([["Model", "模型"], ["Per-user tok/s p50 by round (short answers →)", "每人 tok/s 中位數（各輪；短回答版 →）"], ["Grade", "分級"], ["First token p95 by round", "首字 p95（各輪）"], ["Long-text output p50 · cut at 512", "長文本輸出中位數・寫到 512"], ["GPU memory peak per card", "每卡顯存高峰"]],
        L.rows.map(r => r.pending ? [esc(r.name), bi(r.pending), "—", "—", "—", "—"] : (() => { const lo = Math.min.apply(null, r.tok); return [esc(r.name), r.tok.map((x, k) => `${esc(r.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("<br>") + `<br><small><span>${bi(["short answers", "短回答版"])}</span> ${esc(r.short)} → ${r.tok.map(x => x.toFixed(1)).join("／")}・<span>${bi(["slowest", "最慢"])}</span> ${r.slow}</small>`,
          `<b style="color:${gC(lo)}">${bi(gW(lo))}</b>`, r.p95.map((x, k) => `${esc(r.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(2)} s</b>`).join("<br>"), esc(r.outlen) + " tokens · " + esc(r.cut) + (r.warn ? `<br><b style="color:#e8c46a">${bi(r.warn)}</b>` : ""), esc(r.vram || "—")]; })())) + `<p><small>${bi(L.note)}</small></p>`; })() + `</div>`;
      /* R&D 12/30 (David 「可以請更新到測試benchmark跟research」): the questions, one source for every page */
      const Q = D.questions, H4 = t => `<h4 class="ts-h4">${bi(t)}</h4>`;
      const PG = D.progress, pgHTML = () => !PG ? "" : `<p><b>${bi(["Question set progress (" + PG.as_of + ")", "題庫進度（" + PG.as_of + "）"])}</b></p><ul>${PG.items.map(x => `<li>${bi(x)}</li>`).join("")}</ul>` + (PG.wait && PG.wait.length ? `<p>${bi(["Still waiting for: " + PG.wait.map(w => w[0]).join("; "), "另外還在等：" + PG.wait.map(w => w[1]).join("、")])}</p>` : "");
      const qsHTML = () => !Q ? "" : `<p class="ts-warn">${bi(Q.note)}</p>` + pgHTML() + Q.groups.map(g => H4(g.name) + `<p>${bi(g.how)}</p>` +
        (g.sets ? tab([["Turn", "輪"]].concat(g.sets.map((x, i) => ["Set " + (i + 1) + ": " + x.name, "第 " + (i + 1) + " 組：" + x.name])), g.sets[0].qs.map((_, k) => [String(k + 1)].concat(g.sets.map(x => esc(x.qs[k])))))
          : tab(g.head, g.rows.map(r => r.map(c => esc(c)))))).join("");
      /* David 12/30 「UI可調整 分成測試資料 滑動進入 兩塊 一般情境 極端情境 點擊進入測試細節以及裡面卡的分佈跟input進入的動態圖」:
         two cards; a card slides a panel in with the GPU layout, an animated view of inputs arriving, and that scenario's questions */
      const raw = t => `<span class="ts-raw">${esc(t)}</span>`;
      const gtab = g => (g.sets ? tab([["Turn", "輪"]].concat(g.sets.map((x, i) => ["Set " + (i + 1) + ": " + x.name, "第 " + (i + 1) + " 組：" + x.name])), g.sets[0].qs.map((_, k) => [String(k + 1)].concat(g.sets.map(x => raw(x.qs[k])))))
        : tab(g.head, g.rows.map(r => r.map(c => raw(c)))));
      const LEN = [{ long: "4K", chat: "4K", lw: 10, cw: 10 }, { long: "16K", chat: "64K", lw: 18, cw: 34 }];
      const gpuHTML = i => { const L = LEN[i]; let h = '<div class="ts-gpus">'; for (let g = 0; g < 8; g++) { let sl = ""; for (let k = 0; k < 13; k++) { const lg = k < 9, used = !(g >= 4 && k === 12); sl += `<i class="${lg ? "l" : "c"}${used ? "" : " e"}" style="animation-delay:${((g * 13 + k) % 17) * 0.13}s"></i>`; } h += `<div class="ts-gpu"><b>GPU ${g}</b><div class="ts-sl">${sl}</div></div>`; } return h + "</div>" +
        `<p class="ts-leg"><i class="l"></i>${bi(["Long text " + L.long + " (9 slots)", "長文本 " + L.long + "（9 個位置）"])}　<i class="c"></i>${bi(["General chat " + L.chat + " (4 slots)", "一般對話 " + L.chat + "（4 個位置）"])}　<i class="e"></i>${bi(["Free", "空位"])}</p>` +
        `<p>${bi(["100 users on 8 GPUs: each GPU has 13 slots (9 long text + 4 chat), 104 slots in all, 100 in use. Diagram of the setting, not a measurement.", "100 人分到 8 張卡：每卡 13 個位置（長文本 9＋對話 4），共 104 個，用 100 個。這是設定示意，不是實測。"])}</p>`; };
      const flowHTML = i => { const L = LEN[i]; let h = '<div class="ts-flow"><div class="ts-src">' + bi(["100 users", "100 位使用者"]) + '</div><div class="ts-lanes">'; for (let g = 0; g < 8; g++) { let d = ""; for (let k = 0; k < 4; k++) { const lg = k !== 3; d += `<i class="${lg ? "l" : "c"}" style="width:${lg ? L.lw : L.cw}px;animation-delay:${(g * 0.37 + k * 0.9) % 3.6}s"></i>`; } h += `<div class="ts-lane"><span>GPU ${g}</span><div class="ts-track">${d}</div></div>`; } return h + "</div></div>" +
        `<p>${bi(["Each dot is one request arriving; its width shows the input length (long text " + L.long + ", chat " + L.chat + "). When a request finishes, the next one is sent at once: this is the upper limit, not everyday pace.", "每個點是一筆送進來的請求，寬度代表輸入長度（長文本 " + L.long + "、對話 " + L.chat + "）。做完一筆馬上補下一筆：這是壓力上限，不是平常的節奏。"])}</p>`; };
      const card = (r, i) => { const gs = Q ? Q.groups.filter(g => g.sc === i) : []; return `<button type="button" class="ts-card" data-sc="${i}"><span class="ts-cn">${bi(r.name)}</span><span class="ts-cl">${bi(["Long text " + r.long[0], "長文本 " + r.long[1]])}</span><span class="ts-cl">${bi(["General chat " + r.chat[0], "一般對話 " + r.chat[1]])}</span><span class="ts-cm">${bi(["100 users · 8 GPUs · " + gs.length + " question types", "100 人・8 卡・" + gs.length + " 類題目"])}</span><span class="ts-go">${bi(["Open test details →", "點擊進入測試細節 →"])}</span></button>`; };
      const panel = i => { const r = D.rows[i], gs = Q ? Q.groups.filter(g => g.sc === i) : []; return `<div class="ts-ph"><h3>${bi(r.name)}<small>${bi([" · test details", "・測試細節"])}</small></h3><button type="button" class="ts-x" aria-label="Close">✕</button></div>` +
        H4(["How the 8 GPUs are shared", "卡的分佈"]) + gpuHTML(i) + H4(["Inputs arriving", "Input 進入動態"]) + flowHTML(i) + H4(["Questions", "題目"]) + gs.map(g => `<p><b>${bi(g.name)}</b></p><p>${bi(g.how)}</p>` + gtab(g)).join(""); };
      if (mode === "questions") {
        b.innerHTML = (Q ? `<p class="ts-warn">${bi(Q.note)}</p>` : "") + pgHTML() + h(["Test data", "測試資料"]) + `<div class="ts-cards">${D.rows.map(card).join("")}</div>` + '<div class="ts-dw" aria-hidden="true"><div class="ts-bg"></div><aside class="ts-pn" role="dialog" aria-modal="true"></aside></div>';
        const dw = b.querySelector(".ts-dw"), pn = b.querySelector(".ts-pn");
        const close = () => { dw.classList.remove("on"); dw.setAttribute("aria-hidden", "true"); document.documentElement.style.overflow = ""; };
        b.querySelectorAll(".ts-card").forEach(c => c.addEventListener("click", () => { pn.innerHTML = panel(+c.dataset.sc); pn.scrollTop = 0; dw.classList.add("on"); dw.setAttribute("aria-hidden", "false"); document.documentElement.style.overflow = "hidden"; pn.querySelector(".ts-x").addEventListener("click", close); }));
        dw.querySelector(".ts-bg").addEventListener("click", close); document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
        return;
      }
      /* R&D 12/30 spec §7 (David 「這次測試要驗證公式是否合理」): prediction written before the run, measured after */
      const F = D.formula, PR = F && F.pred, pv = (m, i) => { const sc = i ? "extreme" : "typical", v0 = m && PR && PR[sc] && PR[sc][m.cell], v = v0 == null ? null : Number(v0).toFixed(1); return v != null ? `<br><b style="color:#9fd8ff">${bi([v + " GB per GPU", "每卡 " + v + " GB"])}</b>` : ""; };
      const predAll = () => !PR ? "" : `<p>${bi(["Memory prediction, typical: " + D.models.filter(m => PR.typical && PR.typical[m.cell] != null).map(m => m.name + " " + Number(PR.typical[m.cell]).toFixed(1) + " GB").join(", ") + " per GPU; extreme to be saved before its run. " + PR.saved[0], "顯存預測（一般情境）：" + D.models.filter(m => PR.typical && PR.typical[m.cell] != null).map(m => m.name + " " + Number(PR.typical[m.cell]).toFixed(1) + " GB").join("、") + "／卡；極端情境開跑前再存檔。" + PR.saved[1]])}</p>`;
      const fmHTML = (m, i) => !F ? "" : `<p>${bi(F.lead)}</p>` + (m ? "" : predAll()) +
        tab([["Formula", "公式"], ["Prediction", "預測"], ["Measured", "實測對照"], ["Measured value", "實測"]], F.rows.map((r, k) => [bi(r[0]), bi(r[1]) + (k === 0 ? pv(m, i) : ""), bi(r[2]), res])) + `<p>${bi(F.concl)}</p>`;
      /* R&D 12/30: every cell opens to what is tested, the model's outputs and the result */
      const pick = (k, n) => { const g = Q && Q.groups.find(x => x.k === k); if (!g) return ""; return g.sets ? `<ol>${g.sets[0].qs.slice(0, n).map(q => `<li>${esc(q)}</li>`).join("")}</ol>` : tab(g.head, g.rows.slice(0, n).map(r => r.map(c => esc(c)))); };
      const cellsHTML = () => (D.models || []).map(m => D.rows.map((r, i) => {
        const id = m.cell + r.cell, L = i ? ["long16k", "chat64k"] : ["long4k", "chat4k"], gname = k => Q.groups.find(x => x.k === k).name;
        return `<details class="ts-cell" data-cell="${esc(id)}"><summary><b>${esc(m.name)}</b> · ${bi(r.name)} · <code>${esc(id)}</code> · ${res}</summary><div class="ts-cb">` +
          H4(["What is tested", "在測什麼"]) + `<ul><li>${bi(["Model: " + m.name + " — " + m.how[0], "模型：" + m.how[1]])}</li><li>${bi(D.mix)}</li><li>${bi(["Long text " + r.long[0], "長文本 " + r.long[1]])}</li><li>${bi(["General chat " + r.chat[0], "一般對話 " + r.chat[1]])}</li></ul>` +
          (Q ? L.map(k => `<p><b>${bi(gname(k))}</b></p>` + pick(k, 3)).join("") : "") +
          H4(["Output", "Output（模型實際回答）"]) + `<div class="ts-out">${res}<p>${bi(["Each sample shows the full answer with output tokens, whether it hit 512 (cut off), first-token time, per-user tok/s and cache_n.", "每題顯示回答全文，以及輸出 token 數、是否寫到 512 被截斷、首字時間、每人 tok/s、cache_n。"])}</p></div>` +
          H4(["Result and formula check", "結果與公式對照"]) + `<div class="ts-fm">${fmHTML(m, i)}</div>` + "</div></details>";
      }).join("")).join("");
      if (mode === "report") {
        b.innerHTML = status + mainHTML() + `<details class="ts-more"><summary>${bi(["Round-by-round details, short vs long answers, formula check", "各輪明細、短回答與長回答對照、公式驗證"])}</summary>` + resHTML() + `</details>` + replayHTML() + navq + `<p>${bi(["Click a cell to see what is tested, the outputs and the result.", "點開每一格，看在測什麼、模型回答與結果。"])}</p>` + cellsHTML();
        /* David 12/30 「report要有這些係向」: each cell also shows, per version (short / long answers), the totals per round, a time chart and live input/output samples, all from the request log */
        b.querySelectorAll("details.ts-cell").forEach(d => { const box = document.createElement("div"); box.className = "ts-live"; const fm = d.querySelector(".ts-fm"); (fm || d).insertAdjacentElement(fm ? "beforebegin" : "beforeend", box);
          [["", ["Short answers", "短回答版"]], ["-longans", ["Long answers", "長回答版"]]].forEach(([sf, nm]) => fetch("data/live-run/hpe2/" + d.dataset.cell + sf + "/requests.jsonl", { cache: "no-store" }).then(r => (r.ok ? r.text() : "")).then(t => {
            const R = t.split("\n").filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); if (!R.length) return;
            const sec = document.createElement("div"); sec.dataset.v = sf; sec.innerHTML = liveHTML(R, nm); sf ? box.appendChild(sec) : box.insertBefore(sec, box.firstChild);
            /* the exported output file carries 3 examples per kind with full answers; show them when the request log has no text */
            if (D.outputs) fetch(D.outputs + d.dataset.cell + sf + ".json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(o => { if (!o || (o.scan && Object.values(o.scan).some(Boolean))) return; const EX = o.examples || {}, ks = Object.keys(EX); if (!ks.length) return;
              const K = { longtext_4k: ["Long text 4K", "長文本 4K"], chat_4k: ["General chat 4K (tools)", "一般對話 4K（工具）"] };
              sec.insertAdjacentHTML("beforeend", `<p><b>${bi(["Examples (3 per kind, input length closest to the median)", "範例（每類 3 題，輸入長度最接近中位數）"])}</b></p>` + ks.map(k => EX[k].map(x => `<details><summary>${bi(K[k] || [k, k])}：${esc(x.question || "")}</summary><p><small>${esc([x.input_tokens + " in", x.output_tokens + " out", x.cut_at_512 ? "cut at 512" : "ended", "TTFT " + x.ttft_s + " s", x.tok_s + " tok/s"].join(" · "))}</small></p><pre class="ts-pre">${esc(x.answer || (x.tool_calls ? JSON.stringify(x.tool_calls) : ""))}</pre></details>`).join("")).join("")); }).catch(() => {});
          }).catch(() => {}));
        });
        b.querySelectorAll("details.ts-cell").forEach(d => (() => {
          if (!D.outputs) return;
          fetch(D.outputs + d.dataset.cell + ".json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(o => {
            if (!o || (o.scan && (o.scan.ip || o.scan.path || o.scan.person_or_customer_name))) return;
            const sb = d.querySelector("summary .ts-o"); if (sb && o.status === "done") { sb.innerHTML = bi(["Done", "完成"]); sb.style.color = "#6fdc9a"; }
            /* runner format 12/30: results and examples keyed by kind (longtext_4k, chat_4k, …); formula.vram / formula.speed */
            const R = o.results || {}, F2 = o.formula || {}, EX = o.examples || {}, n0 = v => (v == null ? "—" : esc(v)), K = { longtext_4k: ["Long text 4K", "長文本 4K"], longtext_16k: ["Long text 16K (turn 8)", "長文本 16K（第 8 輪）"], chat_4k: ["General chat 4K (tools)", "一般對話 4K（工具）"], chat_64k: ["General chat 64K", "一般對話 64K"] };
            const sp = x => (x >= 20 ? "#6fdc9a" : x >= 12 ? "#e8c46a" : "#ef8f78"), tt = x => (x <= 5 ? "#6fdc9a" : "#e8c46a"), cv = (x, f) => (x == null ? "—" : `<b style="color:${f(x)}">${esc(x)}</b>`);
            const kinds = Object.keys(R).filter(k => R[k] && typeof R[k] === "object");
            d.querySelector(".ts-out").innerHTML = tab([["Kind", "類別"], ["Requests (ok)", "請求數（成功）"], ["Per-user tok/s p50 / slowest", "每人 tok/s 中位數／最慢"], ["First token p50 / p95 (s)", "首字 p50／p95（秒）"], ["Input / output tokens p50 · cut at 512", "輸入／輸出 token 中位數・寫到 512"], ["Peak GPU memory per card", "每卡顯存高峰"]],
              kinds.map(k => { const r = R[k]; return [bi(K[k] || [k, k]), n0(r.requests) + " (" + n0(r.ok) + ")", cv(r.tok_s_p50, sp) + " / " + cv(r.tok_s_min, sp), cv(r.ttft_p50_s, tt) + " / " + cv(r.ttft_p95_s, tt), n0(r.input_tokens_p50) + " / " + n0(r.output_tokens_p50) + " · " + n0(r.cut_at_512_pct) + "%", n0(r.peak_vram_gb) + " GB"]; })) +
              `<p><small>${bi(["Examples: 3 per kind, the ones whose input length is closest to the median. Answers are the model's own output.", "範例：每類 3 題，挑輸入長度最接近中位數的；回答為模型原文。"])}</small></p>` +
              Object.keys(EX).map(k => (EX[k] || []).map(x => `<details><summary>${bi(K[k] || [k, k])}：${esc(x.question || "")}</summary><p><small>${esc([x.input_tokens + " in", x.output_tokens + " out", x.cut_at_512 ? "cut at 512" : "ended", "TTFT " + x.ttft_s + " s", x.tok_s + " tok/s", "cache_n " + x.cache_n].join(" · "))}</small></p>${x.document_head ? `<p><small>${esc(x.document_head.slice(0, 160))}…</small></p>` : ""}<pre class="ts-pre">${esc(x.answer || "")}</pre></details>`).join("")).join("");
            const fr = (k, en, zh, u) => { const f = F2[k]; if (!f) return null; const col = f.red ? "#ef8f78" : "#6fdc9a", pv = f.predicted_gb != null ? f.predicted_gb : f.predicted_tok_s, mv = f.measured_peak_gb != null ? f.measured_peak_gb : (f.measured_p50 != null ? f.measured_p50 + " / " + f.measured_min : null);
              return [bi([en, zh]) + (f.formula ? `<br><small>${esc(f.formula)}</small>` : ""), n0(pv) + u, n0(mv) + u, `<b style="color:${col}">${f.diff_pct > 0 ? "+" : ""}${n0(f.diff_pct)}%</b>` + (f.why ? `<br><small>${esc(f.why)}</small>` : "")]; };
            const rows = [fr("vram", "GPU memory per card", "每卡顯存", " GB"), fr("speed", "Speed (per-user tok/s)", "速度（每人 tok/s）", "")].filter(Boolean);
            if (rows.length) { const fb = d.querySelector(".ts-fm"); if (fb) fb.innerHTML = tab([["Item", "項目"], ["Prediction (saved before run)", "預測（開跑前存檔）"], ["Measured", "實測"], ["Gap", "差多少"]], rows); }
          }).catch(() => {});
        })());
        return;
      }
      if (mode === "brief") { b.innerHTML = status + mainHTML() + `<details class="ts-more"><summary>${bi(["Round-by-round details, short vs long answers, formula check", "各輪明細、短回答與長回答對照、公式驗證"])}</summary>` + resHTML() + `</details>` + replayHTML() + navq; return; }
      b.innerHTML = nav + `<p>${bi(D.status || ["", ""])}</p>` + mainHTML() + `<details class="ts-more"><summary>${bi(["Round-by-round details, short vs long answers, formula check", "各輪明細、短回答與長回答對照、公式驗證"])}</summary>` + resHTML() + `</details>` + replayHTML() + `<p>${bi(D.lead)}</p>` +
        tab([["Scenario", "情境"], ["Users and GPUs", "人數與卡"], ["30% general chat", "30% 一般對話"], ["70% long text", "70% 長文本"]],
          D.rows.map(r => [`<b>${bi(r.name)}</b>`, bi(r.users), bi(r.chat), bi(r.long)])) +
        `<p class="ts-warn">${bi(["⚠ " + D.stress[0], "⚠ " + D.stress[1]])}</p>` +
        (D.models ? h(["Cells: one model at a time", "格子：一次一個模型"]) +
          tab([["#", "#"], ["Model", "模型"], ["How", "怎麼測"], ["Typical", "一般"], ["Extreme", "極端"]], D.models.map(m => [two(m.n), `<b>${two(m.name)}</b>`, bi(m.how), cell(m, D.rows[0]), cell(m, D.rows[1])])) +
          (D.matrix_note ? `<p>${bi(D.matrix_note)}</p>` : "") : "") +
        h(["What each workload looks like", "實際使用情境"]) + `<ul>${D.workload.map(t => `<li>${bi(t)}</li>`).join("")}</ul>` +
        (F ? h(["Formula check", "驗證公式"]) + fmHTML() : "") +
        (D.common ? `<details><summary>${bi(["Common conditions and what is measured", "共同條件與要量的數字"])}</summary><ul>${D.common.concat(D.measures || []).map(t => `<li>${bi(t)}${t[2] ? `<ul class="ts-src">${t[2].map(x => `<li><a href="${esc(x[0])}" target="_blank" rel="noopener">${bi([x[1], x[2]])}</a></li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></details>` : "") +
        (D.est ? `<details><summary>${bi(["Notes · estimate", "備註・估算"])}</summary><p>${bi(D.est)}</p></details>` : "") +
        h(["Scripts and input documents", "腳本與輸入文件"]) +
        (D.zip ? `<a class="ts-zip" href="${esc(D.zip.href)}" download>${bi(D.zip.label)} ↓</a>` : "") +
        tab([["Item", "項目"], ["Content", "內容"], ["Download", "下載"]], D.files.map(f => [bi(f.item), bi(f.what), files(f)])) +
        /* David 12/30 「這邊是題目還是測試的reference」: this run's questions come from synthetic SOPs; the public datasets were the earlier input version, so they are folded and labelled */
        h(["Question source", "題目來源"]) + `<p>${bi(["This run: synthetic SOPs written by Claude (manufacturing-engineer scenario), not real company documents. The public datasets below were the earlier input version and are not used in this run.", "本次測試：Claude 撰寫的合成 SOP（製造業工程師情境），非真實公司文件。下方公開資料集是先前版本的輸入，本次測試沒有使用。"])}</p>` +
        `<details><summary>${bi(["Earlier input version: public datasets (not used in this run)", "先前版本輸入：公開資料集（本次未使用）"])}</summary>` +
        tab([["Dataset", "資料集"], ["Used for", "用途"], ["License", "授權"]], D.datasets.map(d => [esc(d.name) + (d.nofile && D.nofile ? `<br><small>${bi(D.nofile)}</small>` : ""), bi(d.use), d.license ? esc(d.license) : (D.nolic ? bi(D.nolic) : prep)])) +
        (D.ds_note ? `<p>${bi(D.ds_note)}</p>` : "") + `</details>`;
    });
  });
})();
