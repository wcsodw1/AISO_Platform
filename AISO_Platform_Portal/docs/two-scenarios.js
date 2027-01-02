/* Two scenarios (R&D 12/30): one source, data/two-scenarios.json, and one download bundle (benchmark/two-scenarios/),
   drawn into every [data-two-scenarios] box: the Research page, Benchmark Result (PRO6000-HPE-2) and the HPE-2 retest report.
   data-here names the page, so its buttons lead to the other two. */
/* Shared 8-GPU tube chart (R&D 12/30; David 「那邊要有呈現八卡的圖」「選擇後卡（如一個中空管）就會塞入模型容量 權重 跟 KV」「你的卡怎麼分佈的」).
   One component and one data file (data/two-scenarios.json → tubes) for the scenario pages and Customize 2.2 / 2.3.
   <div data-ts-tubes="single"> = one machine, 8 tubes; <div data-ts-tubes="fleet"> = the machines the 100-user peak needs, 8 tubes each. */
window.TSTubes = (() => {
  let D = null, wait = [];
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const bi = p => `<span>${esc(p[0])}<small class="zhs">${esc(p[1])}</small></span>`;
  const en = () => document.documentElement.getAttribute("data-lang") === "en";
  const gC = x => (x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"), tC = x => (x <= 5 ? "#6fdc9a" : "#e8c46a");
  const COL = { w: "#93add0", k: "#d8b680", o: "#b3a6dd", x: "#d98a7c" } /* David 12/30 「不要那麼暗」「低飽和但有點色澤」 */;
  const css = `.tst-hl{outline:3px solid #e8d98a;outline-offset:-3px;background:rgba(232,217,138,.14)!important}.tst{margin:8px 0}.tst-sel{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.tst-sel button{font:inherit;font-size:16px;padding:6px 12px;border:1px solid rgba(255,255,255,.3);border-radius:0;background:transparent;color:#f3ead8;cursor:pointer}.tst-sel button.on{border-color:#e8d98a;background:rgba(232,217,138,.16);color:#e8d98a;font-weight:700}.tst-route{border:1px solid #9fd8ff;padding:6px 10px;margin:10px 0 8px;text-align:center;font-size:17px;color:#9fd8ff}.tst-leg{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;font-size:16px;line-height:20px;margin:4px 0}.tst-leg>span{display:inline-flex;align-items:center;line-height:20px}.tst-leg>span *{line-height:20px;vertical-align:middle}.tst-leg i{display:inline-block;flex:none;width:16px;height:16px;margin-right:6px}.tst-mach{border:1px solid rgba(255,255,255,.22);padding:6px;margin:6px 0}.tst-mt{font-size:16px;color:#c9bfa9;margin:0 0 4px}.tst-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}.tst-tb{border:1px solid rgba(255,255,255,.16);padding:4px;text-align:center;min-width:0}.tst-tb .tl{font-size:16px;color:#c9bfa9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tst-tb .tt{font-size:16px;font-weight:700;margin:2px 0;line-height:1.2}.tst-tb .tf{font-size:16px;color:#c9bfa9}.tst-tube{position:relative;height:210px;border:2px solid rgba(201,191,169,.5);margin:4px auto;width:56%;max-width:60px;background:#10141c}.tst-tube .sg{position:absolute;left:0;right:0;bottom:0;height:0;transition:height .6s ease,bottom .6s ease}.tst-tube.pd .sg{opacity:.9;background-image:repeating-linear-gradient(45deg,rgba(16,20,28,.22) 0 2px,transparent 2px 7px)}.tst-tb .tt,.tst-res{color:#f3ead8}.tst-tube .fr{position:absolute;left:0;right:0;font-size:16px;color:#c9bfa9;text-align:center;line-height:1.1;transition:bottom .6s ease}.tst-res{font-size:20px;font-weight:700;margin:10px 0 6px}.tst-subt th,.tst-subt td{border:1px solid rgba(201,191,169,.25);padding:4px 8px;text-align:left;font-weight:400;color:#f3ead8}.tst-subt thead th{color:#c9bfa9}@media(max-width:640px){.tst-row{grid-template-columns:repeat(4,minmax(0,1fr))}.tst-tube{height:150px}}`;
  const st = { i: 1, j: 0 }, hosts = [], budgets = [];
  const sync = (i, j) => { st.i = i; st.j = j; hosts.forEach(draw); };
  const segsOf = (c, users) => {
    if (c.none) return null;
    const k = users / 13;
    if (c.kvoh != null) return { w: c.w, k: c.kvoh, o: 0, kvoh: true, scaled: false };
    return { w: c.w, k: c.kv * k, o: c.oh, scaled: k !== 1 };
  };
  function shell(h) {
    const T = D.tubes, cols = (D.main && D.main.cols) || [["Typical", "一般"], ["Extreme", "極端"]];
    h.innerHTML = `<div class="tst"><div class="tst-sel" data-k="i">${T.rows.map((r, i) => `<button type="button" data-v="${i}">${esc(r.name)}</button>`).join("")}</div>` +
      `<div class="tst-sel" data-k="j">${cols.map((c, j) => `<button type="button" data-v="${j}">${bi(c)}</button>`).join("")}</div>` +
      `<p style="font-size:16px;color:#c9bfa9;margin:2px 0 6px">${bi(["Slot = one copy of the model on a GPU; NP = users at once per Slot.", "Slot＝同一張卡上的一份模型；NP＝每個 Slot 的同時人數。"])}</p><div class="tst-route"></div><div class="tst-leg"><span><i style="background:${COL.w}"></i>${bi(["Weights", "權重"])}</span><span><i style="background:${COL.k}"></i>${bi(["KV cache", "KV cache"])}</span><span><i style="background:${COL.o}"></i>${bi(["Runtime", "執行開銷"])}</span><span class="tst-lv" style="color:#c9bfa9"></span></div><div class="tst-ms"></div><p class="tst-res"></p></div>`;
    h.querySelectorAll(".tst-sel button").forEach(b => (b.onclick = () => { const k = b.parentElement.dataset.k; sync(k === "i" ? +b.dataset.v : st.i, k === "j" ? +b.dataset.v : st.j); }));
  }
  function draw(h) {
    const E = en(), T_ = (a, z) => (E ? a : z), fleet = h.dataset.tsTubes === "fleet", r = D.tubes.rows[st.i], c = st.j ? r.ext : r.typ, pred = !!st.j, hat = false;
    h.querySelectorAll(".tst-sel").forEach(sl => sl.querySelectorAll("button").forEach(x => x.classList.toggle("on", +x.dataset.v === st[sl.dataset.k])));
    const N = fleet && !pred ? c.mach : 1, tubes = 8 * N, per = 100 / tubes;
    h.querySelector(".tst-route").textContent = fleet ? (pred ? T_("Peak 100 users → machines to be measured (extreme not run yet)", "尖峰 100 人 → 台數待測（極端情境尚未執行）") : T_("LiteLLM routing: peak 100 users → spread evenly over " + N + " machine" + (N > 1 ? "s" : "") + ", " + tubes + " GPUs", "LiteLLM 路由：尖峰 100 人 → 平均分到 " + N + " 台、" + tubes + " 張卡")) : T_("LiteLLM routing: 100 users → spread evenly over 8 GPUs", "LiteLLM 路由：100 人 → 平均分到 8 張卡");
    const users = g => (fleet && !pred ? (N === 1 ? (g % 8 < 4 ? 13 : 12) : per) : g < 4 ? 13 : 12);
    const s0 = segsOf(c, fleet && !pred ? (N === 1 ? 12.5 : per) : 12.5);
    const lv = h.querySelector(".tst-lv");
    lv.textContent = c.none ? T_("No prediction (no fit)", "無預測（沒有擬合）") : (s0.kvoh ? T_("Weights ", "權重 ") + s0.w.toFixed(1) + T_(" · KV + runtime ", "・KV＋開銷 ") + s0.k.toFixed(1) + T_(" (not split)", "（尚未拆項）") : T_("Weights ", "權重 ") + s0.w.toFixed(1) + " · KV " + s0.k.toFixed(1) + T_(" · runtime ", "・開銷 ") + s0.o.toFixed(1)) + " GB" + (pred ? T_(" · extreme: 66,048 per user, only the length per user differs from typical (2.1 formula)", "・極端：每人 66,048，與一般只差每人長度（2.1 公式）") : "") + (s0.scaled ? T_(" · KV scaled to users per GPU by the 2.1 formula", "・KV 依每卡人數以 2.1 公式換算") : "");
    const ms = h.querySelector(".tst-ms");
    ms.innerHTML = Array.from({ length: N }, (_, m) => `<div class="tst-mach">${N > 1 || fleet ? `<p class="tst-mt">${esc(T_("Machine " + (m + 1) + " · RTX PRO 6000 × 8", "第 " + (m + 1) + " 台・RTX PRO 6000 × 8"))}</p>` : ""}<div class="tst-row">${Array.from({ length: 8 }, (_, g) => `<div class="tst-tb"><div class="tl">GPU ${g}・${esc(r.name)}</div><div class="tt"></div><div class="tst-tube${hat ? " pd" : ""}"><div class="sg" style="background:${COL.w}"></div><div class="sg" style="background:${COL.k}"></div><div class="sg" style="background:${COL.o}"></div><div class="fr"></div></div><div class="tf"></div></div>`).join("")}</div></div>`).join("");
    const H = ms.querySelector(".tst-tube") ? ms.querySelector(".tst-tube").clientHeight || 210 : 210;
    ms.querySelectorAll(".tst-tb").forEach((tb, g) => {
      const u = users(g), s = segsOf(c, u), tu = tb.querySelector(".tst-tube"), sg = tu.querySelectorAll(".sg"), fr = tu.querySelector(".fr");
      tb.style.background = !pred && c.v != null ? (c.v >= 20 ? "rgba(111,220,154,.12)" : c.v >= 10 ? "rgba(232,196,106,.12)" : "rgba(239,143,120,.12)") : "transparent";
      tb.querySelector(".tf").textContent = pred ? T_("to be measured", "待測") : (Number.isInteger(u) ? u : "≈" + u.toFixed(1)) + T_(" users", " 人");
      if (!s) { tb.querySelector(".tt").textContent = T_("No prediction", "無預測"); return; }
      const tot = s.w + s.k + s.o, v = [s.w, s.k, s.o], px = x => (x > 0 ? Math.max(6, (x / 96) * H) : 0);
      tb.querySelector(".tt").textContent = (s.scaled ? tot : c.tot).toFixed(1) + " / 96 GB";
      requestAnimationFrame(() => { let acc = 0; sg.forEach((x, k) => { x.style.bottom = acc + "px"; x.style.height = px(v[k]) + "px"; x.title = [T_("Weights", "權重"), s.kvoh ? T_("KV + runtime", "KV＋開銷") : "KV cache", T_("Runtime", "執行開銷")][k] + " " + v[k].toFixed(1) + " GB"; acc += px(v[k]); });
        fr.style.bottom = Math.min(acc, H - 36) + "px"; fr.textContent = T_("free ", "剩 ") + (96 - tot).toFixed(1); });
    });
    const res = h.querySelector(".tst-res");
    if (pred) res.innerHTML = `<span style="color:#9a9a9a">${esc(r.name + T_(" · extreme: speed and machines to be measured (tonight)", "・極端：速度與台數待測（今晚）"))}</span>`;
    else res.innerHTML = esc(r.name + T_(" · typical: ", "・一般：")) + (fleet ? esc(T_(N + " machine" + (N > 1 ? "s" : "") + " × 8 GPUs, ", N + " 台 8 卡，")) : "") + esc(T_("per user ", "每人 ")) + `<b style="color:${gC(c.v)}">${c.v.toFixed(1)} tok/s</b>` + esc(T_(" (≈" + c.cps + " characters/s, measured at 100 users on one machine)", "（約 " + c.cps + " 字／秒，一台 100 人實測）")) + "・" + esc(T_("first token p95 ", "首字 p95 ")) + `<b style="color:${tC(c.ttft)}">${c.ttftS || c.ttft} ${esc(T_("s", "秒"))}</b>`;
  }
  /* R&D 12/30 (David 「請讓這件事情可視化」, memory budget per model): top row = one tube per model (one model per GPU, 13 users);
     bottom = one tube with 3 models stacked at 5 users each; KV for other user counts is scaled by the suggested formula (KV ∝ users) */
  const bst = { j: 0 };
  function bShell(h) {
    const cols = (D.main && D.main.cols) || [["Typical", "一般"], ["Extreme", "極端"]];
    h.innerHTML = `<div class="tst"><p class="tst-bh" style="font-size:19px;font-weight:700;margin:4px 0 8px"></p><div class="tst-sel" data-k="j">${cols.map((c, j) => `<button type="button" data-v="${j}">${bi(c)}</button>`).join("")}</div>` +
      `<div class="tst-leg"><span><i style="background:${COL.w}"></i>${bi(["Weights", "權重"])}</span><span><i style="background:${COL.k}"></i>${bi(["KV cache", "KV cache"])}</span><span><i style="background:${COL.o}"></i>${bi(["Runtime", "執行開銷"])}</span></div>` +
      `<p class="tst-mt" style="margin-top:8px"></p><div class="tst-b1" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px"></div><p class="tst-mt tst-b2t" style="margin-top:14px"></p><div class="tst-b2" style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap"></div></div>`;
    h.querySelectorAll(".tst-sel button").forEach(b => (b.onclick = () => { bst.j = +b.dataset.v; bDraw(h); }));
  }
  function bDraw(h) {
    const E = en(), T_ = (a, z) => (E ? a : z), pred = !!bst.j, H = 230, px = v => (v > 0 ? Math.max(6, (v / 96) * H) : 0);
    h.querySelectorAll(".tst-sel button").forEach(x => x.classList.toggle("on", +x.dataset.v === bst.j));
    const R = D.tubes.rows, C = r => (pred ? r.ext : r.typ);
    h.querySelector(".tst-bh").textContent = T_("Typical: one model per GPU uses about 1/4; three models on one GPU still leave about 1/3. Extreme: one Qwen3.8 alone needs 56 GB (13 users).", "一般情境：一張卡放 1 個模型只用約 1／4，放 3 個模型也還剩約 1／3；極端情境：Qwen3.8 一個（13 人）就要 56 GB。");
    h.querySelectorAll(".tst-mt")[0].textContent = T_("One model per GPU, 13 users" + (pred ? " (prediction, hatched)" : " (measured)"), "一張卡一個模型、每卡 13 人" + (pred ? "（預測，斜線）" : "（實測）"));
    const seg = (v, col, b, lab) => `<div class="sg" style="background:${col};bottom:${b}px;height:${px(v)}px" title="${esc(lab)}"></div>`;
    h.querySelector(".tst-b1").innerHTML = R.map(r => { const c = C(r); if (c.none) return `<div class="tst-tb"><div class="tl">${esc(r.name)}</div><div class="tt">${esc(T_("No prediction", "無預測"))}</div><div class="tst-tube" style="height:${H}px"></div></div>`;
      const v = c.kvoh != null ? [c.w, c.kvoh, 0] : [c.w, c.kv, c.oh], tot = v[0] + v[1] + v[2]; let b = 0;
      const inner = v.map((x, k) => { const t = seg(x, [COL.w, COL.k, COL.o][k], b, x.toFixed(1) + " GB"); b += px(x); return t; }).join("");
      const per = c.kvoh != null ? (c.kvoh / 13) : (c.kv / 13), perT = (c.kvoh != null ? "≈" : "") + per.toFixed(2);
      return `<div class="tst-tb"><div class="tl">${esc(r.name)}</div><div class="tt">${tot.toFixed(1)} / 96 GB</div><div class="tst-tube${pred ? " pd" : ""}" style="height:${H}px">${inner}</div>` +
        `<div class="tf" style="text-align:left;line-height:1.45"><span style="color:${COL.w}">■</span> ${v[0].toFixed(1)}<br><span style="color:${COL.k}">■</span> ${v[1].toFixed(1)}${c.kvoh != null ? esc(T_(" (KV+runtime)", "（KV＋開銷）")) : ""}${v[2] ? `<br><span style="color:${COL.o}">■</span> ${v[2].toFixed(1)}` : ""}<br>${esc(T_("+1 user: +" + perT + " GB", "每多 1 人＋" + perT + " GB"))}${c.kvoh != null ? esc(T_(" (incl. runtime)", "（含開銷）")) : ""}</div></div>`; }).join("");
    /* stack: Gemma, Qwen3.6, Qwen3.8 at 5 users each */
    const S = R.slice(0, 3).map(r => { const c = C(r); return { n: r.name, v: [c.w, c.kv * 5 / 13, c.oh] }; }), tot = S.reduce((a, x) => a + x.v[0] + x.v[1] + x.v[2], 0);
    const scale = v => (v / 96) * H; let b = 0, inner = "", labs = "";
    S.forEach((x, i) => { const st = b; x.v.forEach((y, k) => { const hgt = Math.max(k === 1 ? 4 : 0, scale(y)); const top = b + hgt; const over = top > H;
        inner += `<div class="sg" style="background:${over ? "#ef8f78" : [COL.w, COL.k, COL.o][k]};opacity:${k === 0 ? 1 : .9};bottom:${b}px;height:${hgt}px"></div>`; b += hgt; });
      inner += `<div style="position:absolute;left:0;right:0;bottom:${b}px;border-top:2px solid #14161c"></div>`;
      const sub = x.v[0] + x.v[1] + x.v[2]; labs += `<div style="position:absolute;left:100%;margin-left:8px;bottom:${st + (b - st) / 2 - 10}px;white-space:nowrap;font-size:16px;color:#f3ead8">${esc(x.n)} ${sub.toFixed(1)}</div>`; });
    const overflow = tot > 96;
    h.querySelector(".tst-b2t").textContent = T_("Three models on one GPU, 5 users each (Gemma + Qwen3.6 + Qwen3.8)" + (pred ? " — prediction, KV scaled to 5 users" : ""), "一張卡放 3 個模型、各 5 人（Gemma＋Qwen3.6＋Qwen3.8）" + (pred ? "：預測，KV 依 5 人換算" : ""));
    h.querySelector(".tst-b2").innerHTML = `<div style="text-align:center"><div class="tt" style="font-size:18px;font-weight:700;color:${overflow ? "#ef8f78" : "#f3ead8"}">${tot.toFixed(1)} / 96 GB${overflow ? esc(T_(" — does not fit", "：放不下")) : ""}</div><div class="tst-tube${pred ? " pd" : ""}" style="height:${H}px;width:70px;max-width:70px;margin:4px 170px 4px 0;overflow:visible">${inner}${labs}</div></div>` +
      `<p style="font-size:17px;max-width:420px">${esc(pred ? T_("Prediction from the 12/28 fit; the extreme run (13 users per GPU, one model) is tonight; three models on one GPU is not tested in the extreme scenario.", "12/28 擬合的預測；極端情境實測（每卡 13 人、一個模型）在今晚；3 個模型同卡的極端情境未測。") : T_("12/28 measured 61.5 GB for this setup: within about 1 GB of the calculation. Free: " + (96 - tot).toFixed(1) + " GB.", "12/28 實測 61.5 GB，和計算只差約 1 GB；剩 " + (96 - tot).toFixed(1) + " GB。"))}</p>`;
  }
  /* R&D 12/30 (David 「卡片的圖然後能選擇的 model」「然後用公式推估」「要能選卡數」「選 model 數」): Customize 2.2 step 3 configurator —
     model (or 3 models on one GPU) → scenario → copies per GPU → users per copy → GPUs. Only 1 copy × 13 users (typical) is measured;
     every other mix is the formula estimate: per copy = weights + KV(13 measured) + (P − 13) × per-user increment + runtime. Over 96 GB is drawn brick red. */
  const cst = { i: 1, j: 0, k: 3, p: 1, n: 8 }, configs = [];
  const CO = [1, 2, 3, 4, 5], CP = [1, 3, 4, 5, 13], CN = [1, 2, 4, 8, 16, 24];
  /* David 12/31 「default 自動為可行的每個最佳配置」: 3 slots and the most users per slot that still measure ≥ 20 tok/s per user (else ≥ 10, else NP 1) */
  const best = () => { if (cst.i === 9 || !D) return {}; const r = D.tubes.rows[cst.i], m = cst.j ? r.ext.meas3x || {} : r.meas3 || {}, v = P => { const x = m[P]; return x == null ? 0 : typeof x === "number" ? x : x.v || 0; };
    const pick = t => [5, 4, 3, 1].find(P => v(P) >= t); return { k: 3, p: pick(20) || pick(10) || 1 }; };
  const perCopy = (r, j, P) => { const c = j ? r.ext : r.typ; if (!c || c.w == null) return null;
    return [c.w, c.kpt != null ? (c.kpt * 1e3 * P * c.slot) / 1e9 : c.kv * P / 13, (c.oh * P) / 13, false]; }; /* runtime is per user (12/30 one-GPU 3-slot load check): e7a1af1a runtime ÷ 13 */
  function cShell(h) {
    const T = D.tubes, cols = (D.main && D.main.cols) || [["Typical", "一般"], ["Extreme", "極端"]], row = (k, lab, items, hint) => `<div class="tst-sel" data-k="${k}"><span style="font-size:16px;color:#c9bfa9;align-self:center;min-width:110px">${bi(lab)}</span>${items}${hint ? `<span style="font-size:16px;color:#c9bfa9;align-self:center;margin-left:6px">${bi(hint)}</span>` : ""}</div>`;
    /* David 12/31 「圖可以移動到上面」「這裡跟下面數字才會一致」「連動視覺可以看到」: GPU chart first, then the pickers right above the measured table */
    const top = `<div class="tst-route"></div><div class="tst-leg"><span><i style="background:${COL.w}"></i>${bi(["Weights", "權重"])}</span><span><i style="background:${COL.k}"></i>${bi(["KV cache", "KV cache"])}</span><span><i style="background:${COL.o}"></i>${bi(["Runtime", "執行開銷"])}</span><span><i style="background:${COL.x}"></i>${bi(["Over 96 GB (full card)", "超出 96 GB（整張卡）"])}</span><span class="tst-lv" style="color:#c9bfa9"></span></div><div class="tst-ms"></div><div class="tst-spd"></div>`;
    h.innerHTML = `<div class="tst">` + top + row("i", ["Model", "模型"], T.rows.map((r, i) => `<button type="button" data-v="${i}">${esc(r.name)}</button>`).join("") + `<button type="button" data-v="9">${bi(["3 models on one GPU", "3 模型同卡"])}</button>`) +
      row("j", ["Scenario", "情境"], cols.map((c, j) => `<button type="button" data-v="${j}">${bi(c)}</button>`).join("")) +
      row("k", ["Slots per GPU", "每卡 Slot 數"], CO.map(v => `<button type="button" data-v="${v}">${v}</button>`).join(""), ["Slot = one copy of the model on a GPU", "Slot＝同一張卡上的一份模型"]) +
      row("p", ["NP per Slot", "每個 Slot 同時人數"], CP.map(v => `<button type="button" data-v="${v}">${v}</button>`).join(""), ["NP = users at once per Slot", "NP＝每個 Slot 的同時人數"]) +
      row("n", ["GPUs", "卡數"], CN.map(v => `<button type="button" data-v="${v}">${v}${v > 8 ? bi([" (" + v / 8 + " machines)", "（" + v / 8 + " 台）"]) : ""}</button>`).join("")) +
      /* David 12/31 「這句是結論 應該在配置參數下方」: the result line sits right under the pickers, the slot animation under it */
      /* David 12/31 「這描述放到slot旁邊」「請球那個放到這下面」: hints sit beside the buttons; order = pickers → conclusion → Q measured (moved in by customize.js) → Q slots */
      `<div class="tst-res"></div><div class="tst-meas"></div><div class="tst-anim"></div></div>`;
    h.querySelector(".tst-res").addEventListener("click", e => { const t = e.target.closest(".tst-np"); if (!t) return; Object.assign(cst, { k: 3, p: +t.dataset.p }); configs.forEach(cDrawA); });
    h.querySelectorAll(".tst-sel button").forEach(b => (b.onclick = () => { const k = b.parentElement.dataset.k; cst[k] = +b.dataset.v; if (k === "i" || k === "j") Object.assign(cst, best()); configs.forEach(cDrawA); }));
  }
  /* David 12/31 「下面的數據應該要被在上面選擇的時候亮起」: the measured speed cell matching the current pick lights up */
  const hl = () => { document.querySelectorAll("[data-cfg]").forEach(td => { if (td.closest(".cz-23t")) return; let c; try { c = JSON.parse(td.getAttribute("data-cfg")); } catch (e) { return; }
    const on = !!c && cst.i !== 9 && c.i === cst.i && (c.j || 0) === cst.j && (c.k || 3) === cst.k && c.p === cst.p; td.classList.toggle("tst-hl", on); });
    /* David 12/31 「然後只秀出被選擇的model」: the measured table shows only the picked model's row (all rows for 3 models on one GPU) */
    document.querySelectorAll("[data-spdp] tbody tr").forEach(tr => { const td = tr.querySelector("td[data-cfg]"); if (!td) return; let c; try { c = JSON.parse(td.getAttribute("data-cfg")); } catch (e) { return; } const hide = cst.i !== 9 && c.i !== cst.i; if (tr.hidden !== hide) tr.hidden = hide; });
    /* David 12/31 「既然現在已經用了 按照模型切分」「那一般跟極端可以上下一次呈現」: both scenario tables shown, typical on top; one model → model name in the heading, no model column */
    const p0 = document.querySelector('[data-spdp="0"]'), p1 = document.querySelector('[data-spdp="1"]');
    if (p0 && p1 && p1.compareDocumentPosition(p0) & Node.DOCUMENT_POSITION_FOLLOWING) p1.parentNode.insertBefore(p0, p1);
    const one = cst.i !== 9, mname = one && D && D.tubes.rows[cst.i] ? " · " + D.tubes.rows[cst.i].name : "";
    document.querySelectorAll("[data-spdp]").forEach(d => { if (d.hidden) d.hidden = false; d.querySelectorAll("thead th:first-child, tbody th").forEach(x => { const v = one ? "none" : ""; if (x.style.display !== v) x.style.display = v; }); const m = d.querySelector(".cz-spdm"); if (m && m.textContent !== mname) m.textContent = mname; });
    const sel = D && D.tubes.rows[cst.i] ? D.tubes.rows[cst.i].name : (en() ? "3 models on one GPU" : "3 個模型同卡"); document.querySelectorAll(".cz-spdsel").forEach(x => { if (x.textContent !== sel) x.textContent = sel; });
    document.querySelectorAll("[data-spd]").forEach(x => { const on = x.getAttribute("data-spd") === String(cst.j), bc = on ? "#e8d98a" : "rgba(201,191,169,.4)"; if (x.dataset.spdOn !== String(on)) { x.dataset.spdOn = String(on); x.style.borderColor = bc; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; } }); };
  /* 研發部 12/31 spec_slot_assignment_animation (David 「情境 極端跟一般都用動態圖呈現加上文字敘述」「讓人一目瞭然」「base on 上面參數的不同 呈現的也會調整」「剛剛的測試邏輯要有地方能點開看到」):
     how requests go to slots, redrawn for the picked scenario / slots / NP / GPUs. Rule (checked by R&D against the 12/30 raw logs):
     positions = GPU 1 slot 1..S, GPU 2 slot 1..S, ...; long = floor(0.7 N + 0.5) first, then chat; each goes to the open position with
     (fewest users, fewest of the same type, lowest number). */
  const AC = { L: "#86a3c8", C: "#d9b56a" };
  /* 研發部 12/31 correction: pick the GPU first (fewest users, fewest of the same type, lowest number), then the slot on it by the same rule */
  const assign = (G, S, NP, mix) => { const N = G * S * NP, nl = Math.floor(0.7 * N + 0.5), ord = Array.from({ length: N }, (_, q) => (q < nl ? "L" : "C"));
    if (mix) for (let q = N - 1; q > 0; q--) { const r = Math.floor(Math.random() * (q + 1)); [ord[q], ord[r]] = [ord[r], ord[q]]; }
    const pos = Array.from({ length: G * S }, () => ({ L: 0, C: 0, seats: [] })), steps = [];
    const gn = g => { let L = 0, C = 0; for (let k = 0; k < S; k++) { L += pos[g * S + k].L; C += pos[g * S + k].C; } return { n: L + C, L, C }; };
    const pick = (ids, nOf, tOf) => { const mn = Math.min(...ids.map(nOf)), c1 = ids.filter(x => nOf(x) === mn), mt = Math.min(...c1.map(tOf)), c2 = c1.filter(x => tOf(x) === mt);
      return { x: c2[0], why: ids.length === 1 ? "only" : c1.length === 1 ? "fewest" : c2.length === 1 ? "type" : "index", n: mn, tie: c1.length }; };
    const tc = { L: 0, C: 0 };
    for (let q = 0; q < N; q++) { const t = ord[q];
      const gs = Array.from({ length: G }, (_, g) => g).filter(g => gn(g).n < S * NP), gp = pick(gs, g => gn(g).n, g => gn(g)[t]);
      const ks = Array.from({ length: S }, (_, k) => gp.x * S + k).filter(x => pos[x].L + pos[x].C < NP), sp = pick(ks, x => pos[x].L + pos[x].C, x => pos[x][t]);
      tc[t]++; steps.push({ t, i: tc[t], x: sp.x, why: sp.why, n: sp.n, tie: sp.tie, g: gp }); pos[sp.x][t]++; pos[sp.x].seats.push(t); }
    return { N, nl, pos, steps }; };
  const aState = new WeakMap();
  if (!document.getElementById("tstgen-kf")) { const st = document.createElement("style"); st.id = "tstgen-kf"; st.textContent = "@keyframes tstgen{0%,100%{opacity:1}50%{opacity:.55}}"; document.head.appendChild(st); }
  /* David 12/31 「很好也做一個極端的 可視化」: typical and extreme animations, one above the other, same picks */
  /* David 12/31 「太亂了這邊的文字呈現 動畫圖很好不用改 可以分成左右兩個狀態 同樣應用情境」: typical left, extreme right; rules and test logic written once */
  if (!document.getElementById("tst-acss")) { const st2 = document.createElement("style"); st2.id = "tst-acss"; st2.textContent = ".tst-agrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:8px 0}.tst-acol{min-width:0;padding:12px 14px;border:1px solid rgba(243,239,229,.18);background:rgba(5,8,14,.35)}.tst-acol .tst-acap{min-height:78px}.tst-arest{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 6px;margin:4px 0}.tst-q{margin:22px 0 8px}.tst-q>summary{list-style:none;cursor:pointer;display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin:0 0 10px;padding:10px 14px;background:rgba(159,216,255,.09);border-left:4px solid #9fd8ff}.tst-q>summary::-webkit-details-marker{display:none}.tst-q>summary b{font-size:21px;font-weight:800;color:#9fd8ff}.tst-q>summary b small.zhs{font-weight:inherit;color:inherit!important}.tst-q>summary b::before{content:\"▸ \";display:inline-block;transition:transform .2s}.tst-q[open]>summary b::before{transform:rotate(90deg)}.tst-q>summary>span{font-size:16px;color:#c9bfa9}.tst-q[open]>summary>span{display:none}.tst-q[open] .tst-qb{animation:tstq .4s ease-out}@keyframes tstq{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.tst-q[open] .tst-qb{animation:none}.tst-q>summary b::before{transition:none}}@media(max-width:760px){.tst-agrid{grid-template-columns:1fr;gap:10px}.tst-acol{padding:10px 0 0;border:0;border-top:1px solid rgba(243,239,229,.18);background:none}}"; document.head.appendChild(st2); }
  function aDraw(h) {
    const wrap = h.querySelector(".tst-anim"); if (!wrap) return;
    if (!wrap.querySelector(".tst-a1")) { wrap.innerHTML = '<details class="tst-q"><summary><b></b><span></span></summary><div class="tst-qb"><div class="tst-ahead"></div><div class="tst-agrid"><div class="tst-acol tst-a0"></div><div class="tst-acol tst-a1"></div></div><div class="tst-afoot"></div></div></details>';
      /* David 12/31 「Q : 請求...」「滑動開啟」: a question that slides open on hover (mouse) or click; both animations replay when it opens */
      const dq = wrap.querySelector(".tst-q"), sq = dq.querySelector("summary");
      sq.addEventListener("mouseenter", () => { if (!dq.open && matchMedia("(hover:hover)").matches) dq.open = true; });
      dq.addEventListener("toggle", () => { if (dq.open) dq.querySelectorAll(".tst-play").forEach(b => b.click()); }); }
    const E = en(), T_ = (a, z) => (E ? a : z), three = cst.i === 9, S = three ? 3 : cst.k, NP = cst.p, G = cst.n, meas = !three && S === 3 && [1, 3, 4, 5].includes(NP) && G === 1, fk = [three, S, NP, G, E].join();
    if (wrap.dataset.fk !== fk) { wrap.dataset.fk = fk;
      const tag = meas ? [T_("Same rule as the 12/30 measurement; arrival here is random, so each replay may split differently.", "規則同 12/30 實測；這裡隨機進場，每次重播分法可能不同。"), "#6fdc9a"] : [three ? T_("3 models on one GPU: estimated, not measured.", "3 模型同卡：推算，未實測。") : T_("Same rule, estimated, not measured.", "依同一規則推算，未實測。"), "#e8c46a"];
      wrap.querySelector(".tst-q>summary b").textContent = T_("Q: How do requests go to Slots?", "Q：請求怎麼分到 Slot？");
      wrap.querySelector(".tst-q>summary span").textContent = matchMedia("(hover:hover)").matches ? T_("Hover or click to open", "滑過或點擊展開") : T_("Tap to open", "點擊展開");
      wrap.querySelector(".tst-ahead").innerHTML = `<p style="font-size:16px;color:#f3ead8;margin:2px 0 0">${esc(T_("Pick a Slot: fewest users → fewest of the same type → lowest number; full Slots excluded. Several GPUs: pick the GPU first, then the Slot.", "選 Slot：人最少 → 同題型最少 → 編號小；滿了不能選。多張卡時先選卡，再選 Slot。"))} <span style="color:${tag[1]}">${esc(tag[0])}</span></p>`;
      wrap.querySelector(".tst-afoot").innerHTML = `<p style="font-size:16px;color:#c9bfa9;margin:2px 0">${esc(T_("Bar fill = input held ÷ seat size; lengths are 12/30 measured medians.", "格子填滿＝輸入長度 ÷ 每格大小；長度為 12/30 實測中位數。"))}</p>`; }
    aOne(h, wrap.querySelector(".tst-a0"), 0); aOne(h, wrap.querySelector(".tst-a1"), 1);
  }
  function aOne(h, box, j) {
    const E = en(), T_ = (a, z) => (E ? a : z), three = cst.i === 9, S = three ? 3 : cst.k, NP = cst.p, G = cst.n, key = [cst.i, j, S, NP, G, E].join();
    const st = aState.get(box) || {}; if (st.key === key) return; if (st.tm) clearTimeout(st.tm); aState.set(box, { key });
    const head = `<p style="font-size:19px;font-weight:700;margin:0;color:#f3ead8">${esc(j ? T_("Extreme", "極端情境") : T_("Typical", "一般情境"))}</p><p style="font-size:16px;color:#e8d98a;margin:2px 0 6px">${esc(j ? T_("Chat 64K + long text 16K · long text stays in one Slot for 8 rounds", "對話 64K＋長文本 16K・長文本 8 輪留在同一 Slot") : T_("Chat 4K + long text 4K · each question picks a Slot again", "對話 4K＋長文本 4K・每題做完重新選 Slot"))}</p>`;
    const foot = "";
    if (S === 1 && NP === 13 && G === 8) { box.innerHTML = head + `<p style="font-size:16px;color:#f3ead8">${esc(T_("100 users (measured 12/30): long text 70 + chat 30, 12–13 users per GPU, one Slot each.", "100 人（12/30 實測）：長文本 70＋對話 30，每卡 12～13 人，每卡一個 Slot。"))}</p>` + foot; return; }
    const pcs = three ? D.tubes.rows.slice(0, 3).map(r => perCopy(r, j, NP)) : [perCopy(D.tubes.rows[cst.i], j, NP)], pc = pcs.every(Boolean) ? pcs[0] : null, tot = pc ? (three ? pcs.reduce((a, x) => a + x[0] + x[1] + x[2], 0) : S * (pc[0] + pc[1] + pc[2])) : 0;
    if (pc && tot > 96) { box.innerHTML = head + `<p style="font-size:16px;color:#ef8f78">${esc(T_("Does not fit: the 2.1 formula gives " + tot.toFixed(1) + " GB per GPU, over the 96 GB card, so nothing is shown.", "放不下：2.1 公式每卡 " + tot.toFixed(1) + " GB，超過 96 GB 卡，不播動畫。"))}</p>` + foot; return; }
    const A = assign(G, S, NP, true), meas = !three && S === 3 && [1, 3, 4, 5].includes(NP) && G === 1, sname = k => (three ? D.tubes.rows[k].name : "Slot " + (k + 1)), animG = G <= 2 ? G : 1, perG = S * NP;
    const tag = "";
    /* David 12/31 「這個很好 請延伸拉長到框框右側」「request收放速度可以慢些如同真實情境」: seats stretch to the right edge; arrivals, answers and turnover run slower */
    const seat = id => `<i data-s="${id}" style="display:block;flex:1 1 0;min-width:24px;position:relative;overflow:hidden;height:20px;border:1px solid #5a6070;transition:box-shadow .4s"><b style="position:absolute;left:0;top:0;bottom:0;width:0;transition:width .9s linear"></b></i>`;
    /* David 12/31 「input大小看不出來」: fill = tokens this user holds in its seat ÷ seat size (4,608 typical, 66,048 extreme) */
    const CAP = j ? 66048 : 4608, OUT = 512, /* 研發部 12/31 from the 12/30 raw logs (Qwen3.6, 15 per GPU), median input tokens */ XR = [2300, 4700, 6900, 9200, 11200, 12900, 13400, 13800], inTok = (t, r) => (t === "C" ? (j ? 52500 : 2800) : j ? XR[(r - 1) % 8] : 3100), fr = v => Math.min(100, (v / CAP) * 100).toFixed(1) + "%";
    const fill = (e, t, v) => { const b = e.firstChild; e.dataset.t = t; e.dataset.v = v; b.style.background = AC[t]; b.style.width = fr(v); upd(); }, empty = e => { e.firstChild.style.width = "0"; e.dataset.v = 0; upd(); };
    /* David 12/31 「要能看出對空間的佔據比例」: per slot users and KV share, per GPU KV GB used of the space reserved for the seats */
    const kptOf = k => { const r = three ? D.tubes.rows[k] : D.tubes.rows[cst.i], c = r && (j ? r.ext : r.typ); return c && c.kpt != null ? c.kpt * 1e3 / 1e9 : 0; };
    const upd = () => { box.querySelectorAll("[data-row]").forEach(rw => { const x = +rw.dataset.row, ss = [...rw.querySelectorAll("i[data-s]")], on = ss.filter(e => e.dataset.t && +e.dataset.v > 0), L = on.filter(e => e.dataset.t === "L").length, C = on.length - L, v = ss.reduce((a, e) => a + (+e.dataset.v || 0), 0);
        rw.querySelector(".tst-sl").textContent = T_(on.length + "/" + NP + " users · long " + L + " chat " + C + " · KV " + Math.round(v / (NP * CAP) * 100) + "%", on.length + "／" + NP + " 人・長 " + L + " 對 " + C + "・KV " + Math.round(v / (NP * CAP) * 100) + "%"); });
      box.querySelectorAll(".tst-kv").forEach(d => { const g = +d.dataset.g; let used = 0, res = 0; for (let k = 0; k < S; k++) { const kk = kptOf(k); res += NP * CAP * kk; box.querySelectorAll(`[data-row="${g * S + k}"] i[data-s]`).forEach(e => { used += (+e.dataset.v || 0) * kk; }); }
        d.textContent = T_("KV space on this GPU: " + used.toFixed(1) + " of " + res.toFixed(1) + " GB reserved (" + (res ? Math.round(used / res * 100) : 0) + "%)", "這張卡的 KV 空間：已用 " + used.toFixed(1) + "／預留 " + res.toFixed(1) + " GB（" + (res ? Math.round(used / res * 100) : 0) + "%）"); }); };
    const card = g => `<div style="border:1px solid #3a3f4a;border-radius:8px;padding:6px 10px;margin:4px 0;display:block"><div style="font-size:16px;color:#c9bfa9">GPU ${g + 1}</div>` +
      Array.from({ length: S }, (_, k) => `<div data-row="${g * S + k}" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;border-radius:6px;padding:1px 4px;transition:box-shadow .2s,opacity .2s"><span style="font-size:16px;color:#c9bfa9;min-width:52px">${esc(sname(k))}</span><span style="flex:1 1 160px;display:flex;gap:4px;min-width:0">${Array.from({ length: NP }, (_, q) => seat(g * S + k + "-" + q)).join("")}</span><span class="tst-sl" style="font-size:16px;color:#c9bfa9"></span></div>`).join("") + `<div class="tst-kv" data-g="${g}" style="font-size:16px;color:#f3ead8;margin-top:4px"></div></div>`;
    const cnt = (g) => { let L = 0, C = 0; for (let k = 0; k < S; k++) { L += A.pos[g * S + k].L; C += A.pos[g * S + k].C; } return [L, C]; };
    const rest = G > animG ? `<div class="tst-arest">${Array.from({ length: G - animG }, (_, q) => { const g = q + animG, [L, C] = cnt(g); return `<span style="font-size:16px;color:#c9bfa9;border:1px solid #3a3f4a;padding:2px 8px">GPU ${g + 1}　${esc(T_("long " + L + " · chat " + C, "長 " + L + "・對 " + C))}</span>`; }).join("")}</div>` : "";
    const sw = c => `<i style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c};vertical-align:middle"></i>`;
    const legend = `<span style="font-size:16px;color:#c9bfa9">${sw(AC.L)} ${esc(T_("long " + (j ? "2.3K→13.8K" : "3.1K"), "長文本 " + (j ? "2.3K→13.8K" : "3.1K")))}　${sw(AC.C)} ${esc(T_("chat " + (j ? "52.5K" : "2.8K"), "對話 " + (j ? "52.5K" : "2.8K")))}　${esc(T_("seat " + CAP.toLocaleString(), "每格 " + CAP.toLocaleString()))}</span>`;
    box.innerHTML = head + `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:2px 0 4px"><button type="button" class="tst-play" style="font:inherit;font-size:16px;cursor:pointer;background:none;border:1px solid #e8d98a;color:#e8d98a;border-radius:6px;padding:2px 12px">${esc(T_("Replay", "重播"))}</button>${legend}${tag}</div>` +
      `<div class="tst-acards">${Array.from({ length: animG }, (_, g) => card(g)).join("")}</div>${rest}` +
      `<p class="tst-acap" style="font-size:17px;color:#f3ead8;margin:4px 0"></p>`;
    const cap = box.querySelector(".tst-acap"), lim = animG * S, lab = x => (animG > 1 ? "GPU " + (Math.floor(x / S) + 1) + " " : "") + sname(x % S);
    const seq = A.steps.map((s, q) => ({ ...s, q })).filter(s => s.x < lim), cnt0 = {}, ms = Math.max(450, Math.min(1400, 24000 / Math.max(1, seq.length)));
    const say = s => { const ty = s.t === "L" ? T_("long text", "長文本") : T_("chat", "對話"), w = three ? T_("uses " + lab(s.x) + ", so it goes to the Slot of that model (3 models on one GPU: estimated, not measured)", "用 " + lab(s.x) + "，進該模型的 Slot（3 模型同卡：推算，未實測）") : s.why === "only" ? T_("only " + lab(s.x) + " has a free seat", "只剩 " + lab(s.x) + " 有空位") : s.why === "fewest" ? T_(lab(s.x) + " has the fewest users (" + s.n + ")", lab(s.x) + " 人最少（" + s.n + " 人）") : s.why === "type" ? T_(s.tie + " Slots tie at " + s.n + "; " + lab(s.x) + " has the fewest " + ty, s.tie + " 個 Slot 都 " + s.n + " 人；" + lab(s.x) + " 的" + ty + "最少") : T_(s.tie + " Slots tie at " + s.n + " with the same mix; pick the lowest number, " + lab(s.x), s.tie + " 個 Slot 都 " + s.n + " 人、題型也一樣；選編號小的 " + lab(s.x));
      const gw = G > 1 && !three ? T_("GPU " + (s.g.x + 1) + " first (" + ({ only: "only GPU with room", fewest: "fewest users", type: "fewest of this type", index: "tie, lowest number" })[s.g.why] + "); Slot: ", "先選 GPU " + (s.g.x + 1) + "（" + ({ only: "只剩這張有空位", fewest: "這張人最少", type: "這張同題型最少", index: "一樣多，選編號小的" })[s.g.why] + "）；Slot：") : "";
      return T_(ty + " #" + s.i + " → " + lab(s.x) + ": " + gw + w, ty + " 第 " + s.i + " 位 → " + lab(s.x) + "：" + gw + w); };
    const run = () => { const cur = aState.get(box); if (!cur || cur.key !== key) return; if (cur.tm) clearTimeout(cur.tm);
      box.querySelectorAll("i[data-s]").forEach(e => { empty(e); e.style.boxShadow = ""; delete e.dataset.t; delete e.dataset.busy; e.dataset.r = "1"; }); for (const k in cnt0) delete cnt0[k];
      cap.textContent = T_(A.N + " users: 70% long text = " + A.nl + ", 30% chat = " + (A.N - A.nl), A.N + " 人：70% 長文本＝" + A.nl + " 人，30% 對話＝" + (A.N - A.nl) + " 人") + (G > animG ? T_(" (GPU 1 animated, others summarised)", "（只畫 GPU 1，其他卡縮成小方塊）") : "");
      let q = -1; const tick = () => { const c2 = aState.get(box); if (!c2 || c2.key !== key || !box.isConnected) return; q++;
        if (q < seq.length) { const s = seq[q], n = cnt0[s.x] || 0; cnt0[s.x] = n + 1; const g = Math.floor(s.x / S), e = box.querySelector(`i[data-s="${g * S + (s.x % S)}-${n}"]`); /* David 12/31 「以及因次丟到其他slot的邏輯」: on each arrival the full slots dim, the chosen slot gets a green frame */
          box.querySelectorAll(`[data-row]`).forEach(rw => { const x = +rw.dataset.row; if (Math.floor(x / S) !== g) return; const full = [...rw.querySelectorAll("i[data-s]")].every(z => +z.dataset.v > 0); rw.style.boxShadow = x === s.x ? "0 0 0 2px #6fdc9a" : ""; rw.style.opacity = full && x !== s.x ? ".45" : ""; setTimeout(() => { rw.style.boxShadow = ""; rw.style.opacity = ""; }, ms * 0.9); });
          if (e) { fill(e, s.t, inTok(s.t, 1)); e.style.boxShadow = "0 0 0 2px #f3ead8"; setTimeout(() => { e.style.boxShadow = ""; }, ms * 0.9); } cap.textContent = say(s); c2.tm = setTimeout(tick, ms); return; }
        if (q >= seq.length) { /* David 12/31 「不像真實情境」「有進來也有完成」: the GPU keeps running — answers grow the bar, a finished answer empties the seat, the next question comes in at its input size */
          const seats = [...box.querySelectorAll("i[data-s]")].filter(e => e.dataset.t); let done = 0, came = A.N;
          const grow = e => { const r = +e.dataset.r || 1; setTimeout(() => { e.firstChild.style.transition = "width " + (4 + Math.random() * 4).toFixed(1) + "s linear"; fill(e, e.dataset.t, inTok(e.dataset.t, r) + OUT); }, 60); };
          seats.forEach(grow);
          const say2 = (what, e) => { const t = e.dataset.t, r = +e.dataset.r || 1, ty = t === "L" ? T_("long text", "長文本") : T_("chat", "對話"), sz = (inTok(t, r) / 1000).toFixed(1) + "K";
            cap.textContent = (what === "in" ? T_("In: " + ty + " " + (t === "L" && j ? "round " + r + ", " : "") + sz + " input", "進來：" + ty + (t === "L" && j ? "第 " + r + " 輪、" : "") + "輸入 " + sz) : T_("Done: " + ty + " answer finished, seat freed", "完成：" + ty + " 回答完，座位空出")) + T_(" · in " + came + " / done " + done, "・進來 " + came + "／完成 " + done); };
          const live = () => { const c3 = aState.get(box); if (!c3 || c3.key !== key || !box.isConnected) return; const e = seats[Math.floor(Math.random() * seats.length)]; if (!e || e.dataset.busy) { c3.tm = setTimeout(live, 150); return; }
            e.dataset.busy = "1"; done++; e.firstChild.style.transition = "width .8s linear"; empty(e); e.style.boxShadow = "0 0 0 2px #6fdc9a"; say2("done", e);
            setTimeout(() => { if (e.dataset.t === "L" && j) e.dataset.r = String((+e.dataset.r || 1) % 8 + 1); came++; e.firstChild.style.transition = "width .9s linear"; fill(e, e.dataset.t, inTok(e.dataset.t, +e.dataset.r || 1)); e.style.boxShadow = "0 0 0 2px #f3ead8"; say2("in", e);
              setTimeout(() => { e.style.boxShadow = ""; grow(e); delete e.dataset.busy; }, 1200); }, 1800);
            c3.tm = setTimeout(live, Math.max(1600, 16000 / seats.length)); };
          c2.tm = setTimeout(live, 1200); } };
      cur.tm = setTimeout(tick, 900); };
    box.querySelector(".tst-play").onclick = () => { const c = aState.get(box); if (c && c.tm) clearTimeout(c.tm); aState.delete(box); aOne(h, box, j); }; run();
  }
  function cDrawA(h) { cDraw(h); aDraw(h); }
  function cDraw(h) {
    hl();
    const E = en(), T_ = (a, z) => (E ? a : z), R = D.tubes.rows, three = cst.i === 9, K = three ? 3 : cst.k, P = cst.p, N = cst.n, j = cst.j;
    h.querySelectorAll(".tst-sel").forEach(sl => { const k = sl.dataset.k; sl.querySelectorAll("button").forEach(x => { x.classList.toggle("on", +x.dataset.v === cst[k]); if (k === "k") x.disabled = three; x.style.opacity = k === "k" && three ? ".4" : ""; }); });
    /* R&D 12/30: extreme with 2 slots = the measured 30 / 70 layout (chat NP 4 × 66,048 + long text NP 9 × 16,896 per GPU) */
    const mix = false, xr = R[three ? 0 : cst.i], ex = xr.ext, kvL = L => (ex.kpt * 1e3 * L) / 1e9, mx = ex.m2;
    const parts = mix ? [{ n: T_("chat Slot NP 4", "對話 Slot NP 4"), v: [ex.w, 4 * kvL(66048), (4 * ex.oh) / 13, false] }, { n: T_("long-text Slot NP 9", "長文本 Slot NP 9"), v: [ex.w, 9 * kvL(16896), (9 * ex.oh) / 13, false] }] : three ? R.slice(0, 3).map(r => ({ n: r.name, v: perCopy(r, j, P) })) : Array.from({ length: K }, (_, q) => ({ n: R[cst.i].name + (K > 1 ? " #" + (q + 1) : ""), v: perCopy(R[cst.i], j, P) }));
    const none = parts.some(x => !x.v), measured = mix ? !!(mx && mx.gb) : !three && K === 1 && P === 13 && !j, tot = none ? 0 : mix && measured ? mx.gb : measured ? (j ? R[cst.i].ext : R[cst.i].typ).tot : parts.reduce((a, x) => a + x.v[0] + x.v[1] + x.v[2], 0), upg = mix ? 13 : K * P;
    h.querySelector(".tst-route").textContent = T_("LiteLLM routing: " + upg * N + " users → spread evenly over " + N + " GPU" + (N > 1 ? "s" : ""), "LiteLLM 路由：" + upg * N + " 人 → 平均分到 " + N + " 張卡");
    h.querySelector(".tst-lv").textContent = mix ? (measured ? T_("Load-measured 12/30 (2.1 formula " + mx.pred + " GB)", "12/30 載入實測（2.1 公式 " + mx.pred + " GB）") : T_("2.1 formula prediction", "2.1 公式預測")) : (!three && K === 3 && (j ? (R[cst.i].ext.gb3x || {})[P] != null : ((R[cst.i].meas3 || {})[P] || {}).gb != null)) ? T_("2.1 formula; this mix is load-measured (within 5%)", "2.1 公式；此組合已有載入實測（差 ≤5%）") : measured ? T_("load-measured, NP 13 (2.1 formula within 3%)", "載入實測（NP 13；2.1 公式差 <3%）") : T_("2.1 formula estimate (weights, KV and runtime per Slot), to be load-checked", "2.1 公式推估（每個 Slot：權重＋KV＋開銷），待載入驗證");
    /* David 12/31 「先改回96 然後剩餘空間不到10％就跳警告提醒」: card = 96 GB, warn above 86.4 GB (90%) */
    const CARD = 96, LIM = 86.4, H = 210, sc = v => (v / CARD) * H, M = Math.ceil(N / 8);
    let tube = "", b = 0, labs = [];
    if (!none) parts.forEach(x => { x.v.slice(0, 3).forEach((y, k) => { if (!y) return; const hh = Math.max(k >= 1 ? 4 : 0, sc(y)); /* David 12/30 「執行開銷有放入嗎」: KV and runtime at least 4px so they stay visible */ const lo = Math.min(b, H), hi = Math.min(b + hh, H);
        if (hi > lo) tube += `<div class="sg" style="background:${[COL.w, COL.k, COL.o][k]};bottom:${lo}px;height:${hi - lo}px"></div>`;

        b += hh; }); tube += `<div style="position:absolute;left:0;right:0;bottom:${b}px;border-top:2px solid #10141c"></div>`; labs.push(x.n + " " + (x.v[0] + x.v[1] + x.v[2]).toFixed(1) + (x.v[3] ? T_(" (KV+runtime not split)", "（KV＋開銷未拆）") : "")); });
    const over = tot > CARD;
    if (over) tube += `<div class="sg" style="background:${COL.x};opacity:1;background-image:none;bottom:${H}px;height:28px"></div><div style="position:absolute;left:-20px;right:-20px;bottom:${H + 30}px;text-align:center;font-size:16px;color:${COL.x};line-height:1.1">+${(tot - CARD).toFixed(0)} GB</div>`;
    h.querySelector(".tst-ms").innerHTML = Array.from({ length: M }, (_, m) => { const cnt = Math.min(8, N - m * 8); return `<div class="tst-mach">${M > 1 ? `<p class="tst-mt">${esc(T_("Machine " + (m + 1), "第 " + (m + 1) + " 台"))}</p>` : ""}<div class="tst-row">` +
      Array.from({ length: cnt }, (_, g) => `<div class="tst-tb"><div class="tl">GPU ${m * 8 + g}</div><div class="tt" style="color:${over ? COL.x : tot > LIM ? "#e8c46a" : "#f3ead8"}">${none ? esc(T_("No prediction", "無預測")) : tot.toFixed(1) + " / " + CARD}</div><div class="tst-tube${measured ? "" : " pd"}" style="overflow:visible;margin-top:${over ? 52 : 4}px">${tube}</div><div class="tf">${upg}${esc(T_(" users", " 人"))}</div></div>`).join("") + "</div></div>"; }).join("");
    const res = h.querySelector(".tst-res");
    if (none) { res.innerHTML = esc(T_("No prediction for Inkling in the extreme scenario (no fit).", "Inkling 極端情境無預測（沒有擬合）。")); return; }
    const m3s = !three && K === 3 && !j ? (R[cst.i].meas3 || {})[P] : null, sp = measured ? R[cst.i].typ : m3s && m3s.v ? { v: m3s.v } : null;
    /* David 12/30 「不用呈現這個」: one result line only; 「盡可能用到最大化但又不爆掉」: the 86.4 GB limit for this model and NP / slots */
    const m3r = !three && !j ? (R[cst.i].meas3 || {})[P] : null, m3x = !three && j && K === 3 ? (R[cst.i].ext.meas3x || {})[P] : null, spv = measured && !j ? R[cst.i].typ.v : K === 3 && m3r && m3r.v ? m3r.v : m3x || null;
    /* David 12/30 「這邊的呈現能不能用一句」: one sentence */
    if (mix) { res.innerHTML = esc(T_("Per GPU 2 Slots: chat NP 4 (64K) + long text NP 9 (16K) = 13 users (" + N + " GPU" + (N > 1 ? "s" : "") + ": " + 13 * N + "), ", "每卡 2 Slots：對話 NP 4（64K）＋長文本 NP 9（16K）＝13 人（" + N + " GPU 共 " + 13 * N + " 人），")) +
      `<b>${esc(tot.toFixed(1) + T_(" / 96 GB", "／96 GB"))}</b>${esc(T_(measured ? " measured, " : " predicted, ", measured ? " 實測，" : " 預測，"))}` +
      (mx ? `<b style="color:${mx.clo >= 20 ? "#6fdc9a" : mx.clo >= 10 ? "#e8c46a" : "#ef8f78"}">${esc(T_("chat " + mx.chat + " / long text " + mx.long + " tok/s per user", "每人對話 " + mx.chat + "／長文本 " + mx.long + " tok/s"))}</b><b style="color:#ef8f78">${esc(T_(", chat first token " + mx.tc + " s.", "，對話首字 " + mx.tc + " 秒。"))}</b>` : `<b style="color:#c9bfa9">${esc(T_("speed not measured in this layout.", "此配置未測速度。"))}</b>`); return; }
    /* David 12/31 「TPS 10以上屬尚可 10以下就不建議」: ≥ 20 excellent, 10–20 acceptable, < 10 not recommended; every measured NP at 3 slots, click to pick */
    const gc = v => (v >= 20 ? "#6fdc9a" : v >= 10 ? "#e8c46a" : "#ef8f78"), gl = v => (v >= 20 ? T_("excellent", "速度優異") : v >= 10 ? T_("acceptable", "尚可") : T_("not recommended", "不建議"));
    const mo = three ? {} : j ? R[cst.i].ext.meas3x || {} : R[cst.i].meas3 || {}, mv = P => { const x = mo[P]; return x == null ? null : typeof x === "number" ? x : x.v || null; }, ps = [1, 3, 4, 5].filter(P => mv(P));
    const opts = ""; /* David 12/31: the measured table below is the NP picker now */ const _opts = ps.length ? `<br><span style="font-size:16px;color:#c9bfa9">${esc(T_("Measured at 3 Slots: ", "3 Slots 實測："))}</span>` + ps.map(P => `<button type="button" class="tst-np" data-p="${P}" style="font:inherit;font-size:16px;cursor:pointer;background:none;border:1px solid ${K === 3 && P === cst.p ? gc(mv(P)) : "#3a3f4a"};border-radius:6px;padding:1px 8px;margin:3px 4px 0 0;color:${gc(mv(P))}">NP ${P}：${mv(P).toFixed(1)} tok/s ${esc(gl(mv(P)))}</button>`).join("") + (ps.length < 4 ? `<span style="font-size:16px;color:#c9bfa9">${esc(T_("others do not fit", "其餘放不下"))}</span>` : "") : "";
    let lim = "";
    if (!three) { const c = j ? R[cst.i].ext : R[cst.i].typ, inc = c.oh / 13 + (c.kpt * 1e3 * c.slot) / 1e9, mp = Math.max(Math.floor((LIM / K - c.w) / inc), 0); lim = mp < 1 ? T_(" (" + K + " Slots exceed 86.4 GB even at NP 1)", "（" + K + " Slots 連 NP 1 都超過 86.4 GB）") : T_(" (max NP " + mp + " within 86.4 GB)", "（不爆上限 NP " + mp + "）"); }
    /* David 12/31 「空間塞得下是一個，還有實際跑起來的速度」「兩個都要」「你這個圖會誤導」: the line says both, fits (memory, no green) and speed (median, slowest, grade);
       no measured speed → not a usable user count. Slowest = full-load slowest per user, HPE2 12/30 (full_load_tps_1gpu_3slots_20261231) */
    const SLW = { "Gemma 4 26B": [[71.1, 20.6, 13.7, 13.0], [41.0, 8.0, 4.1, 4.1]], "Qwen3.6 35B": [[72.9, 21.7, 17.4, 14.6], [47.4, 7.4, 5.4, 4.9]], "Qwen3.8 27B": [[21.8, 8.2, 7.0, 6.5], [18.1, 3.4, null, null]], "Inkling 2 Mini": [[32.5, 12.3, 8.3, 7.6], [26.1, 3.2, 1.3, 1.7]] };
    const sw = !three && K === 3 && [1, 3, 4, 5].indexOf(P) >= 0 && SLW[R[cst.i].name] ? SLW[R[cst.i].name][j][[1, 3, 4, 5].indexOf(P)] : null;
    /* David 12/31 「這邊要有一個像是 這個配置的結論建議」: verdict, reasons, suggestion — follows the pickers; numbers from the 2.2 measured tables (1 GPU × 3 slots, 12/30) */
    const MED = { "Qwen3.6 35B": [[75.6, 31.1, 25.0, 22.2], [62.0, 18.5, 14.6, 12.8]], "Gemma 4 26B": [[80.5, 27.1, 23.7, 20.3], [56.9, 21.1, 13.9, 12.0]], "Inkling 2 Mini": [[33.5, 19.4, 13.5, 11.5], [30.4, 8.5, 5.7, 5.1]], "Qwen3.8 27B": [[22.1, 11.6, 10.4, 9.3], [19.9, 8.1, null, null]] };
    const TTF = { "Qwen3.6 35B": [[1.0, 3.1, 3.9, 5.1], [11.0, 19.8, 23.2, 22.8]], "Gemma 4 26B": [[1.2, 3.0, 4.1, 5.1], [11.7, 21.2, 26.6, 26.0]], "Inkling 2 Mini": [[2.4, 6.9, 9.5, 11.6], [45.5, 57.9, 67.9, 78.2]], "Qwen3.8 27B": [[2.6, 8.0, 10.2, 13.0], [38.4, 51.6, null, null]] };
    const nm = three ? null : R[cst.i].name, qi = [1, 3, 4, 5].indexOf(P), on3 = !three && K === 3 && qi >= 0 && MED[nm], md = on3 ? MED[nm][j][qi] : null, tf = on3 ? TTF[nm][j][qi] : null;
    const rec = (() => { if (!MED[nm]) return -1; const a = MED[nm][j]; let k = -1; a.forEach((v, q) => { if (v != null && v >= 20) k = q; }); if (k < 0) a.forEach((v, q) => { if (v != null && v >= 10) k = q; }); return k; })();
    const mach = u => Math.ceil(100 / (u * 8)), per8 = upg * 8;
    const vd = over ? [COL.x, T_("Does not fit", "放不下")] : md == null ? ["#c9bfa9", T_("Speed not measured, memory estimate only", "速度未實測，只有顯存推算")] : md >= 20 ? ["#6fdc9a", T_("Recommended", "建議使用")] : md >= 10 ? ["#e8c46a", T_("Usable, but slow", "可以用，但偏慢")] : ["#ef8f78", T_("Not recommended", "不建議")];
    const why = [md != null ? T_("per user " + md.toFixed(1) + (sw != null ? " / slowest " + sw.toFixed(1) : "") + " tok/s", "每人 " + md.toFixed(1) + (sw != null ? "／最慢 " + sw.toFixed(1) : "") + " tok/s") : null,
      tf != null ? `<span style="color:${tf > 5 ? "#e8c46a" : "inherit"}">${esc(T_("first token " + tf + " s", "首字 " + tf + " 秒"))}</span>` : null,
      `<span style="color:${over ? COL.x : tot > LIM ? "#e8c46a" : "inherit"}">${esc(tot.toFixed(1) + " GB" + (over ? T_(", over 96 GB", "，超過 96 GB") : tot > LIM ? T_(" ⚠ under 10% left", " ⚠ 剩不到 10%") : ""))}</span>`].filter(Boolean).map(x => (x.startsWith("<span") ? x : esc(x))).join(T_("; ", "；"));
    let sug = "";
    if (three) sug = T_("3 models on one GPU is an estimate; pick one model to see a measured suggestion.", "3 模型同卡為推算；選單一模型才有實測建議。");
    else if (rec < 0) sug = T_("No measured setup reaches 10 tok/s per user.", "沒有實測配置達到每人 10 tok/s。");
    else if (K === 3 && qi === rec) sug = T_("This is the recommended setup.", "這就是建議配置。");
    else { const rP = [1, 3, 4, 5][rec], ru = 3 * rP, rv = MED[nm][j][rec]; sug = T_("Change to 3 Slots × NP " + rP + " per GPU (" + ru + " users): " + rv.toFixed(1) + " tok/s per user.", "改成每卡 3 Slots × NP " + rP + "（每卡 " + ru + " 人）：每人 " + rv.toFixed(1) + " tok/s。"); }
    const ln = (en, zh, body) => `<p style="margin:2px 0;font-size:17px"><b style="color:#e8d98a">${esc(T_(en, zh))}</b>${body}</p>`;
    /* David 1/2 「結論：1. 一般情境 Pro6000 一台8卡・評斷標準・A 記憶體 N/96・B TPS；2. 極端情境 2台(8卡＋4卡) 假設70%跑起來是順的」:
       typical = the picked setup (memory from the tubes, speed = 1 GPU × 3 slots measured); extreme = 12/31 whole machine 70 users (median < 10 → 2 × 8 GPUs, 50 users) */
    /* David 1/2 「這邊很好 有容量視覺化 速度也要有(TPS, TTFT的表格)」: under the memory tubes, per-user speed and first token for the picked model and scenario, 1 GPU × 3 slots (12/30; 6 users 12/31) */
    { const sp = h.querySelector(".tst-spd");
      if (sp) { if (three || !MED[nm]) sp.innerHTML = ""; else {
        /* R&D 1/2: extreme 6-user first token p95 over 64K chat answers only (same method as 3/9/12/15) */ const X6 = { "Qwen3.6 35B": 16.4, "Gemma 4 26B": 18.0, "Inkling 2 Mini": 53.8, "Qwen3.8 27B": 46.7 }, six = (window.CZ_SIX || {})[nm], s6 = six ? six[j] : null, rows = [1, 2, 3, 4, 5].map(q => { const k = [1, 3, 4, 5].indexOf(q); return q === 2 ? (s6 ? [s6[1], s6[2], j ? X6[nm] : s6[3]] : [null, null, null]) : [MED[nm][j][k], SLW[nm] ? SLW[nm][j][k] : null, TTF[nm][j][k]]; });
        const mx = Math.max.apply(null, rows.map(r => r[0] || 0)) || 1, gcs = v => (v >= 20 ? "#6fdc9a" : v >= 10 ? "#e8c46a" : "#ef8f78");
        sp.innerHTML = `<p style="margin:10px 0 4px;font-size:18px;font-weight:700;color:#f3ead8">${esc(T_("Speed: " + nm + " · " + (j ? "extreme" : "typical") + " · 3 Slots per GPU (1 GPU measured)", "速度：" + nm + "・" + (j ? "極端" : "一般") + "情境・每卡 3 Slots（單卡實測）"))}</p>` +
          `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:16px"><thead><tr style="color:#c9bfa9;text-align:left"><th style="padding:4px 6px">${esc(T_("Users per GPU", "每卡人數"))}</th><th style="padding:4px 6px;min-width:160px">${esc(T_("TPS per user (median)", "每人 TPS（中位數）"))}</th><th style="padding:4px 6px">${esc(T_("Slowest", "最慢"))}</th><th style="padding:4px 6px">${esc(j ? T_("First token p95 (64K chat)", "首字 p95（64K 對話）") : T_("First token (TTFT)", "首字（TTFT）"))}</th></tr></thead><tbody>` +
          rows.map((r, q) => { const on = K === 3 && P === q + 1, v = r[0];
            return `<tr style="${on ? "outline:2px solid #e8d98a;" : ""}border-top:1px solid rgba(201,191,169,.2)"><td style="padding:4px 6px;white-space:nowrap">${esc(T_(3 * (q + 1) + " (NP " + (q + 1) + ")", "每卡 " + 3 * (q + 1) + " 人（NP " + (q + 1) + "）"))}</td>` +
              (v == null ? `<td colspan="3" style="padding:4px 6px;color:#ef8f78">${esc(T_("does not fit, not run", "放不下，沒跑"))}</td>` :
              `<td style="padding:4px 6px"><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:14px;background:rgba(201,191,169,.12);min-width:60px"><i style="display:block;height:100%;width:${(v / mx * 100).toFixed(0)}%;background:${gcs(v)}"></i></span><b style="color:${gcs(v)};white-space:nowrap">${v.toFixed(1)}</b></div></td>` +
              `<td style="padding:4px 6px;color:${r[1] != null ? gcs(r[1]) : "#c9bfa9"}">${r[1] != null ? r[1].toFixed(1) : "—"}</td><td style="padding:4px 6px;color:${r[2] > 5 ? "#e8c46a" : "#6fdc9a"}">${r[2] != null ? r[2] + T_(" s", " 秒") : "—"}</td>`) + "</tr>"; }).join("") +
          `</tbody></table></div><p style="margin:4px 0 0;font-size:16px;color:#c9bfa9">${esc(T_("tok/s: green ≥ 20, amber 10–20, red < 10; first token: green ≤ 5 s, amber > 5 s. Gold outline = the setting picked above. 6 per GPU measured 12/31, others 12/30.", "tok/s：綠 ≥20、橘 10～20、紅 <10；首字：綠 ≤5 秒、橘 >5 秒。金框＝上面選的設定。每卡 6 人為 12/31 實測，其餘 12/30。"))}</p>`; } } }
    if (!three) {
      const XW = { "Qwen3.6 35B": [[21.6, 4.7, 80.4, 25.5], [31.2, 6.3, 80.4, 19.0]], "Gemma 4 26B": [[20.4, 4.0, 69.1, 26.3], [27.8, 4.7, 69.1, 20.9]], "Inkling 2 Mini": [[10.8, 1.9, 73.8, 58.0, "no"], [15.9, 2.3, 73.8, 53.1]], "Qwen3.8 27B": [[8.5, 2.3, 89.6, 50.9], [11.8, 2.6, 89.6, 45.7]] };
      const gd = v => (v == null ? ["#c9bfa9", T_("speed not measured", "速度未實測")] : v >= 20 ? ["#6fdc9a", T_("suitable", "適合")] : v >= 10 ? ["#e8c46a", T_("acceptable", "尚可")] : ["#ef8f78", T_("not recommended", "不建議")]);
      const mc = g => (g > CARD ? COL.x : g > LIM ? "#e8c46a" : "#f3ead8"), mem = g => `<b style="color:${mc(g)}">${g.toFixed(1)} / 96 GB</b>` + (g > CARD ? esc(T_(" (does not fit)", "（放不下）")) : g > LIM ? esc(T_(" ⚠ under 10% left", " ⚠ 剩不到 10%")) : "");
      const rT = (() => { if (!MED[nm]) return -1; const a = MED[nm][0]; let k = -1; a.forEach((v, q) => { if (v != null && v >= 20) k = q; }); if (k < 0) a.forEach((v, q) => { if (v != null && v >= 10) k = q; }); return k; })(), bP = rT >= 0 ? [1, 3, 4, 5][rT] : P, bu = 3 * bP, nG = Math.ceil(100 / bu);
      const pt = perCopy(R[cst.i], 0, bP), gM = ((R[cst.i].meas3 || {})[bP] || {}).gb, tT = gM != null ? gM : pt ? 3 * (pt[0] + pt[1] + pt[2]) : null, mT = rT >= 0 ? MED[nm][0][rT] : null, fT = rT >= 0 ? TTF[nm][0][rT] : null, sT = rT >= 0 && SLW[nm] ? SLW[nm][0][rT] : null;
      const N_ = N, N2 = nG <= 8 ? 8 : nG; { const N = N2; var hw = N >= 8 ? (N % 8 ? T_(Math.ceil(N / 8) + " machines, " + N + " GPUs", Math.ceil(N / 8) + " 台，共 " + N + " 卡") : N === 8 ? T_("one machine, 8 GPUs", "一台 8 卡") : T_(N / 8 + " machines × 8 GPUs", N / 8 + " 台 8 卡")) : T_(N + " GPU" + (N > 1 ? "s" : ""), N + " 卡"); }
      const gT = tT != null && tT > CARD ? [COL.x, T_("does not fit", "放不下")] : gd(mT), x = XW[nm], u50 = x && x[0][0] < 10, xe = x ? x[u50 ? 1 : 0] : null;
      const XT = { "Qwen3.6 35B": [[30.8, 19.6, 68.9, 5.2], [42.0, 26.3, 68.9, 3.8]], "Gemma 4 26B": [[28.1, 15.4, 57.6, 5.6], [43.9, 18.3, 57.6, 3.9]], "Inkling 2 Mini": [[18.1, 10.1, 55.1, 7.2], [22.6, 12.0, 55.1, 5.0]], "Qwen3.8 27B": [[12.6, 8.7, 53.2, 8.1], [14.5, 9.2, 53.2, 5.8]] }, y = XT[nm], tu50 = y && y[0][0] < 10, xt = y ? y[tu50 ? 1 : 0] : null;
      /* David 1/2 「配置的地方寫清楚 兩種狀況 堪用配置以及順跑配置」: per scenario, fewest GPUs that are usable (≥10, not 不建議, ≤86.4 GB) and fewest that run smooth (≥20) */
      const X1 = { "Gemma 4 26B": 78.7, "Qwen3.6 35B": 88.6, "Inkling 2 Mini": 87.8, "Qwen3.8 27B": null }, T1 = { "Gemma 4 26B": 59.7, "Qwen3.6 35B": 69.5, "Inkling 2 Mini": 57.1, "Qwen3.8 27B": 55.8 }, XN1 = { "Gemma 4 26B": 58.7, "Qwen3.6 35B": 71.5, "Inkling 2 Mini": 58.8, "Qwen3.8 27B": 62.6 } /* load measured, 1 GPU × 3 Slots 12/30 (2.1 table) */, six1 = ((window.CZ_SIX || {})[nm] || [])[1];
      const CAND = j => (j ? [[T_("1 machine, 8 GPUs", "1 台 8 卡"), 5, MED[nm] ? MED[nm][1][3] : null, X1[nm], 0, T_("1 GPU measured", "單卡實測"), SLW[nm] ? SLW[nm][1][3] : null, TTF[nm] ? TTF[nm][1][3] : null]]
        : [[T_("1 machine, 8 GPUs", "1 台 8 卡"), 5, MED[nm] ? MED[nm][0][3] : null, T1[nm], 0, T_("1 GPU measured", "單卡實測"), SLW[nm] ? SLW[nm][0][3] : null, TTF[nm] ? TTF[nm][0][3] : null]]).concat(
        [[T_("2 machines (8 + 4 GPUs)", "2 台（8 卡＋4 卡）"), 3, (j ? XW : XT)[nm][0][0], (j ? XW : XT)[nm][0][2], (j ? XW : XT)[nm][0][4] === "no", T_("whole machine 12/31", "整台 12/31 實測"), (j ? XW : XT)[nm][0][1], (j ? XW : XT)[nm][0][3]],
         [T_("2 machines × 8 GPUs", "2 台 8 卡"), 3, (j ? XW : XT)[nm][1][0], (j ? XW : XT)[nm][1][2], (j ? XW : XT)[nm][1][4] === "no", T_("whole machine 12/31", "整台 12/31 實測"), (j ? XW : XT)[nm][1][1], (j ? XW : XT)[nm][1][3]]],
        j ? [[T_("3 machines, 17 GPUs", "3 台 17 卡"), 2, six1 ? six1[1] : null, six1 ? six1[0] : null, 0, T_("1 GPU measured", "單卡實測"), null, null], [T_("5 machines, 34 GPUs", "5 台 34 卡"), 1, MED[nm] ? MED[nm][1][0] : null, XN1[nm], 0, T_("1 GPU measured", "單卡實測"), SLW[nm] ? SLW[nm][1][0] : null, TTF[nm] ? TTF[nm][1][0] : null]] : []);
      const pickC = (j, min) => CAND(j).filter(c => c[2] != null && c[2] >= min && !c[4] && (c[3] == null ? false : c[3] <= LIM))[0];
      const cfg2 = j => (pickC(j, 10) && pickC(j, 20) && pickC(j, 10)[0] === pickC(j, 20)[0] ? [[20, "Lean = ample setup (≥20 tok/s): ", "精簡配置＝充裕配置（≥20 tok/s）："]] : [[10, "Lean setup (≥10 tok/s): ", "精簡配置（≥10 tok/s）："], [20, "Ample setup (≥20 tok/s): ", "充裕配置（≥20 tok/s）："]]).map(([mn, en, zh]) => { const c = pickC(j, mn);
        if (!c) return l2(en, zh, `<b style="color:#ef8f78">${esc(T_("no measured setup", "沒有實測配置"))}</b>`);
        return l2(en, zh, `<b style="color:${gd(c[2])[0]}">${esc(c[0])}</b>` + esc(T_(" · 3 Slots × NP " + c[1] + " per GPU (" + c[5] + ")", "・每卡 3 Slots × NP " + c[1] + "（" + c[5] + "）"))) +
          l2("VRAM: ", "VRAM（顯存空間）：", c[3] != null ? T_("per GPU ", "每卡 ") + mem(c[3]) : "—", 1) +
          l2("Speed: ", "速度：", c[6] != null && c[7] != null ? tps(c[2], c[6], c[7]) : `<b style="color:${gd(c[2])[0]}">${esc(nm + T_(" (" + gd(c[2])[1] + ")", "（" + gd(c[2])[1] + "）"))}</b>` + esc(T_(", TPS " + c[2].toFixed(1) + " tok/s", "，TPS " + c[2].toFixed(1) + " tok/s")), 1) +
          /* David 1/2 「要提到精簡配置的風險跟警告」 */
          (mn === 10 && c[2] < 20 ? l2("Risk: ", "風險與警告：", `<span style="color:#e8c46a">${esc(T_("below 20 tok/s per user at peak" + (c[6] != null ? "; slowest user " + c[6].toFixed(1) + " tok/s" : "") + (c[7] != null && c[7] > 5 ? "; first token " + c[7] + " s" : "") + (c[3] > LIM * 0.95 ? "; memory near the 86.4 GB limit" : "") + ". Latency rises further above 100 users.",
            "尖峰時每人低於 20 tok/s" + (c[6] != null ? "；最慢使用者 " + c[6].toFixed(1) + " tok/s" : "") + (c[7] != null && c[7] > 5 ? "；首字 " + c[7] + " 秒" : "") + (c[3] > LIM * 0.95 ? "；顯存接近 86.4 GB 上限" : "") + "。使用量超過 100 人時，回應延遲將進一步增加。"))}</span>`, 1) : ""); }).join("");
      /* David 1/2 「下面2.2配置應該參照這裡一樣邏輯」: verdict line lists all four models, same colours and words as the 2.1 list */
      const NMS = ["Gemma 4 26B", "Qwen3.6 35B", "Qwen3.8 27B", "Inkling 2 Mini"];
      /* David 1/2 「依照上面的選配model呈現 不是一次全部」: the verdict shows only the model picked above */
      const mli = rows => rows.filter(r => r[0] === nm).map(([n, v, g, no]) => { const c = g > CARD ? [COL.x, T_("does not fit", "放不下")] : no ? ["#ef8f78", T_("not recommended", "不建議")] : gd(v);
        return `<b style="color:${c[0]}">${esc(c[1] + /* model name is already in the heading */ (g > CARD || v == null ? "" : T_(" · " + v.toFixed(1) + " tok/s per user", "・每人 " + v.toFixed(1) + " tok/s")))}</b>`; }).join("");
      const whole = (D, k) => mli(NMS.map(n => [n, D[n][k][0], D[n][k][2], D[n][k][4] === "no"]));
      const one = q => mli(NMS.map(n => { const kk = [1, 3, 4, 5].indexOf(q), pc = perCopy(R.filter(r => r.name === n)[0], 0, q), g = pc ? 3 * (pc[0] + pc[1] + pc[2]) : 0; return [n, MED[n] ? MED[n][0][kk] : null, g, false]; }));
      const gx = d => (d[4] === "no" ? ["#ef8f78", T_("not recommended (46% of answers < 10)", "不建議（46% 回答 <10）")] : gd(d[0])); /* David 1/2 「標不建議」: Inkling extreme 70 */
      const blk = (n, sc, d, f50) => h2(n, esc(sc + T_(" (PRO6000, 100 users)", "（Pro6000，100 人）"))) +
        cfg2(d === xe ? 1 : 0) +
        "";
      /* David 1/2 「速度 : Model(status: ex: 適合), TPS..., TTFT...」 */ const tps = (m, sl, f, src) => `<b style="color:${gd(m)[0]}">${esc(nm + T_(" (" + gd(m)[1] + ")", "（" + gd(m)[1] + "）"))}</b>` + esc(T_(", TPS ", "，TPS ")) + `<b style="color:${gd(m)[0]}">${esc(m.toFixed(1))}</b>` + esc((sl != null ? T_(" / slowest " + sl.toFixed(1), "／最慢 " + sl.toFixed(1)) : "") + " tok/s" + T_(", TTFT ", "，TTFT ")) + `<span style="color:${f > 5 ? "#e8c46a" : "#6fdc9a"}">${esc(f + T_(" s", " 秒"))}</span>` + (src ? esc(T_(" (" + src + ")", "（" + src + "）")) : "");
      const h2 = (n, t) => `<p style="margin:8px 0 2px;font-size:18px;font-weight:700;color:#f3ead8">${n}. ${t}</p>`, l2 = (en, zh, body, d) => `<p style="margin:2px 0 2px ${d ? 28 : 12}px;font-size:17px">${d ? "◦ " : "• "}<b style="color:#e8d98a">${esc(T_(en, zh))}</b>${body}</p>`;
      res.innerHTML = `<div style="border:1px solid rgba(232,217,138,.55);border-radius:8px;padding:8px 12px;margin:8px 0">` +
        `<p style="margin:0;font-size:18px;font-weight:700;color:#f3ead8">${esc(T_("Conclusion", "結論"))} <span style="font-size:16px;color:#c9bfa9;font-weight:400">${esc(nm)}</span></p>` +
        /* David 1/2 「分左右區塊 就不用拉很長」: typical and extreme side by side */
        `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:4px 16px"><div>` +
        (nG <= 8 ? h2(1, esc(T_("Typical (PRO6000, 100 users)", "一般情境（Pro6000，100 人）"))) +
        cfg2(0) +
        ""
        : xt ? blk(1, T_("Typical", "一般情境"), xt, tu50) : "") + "</div><div>" +
        (xe ? blk(2, T_("Extreme", "極端情境"), xe, u50) : "") + "</div></div>" + (xe ? (() => { const two8 = T_("two machines × 8 GPUs", "兩台 8 卡"), t84 = T_("two machines (8 + 4 GPUs)", "兩台（8 卡＋4 卡）"), xl = u50 ? two8 : t84, tl = nG <= 8 ? T_("one machine, 8 GPUs", "一台 8 卡") : tu50 ? two8 : t84, tv = nG <= 8 ? mT : xt ? xt[0] : null;
          /* David 1/2 「中間到最終建議 可以有一條淺淺的虛線」 */
          return `<div style="border-top:1px dashed rgba(201,191,169,.35);margin:10px 0 0"></div>` + h2(3, esc(T_("Final recommendation (covers both scenarios)", "最終建議（兩種情境皆適用）"))) + (() => { const a = pickC(1, 10), b = pickC(1, 20), f = c => c ? `<b style="color:${gd(c[2])[0]}">${esc(c[0])}</b>` + esc(T_(" · " + c[2].toFixed(1) + " tok/s at extreme", "・極端每人 " + c[2].toFixed(1) + " tok/s")) : `<b style="color:#ef8f78">${esc(T_("no measured setup", "沒有實測配置"))}</b>`;
              return (a && b && a[0] === b[0] ? l2("Lean = ample setup: ", "精簡配置＝充裕配置：", f(b)) : l2("Lean setup: ", "精簡配置：", f(a)) + l2("Ample setup: ", "充裕配置：", f(b))) +
                (b && b[7] != null && b[7] > 5 ? l2("Warning: ", "警告：", `<span style="color:#e8c46a">${esc(T_("even the ample setup has first token " + b[7] + " s at extreme; slowest " + (b[6] != null ? b[6].toFixed(1) : "—") + " tok/s", "充裕配置在極端情境首字仍需 " + b[7] + " 秒，最慢使用者 " + (b[6] != null ? b[6].toFixed(1) : "—") + " tok/s"))}</span>`) : ""); })() +
            `<p style="margin:8px 0 0;font-size:16px;color:#c9bfa9">${esc((nG <= 8 ? T_("One machine: 1 GPU measured (whole machine not run in this layout). ", "一台 8 卡：單卡實測（整台此擺法未跑）。") : "") + (u50 ? T_("Two machines × 8 GPUs: 50 users each, measured 12/31 (3 Slots × NP 3, 3 rounds, 0 failures). ", "兩台 8 卡：每台 50 人，12/31 整台實測（每卡 3 Slots × NP3，3 輪，失敗 0）。") : T_("8 + 4 GPUs: 70% of the 100 users on the 8-GPU machine, measured 12/31 (3 Slots × NP 3, 3 rounds, 0 failures); the other 30% on the 4-GPU machine, 7.5 per GPU, lighter than 8.75 per GPU on the 8-GPU machine. ", "8 卡＋4 卡：100 人的 70% 放 8 卡那台，12/31 整台實測（每卡 3 Slots × NP3，3 輪，失敗 0）；另外 30% 放 4 卡那台，每卡 7.5 人，比 8 卡那台每卡 8.75 人輕。")) + T_("Extreme first token = p95.", "極端首字取 p95。"))}</p>`; })() : "") + `</div>`;
      return;
    }
    res.innerHTML = `<div style="border:1px solid rgba(232,217,138,.55);border-radius:8px;padding:8px 12px;margin:8px 0">` +
      `<p style="margin:0 0 4px;font-size:18px;font-weight:700;color:#f3ead8">${esc(T_("Conclusion for this setup", "這個配置的結論"))} <span style="font-size:16px;color:#c9bfa9;font-weight:400">${esc(T_("per GPU " + K + " Slot" + (K > 1 ? "s" : "") + " × NP " + P + " = " + upg + " users, " + N + " GPU" + (N > 1 ? "s" : ""), "每卡 " + K + " Slots × NP " + P + "＝" + upg + " 人，" + N + " 卡"))}</span></p>` +
      ln("Verdict: ", "判定：", `<b style="color:${vd[0]}">${esc(vd[1])}</b>`) + ln("Reasons: ", "理由：", why) + ln("Suggestion: ", "建議：", esc(sug)) + `</div>`;
    return;
    /* 測試部 12/30 (David 「這兩邊應該可結合有關聯」): the values put into the formula follow the current selection */
    function subst() { const mods = three ? R.slice(0, 3) : [R[cst.i]], slot = j ? 66048 : 4608, sc0 = (j ? T_("extreme", "極端") : T_("typical", "一般"));
      const head = T_("Values put in (current choice: ", "代入的數值（目前選擇：") + (three ? T_("3 models", "3 模型同卡") : R[cst.i].name) + "・" + sc0 + "・" + (three ? T_("3 models", "3 模型") : K + " Slot" + (K > 1 ? "s" : "")) + " × NP " + P + "・" + N + " GPU" + T_(")", "）");
      const rows = mods.map(r => { const c = j ? r.ext : r.typ, kv = (c.kpt * 1e3 * P * slot) / 1e9, k = three ? 1 : K, ohp = c.oh / 13, sub = k * (c.w + kv + P * ohp);
        return `<tr><th>${esc(r.name)}</th><td>${c.w.toFixed(1)}</td><td>${c.kpt} KB × ${P} × ${slot.toLocaleString("en-US")} = ${kv.toFixed(2)}</td><td>${P} × ${ohp.toFixed(2)} = ${(P * ohp).toFixed(2)}</td><td>× ${k}</td><td><b>${sub.toFixed(1)}</b></td></tr>`; }).join("");
      return `<details class="tst-sub" style="margin-top:6px" open><summary style="font-size:17px;cursor:pointer;color:#e8d98a">${esc(head)}</summary><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:16px;margin-top:4px" class="tst-subt"><thead><tr><th>${esc(T_("Model", "模型"))}</th><th>${esc(T_("Weights (GB)", "權重（GB）"))}</th><th>${esc(T_("KV = KV per token × NP × length per user (GB)", "KV＝每 token KV × NP × 每人長度（GB）"))}</th><th>${esc(T_("Runtime = NP × runtime per user (GB)", "開銷＝NP × 每人開銷（GB）"))}</th><th>${esc(T_("Slots", "Slot 數"))}</th><th>${esc(T_("Per GPU (GB)", "每卡（GB）"))}</th></tr></thead><tbody>${rows}<tr><th>${esc(T_("Total", "合計"))}</th><td colspan="4"></td><td><b style="color:${over ? COL.x : "#f3ead8"}">${tot.toFixed(1)} / 96</b></td></tr></tbody></table></div>${measP()}<p style="font-size:16px;color:#c9bfa9;margin:6px 0 0">${esc(T_("Parameter definitions: 2.1.", "參數定義見 2.1。"))}</p></details>`; }
    /* 測試部 12/30: show the 1 copy × 13 users measurements next to the formula, with the slot-length difference stated */
    function measP() { if (!three && K === 3 && !j) { const m3 = (R[cst.i].meas3 || {})[P]; if (!m3) return ""; if (m3.gb == null) return `<p style="font-size:17px;margin:6px 0 0"><b style="color:#e8d98a">${esc(T_("Measured speed (1 GPU × 3 Slots × NP " + P + "): ", "實測速度（1 GPU × 3 Slots × NP " + P + "）："))}</b>${esc(T_("per user " + m3.v + " tok/s, whole GPU " + m3.agg + " tok/s" + (m3.part ? " (round 2 running)" : "") + "; memory not load-checked yet", "每人 " + m3.v + " tok/s、整卡 " + m3.agg + " tok/s" + (m3.part ? "（第 2 輪中）" : "") + "；顯存尚未載入驗證"))}</p>`; const c = R[cst.i].typ, f = 3 * (c.w + (c.kpt * 1e3 * P * c.slot) / 1e9 + (P * c.oh) / 13), dif = ((f - m3.gb) / m3.gb) * 100;
        return `<p style="font-size:17px;margin:6px 0 0"><b style="color:#e8d98a">${esc(T_("Measured (1 GPU × 3 Slots × NP " + P + "): ", "實測（1 GPU × 3 Slots × NP " + P + "）："))}</b>${esc(m3.load ? T_("load " + m3.load.toLocaleString("en-US") + " / peak " + m3.peak.toLocaleString("en-US") + " MiB (" + m3.gb.toFixed(1) + " GB, 3 rounds, 0 failures)" + (m3.memPart ? " (round 2 running)" : "") + "; formula " + f.toFixed(1) + " GB, ", "載入 " + m3.load.toLocaleString("en-US") + "／高峰 " + m3.peak.toLocaleString("en-US") + " MiB（" + m3.gb.toFixed(1) + " GB，3 輪、失敗 0）" + (m3.memPart ? "（第 2 輪中）" : "") + "；公式 " + f.toFixed(1) + " GB，") : T_("load " + m3.gb.toFixed(1) + " GB; formula " + f.toFixed(1) + " GB, ", "載入 " + m3.gb.toFixed(1) + " GB；公式 " + f.toFixed(1) + " GB，"))}<b style="color:${Math.abs(dif) > 5 ? "#ef8f78" : "#6fdc9a"}">${esc(T_("difference ", "差 ") + (dif >= 0 ? "+" : "") + dif.toFixed(1) + "%")}</b>${m3.v ? esc(T_(" · per user " + m3.v + " tok/s" + (m3.ttft ? ", first token " + m3.ttft + " s" : "") + ", whole GPU " + m3.agg + " tok/s" + (m3.part ? " (round 2 running)" : ""), "・每人 " + m3.v + " tok/s" + (m3.ttft ? "、首字 " + m3.ttft + " 秒" : "") + "、整卡 " + m3.agg + " tok/s" + (m3.part ? "（第 2 輪中）" : ""))) : ""}</p>`; }
      if (three || K !== 1 || P !== 13) return ""; const r = R[cst.i], m = r.meas; if (!m) return "";
      const c = j ? r.ext : r.typ, g = v => (v * 1048576) / 1e9, mm = j ? m.ext : m.typ, ref = g(mm.peak || mm.load), dif = ((c.tot - ref) / ref) * 100, bad = Math.abs(dif) > 5;
      const vals = false ? T_("load " + mm.load.toLocaleString("en-US") + " MiB (" + g(mm.load).toFixed(1) + " GB); no requests sent", "載入 " + mm.load.toLocaleString("en-US") + " MiB（" + g(mm.load).toFixed(1) + " GB）；未送請求")
        : T_("load " + mm.load.toLocaleString("en-US") + " MiB (" + g(mm.load).toFixed(1) + " GB), peak " + mm.peak.toLocaleString("en-US") + " MiB (" + g(mm.peak).toFixed(1) + " GB)", "載入 " + mm.load.toLocaleString("en-US") + " MiB（" + g(mm.load).toFixed(1) + " GB）、高峰 " + mm.peak.toLocaleString("en-US") + " MiB（" + g(mm.peak).toFixed(1) + " GB）");
      const sl = j ? T_("measured length per user 66,304 (ctx 861,952) vs formula 66,048", "實測每人長度 66,304（ctx 861,952），公式用 66,048") : T_("measured length per user 4,864 (ctx 63,232) vs formula 4,608", "實測每人長度 4,864（ctx 63,232），公式用 4,608");
      return `<p style="font-size:17px;margin:6px 0 0"><b style="color:#e8d98a">${esc(T_("Measured (8 GPUs × 1 Slot × NP 13, KV per user split): ", "實測（8 GPU × 1 Slot × NP 13，每人 KV 分開）："))}</b>${esc(vals)}${esc(T_("; formula " + c.tot.toFixed(1) + " GB, ", "；公式 " + c.tot.toFixed(1) + " GB，"))}<b style="color:${bad ? "#ef8f78" : "#6fdc9a"}">${esc(T_("difference " + (dif >= 0 ? "+" : "") + dif.toFixed(1) + "%", "差 " + (dif >= 0 ? "+" : "") + dif.toFixed(1) + "%"))}</b>${esc(T_(" (" + sl + ")", "（" + sl + "）"))}</p>`; }
  }
  function mount(h) { if (h.dataset.on) return; h.dataset.on = "1"; if (!D) { wait.push(h); return; }
    if (h.dataset.tsTubes === "budget") { bShell(h); bDraw(h); budgets.push(h); return; }
    if (h.dataset.tsTubes === "config") { if (!configs.length) Object.assign(cst, best()); cShell(h); cDrawA(h); configs.push(h); return; } shell(h); hosts.push(h); draw(h); }
  function scan(root) { (root || document).querySelectorAll("[data-ts-tubes]").forEach(mount); }
  if (!document.getElementById("tst-css")) document.head.insertAdjacentHTML("beforeend", `<style id="tst-css">${css}</style>`);
  fetch("data/two-scenarios.json", { cache: "no-store" }).then(r => r.json()).then(d => { D = d; if (!D.tubes) return; const w = wait; wait = []; w.forEach(h => { delete h.dataset.on; mount(h); }); scan(); });
  new MutationObserver(() => { scan(); hl(); }).observe(document.documentElement, { childList: true, subtree: true });
  new MutationObserver(() => { hosts.forEach(draw); budgets.forEach(bDraw); configs.forEach(cDrawA); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  const setConfig = o => { Object.assign(cst, o); if (("i" in o || "j" in o) && !("p" in o)) Object.assign(cst, best()); configs.forEach(cDrawA); };
  return { sync, scan, setConfig };
})();
(() => {
  const boxes = document.querySelectorAll("[data-two-scenarios]");
  if (!boxes.length) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const bi = p => `${esc(p[0])}<small class="zhs">${esc(p[1])}</small>`;
  /* request-log summary used by the report cells: per round totals (tok/s only for answers ≥100 tokens), a chart every 10 s from each round's start, and the newest input/output samples */
  const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const pq = (a, q) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.max(0, Math.ceil(q * b.length) - 1))]; };
  const cS = x => (x == null ? "#c9bfa9" : x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"), cT = x => (x == null ? "#c9bfa9" : x <= 5 ? "#6fdc9a" : "#e8c46a"), f1 = x => (x == null ? "—" : (Math.round(x * 10) / 10).toFixed(1));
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
.ts-head1{font-size:24px;font-weight:800;color:#f3ead8;margin:6px 0 12px;line-height:1.35}.ts-sel{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.ts-sel button{font:inherit;font-size:16px;padding:6px 12px;border:1px solid rgba(255,255,255,.3);border-radius:0;background:transparent;color:#f3ead8;cursor:pointer}.ts-sel button.on{border-color:#e8d98a;background:rgba(232,217,138,.16);color:#e8d98a;font-weight:700}.ts-route{border:1px solid #9fd8ff;padding:6px 10px;margin:10px 0 8px;text-align:center;font-size:17px;color:#9fd8ff}.ts-tubes{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}.ts-tb{border:1px solid rgba(255,255,255,.2);padding:6px;text-align:center;min-width:0}.ts-tb .tl{font-size:16px;color:#c9bfa9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ts-tb .tt{font-size:16px;font-weight:700;margin:2px 0}.ts-tb .tf{font-size:16px;color:#9a9a9a}.ts-tube{position:relative;height:230px;border:2px solid rgba(255,255,255,.55);border-top-style:dashed;margin:4px auto;width:56%;max-width:64px;background:rgba(255,255,255,.03)}.ts-tube .sg{position:absolute;left:0;right:0;bottom:0;height:0;transition:height .6s ease,bottom .6s ease}.ts-tube .sg.w{background:#7cb3ff}.ts-tube .sg.k{background:#c39bff}.ts-tube .sg.o{background:#f29ac0}.ts-tube.pd .sg{opacity:.55;background-image:repeating-linear-gradient(45deg,rgba(0,0,0,.35) 0 4px,transparent 4px 9px)}.ts-tube .fr{position:absolute;left:0;right:0;font-size:16px;color:#c9bfa9;text-align:center;line-height:1.1;transition:bottom .6s ease}.ts-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:16px;margin:4px 0}.ts-leg i{display:inline-block;width:14px;height:14px;margin-right:5px;vertical-align:-2px}.ts-res1{font-size:21px;font-weight:700;margin:10px 0 14px}.ts-cellhow{border-left:4px solid #9fd8ff;padding:4px 10px;margin:4px 0 8px;font-size:17px}@media(max-width:640px){.ts-tubes{grid-template-columns:repeat(4,minmax(0,1fr))}.ts-tube{height:160px}.ts-head1{font-size:20px}}.ts-main{width:100%;border-collapse:separate;border-spacing:8px}.ts-main th{font-size:17px;color:#c9bfa9;text-align:left;font-weight:600}.ts-main td.ts-mc{border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:10px 14px;cursor:pointer;vertical-align:top}.ts-main td.ts-mc:hover,.ts-main td.ts-mc.on{border-color:#9fd8ff;background:rgba(159,216,255,.07)}.ts-main .bn{font-size:34px;font-weight:800;line-height:1.1}.ts-main .gw{font-size:17px;font-weight:700;margin-left:8px}.ts-main .sm{display:block;font-size:16px;color:#c9bfa9;margin-top:4px}.ts-main th.mn{font-size:19px;color:#f3ead8;white-space:nowrap}.ts-mhead{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.ts-notes{position:relative;display:inline-block;border:1px solid rgba(232,217,138,.5);border-radius:8px;padding:4px 12px;color:#e8d98a;font-size:16px;cursor:help;outline:none}.ts-notes .ts-nl{display:none;position:absolute;right:0;top:110%;z-index:20;width:min(560px,86vw);background:#1b1e26;border:1px solid rgba(232,217,138,.5);border-radius:10px;padding:10px 14px 10px 30px;color:#f3ead8;font-size:16px;line-height:1.5}.ts-notes:hover .ts-nl,.ts-notes:focus .ts-nl,.ts-notes:focus-within .ts-nl{display:block}.ts-mdet{border:1px solid #9fd8ff;border-radius:10px;padding:10px 14px;margin:4px 0 12px}.ts-mconcl{font-size:19px;font-weight:700;margin:8px 0 14px}@media(max-width:640px){.ts-main .bn{font-size:26px}.ts-main{border-spacing:4px}}.ts-flow{display:flex;gap:10px;align-items:stretch}.ts-flow .ts-src{writing-mode:vertical-rl;font-size:16px;font-weight:700;color:#e8d98a;border:1px solid rgba(232,217,138,.4);border-radius:8px;padding:8px 4px;text-align:center}.ts-lanes{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}.ts-lane{display:flex;align-items:center;gap:8px}.ts-lane span{font-size:16px;color:#9fd8ff;width:52px;flex:none}.ts-track{position:relative;flex:1;height:16px;border-bottom:1px solid rgba(243,239,229,.15);overflow:hidden}.ts-track i{position:absolute;top:3px;left:-40px;height:10px;border-radius:5px;animation:tsGo 3.6s linear infinite}@keyframes tsGo{0%{left:-40px;opacity:0}10%{opacity:1}90%{opacity:1}100%{left:100%;opacity:0}}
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
      setTimeout(() => { initFlow(b); if (D.main) wireMain(b); if (D.tubes) wireTubes(b); }, 60);
      const qlink = `<a href="scenarios-report.html#question-samples">${bi(["Questions →", "題目 →"])}</a>`;
      const navq = here === "research" ? nav : nav.replace('<div class="ts-nav">', '<div class="ts-nav">' + qlink);
      const status = D.status ? `<p>${bi(D.status)}</p>` : `<p>${bi(["Not run yet — question set being generated (question types approved). 4 models × typical / extreme, one model at a time on 8 GPUs, 100 users at once.", "尚未開跑：題庫產生中（題目方向已核准）。4 個模型 × 一般／極端，一次一個模型放滿 8 卡、同時 100 人。"])}</p>`;
      /* measured typical results (test team, relayed by R&D 12/30); grades: tok/s ≥20 green, 10–20 amber, <10 red (David 12/30); first token ≤5 s green, else amber */
      const RS = D.results, gC = x => (x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"), gW = x => (x >= 20 ? ["Excellent", "速度優異"] : x >= 10 ? ["Acceptable", "尚可"] : ["Not recommended", "不建議"]), tC = x => (x <= 5 ? "#6fdc9a" : "#e8c46a");
      const GR = D.grid, gcol = c => (c[1] === "完成" ? "#6fdc9a" : c[1] === "未跑" || c[1] === "—" ? "#9a9a9a" : "#e8c46a");
      const gridHTML = () => !GR ? "" : `<h4 class="ts-h4">${bi(GR.title)}</h4>` + tab([["", ""]].concat(GR.models.map(m => [m, m])), GR.rows.map(r => [bi(r.name)].concat(r.c.map(c => c.v ? `<b style="color:${gC(c.lo)}">${esc(c.v)}</b>` : `<b style="color:${gcol(c)}">${bi(c)}</b>`)))) + `<p><small>${bi(GR.note)}</small></p>`;
      /* David 12/30 「描述清楚每個問題如何進行到哪幾張卡 需要一張圖呈現 可以是動態的」: replay of one measured round (send/end time and GPU of every request) */
      const FL = D.flow, replayHTML = () => !FL ? "" : `<h4 class="ts-h4">${bi(FL.title)}</h4><ul>${FL.how.map(x => `<li>${bi(x)}</li>`).join("")}</ul>` +
        `<div class="ts-rp" data-src="${esc(FL.file)}" data-rnd="${esc(FL.rnd)}"><canvas width="1200" height="430" style="width:100%;height:auto;display:block;background:#14161c !important;border-radius:8px"></canvas>` +
        `<p class="ts-flow-ctl"><button type="button" class="ts-fl-btn">${bi(["Pause", "暫停"])}</button> <span class="ts-fl-t"></span></p>` +
        `<p><small><span style="color:#e8c46a">■</span> ${bi(["long text (look up the SOP)", "長文本（查 SOP）"])}　<span style="color:#9fd8ff">■</span> ${bi(["general chat (tool call)", "一般對話（工具呼叫）"])}　${bi(FL.src)}</small></p></div>`;
      /* R&D 12/30 (David 「請呈現清楚四個 model 兩個情境」「這個視覺看不懂」): one 4 × 2 main table, one big number per cell; click a cell for its details; explanations in the Notes corner */
      const MN = D.main, gw = x => (x >= 20 ? ["Excellent", "速度優異"] : x >= 10 ? ["Acceptable", "尚可"] : ["Not recommended", "不建議"]);
      const mainHTML = () => !MN ? "" : (TB ? `<p class="ts-head1">${bi(TB.head)}</p>` : "") + `<div class="ts-mhead"><h4 class="ts-h4" style="margin:0">${bi(MN.title)}</h4><span class="ts-notes" tabindex="0">${bi(["Notes ⓘ", "Notes 備註 ⓘ"])}<ul class="ts-nl">${MN.notes.map(x => `<li>${bi(x)}</li>`).join("")}</ul></span></div>` +
        `<div class="table-wrap"><table class="ts-main"><thead><tr><th>${bi(["Model", "模型"])}</th>${MN.cols.map(c => `<th>${bi(c)}</th>`).join("")}</tr><tr><th></th><th colspan="2" style="font-size:16px;font-weight:400">${bi(MN.big)}</th></tr></thead><tbody>` +
        MN.rows.map((r, i) => `<tr><th class="mn">${esc(r.name)}</th>` + [r.typ, r.ext].map((c, j) => c.x ? extCell(c.x, i, j) : c.pending ? `<td class="ts-mc" data-i="${i}" data-j="${j}"><b style="color:#9a9a9a;font-size:19px">${bi(c.pending)}</b></td>` :
          `<td class="ts-mc" data-i="${i}" data-j="${j}"><span class="bn" style="color:${gC(c.v)}">${c.v.toFixed(1)}</span><span class="gw" style="color:${gC(c.v)}">${bi(gw(c.v))}</span>${c.warn ? `<span class="sm" style="color:#e8c46a">${bi(c.warn)}</span>` : ""}<span class="sm">${bi([(c.cps ? "≈ " + c.cps + " characters/s · " : "") + "First token p95 " + (c.ttftS || c.ttft) + " s · about " + c.users + " users per machine (old ≥12 bar, estimate)", (c.cps ? "約 " + c.cps + " 字／秒・" : "") + "首字 p95 " + (c.ttftS || c.ttft) + " 秒・一台約 " + c.users + " 人（舊門檻 ≥12，推估）"])}</span></td>`).join("") + "</tr>").join("") +
        `</tbody></table></div>` + MN.rows.map((r, i) => [0, 1].map(j => `<div class="ts-mdet" data-k="${i}-${j}" hidden>${mainDet(i, j)}</div>`).join("")).join("");
      /* R&D 12/30 extreme 30 / 70 measured (3 models): chat and long text ranges over 3 rounds; grade word from R&D; chat first token far above 5 s */
      const GX = { g: "#6fdc9a", o: "#e8c46a", r: "#ef8f78" };
      const extCell = (x, i, j) => `<td class="ts-mc" data-i="${i}" data-j="${j}"><span class="bn" style="color:${GX[x.gc]};font-size:22px">${esc(x.chat)}</span><span class="gw" style="color:${GX[x.gc]}">${bi(x.g)}</span>` +
        `<span class="sm" style="color:#9fd8ff">${bi(["Comparison: chat / long text in separate Slots (12/30, not the main design)", "對照：對話／長文本分開 Slot（12/30，非主設計）"])}</span><span class="sm">${bi(["chat (64K) · long text " + x.long, "對話（64K）・長文本 " + x.long])}</span><span class="sm" style="color:#ef8f78">${bi(["Chat first token p95 " + x.tc + " s, far above 5 s", "對話首字 p95 " + x.tc + " 秒，遠超過 5 秒"])}</span><span class="sm">${bi(["Per GPU " + x.gb + " GB measured (formula " + x.pred + ")", "每卡 " + x.gb + " GB 實測（公式 " + x.pred + "）"])}</span></td>`;
      const extDet = (r, x) => `<b style="font-size:19px">${esc(r.name)}・${bi(MN.cols[1])}</b><p class="ts-cellhow">${bi(["How this cell is tested: per GPU 2 Slots, chat NP 4 (64K) + long text NP 9 (16K); 8 GPUs, 104 users; 3 rounds", "這格怎麼測：每卡 2 Slots，對話 NP 4（64K）＋長文本 NP 9（16K）；8 卡 104 人；3 輪"])}</p>` +
        tab([["", ""], ["Per-user tok/s (3 rounds)", "每人 tok/s（三輪）"], ["First token p95", "首字 p95"]], [[bi(["Chat 64K", "對話 64K"]), `<b style="color:${gC(x.clo)}">${esc(x.chat)}</b>`, `<b style="color:#e8c46a">${esc(x.tc)} s</b>`], [bi(["Long text 16K", "長文本 16K"]), `<b style="color:${gC(x.llo)}">${esc(x.long)}</b>`, `<b style="color:#e8c46a">${esc(x.tl)} s</b>`]]) +
        `<p>${bi(["GPU memory per card: " + x.gb + " GB measured, formula " + x.pred + " GB", "每卡顯存：實測 " + x.gb + " GB，公式 " + x.pred + " GB"])}</p>`;
      const mainDet = (i, j) => { const r = MN.rows[i], c = j ? r.ext : r.typ; if (c.x) return extDet(r, c.x); if (c.pending) return `<b>${esc(r.name)}・${bi(MN.cols[j])}</b><p class="ts-cellhow">${bi(["How this cell will be tested: 8 GPUs, about 12.5 users per GPU, chat 64K + long text 16K, 3 rounds", "這格怎麼測：8 卡、每卡約 12.5 人、對話 64K＋長文本 16K、3 輪"])}</p><p>${bi(c.pending)}</p>`;
        const Lr = (RS.long.rows || []).find(x => x.name === r.name), Sr = (RS.rows || []).find(x => x.name === r.name), rw = [];
        if (Lr && Lr.tok) rw.push([bi(["Long answers", "長回答版"]), Lr.tok.map((x, k) => `${esc(Lr.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("　"), Lr.p95.map((x, k) => `${esc(Lr.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(1)} s</b>`).join("　"), esc(Lr.outlen) + " · " + esc(Lr.cut)]);
        if (Sr && Sr.tok) rw.push([bi(["Short answers", "短回答版"]), Sr.tok.map((x, k) => `${esc(Sr.rounds[k])} <b style="color:${gC(x)}">${x.toFixed(1)}</b>`).join("　"), Sr.p95.map((x, k) => `${esc(Sr.rounds[k])} <b style="color:${tC(x)}">${x.toFixed(1)} s</b>`).join("　"), "—"]);
        const mo = (D.models || []).find(x => x.name === r.name), code = mo ? mo.cell + D.rows[j].cell + (j ? "" : "-longans") : "";
        return `<b style="font-size:19px">${esc(r.name)}・${bi(MN.cols[j])}</b><p class="ts-cellhow">${bi(["How this cell is tested: 8 GPUs, about 12.5 users per GPU (100 in all), " + (j ? "chat 64K + long text 16K" : "chat 4K + long text 4K") + ", 3 rounds, long answers", "這格怎麼測：8 卡、每卡約 12.5 人（共 100 人）、" + (j ? "對話 64K＋長文本 16K" : "對話 4K＋長文本 4K") + "、3 輪、長回答版"])}<br><small style="color:#9a9a9a">${esc(code)}</small></p>` + tab([["Version", "版本"], ["Per-user tok/s by round", "每人 tok/s（各輪）"], ["First token p95 by round", "首字 p95（各輪）"], ["Long-text output · cut at 512", "長文本輸出・寫到 512"]], rw) +
          `<p>${bi(["GPU memory peak per card: ", "每卡顯存高峰："])}${Lr && Lr.vram ? esc(Lr.vram) : "—"}${Sr ? `　${bi(["predicted (before run) ", "預測（開跑前）"])}${Sr.pred.toFixed(1)} GB　<span style="color:#6fdc9a">${bi(["12/28 load fit ", "12/28 載入實測擬合 "])}${Sr.fit.toFixed(1)} GB</span>` : ""}</p>` +
          (Lr && Lr.warn ? `<p style="color:#e8c46a">${bi(Lr.warn)}</p>` : "") + `<p><a href="hpe2-retest-report.html#two-scenarios">${bi(["Example questions and answers, charts per round →", "範例題目與回答、各輪圖表 →"])}</a></p>`; };
      /* R&D 12/30 (David 「那邊要有呈現八卡的圖 能選擇不同 model 每個 model 可選擇這兩種情境」「選擇後卡（如一個中空管）就會塞入模型容量 權重 跟 KV」):
         8 hollow tubes (96 GB each) fill from the bottom with weights, KV cache and runtime for the chosen model and scenario */
      const TB = D.tubes, TS = { i: 1, j: 0 };
      const tubesHTML = () => (TB ? '<div data-ts-tubes="single"></div>' : "");
      const fillTubes = () => { if (window.TSTubes) window.TSTubes.sync(TS.i, TS.j); };
      const wireTubes = () => {};
      const wireMain = b => b.querySelectorAll(".ts-main td.ts-mc").forEach(td => td.onclick = () => { const on = td.classList.contains("on"); b.querySelectorAll(".ts-main td.on").forEach(x => x.classList.remove("on")); b.querySelectorAll(".ts-mdet").forEach(x => (x.hidden = true)); if (on) return; td.classList.add("on"); if (TB) { TS.i = +td.dataset.i; TS.j = +td.dataset.j; fillTubes(b); } const p = b.querySelector(`.ts-mdet[data-k="${td.dataset.i}-${td.dataset.j}"]`); if (p) p.hidden = false; });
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
        `<p class="ts-leg"><i class="l"></i>${bi(["Long text " + L.long + " (9 Slots)", "長文本 " + L.long + "（9 個位置）"])}　<i class="c"></i>${bi(["General chat " + L.chat + " (4 Slots)", "一般對話 " + L.chat + "（4 個位置）"])}　<i class="e"></i>${bi(["Free", "空位"])}</p>` +
        `<p>${bi(["100 users on 8 GPUs: each GPU has 13 Slots (9 long text + 4 chat), 104 Slots in all, 100 in use. Diagram of the setting, not a measurement.", "100 人分到 8 張卡：每卡 13 個位置（長文本 9＋對話 4），共 104 個，用 100 個。這是設定示意，不是實測。"])}</p>`; };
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
        b.innerHTML = mainHTML() + tubesHTML() + `<details class="ts-more"><summary>${bi(["Details and notes (click)", "明細與說明（點開）"])}</summary>` + status + resHTML() + replayHTML() + `</details>` + `<details class="ts-more"><summary>${bi(["Each cell: per-round charts, input / output examples (click)", "各格明細：各輪圖表、輸入／輸出範例（點開）"])}</summary>` + cellsHTML() + `</details>` + navq;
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
            const sp = x => (x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"), tt = x => (x <= 5 ? "#6fdc9a" : "#e8c46a"), cv = (x, f) => (x == null ? "—" : `<b style="color:${f(x)}">${esc(x)}</b>`);
            const kinds = Object.keys(R).filter(k => R[k] && typeof R[k] === "object");
            d.querySelector(".ts-out").innerHTML = tab([["Kind", "類別"], ["Requests (ok)", "請求數（成功）"], ["Per-user tok/s p50 / slowest", "每人 tok/s 中位數／最慢"], ["First token p50 / p95 (s)", "首字 p50／p95（秒）"], ["Input / output tokens p50 · cut at 512", "輸入／輸出 token 中位數・寫到 512"], ["Peak GPU memory per card", "每卡顯存高峰"]],
              kinds.map(k => { const r = R[k]; return [bi(K[k] || [k, k]), n0(r.requests) + " (" + n0(r.ok) + ")", cv(r.tok_s_p50, sp) + " / " + cv(r.tok_s_min, sp), cv(r.ttft_p50_s, tt) + " / " + cv(r.ttft_p95_s, tt), n0(r.input_tokens_p50) + " / " + n0(r.output_tokens_p50) + " · " + n0(r.cut_at_512_pct) + "%", n0(r.peak_vram_gb) + " GB"]; })) +
              `<p><small>${bi(["Examples: 3 per kind, the ones whose input length is closest to the median. Answers are the model's own output.", "範例：每類 3 題，挑輸入長度最接近中位數的；回答為模型原文。"])}</small></p>` +
              Object.keys(EX).map(k => (EX[k] || []).map(x => `<details><summary>${bi(K[k] || [k, k])}：${esc(x.question || "")}</summary><p><small>${esc([x.input_tokens + " in", x.output_tokens + " out", x.cut_at_512 ? "cut at 512" : "ended", "TTFT " + x.ttft_s + " s", x.tok_s + " tok/s", "cache_n " + x.cache_n].join(" · "))}</small></p>${x.document_head ? `<p><small>${esc(x.document_head.slice(0, 160))}…</small></p>` : ""}<pre class="ts-pre">${esc(x.answer || "")}</pre></details>`).join("")).join("");
            /* R&D 12/30: every page uses one prediction source, the formula file saved before the run (sha e4046ad5), not the output file's */
            const pk = PR && PR.typical ? Object.keys(PR.typical).find(x => d.dataset.cell.startsWith(x + "-typical")) : null;
            if (pk && F2.vram && F2.vram.measured_peak_gb != null) { const p0 = Number(PR.typical[pk]), m0 = Number(F2.vram.measured_peak_gb); F2.vram = Object.assign({}, F2.vram, { predicted_gb: p0.toFixed(1), diff_pct: Math.round(((m0 - p0) / p0) * 1000) / 10, red: Math.abs((m0 - p0) / p0) > 0.1, why: null }); }
            const fr = (k, en, zh, u) => { const f = F2[k]; if (!f) return null; const col = f.red ? "#ef8f78" : "#6fdc9a", pv = f.predicted_gb != null ? f.predicted_gb : f.predicted_tok_s, mv = f.measured_peak_gb != null ? f.measured_peak_gb : (f.measured_p50 != null ? f.measured_p50 + " / " + f.measured_min : null);
              return [bi([en, zh]) + (f.formula ? `<br><small>${esc(f.formula)}</small>` : ""), n0(pv) + u, n0(mv) + u, `<b style="color:${col}">${f.diff_pct > 0 ? "+" : ""}${n0(f.diff_pct)}%</b>` + (f.why ? `<br><small>${esc(f.why)}</small>` : "")]; };
            const rows = [fr("vram", "GPU memory per card", "每卡顯存", " GB"), fr("speed", "Speed (per-user tok/s)", "速度（每人 tok/s）", "")].filter(Boolean);
            if (rows.length) { const fb = d.querySelector(".ts-fm"); if (fb) fb.innerHTML = tab([["Item", "項目"], ["Prediction (saved before run)", "預測（開跑前存檔）"], ["Measured", "實測"], ["Gap", "差多少"]], rows); }
          }).catch(() => {});
        })());
        return;
      }
      if (mode === "brief") { b.innerHTML = mainHTML() + tubesHTML() + `<details class="ts-more"><summary>${bi(["Details and notes (click)", "明細與說明（點開）"])}</summary>` + status + resHTML() + replayHTML() + `</details>` + navq; return; }
      b.innerHTML = mainHTML() + tubesHTML() + `<details class="ts-more"><summary>${bi(["Details and notes (click)", "明細與說明（點開）"])}</summary>` + status + resHTML() + replayHTML() + `</details>` + nav + `<details class="ts-more"><summary>${bi(["Test method (click)", "測試方法（點開）"])}</summary><p>${bi(D.lead)}</p>` +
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
