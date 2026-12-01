/* Memory Budget, joined with Customize "Use" (David 2026-12-01: 「memory budget 跟外面 Use 計算重疊…整合在一塊，過多的細節不用呈現」).
   People, at-once %, scenario and models come from Use (browser storage aiso.*, written by customize.js); only Memory Budget's own
   settings (KV precision, runtime, headroom, usable %) are set here (aiso.mb.*) and Use reads them back, so both pages show ONE number.
   Arithmetic = SizingCore.useBudgets (the same function Use uses). The old detailed calculator stays below, folded ("Advanced"). */
(function () {
  "use strict";
  const C = window.SizingCore; if (!C || !C.useBudgets) return;
  const $ = id => document.getElementById(id);
  const f1 = (n, d = 1) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
  const D = C.USE_DEF;
  const SET = [
    { k: "kvBits", en: "KV cache precision", zh: "KV 精度", def: D.kvBits, opts: [[16, "16-bit (FP16)"], [8, "8-bit (FP8)"]], tip: "8-bit halves the KV cache; quality must be checked. 8-bit 可少一半 KV，品質需自行驗證。" },
    { k: "runtime", en: "Runtime per model (GB)", zh: "每個模型 Runtime", def: D.runtimeGB, min: 0, max: 100, step: 1, tip: "CUDA context, buffers, activations; not weights or KV. 不含權重與 KV 的固定開銷。" },
    { k: "headroom", en: "Safety headroom (%)", zh: "安全餘裕", def: D.headroomPct, min: 0, max: 100, step: 1, tip: "Buffer for peaks and fragmentation, 10–20% suggested. 建議 10～20%。" },
    { k: "usable", en: "Usable per GPU (%)", zh: "每卡可用", def: D.usable, min: 50, max: 100, step: 1, tip: "Used by Recommended machines, not by the memory total. 只影響推薦機台的張數。" }
  ];
  const val = s => { const r = read("aiso.mb." + s.k), v = Number(r); const ok = r !== null && r !== "" && isFinite(v) && (s.opts ? s.opts.some(o => o[0] === v) : v >= s.min && v <= s.max); return ok ? v : s.def; };

  function use() {
    const people = Number(read("aiso.people")) || 500, at = Number(read("aiso.peak"));      // same start as Use: 500 people until another number is typed (#364)
    const pct = at > 0 && at <= 100 ? at : D.peak, np = people >= 1 ? Math.max(1, Math.ceil(people * pct / 100)) : 0;
    const sid = read("aiso.scenario") || "typ", scn = C.USE_SCN.find(x => x.id === sid) || C.USE_SCN[2];
    let ids; try { ids = JSON.parse(read("aiso.models") || "null"); } catch (e) { ids = null; }
    const ms = C.useModels();
    if (!Array.isArray(ids) || !ids.length) ids = C.USE_VIS.slice();      // same default as Use: the VIS example
    ids = ids.filter(id => ms.some(m => m.id === id));
    if (read("aiso.modelMode") === "single") ids = ids.slice(0, 1);
    if (!ids.length) ids = ["gemma4-26b"];
    const quant = read("aiso.quant") === "q8" ? "q8" : "q4km";
    return { people, pct, np, scn, ids, quant };
  }

  function drawSettings() {
    $("szuSet").innerHTML = SET.map(s => {
      const v = val(s), inner = s.opts
        ? `<select data-k="${s.k}" autocomplete="off">${s.opts.map(o => `<option value="${o[0]}"${o[0] === v ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`
        : `<input data-k="${s.k}" type="number" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}" autocomplete="off">`;
      return `<label title="${s.tip}"><span>${s.en}<small class="zhs">${s.zh}</small></span>${inner}</label>`;
    }).join("") + `<button type="button" id="szuReset">Reset<small class="zhs">恢復預設</small></button>`;
  }

  function render() {
    const u = use(), st = Object.fromEntries(SET.map(s => [s.k, val(s)]));
    const sc = u.scn, models = u.ids.length;
    $("szuFrom").innerHTML = [
      u.people >= 1 ? `${f1(u.people, 0)} people<small class="zhs">人</small>` : `People not set<small class="zhs">未填人數</small>`,
      `NP ${u.np || "—"}<small class="zhs">${u.people >= 1 ? f1(u.people, 0) + " × " + u.pct + "%" : "同時請求"}</small>`,
      `${sc.en} ${sc.k}K<small class="zhs">${sc.zh}</small>`,
      `${models} model${models > 1 ? "s" : ""}<small class="zhs">模型</small>`,
      `${u.quant === "q8" ? "Q8_0" : "Q4_K_M"}<small class="zhs">權重精度</small>`
    ].map(t => `<span>${t}</span>`).join("");
    $("szuSetSum").textContent = `KV ${st.kvBits === 8 ? "FP8" : "FP16"} · Runtime ${st.runtime} GB · Headroom ${st.headroom}% · Usable ${st.usable}%`;
    if (!u.np) {
      $("szuTotal").innerHTML = `<span class="szu-wait">Enter people in Use first<small class="zhs">請先在 Use 輸入人數</small></span>`;
      $("szuTab").innerHTML = ""; return;
    }
    let shares = {}; try { shares = JSON.parse(localStorage.getItem("aiso.shares") || "{}") || {}; } catch (e) {}
    const list = C.useBudgets({ np: u.np, k: sc.k, ids: u.ids, quant: u.quant, kvBits: st.kvBits, runtimeGB: st.runtime, headroomPct: st.headroom, shares });
    const sum = k => list.reduce((a, x) => a + (k ? x.b[k] : x.total), 0);
    $("szuTotal").innerHTML = `<span>Total<small class="zhs">總計</small></span><b>${f1(sum(), 0)} GB</b><em>NP ${u.np} · ${sc.k}K · ${u.quant === "q8" ? "Q8_0" : "Q4_K_M"} · KV ${st.kvBits === 8 ? "FP8" : "FP16"}</em>`;
    const cell = (v, real) => `<span>${f1(v)} GB${real === false ? '<small class="zhs">估</small>' : ""}</span>`;
    $("szuTab").innerHTML = `<div class="szu-r szu-hd" role="row"><span>Model<small class="zhs">模型</small></span><span>NP</span><span>Weights<small class="zhs">權重</small></span><span>KV cache</span><span>Runtime</span><span>Headroom<small class="zhs">餘裕</small></span><span>Subtotal<small class="zhs">小計</small></span></div>` +
      list.map(x => `<div class="szu-r" role="row" title="${x.b.w.real ? "Weights: real " + (u.quant === "q8" ? "Q8_0" : "Q4_K_M") + " file size 實際檔案大小" : "Weights: estimated from parameters 依參數量估算"} · KV ${f1(x.b.perReq, 2)} GB per request × ${x.np}"><span>${x.name}</span><span>${x.np}</span>${cell(x.b.weights, x.b.w.real)}${cell(x.b.kv)}${cell(x.b.runtime)}${cell(x.b.headroom)}<span><b>${f1(x.total)} GB</b></span></div>`).join("") +
      (list.length > 1 ? `<div class="szu-r szu-sum" role="row"><span>Total<small class="zhs">合計</small></span><span>${u.np}</span>${cell(sum("weights"))}${cell(sum("kv"))}${cell(sum("runtime"))}${cell(sum("headroom"))}<span><b>${f1(sum())} GB</b></span></div>` : "");
  }

  $("szuSet").addEventListener("change", e => {
    const el = e.target.closest("[data-k]"); if (!el) return;
    const s = SET.find(x => x.k === el.dataset.k), v = Number(el.value);
    if (s.opts ? s.opts.some(o => o[0] === v) : isFinite(v) && v >= s.min && v <= s.max) write("aiso.mb." + s.k, v); else el.value = val(s);
    render();
  });
  $("szuSet").addEventListener("click", e => {
    if (!e.target.closest("#szuReset")) return;
    SET.forEach(s => { try { localStorage.removeItem("aiso.mb." + s.k); } catch (x) {} });
    drawSettings(); render();
  });
  /* Use changed in another tab: follow it */
  window.addEventListener("storage", e => { if (e.key && e.key.indexOf("aiso.") === 0) { drawSettings(); render(); } });
  /* the folded old calculator: lay it out again when opened */
  const adv = $("szAdv");
  if (adv) adv.addEventListener("toggle", () => { if (adv.open) { window.dispatchEvent(new Event("resize")); if (window.SizingMulti) window.SizingMulti.render(); } });
  drawSettings(); render();
})();
