/* Customize one-pager: sticky table of contents, the questionnaire frame, and the machine selection
   (A use: people, scenario, model -> B memory budget -> C recommended machines). Arithmetic from sizing-core.js. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* frames: load when near the viewport, then follow the content height.
     The height is measured from the page's own content, not from the frame's window: a page that is "100% of the window high" would otherwise keep growing the frame. */
  function contentHeight(d) {
    var w = d.defaultView, h = 0;
    Array.prototype.forEach.call(d.body.children, function (c) {
      if (/^(SCRIPT|STYLE|LINK)$/.test(c.tagName)) return;
      var cs = w.getComputedStyle(c); if (cs.display === "none" || cs.position === "fixed") return;
      h = Math.max(h, c.getBoundingClientRect().bottom + w.scrollY);
    });
    return Math.ceil(h);
  }
  function fit(f) {
    try {
      var d = f.contentDocument; if (!d || !d.body) return;
      var h = contentHeight(d);
      if (h > 120 && Math.abs(h + 8 - f.offsetHeight) > 3) { f.style.height = h + 8 + "px"; holdTarget(); }
      if (!f._ro && window.ResizeObserver) { f._ro = new ResizeObserver(function () { fit(f); }); f._ro.observe(d.body); }
      var p = f.parentNode.querySelector(".cz-load"); if (p) p.parentNode.removeChild(p);
    } catch (e) {}
  }
  /* keep the clicked step on screen while the frames above it settle; any scroll by the reader cancels it */
  var target = null, until = 0;
  function holdTarget() { if (target && Date.now() < until) { var s = document.getElementById(target); if (s) s.scrollIntoView({ block: "start" }); } }
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) { window.addEventListener(t, function (e) { if (!(e.target && e.target.closest && e.target.closest("#czToc"))) target = null; }, { passive: true }); });
  function open(f) { if (f.dataset.src && !f.src) { f.addEventListener("load", function () { fit(f); setTimeout(function () { fit(f); }, 800); }); f.src = f.dataset.src; } }
  var frames = $$(".cz-frame");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { open(e.target); io.unobserve(e.target); } }); }, { rootMargin: "700px 0px" });
    frames.forEach(function (f) { io.observe(f); });
  } else frames.forEach(open);
  /* table of contents: click scrolls, scrolling highlights */
  var links = $$("#czToc a"), secs = $$(".cz-sec");
  links.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); custOff(); var s = document.getElementById(a.dataset.t); if (s) { frames.forEach(open); target = a.dataset.t; until = Date.now() + 3000; s.scrollIntoView({ block: "start" }); history.replaceState(null, "", "#" + a.dataset.t); } }); });
  /* customer row (David 2026-12-07): the top row is the general calculator; customer cases live in their own row underneath.
     Choosing a customer shows only that customer's block; choosing a general step brings the general view back. */
  var visPhaseNumber = 1;
  function phaseFromHash(hash) {
    if (hash === "#plan" || hash === "#plan-phase-1" || /^#plan-(s1|dept-[a-z0-9-]+)$/.test(hash)) return 1;      /* Slot report links straight to the Use Case table / one department row (David 2026-12-11) */
    if (hash === "#plan-phase-2") return 1;   /* David 12/28 「phase2 先不評估 不能點擊」 */
    return 0;
  }
  function custOn(id, phase) {
    var sec = document.getElementById(id); if (!sec) return;
    document.querySelector("main.cz").classList.add("cz-custmode"); sec.hidden = false;
    $$("#czCust button").forEach(function (b) { var on = b.dataset.c === id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    links.forEach(function (a) { a.classList.remove("on"); });
    var already = id === "plan" && document.querySelector("main.cz-custmode") && !sec.hidden && sec.dataset.shown === "1";
    if (id === "plan") {
      var y = window.scrollY;
      visPhaseNumber = phase || 1;
      drawPlanTables();
      /* switching Phase 1 / Phase 2: same layout, other numbers; keep the reader where they are */
      if (already) { window.scrollTo(0, y); return; }
      sec.dataset.shown = "1";
    }
    sec.scrollIntoView({ block: "start" });
    if (id !== "plan" || !phaseFromHash(location.hash)) history.pushState(null, "", "#" + id);
  }
  function custOff() {
    var m = document.querySelector("main.cz"); if (!m || !m.classList.contains("cz-custmode")) return;
    m.classList.remove("cz-custmode"); $$(".cz-cust").forEach(function (x) { x.hidden = true; x.dataset.shown = ""; });
    $$("#czCust button").forEach(function (b) { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); });
  }
  /* keep the Customers row pinned right under the General row */
  function pinCust() { var t = $("#czToc"), c = $("#czCust"); if (!t || !c) return; c.style.top = (parseFloat(getComputedStyle(t).top) || 0) + t.offsetHeight + "px"; }
  pinCust(); window.addEventListener("resize", pinCust);
  $("#czCust").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-c]"); if (!b) return;
    if (b.classList.contains("on")) {
      custOff();
      history.pushState(null, "", "#start");
      window.scrollTo(0, 0);
      mark();
    } else custOn(b.dataset.c);
  });
  function mark() {
    if (document.querySelector("main.cz-custmode")) return;
    var cur = secs[0], y = 88 + (document.getElementById("czToc").offsetHeight || 60) + 40;
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s; });
    links.forEach(function (a) { a.classList.toggle("on", a.dataset.t === cur.dataset.s); });
  }
  window.addEventListener("scroll", mark, { passive: true }); mark();
  /* opened from the Customize menu (customize.html#memory): go to that step and hold it while the frame above settles; old step names still work */
  var OLD = { needs: "start", select: "use", inputs: "use", users: "use", scenario: "use", fit: "memory", speed: "machines", prove: "machines" };
  var h0 = (location.hash || "").slice(1); h0 = OLD[h0] || h0;
  var initialPhase = phaseFromHash(location.hash);
  /* #plan-s1 / #plan-dept-<slug>: after the plan is drawn, bring that table or row into view and mark the row */
  function planJump() {
    var id = (location.hash || "").slice(1); if (!/^plan-(s1|dept-)/.test(id)) return;
    var go = function () {
      var el = document.getElementById(id); if (!el) return false;
      Array.prototype.forEach.call(document.querySelectorAll("tr.cz-hit"), function (x) { x.classList.toggle("cz-hit", false); });
      var tr = el.closest("tr"); if (tr) tr.classList.add("cz-hit");
      (tr || el).scrollIntoView({ block: tr ? "center" : "start" }); return true;
    };
    if (!go()) setTimeout(go, 400);
  }
  if (initialPhase) { setTimeout(function () { custOn("plan", initialPhase); planJump(); setTimeout(planJump, 800); }, 0); h0 = ""; }
  window.addEventListener("hashchange", function () {
    var phase = phaseFromHash(location.hash);
    if (phase) { custOn("plan", phase); planJump(); return; }
    if (!document.querySelector("main.cz-custmode")) return;
    custOff();
    var step = document.getElementById(location.hash.slice(1));
    if (step) step.scrollIntoView({ block: "start" });
    mark();
  });
  if (h0 && document.getElementById(h0)) { frames.forEach(open); target = h0; until = Date.now() + 4000; history.replaceState(null, "", "#" + h0); holdTarget(); }

  /* ---------- 2. machine selection ---------- */
  var C = window.SizingCore; if (!C) return;
  var P = "aiso.people", K = "aiso.peak", S = "aiso.scenario", M = "aiso.models", MM = "aiso.modelMode";
  var pe = $("#czPeople"), pe2 = $("#czPeople2"), pk = $("#czPeak"), out = $("#czOut");
  /* two phases (David 2026-12-07: Phase 1 500, Phase 2 4000); PHASE = the one the detail sections show */
  var P2 = "aiso.people2", PHASE = 1;
  function people(ph) { return Number((ph || PHASE) === 2 ? pe2.value : pe.value) || 0; }
  var TESTED = { rtxpro6000: 1, aiso1: 1, b60: 1, b70: 1 };
  /* runtime / headroom / usable / KV precision: Memory Budget "Settings" (aiso.mb.*), defaults otherwise */
  var mbNum = function (k, d, lo, hi) { var r = null; try { r = localStorage.getItem("aiso.mb." + k); } catch (e) {} var v = Number(r); return r !== null && r !== "" && isFinite(v) && v >= lo && v <= hi ? v : d; };
  var D0 = C.USE_DEF, DEF_PEAK = D0.peak, RUNTIME = mbNum("runtime", D0.runtimeGB, 0, 100), HEAD = mbNum("headroom", D0.headroomPct, 0, 100), USABLE = mbNum("usable", D0.usable, 50, 100), KVB = mbNum("kvBits", D0.kvBits, 8, 16), QUANT = D0.quant;
  var Q = "aiso.quant"; try { if (localStorage.getItem(Q) === "q8") QUANT = "q8"; } catch (e) {}
  var qLabel = function () { return QUANT === "q8" ? "Q8_0" : "Q4_K_M"; };
  /* scenario -> context per request (upper end of the typical input range) */
  var SCN = C.USE_SCN, GEMMA26 = C.GEMMA26;
  var ORDER = C.USE_ORDER;
  var ALL = [GEMMA26].concat(C.VIS_MODELS, C.MODELS.filter(function (m) { return m.id !== "custom"; }));
  /* measured speed: RTX PRO 6000, ONE GPU, llama.cpp, Q4_K_M baseline (KV f16), NP 1/2/4/5, input 4K/8K/16K, output 1K, median of 3 */
  var MEAS_FILE = "data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json", MEAS_ID = { "gemma4-26b": "gemma26", "gemma4-31b": "gemma31", "laguna-xs-21": "laguna", "nemotron-35-30b": "nemotron" };
  var GPU_PER = 8;
  var COLORS = ["#d9cb8f", "#4fd1b0", "#8ab4ff", "#e79a9a", "#b79ae7", "#9ad6e7", "#e7c19a", "#a7e79a"];
  var MODELS = C.useModels();      /* case first, then the PRO6000-tested models; real Q4_K_M / Q8_0 file sizes */
  var nameOf = function (m) { return m.name.replace(/（.*?）/g, ""); };
  var moe = function (m) { return /MoE|A\d+B/.test(m.name); };

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} }
  function f1(n, d) { d = d == null ? 1 : d; return Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function peak() { var p = Number(pk.value); return p > 0 && p <= 100 ? p : caseOn() ? CASE.peak : DEF_PEAK; }   /* case case: peak 20% (David 2026-12-18: normal 10%, peak 20%, size for the peak; was 15% / 30%); other customers keep 10% */
  function np() { var n = people(); return n >= 1 ? Math.max(1, Math.ceil(n * peak() / 100)) : 0; }
  function scn() { var id = read(S) || "longdoc"; for (var i = 0; i < SCN.length; i++) if (SCN[i].id === id) return SCN[i]; return SCN[2]; }
  function mode() { return read(MM) === "single" ? "single" : "multi"; }      /* default: multiple models (case example) */
  function picked() {
    var ids; try { ids = JSON.parse(read(M) || "null"); } catch (e) { ids = null; }
    if (!Array.isArray(ids) || !ids.length) ids = C.USE_VIS.slice();      /* default example: customer case (case) */
    ids = ids.filter(function (id) { return MODELS.some(function (m) { return m.id === id; }); });
    if (mode() === "single") ids = ids.slice(0, 1);
    return ids.length ? ids : ["gemma4-26b"];
  }

  /* b. scenario cards */
  var WORKFORCE = "department-mix";
  function workforceMode() { return read(S) === WORKFORCE && window.InputTokenSizing && window.InputTokenSizing.data; }

  function drawScn() {
    var cur = scn();
    $("#czScn").innerHTML = SCN.map(function (x) {
      var on = !workforceMode() && cur.id === x.id;
      /* same list as benchmark-hub "Input token category"; longer than the tested 16K -> ⚠, the reason in the tooltip */
      var tip = (x.basis ? x.basis[0] + " " : "") + (x.k > 16 ? "Speed is tested at 4K / 16K only 速度只測到 4K／16K" : "");
      return '<button type="button" role="radio" aria-checked="' + on + '" class="cz-sc' + (on ? " on" : "") + '" data-id="' + x.id + '" title="' + tip.replace(/"/g, "&quot;") + '"><b>' + x.en + '<small class="zhs">' + x.zh + '</small></b><span><strong>' + x.k + "K</strong> · " + x.rng + (x.k > 16 ? " ⚠" : "") + "</span></button>";
    }).join("");
    if (window.InputTokenSizing && window.InputTokenSizing.data) {
      var active = Boolean(workforceMode());
      var mix = window.InputTokenSizing.workload(window.InputTokenSizing.data);
      $("#czScn").insertAdjacentHTML("beforeend",
        '<button type="button" role="radio" aria-checked="' + active + '" class="cz-sc' + (active ? ' on' : '') + '" data-id="' + WORKFORCE + '">' +
        '<b>Department mix<small class="zhs">部門加權</small></b><span>' + mix.map(function (group) { return group.input + "K"; }).join(" · ") + '</span></button>');
    }
  }
  /* c. models: single = one, multiple = several; first five shown, the rest open on hover */
  function drawMods() {
    var ids = picked(), multi = mode() === "multi";
    $$("#czMode button").forEach(function (b) { var on = b.dataset.m === mode(); b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    $$("#czQuant button").forEach(function (b) { var on = b.dataset.q === QUANT; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    var card = function (m) {
      var on = ids.indexOf(m.id) >= 0, real = !!(m.files && m.files[QUANT]);
      return '<button type="button" role="' + (multi ? "checkbox" : "radio") + '" aria-checked="' + on + '" class="cz-mod' + (on ? " on" : "") + '" data-id="' + m.id + '" title="' + (real ? qLabel() + " file " + (m.files && m.files[QUANT] ? m.files[QUANT].repo : "") + " · 實際檔案大小" : qLabel() + " estimated from parameters 依參數估算") + '"><i aria-hidden="true">' + (on ? (multi ? "✓" : "●") : "") + "</i><b>" + nameOf(m) + "</b><span>" + f1(m.params, 0) + "B" + (moe(m) ? " · MoE" : "") + '</span><span class="cz-gb">' + f1(C.weightsOf(m, QUANT).gb) + " GB<small>" + qLabel() + "</small></span>" + (MEAS_ID[m.id] ? '<span class="cz-meas">Speed measured<small class="zhs">有實測速度</small></span>' : "") + "</button>";
    };
    var head = MODELS.slice(0, 5), rest = MODELS.slice(5);
    var restOn = rest.some(function (m) { return ids.indexOf(m.id) >= 0; });
    $("#czMods").innerHTML = '<div class="cz-mgrid">' + head.map(card).join("") + "</div>" +
      (rest.length ? '<div class="cz-mrest' + (restOn ? " open" : "") + '" tabindex="0"><p class="cz-more">+' + rest.length + ' More<small class="zhs">更多</small></p><div class="cz-mgrid">' + rest.map(card).join("") + "</div></div>" : "") + shareHtml(ids, multi);
  }
  /* usage share per model (David 2026-12-01: GPUs follow real usage, e.g. 80:20, not an even split) */
  var SH = "aiso.shares";
  function shareMap() { try { var o = JSON.parse(read(SH) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function weights(ids) { var o = shareMap(); return ids.map(function (id) { var v = Number(o[id]); return v > 0 ? v : 1; }); }
  function pcts(ids) { var w = weights(ids), t = w.reduce(function (a, b) { return a + b; }, 0); return w.map(function (v) { return Math.round(v / t * 100); }); }
  function shareHtml(ids, multi) {
    if (!multi || ids.length < 2) return "";
    var p = pcts(ids);
    return '<div class="cz-share"><p class="cz-shh">Usage share<small class="zhs">使用比例</small><button type="button" data-sh="even">Even<small class="zhs">平均</small></button><button type="button" data-sh="main">First 80%<small class="zhs">主力 80%</small></button></p>' +
      ids.map(function (id, i) { var m = MODELS.filter(function (x) { return x.id === id; })[0]; return '<label class="cz-shr"><span>' + nameOf(m) + '</span><input type="number" min="1" max="100" data-share="' + id + '" value="' + p[i] + '"><b>%</b></label>'; }).join("") + "</div>";
  }

  /* B. memory budget per model: (weights + KV + runtime) x (1 + headroom) */
  function budgets() {
    var n = np(), s = scn(), ids = picked();
    var shares = C.splitConcurrency(n, weights(ids));
    return ids.map(function (id, i) {
      var m = MODELS.filter(function (x) { return x.id === id; })[0], c = Math.max(1, shares[i]);
      var b = C.modelBudget(m, { quant: QUANT, context: s.k * 1024, concurrent: c, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD });
      return { m: m, np: c, b: b, name: nameOf(m), total: b.total };
    });
  }
  /* David 2026-12-02: the full formula behind the memory total, one hover away on the number */
  /* KV per request from the model's config.json: per layer 2 (K and V) x KV heads x head dim x bytes x tokens;
     sliding-window layers keep at most their window; linear-attention / Mamba layers keep a fixed state */
  function kvLine(m, inputK) {
    var T = (inputK || scn().k) * 1024, B = KVB / 8, gb = function (v) { return f1(v / 1e9, 3); }, parts = [];
    var gs = m.groups || [{ layers: m.layers, kvHeads: m.kvHeads, headDim: m.headDim }];
    gs.forEach(function (g) { var t = Math.min(T, g.window || T); parts.push(g.layers + " layers × 2 × " + g.kvHeads + " heads × " + g.headDim + " × " + B + " B × " + (t >= 1024 ? t / 1024 + "K" : t) + (g.window ? " (window)" : "") + " tokens = " + gb(g.layers * 2 * g.kvHeads * g.headDim * B * t) + " GB"); });
    if (m.stateMB) parts.push("fixed state 固定狀態 " + m.stateMB + " MiB = " + gb(m.stateMB * 1048576) + " GB");
    return '<small>per request 每個請求: ' + parts.join(" + ") + "</small>";
  }
  function memFormula(list) {
    var sum = list.reduce(function (a, x) { return a + x.total; }, 0), h = 1 + HEAD / 100;
    var rows = list.map(function (x) {
      var b = x.b;
      return '<span class="cz-fl"><b>' + x.name + "</b> = (" + f1(b.weights) + " + " + f1(b.kv) + " + " + f1(b.runtime) + ") × " + h.toFixed(2) + " = <b>" + f1(x.total) + " GB</b>" +
        '<small>weights 權重 ' + qLabel() + " " + f1(b.weights) + " GB · KV = NP " + x.np + " × " + f1(b.perReq, 3) + " GB per request (" + scn().k + "K, KV " + (KVB === 8 ? "FP8" : "FP16") + ") · runtime 執行開銷 " + f1(b.runtime) + " GB</small>" + kvLine(x.m) + "</span>";
    }).join("");
    return '<span class="cz-fl cz-flh">Memory = (weights + KV + runtime) × (1 + ' + HEAD + '% headroom)<small>記憶體 =（權重 + KV cache + 執行開銷）×（1 + 餘裕 ' + HEAD + "%）</small></span>" + rows +
      '<span class="cz-fl cz-fls">Total 總計 = ' + list.map(function (x) { return f1(x.total); }).join(" + ") + " = <b>" + f1(sum, 0) + " GB</b></span>";
  }
  function drawMem(list) {
    if (!np()) { $("#czMem").innerHTML = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>'; return; }
    var sum = list.reduce(function (a, x) { return a + x.total; }, 0);
    $("#czMem").innerHTML = '<p class="cz-total"><span>Total<small class="zhs">總計</small></span><b class="cz-tip" tabindex="0">' + f1(sum, 0) + " GB<i>" + memFormula(list) + "</i></b><em>NP " + np() + " · " + scn().k + "K · " + qLabel() + "</em></p>" +
      '<div class="cz-mtab" role="table"><div class="cz-mr cz-mh" role="row"><span>Model<small class="zhs">模型</small></span><span>NP</span><span>Weights<small class="zhs">權重</small></span><span>KV cache</span><span>Subtotal<small class="zhs">小計</small></span></div>' +
      list.map(function (x) { return '<div class="cz-mr" role="row"><span>' + x.name + "</span><span>" + x.np + "</span><span>" + f1(x.b.weights) + " GB</span><span>" + f1(x.b.kv) + " GB</span><span><b>" + f1(x.total) + " GB</b></span></div>"; }).join("") + "</div>";
  }
  /* 3. other machines: every GPU type, ONE model per GPU (never share a GPU: the models would fight for memory bandwidth); fewest GPUs first */
  function drawRec(list) {
    if (!np()) { $("#czRec").innerHTML = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>'; return; }
    var opts = machineOpts(list);
    var card = function (o, i) {
      var tip = o.g.name.replace(/（.*?）/g, "") + ": " + o.g.vram + " GB per GPU, " + o.g.perServer + " GPUs per machine" + (o.g.assumed ? ". Spec assumed, confirm 規格為假設" : "");
      return '<div class="cz-rc' + (i === 0 ? " best" : "") + '" title="' + tip + '"><p class="cz-rv">' + o.g.vendor + "</p><b>" + o.g.model + '</b>' + (TESTED[o.g.id] ? '<p class="cz-rt">Tested<small class="zhs">平台實測</small></p>' : "") + '<p class="cz-rn"><strong>' + o.gpus + '</strong> GPU' + (o.gpus > 1 ? "s" : "") + '<small class="zhs">張</small></p><p class="cz-rg">' + o.g.vram + " GB each · " + o.servers + " machine" + (o.servers > 1 ? "s" : "") + '<small class="zhs">台</small></p>' + (i === 0 ? '<p class="cz-rb">Fewest GPUs<small class="zhs">張數最少</small></p>' : "") + "</div>";
    };
    /* RTX PRO 6000 (our reference machine) always stays in the first five */
    var head = opts.slice(0, 5), ref = opts.filter(function (o) { return o.g.id === "rtxpro6000"; })[0];
    if (ref && head.indexOf(ref) < 0) head[4] = ref;
    var rest = opts.filter(function (o) { return head.indexOf(o) < 0; });
    $("#czRec").innerHTML = '<div class="cz-rgrid">' + head.map(card).join("") + "</div>" +
      (rest.length ? '<div class="cz-mrest" tabindex="0"><p class="cz-more">+' + rest.length + ' More<small class="zhs">更多</small></p><div class="cz-rgrid">' + rest.map(function (o) { return card(o, 9); }).join("") + "</div></div>" : "");
  }
  function machineOpts(list) {
    var items = list.map(function (x) { return { name: x.name, total: x.total }; });
    return C.GPUS.map(function (g) { var r = C.place(items, g, USABLE, false); return { g: g, gpus: r.gpus, servers: r.servers }; })
      .sort(function (a, b) { return (a.gpus - b.gpus) || (a.servers - b.servers) || (b.g.vram - a.g.vram); });
  }
  /* ---------- 3. one RTX PRO 6000 8-GPU machine: which model on which GPU, how many requests each GPU holds at >= 20 tok/s,
     how many people one machine serves, then machines = people / people per machine. LiteLLM in front routes each request
     to the least busy GPU of its model; when all GPUs of a model are full the request waits or goes to the next machine. ---------- */
  var PRO = C.GPUS.filter(function (g) { return g.id === "rtxpro6000"; })[0], CAP = PRO.vram * USABLE / 100;
  var TPS = 20; /* David 2026-12-01: every request keeps >= 20 tok/s */
  var TESTED_LEN = function (k) { return k <= 4 ? 4096 : k <= 8 ? 8192 : 16384; };
  /* measured speed, all PRO6000 sources on the platform; per model the source that holds the most requests per GPU wins, and its engine is named.
     rows: { model, np, input, tps (per request), agg (all requests) } */
  var SRC = [
    /* the 11/23 file does not name its GGUF publisher; records (commit 41f15e4, baseline policy) say bartowski, not verified from the file -> shown as "to confirm" */
    { file: MEAS_FILE, ids: MEAS_ID, label: "llama.cpp Q4_K_M, 1 GPU", gpus: 1, pick: llama, ggufNote: "bartowski per records, to confirm 依紀錄為 bartowski，待確認" },
    /* Qwen3.6-35B / Qwen3.8-27B run by the test department (set 12/7: llama.cpp Q4_K_M, input 4K and 16K only, output 1K, median of 3;
       stage 1 NP 1/5/10 first, stage 2 NP 30/50/100 later - the page takes whatever has arrived; NP 100 x 16K may be "OVERLOAD").
       Waiting for the data: when this file exists the two Qwen models switch from "estimated" to "measured" by themselves.
       Same shape as the 11/23 file (kv_types[key=baseline].rows, model keys qwen36 / qwen38); its GGUF source is read from the file. */
    { file: "data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_qwen.json", ids: { "qwen36-35b": "qwen36", "qwen38-27b": "qwen38" }, label: "llama.cpp Q4_K_M, 1 GPU", gpus: 1, pick: llama, ladder: [10, 20, 30, 50, 100] },
    { file: "data/benchmark-pro6000/AISO_PRO6000_aiDAPTIV305_GPTOSS20B_live.json", ids: { "gptoss-20b": "GPT-OSS-20B", "gemma4-26b": "Gemma-4-26B" }, label: "vLLM, original precision, 1 GPU", gpus: 1, pick: vis },
    { file: "data/benchmark-pro6000/AISO_PRO6000_vLLM_VIS_20260825.json", ids: { "gptoss-120b": "GPT-OSS-120B", "llama33-70b": "Llama-3.3-70B" }, label: "vLLM, 4 GPUs", gpus: 4, pick: vis }
  ];
  /* llama.cpp baseline rows; the GGUF publisher is shown only when the file states it (gguf_source), otherwise "to confirm" */
  /* gguf_source may be one string for the whole file or an object per model key, e.g. { qwen36: "unsloth", qwen38: "bartowski" } */
  function ggufOf(src, key) {
    var g = src.gguf, v = typeof g === "string" ? g : (g && typeof g === "object" ? g[key] : null);
    return v || src.ggufNote || "source to confirm 來源待確認";
  }
  function llama(d) {
    this.gguf = d.gguf_source || (d.protocol && d.protocol.gguf_source) || null;
    var b = (d.kv_types || []).filter(function (t) { return t.key === "baseline"; })[0];
    return b ? b.rows.filter(function (r) { return r.status === "PASS" || OVER.test(r.status || ""); }).map(function (r) { var o = OVER.test(r.status || ""); return { model: r.model, np: r.np, input: r.input, tps: o ? 0 : r.normalized_tps, agg: o ? 0 : r.aggregate_tps, over: o }; }) : [];
  }
  function vis(d) { return (d.pro6000_runs || []).filter(function (r) { return r.output === 1024 && (!r.status || r.status === "PASS") && r.normalized_tps && r.normalized_tps.without != null; }).map(function (r) { return { model: r.model, np: r.np, input: r.input, tps: r.normalized_tps.without, agg: r.aggregate_tps ? r.aggregate_tps.without : null }; }); }
  var OVER = /^(OVERLOAD|OOM)$/i;
  function fromSrc(src, id, k) {
    var key = src.ids[id]; if (!key || !src.rows) return null;
    var all = src.rows.filter(function (r) { return r.model === key; }); if (!all.length) return null;
    /* tested input lengths of THIS model (e.g. Qwen: 4K and 16K only); the scenario uses the shortest tested length that is not shorter than it,
       otherwise the longest tested one (marked beyond elsewhere) - never a length that was not run */
    var lens = all.map(function (r) { return r.input; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (x, y) { return x - y; });
    var want = k * 1024, len = lens.filter(function (v) { return v >= want; })[0] || lens[lens.length - 1];
    var rows = all.filter(function (r) { return r.input === len; }), ok = rows.filter(function (r) { return !r.over; });
    var cells = lens.map(function (L) { return { len: L, rows: all.filter(function (r) { return r.input === L; }).sort(function (x, y) { return x.np - y.np; }) }; });
    var tops = rows.map(function (r) { return r.np; }), top = Math.max.apply(null, tops);
    var base = { len: len, lens: lens, cells: cells, near: len !== want && len > want, src: src.label + (src.pick === llama ? ", GGUF " + ggufOf(src, key) : ""), gpus: src.gpus, pending: src.ladder ? src.ladder.filter(function (n) { return tops.indexOf(n) < 0; }) : null };
    var overNp = rows.filter(function (r) { return r.over; }).map(function (r) { return r.np; });
    if (overNp.length) base.over = Math.min.apply(null, overNp);
    if (!ok.length) return Object.assign(base, { np: 1, plus: false, tps: 0, slow: true });
    var low = ok.reduce(function (a, r) { return r.np < a.np ? r : a; }), pass = ok.filter(function (r) { return r.tps >= TPS; });
    if (!pass.length) {
      /* already below 20 tok/s at the lowest NP tested: NP 1 -> really slow; higher -> all requests together / 20 tok/s, marked as an estimate */
      if (low.np === 1) return Object.assign(base, { np: 1, plus: false, tps: low.tps, slow: true });
      return Object.assign(base, { np: Math.max(1, Math.floor((low.agg || low.tps * low.np) / TPS)), plus: false, tps: TPS, lowEst: low.np });
    }
    var best = pass.reduce(function (a, r) { return r.np > a.np ? r : a; });
    /* the next tested NP is already below 20 tok/s: the real limit lies in between, so estimate it on a straight line between the two tested points.
       An Overload cell is not a speed, so there is no line to draw: the limit stays at the last passing NP */
    var next = rows.filter(function (r) { return r.np > best.np; }).reduce(function (a, r) { return !a || r.np < a.np ? r : a; }, null);
    if (next && !next.over && next.tps < TPS && best.tps > next.tps) {
      var npI = Math.floor(best.np + (best.tps - TPS) / (best.tps - next.tps) * (next.np - best.np));
      if (npI > best.np) return Object.assign(base, { np: npI, plus: false, tps: TPS, slow: false, interp: { lo: best.np, loT: best.tps, hi: next.np, hiT: next.tps } });
    }
    return Object.assign(base, { np: best.np, plus: best.np === top && !base.over, tps: best.tps, slow: false });
  }
  function speedOf(id, k) {
    var out = null;
    SRC.forEach(function (src) { var r = fromSrc(src, id, k); if (r && (!out || r.np / r.gpus > out.np / out.gpus)) out = r; });
    return out;
  }
  /* users per GPU from the day-scenario simulation (multi-card Slot, case length mix, peak: first word <= 5 s, >= 20 tok/s each), best engine available today.
     Source: tpi-daily/shared/rd-vis-capacity-dayscenario-20261216.md (preliminary). Qwen3.8 is an estimate until its retest. */
  var DAY = {
    "gemma4-26b": { np: 19, plus: true, day: "Basalt NVFP4", href: "two-card-sim.html#pass-t3b-R1", src: "day-scenario simulation, Basalt NVFP4" },
    "qwen36-35b": { np: 10, day: "llama.cpp", href: "three-card-sim.html#v4", src: "day-scenario simulation, llama.cpp" },
    "qwen38-27b": { np: 5, day: "llama.cpp", meas: "12/16", href: "benchmark-result.html#qwen38-single", src: "single-card test, llama.cpp" }
  };
  function plan(list, kk) {
    kk = kk || scn().k;
    var ctx = kk * 1024, m = list.length, wt = weights(list.map(function (x) { return x.m.id; })), wsum = wt.reduce(function (a, b) { return a + b; }, 0);
    var rows = list.map(function (x, i) {
      var bud = function (c) { return C.modelBudget(x.m, { quant: QUANT, context: ctx, concurrent: c, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD }).total; };
      /* no speed data yet: borrow the closest measured model (same kind, similar size) and say so; bigger models stay memory only */
      var sp = kk <= 16 && DAY[x.m.id] ? Object.assign({ tps: TPS, len: 8192, gpus: 1, plus: false }, DAY[x.m.id]) : speedOf(x.m.id, kk), est = null;   /* day-scenario simulation first (R&D 2026-12-16) */
      if (!sp && x.m.params <= 40) { est = moe(x.m) ? "gemma4-26b" : "gemma4-31b"; sp = speedOf(est, kk); if (sp) sp.est = est; }
      if (sp && QUANT === "q8") sp = Object.assign({}, sp, { q8: true });
      if (sp && kk > 16) sp = Object.assign({}, sp, { beyond: kk });         /* e.g. Coding 64K: speed only measured up to 16K */      /* Q8_0 speed not measured yet: flagged, not reused silently */
      var k = 1; while (bud(1) > k * CAP && k < 64) k *= 2;              /* GPUs one copy needs (tensor parallel when the weights do not fit one GPU) */
      if (sp && !sp.est && sp.gpus > k) k = sp.gpus;                     /* measured on 4 GPUs -> one copy = 4 GPUs */
      var memNp = 1; while (memNp < 512 && bud(memNp + 1) <= k * CAP) memNp++; /* requests whose KV still fits one copy */
      var cap = sp ? (sp.day ? sp.np : Math.min(sp.np, memNp)) : memNp;   /* day-scenario N was measured with its own engine and KV, so the Q4_K_M memory estimate does not cap it */
      return { x: x, i: i, k: k, memNp: memNp, sp: sp, cap: Math.max(1, cap), units: 1, w: wt[i] / wsum, color: COLORS[i % COLORS.length] };
    });
    /* one "set" = the fewest whole machines that give every model at least one copy (normally ONE machine) */
    var need = rows.reduce(function (a, r) { return a + r.k; }, 0), setMachines = Math.max(1, Math.ceil(need / GPU_PER)), room = setMachines * GPU_PER - need;
    /* fill the free GPUs: the next copy always goes to the model that holds the fewest requests (traffic is split equally) */
    for (;;) {
      var fit = rows.filter(function (r) { return r.k <= room; }); if (!fit.length) break;
      var low = fit.reduce(function (a, r) { return r.units * r.cap / r.w < a.units * a.cap / a.w ? r : a; });
      low.units++; room -= low.k;
    }
    rows.forEach(function (r) { r.gpus = r.units * r.k; r.hold = r.units * r.cap; });
    /* equal traffic per model: the machine set is full when its weakest model is full */
    var setConc = Math.floor(Math.min.apply(null, rows.map(function (r) { return r.hold / r.w; })));
    var perPerson = peak() / 100, setPeople = Math.floor(setConc / perPerson);
    var sets = Math.max(1, Math.ceil(np() / setConc));
    /* R&D 2026-12-16: LiteLLM routes across machines, so machines need not share one layout. Size by the GPUs each model needs
       (its requests ÷ per-GPU users, rounded up), summed ÷ 8; the repeated same-layout count is kept for the note */
    var needBy = rows.map(function (r) { return Math.ceil(np() * r.w / r.cap) * r.k; }), need = needBy.reduce(function (a, b) { return a + b; }, 0);
    var sameMachines = sets * setMachines, needMachines = Math.max(setMachines, Math.ceil(need / GPU_PER)), byNeed = needMachines < sameMachines;
    var machines = byNeed ? needMachines : sameMachines;
    return { rows: rows, setMachines: setMachines, setConc: setConc, setPeople: setPeople, sets: sets, machines: machines, gpus: machines * GPU_PER, need: need, needBy: needBy, byNeed: byNeed, sameMachines: sameMachines, used: rows.reduce(function (a, r) { return a + r.gpus; }, 0) };
  }
  var MSG = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>';
  var short = function (n) { return n.replace(/ A\dB$/, "").replace(/-A\dB$/, ""); };
  function slots(pl) { var out = []; pl.rows.forEach(function (r) { for (var g = 0; g < r.gpus; g++) out.push({ r: r, head: g % r.k === 0 }); }); return out; }
  /* tested lengths, nearest-length use, staged NP not tested yet and Overload cells (set 12/7) */
  function kk(v) { return v / 1024 + "K"; }
  function whyExtra(r) {
    var sp = r.sp, x = []; if (!sp || !sp.lens) return "";
    x.push(sp.near ? scn().k + "K scenario uses the nearest tested " + kk(sp.len) + "（情境 " + scn().k + "K 取最接近的實測長度 " + kk(sp.len) + "）" : "");
    x.push("tested input 實測輸入: " + sp.lens.map(kk).join(" / "));
    if (sp.pending && sp.pending.length) x.push("NP " + sp.pending.join(" / ") + " not tested yet 待測");
    if (sp.over) x.push("NP " + sp.over + " × " + kk(sp.len) + ": Overload 超負載");
    return " · " + x.filter(Boolean).join(" · ");
  }
  function cellsTip(r) {
    var sp = r.sp; if (!sp || !sp.cells) return "";
    return ' <span class="cz-tip" tabindex="0">Cells<small class="zhs">實測格</small><i>' + sp.cells.map(function (c) {
      return '<span class="cz-cl2"><b>' + kk(c.len) + "</b>" + c.rows.map(function (q) { return '<span class="cz-cell' + (q.over ? " over" : q.tps >= TPS ? " ok" : " slow") + '">NP ' + q.np + " " + (q.over ? 'Overload<small class="zhs">超負載</small>' : f1(q.tps) + " tok/s") + "</span>"; }).join("") + "</span>";
    }).join("") + "</i></span>";
  }
  function whyText(r) { return whyCore(r) + (r.sp && r.sp.day ? "" : whyExtra(r)); }
  function whyCore(r) {
    var sp = r.sp;
    if (!sp) return "memory only: KV for " + r.memNp + " requests fits; speed not measured yet";
    /* R&D 2026-12-16: Qwen3.8 per-card count now measured on one card */
    if (sp.meas) return "measured about " + sp.np + " per GPU (" + sp.meas + ", single card, 5 arriving at once wait 6.9 s) · engine " + sp.day + ' <small class="zhs">實測約 ' + sp.np + "（" + sp.meas + "，單卡；5 人同時到達首字 6.9 秒）・引擎 " + sp.day + "</small>";
    if (sp.day) return (sp.dayEst ? "estimated " + sp.np + " per GPU, retest pending (10 users took 16.9 s)" : sp.np + (sp.plus ? "+" : "") + " per GPU at peak, measured") + " · day-scenario simulation, engine " + sp.day + ' <small class="zhs">' + (sp.dayEst ? "推估每卡 " + sp.np + " 人，待補測" : "一天情境實測，每卡 " + sp.np + (sp.plus ? " 人以上（下限）" : " 人")) + "；引擎 " + sp.day + "</small>" + ' <a href="' + sp.href + '">Proof<small class="zhs">模擬證明</small></a>';
    if (sp.q8 && !sp.est) return "Q8_0 speed not measured yet (待補): using the " + sp.src + " run, " + sp.np + (sp.plus ? "+" : "") + " requests at " + sp.len / 1024 + "K";
    if (sp.est) return "estimated like " + nameOf(MODELS.filter(function (q) { return q.id === sp.est; })[0] || { name: sp.est }) + " (" + sp.np + (sp.plus ? "+" : "") + " requests at " + sp.len / 1024 + "K); its own test: not tested yet 待測";
    if (sp.slow) return "below 20 tok/s even with one request (" + f1(sp.tps) + " tok/s, " + sp.src + ")";
    var mem = r.memNp < sp.np ? "; memory limits it to " + r.memNp : "";
    if (sp.interp) return "≈ " + sp.np + " at " + sp.len / 1024 + "K: between tested NP " + sp.interp.lo + " (" + f1(sp.interp.loT) + " tok/s) and NP " + sp.interp.hi + " (" + f1(sp.interp.hiT) + " tok/s), on a straight line (" + sp.src + ")" + (r.memNp < sp.np ? "; memory limits it to " + r.memNp : "");
    if (sp.lowEst) return "≈ " + sp.np + " at " + sp.len / 1024 + "K: already below 20 tok/s at NP " + sp.lowEst + " (lowest tested), so all-request throughput ÷ 20 (" + sp.src + ")" + mem;
    return "measured (" + sp.src + "): " + sp.np + (sp.plus ? "+" : "") + " requests at " + sp.len / 1024 + "K, " + f1(sp.tps) + " tok/s each" + mem;
  }
  /* the machine drawn: LiteLLM router on top, one square per GPU (model, requests it holds, people), free GPUs dashed */
  function drawPlan(pl) {
    var el = $("#czPlan"); if (!el) return;
    if (!pl) { el.innerHTML = MSG; $("#czWhy").innerHTML = ""; return; }
    var per = peak() / 100, sl = slots(pl);
    var html = '<p class="cz-conc">One machine holds <strong>' + pl.setConc + '</strong> at once<small class="zhs">一台同時撐</small> ≈ <strong>' + pl.setPeople + '</strong> people<small class="zhs">人</small></p>' +
      '<p class="cz-conc2">' + "Phase " + PHASE + " · " + people() + " × " + peak() + "% = NP " + np() + (pl.byNeed ? " → " + pl.need + " GPUs ÷ " + GPU_PER + " = " : " ÷ " + pl.setConc + " per machine = ") + (pl.alt ? '<span class="cz-tip" tabindex="0">' : "") + "<strong>" + pl.machines + "</strong> machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台</small>' +
      (pl.alt ? "<i>Questions vary in length: long (" + TESTED_LEN(scn().k) / 1024 + "K) " + pl.setPeople + " people per machine · " + pl.machines + " 台; short (" + pl.alt.k + "K) " + pl.alt.people + " people · " + pl.alt.machines + " 台. Sized for long questions.<small>問題有長有短：以長問題估算，比較保險。</small></i></span>" : "") + " · " + pl.gpus + " GPUs" + '<small class="zhs">張</small></p>';
    /* David 2026-12-01: key numbers only; the long / short range and the LiteLLM routing are one hover away */
    /* GPUs actually needed vs the slots of the repeated machines (R&D 2026-12-16): the spare slots can hold standby copies or later growth */
    var needBy = pl.needBy, need = pl.need, same = pl.byNeed ? "; with the same layout on every server it would be " + pl.sameMachines : "", sameZ = pl.byNeed ? "；若每台固定同一配置則需 " + pl.sameMachines + " 台" : "";
    if (need < pl.gpus) html += '<p class="cz-fine cz-need">' + need + " GPUs needed (" + pl.rows.map(function (r, i) { return short(r.x.name) + " " + needBy[i]; }).join(", ") + "); " + pl.machines + " server" + (pl.machines > 1 ? "s" : "") + " give " + pl.gpus + " Slots, " + (pl.gpus - need) + " left for spares or later growth" + same + "." +
      '<small class="zhs">需要 ' + need + " 張（" + pl.rows.map(function (r, i) { return short(r.x.name) + " " + needBy[i]; }).join("、") + "），" + pl.machines + " 台共 " + pl.gpus + " 格，餘 " + (pl.gpus - need) + " 格可放備援或之後擴充" + sameZ + "。</small></p>";
    html += '<p class="cz-router"><span class="cz-tip" tabindex="0"><b>LiteLLM</b> routing<small class="zhs">分流</small><i>Routes each request to the least busy GPU of its model; all full → waits or goes to the next machine.<small>送到該模型最空的卡；都滿了就排隊或轉下一台。</small></i></span></p>';
    for (var mm = 0; mm < pl.setMachines; mm++) {
      html += '<div class="cz-box">' + (pl.setMachines > 1 ? '<p class="cz-boxh">Machine ' + (mm + 1) + '<small class="zhs">第 ' + (mm + 1) + " 台</small></p>" : '<p class="cz-boxh">One RTX PRO 6000 8-GPU machine<small class="zhs">一台 8 卡機</small></p>') + '<div class="cz-slots">';
      for (var g = 0; g < GPU_PER; g++) {
        var s = sl[mm * GPU_PER + g];
        if (!s) { html += '<div class="cz-slot free"><b>GPU ' + (g + 1) + '</b><span>Free<small class="zhs">空</small></span></div>'; continue; }
        var r = s.r, ppl = Math.floor(r.cap / per);
        html += '<div class="cz-slot" style="--mc:' + r.color + '"><b>GPU ' + (g + 1) + "</b><span>" + short(r.x.name) + "</span>" +
          (s.head ? "<em>" + r.cap + (r.sp && r.sp.plus ? "+" : "") + ' at once<small class="zhs">同時</small></em><i>≈ ' + ppl + ' people<small class="zhs">人</small></i>' : '<em>TP part<small class="zhs">同一個模型</small></em>') + "</div>";
      }
      html += "</div></div>";
    }
    if (pl.byNeed && pl.machines > pl.setMachines) html += '<p class="cz-rep">Machine 1 shown; the other ' + (pl.machines - pl.setMachines) + " are filled by the GPUs each model needs, LiteLLM spreads the users over them<small class=\"zhs\">只畫第一台；其餘 " + (pl.machines - pl.setMachines) + " 台依需要卡數排，由 LiteLLM 分流</small></p>";
    else if (pl.sets > 1) html += '<p class="cz-rep">× ' + pl.sets + " — the same machine repeated, LiteLLM spreads the users over them<small class=\"zhs\">同樣配置複製 " + pl.sets + " 組，由 LiteLLM 分流</small></p>";
    el.innerHTML = html;
    /* per model: GPUs x requests per GPU (measured at 20 tok/s, or memory only) */
    $("#czWhy").innerHTML = '<p class="cz-sub">Per GPU<small class="zhs">每張卡撐多少</small></p>' + pl.rows.map(function (r) {
      var sp = r.sp, why = whyText(r);
      return '<div class="cz-why" style="--mc:' + r.color + '"><p class="cz-wn"><i></i>' + r.x.name + "</p>" +
        '<p class="cz-wl"><b>' + r.gpus + " GPU" + (r.gpus > 1 ? "s" : "") + "</b> × <b>" + r.cap + (sp && sp.plus ? "+" : "") + "</b> at once" + (r.k > 1 ? " (one copy = " + r.k + " GPUs)" : "") + " = <b>" + r.hold + '</b><small class="zhs">張 × 每張同時 = 合計</small></p>' +
        '<p class="cz-wf' + (sp && !sp.est && !sp.dayEst && !sp.lowEst && !sp.interp && !sp.beyond ? "" : " warn") + '">' + (sp && !sp.est && !sp.dayEst && !sp.lowEst && !sp.interp && !sp.beyond ? "" : "⚠ ") + (sp && sp.beyond ? "Speed measured up to 16K only, " + sp.beyond + "K will be slower 速度只測到 16K，" + sp.beyond + "K 會更慢 · " : "") + why + cellsTip(r) + "</p></div>";
    }).join("") +
      '<p class="cz-fine">Machine full = its weakest model is full (users are split by the usage share). Speed: RTX PRO 6000 runs on the platform (llama.cpp Q4_K_M up to NP 5; vLLM up to NP 30 on one GPU, NP 32-100 on 4 GPUs); each model names its source, "+" means it may hold more.<small class="zhs">依使用比例，最先滿的模型滿了，這台就滿了；速度依 PRO6000 實測（llama.cpp 與 vLLM，各模型標出來源）；「+」表示可能撐更多。</small></p>';
  }

  /* the result panel beside the choices: conclusion first, assumptions in Notes */
  var NOTES = '<div class="cz-notes" tabindex="0"><span class="cz-nb">Notes<small class="zhs">備註</small></span><div class="cz-nf"><ul>' +
    "<li>12/18: normal use 10%, peak 20% at once (was 15% / 30%)<small class=\"zhs\">12/18 改為一般 10%、巔峰 20%（原為 15%／30%）</small></li>" +
    "<li>At once: " + DEF_PEAK + "% when not given, assumed, to confirm<small class=\"zhs\">未填時同時比例 " + DEF_PEAK + "%（假設，待確認）</small></li>" +
    "<li>Speed is measured only at the tested input lengths shown on each model (Gemma, Laguna, Nemotron: 4K / 8K / 16K; Qwen3.6 / Qwen3.8: 4K / 16K), not at each category's real length; a category uses the nearest tested length that is not shorter (above 16K: ⚠)<small class=\"zhs\">速度只在各模型標示的實測長度量測（Gemma、Laguna、Nemotron：4K／8K／16K；Qwen：4K／16K），不是各情境的實際長度；情境取不短於它的最接近實測長度（超過 16K 標 ⚠）</small></li>" +
    "<li>Level thresholds, machine per level, price and machine limits: assumed, to confirm<small class=\"zhs\">等級門檻、各等級機型、價格與台數上限：假設，待確認</small></li>" +
    "<li>Customer name is not shown on the public page, to confirm<small class=\"zhs\">公開頁不顯示客戶名稱（待確認）</small></li>" +
    "<li>Every request keeps 20 tok/s or more<small class=\"zhs\">每個請求至少 20 tok/s</small></li>" +
    "<li>Weights " + qLabel() + (QUANT === "q8" ? " (Q8_0 speed not measured yet, Q4_K_M runs used and flagged ⚠; Q8_0 is slower)" : "") + "; memory and machines use the long end of the scenario, the short end is shown beside it<small class=\"zhs\">記憶體與台數以情境上限估算，短問題另外列出</small></li>" +
    "<li>Runtime " + RUNTIME + " GB per model, headroom " + HEAD + "%, " + USABLE + "% of each GPU usable<small class=\"zhs\">執行開銷、餘裕、每張可用比例</small></li>" +
    "<li>One model per GPU (no shared bandwidth); users split by the usage share in 1c, even by default (assumed, to confirm)<small class=\"zhs\">一張卡一個模型；使用者依 1c 的使用比例分配，預設平均</small></li>" +
    "<li>LiteLLM routes requests across GPUs and machines<small class=\"zhs\">LiteLLM 分流到各卡、各台</small></li>" +
    "<li>Speed is llama.cpp, NP 1–5 only: a low floor. vLLM on the same machine held Llama-3.3-70B at 16 requests over 20 tok/s on 4 GPUs; a vLLM NP-limit test: not tested yet<small class=\"zhs\">目前是 llama.cpp 只測到 NP 5，偏保守；vLLM 可撐更多，待測</small></li></ul></div></div>";
  function miniStrip(pl) {
    var sl = slots(pl), h = '<div class="cz-mini">';
    for (var mm = 0; mm < pl.setMachines; mm++) {
      h += '<div class="cz-mrow"><span>' + (mm + 1) + "</span>";
      for (var g = 0; g < GPU_PER; g++) { var s = sl[mm * GPU_PER + g]; h += s ? '<i style="background:' + s.r.color + '" title="' + s.r.x.name + '"></i>' : '<i class="free"></i>'; }
      h += "</div>";
    }
    return h + "</div>";
  }
  /* ---------- phases: each phase gets its own memory, GPUs, level, machine and count (David 2026-12-07) ----------
     Level thresholds are PROVISIONAL until David defines them (marked ⚠): <= 2 GPUs Workstation, <= 4 eight-GPU servers Server, more Data Center. */
  var LV_RULE = "Provisional thresholds, to be confirmed 暫定門檻待確認: ≤ 2 GPUs → Workstation 工作站 · ≤ 4 eight-GPU servers → Server 伺服器 · more → Data Center 資料中心";
  function levelOf(gpus, machines) {
    if (gpus <= 2) return { en: "Workstation", zh: "工作站", mach: "RTX PRO 6000 × " + gpus + " GPU" + (gpus > 1 ? "s" : ""), n: 1 };
    if (machines <= 4) return { en: "Server", zh: "伺服器", mach: "PRO6000 8-GPU server", n: machines };
    return { en: "Data Center", zh: "資料中心", mach: "PRO6000 8-GPU servers", n: machines };
  }
  function phaseRes(ph) {
    var keep = PHASE; PHASE = ph;
    var n = np(), list = n ? budgets() : [], pl = n ? plan(list) : null; PHASE = keep;
    if (!pl) return null;
    var gpus = pl.byNeed ? pl.need : pl.rows.reduce(function (a, r) { return a + r.gpus; }, 0) * pl.sets;
    return { ph: ph, people: people(ph), np: n, mem: list.reduce(function (a, x) { return a + x.total; }, 0), gpus: gpus, machines: pl.machines, lv: levelOf(gpus, pl.machines),
             est: pl.rows.some(function (r) { return !r.sp || r.sp.est || r.sp.lowEst || r.sp.interp || r.sp.q8 || r.sp.beyond; }) };
  }
  function phaseHtml() {
    var rs = [phaseRes(1), phaseRes(2)].filter(Boolean); if (!rs.length) return "";
    var row = function (r) {
      /* David 12/28 「我們現在只能用單卡3model 15np去計算」: the case case shows the one-GPU basis */
      if (r.ph === 1 && caseOn()) return '<button type="button" class="cz-phr' + (PHASE === 1 ? " on" : "") + '" data-ph="1"><span class="cz-phn">Phase 1<small class="zhs">第一階段</small></span>' +
        '<span>' + r.people + ' people<small class="zhs">人</small> · NP ' + r.np + "</span>" +
        '<span>66.7% of the GPU · 15 users per GPU<small class="zhs">每卡占 66.7%・每卡 15 人</small></span>' +
        '<span>Peak ' + r.np + ' · servers: to be retested (incl. 64K tool calls)<small class="zhs">巔峰 ' + r.np + ' 人・台數待重測（含 64K 工具調用）</small></span>' +
        '<strong>PRO6000 8-GPU server<small class="zhs">台數待重測</small></strong></button>';
      if (r.ph === 2) return '<div class="cz-phr cz-phoff" aria-disabled="true"><span class="cz-phn">Phase 2<small class="zhs">第二階段</small></span><span>Next stage<small class="zhs">下一階段</small></span></div>';
      return '<button type="button" class="cz-phr' + (r.ph === PHASE ? " on" : "") + '" data-ph="' + r.ph + '"><span class="cz-phn">Phase ' + r.ph + '<small class="zhs">第' + (r.ph === 1 ? "一" : "二") + "階段</small></span>" +
        '<span>' + r.people + ' people<small class="zhs">人</small> · NP ' + r.np + "</span>" +
        '<span>' + f1(r.mem, 0) + ' GB · ' + r.gpus + ' GPUs<small class="zhs">張</small></span>' +
        '<b class="cz-tip r" tabindex="0">' + r.lv.en + '<small class="zhs">' + r.lv.zh + "</small> ⚠ <small class=\"zhs\">待確認</small><i>" + LV_RULE + "</i></b>" +
        '<strong>' + r.lv.mach + " × " + r.lv.n + '<small class="zhs">台</small>' + (r.est ? " ⚠" : "") + "</strong></button>";
    };
    var h = '<div class="cz-phs">' + rs.map(row).join("");
    if (false) {   /* Phase 2 not evaluated (set 12/28) */
      var a = rs[0], b = rs[1], same = a.lv.en !== "Workstation" && b.lv.en !== "Workstation";
      h += '<p class="cz-phx">' + (same ? "Phase 2 builds on Phase 1: keep its " + a.lv.n + " 台, add " + Math.max(0, b.lv.n - a.lv.n) + " 台 with the same layout" + '<small class="zhs">Phase 2 在 Phase 1 基礎上擴充：沿用 ' + a.lv.n + " 台，再加 " + Math.max(0, b.lv.n - a.lv.n) + " 台（同樣配置）</small>"
        : "Phase 2 changes level (" + a.lv.en + " → " + b.lv.en + "): plan Phase 2 machines separately, Phase 1 hardware can stay in service" + '<small class="zhs">Phase 2 等級改變，不是直接加台：需另外規劃，Phase 1 設備可繼續使用</small>') + "</p>";
    }
    return h + "</div>";
  }
  function drawDash(list, pl) {
    var d = $("#czDash"); if (!d) return;
    var h = NOTES + '<p class="cz-dh">Result<small class="zhs">結果</small></p>' + phaseHtml();
    if (!np()) { d.innerHTML = h + MSG; return; }
    var s = scn(), sum = list.reduce(function (a, x) { return a + x.total; }, 0);
    var miss = pl.rows.filter(function (r) { return !r.sp || r.sp.est || r.sp.lowEst || r.sp.interp; }).length, q8 = QUANT === "q8";
    h += '<div class="cz-dsel"><b>Phase ' + PHASE + " · " + people() + " people<small class=\"zhs\">人</small></b><b>NP " + np() + "</b><b>" + s.en + " " + s.k + "K</b><b>" + list.length + " model" + (list.length > 1 ? "s" : "") + '<small class="zhs">模型</small></b></div>';
    h += '<div class="cz-dm"><span>Memory<small class="zhs">記憶體</small></span><b class="cz-tip r" tabindex="0">' + f1(sum, 0) + " GB<i>" + memFormula(list) + "</i></b></div>";
    h += '<div class="cz-dr best"><span>One RTX PRO 6000 8-GPU machine<small class="zhs">一台 8 卡機</small></span>' + miniStrip(pl) +
      '<p class="cz-dlh"><span>Model<small class="zhs">模型</small></span><span>GPUs × at once each<small class="zhs">張 × 每張同時</small></span></p>' +
      pl.rows.map(function (r) { return '<p class="cz-dline" style="--mc:' + r.color + '"' + (r.sp && !r.sp.est && !r.sp.lowEst && !r.sp.interp && !r.sp.q8 && !r.sp.beyond ? "" : ' title="' + (r.sp && r.sp.q8 ? "Q8_0 speed not measured yet 待補" : "Not measured yet: estimated 尚未實測，估計值") + '"') + '><i></i>' + short(r.x.name) + "<b>" + r.gpus + " × " + r.cap + (r.sp && r.sp.plus ? "+" : "") + " = " + r.hold + (r.sp && !r.sp.est && !r.sp.lowEst && !r.sp.interp && !r.sp.q8 ? "" : " ⚠") + "</b></p>"; }).join("") +
      '<p class="cz-dcap">Holds <b>' + pl.setConc + "</b> at once ≈ <b>" + pl.setPeople + '</b> people<small class="zhs">同時 ' + pl.setConc + "，約 " + pl.setPeople + " 人</small></p>" +
      '<em><strong>' + pl.machines + "</strong> machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台</small> for ' + people() + " people</em>" +
      (pl.alt ? '<p class="cz-dalt">Short questions (' + pl.alt.k + 'K): ' + pl.alt.machines + ' 台<small class="zhs">問題短時 ' + pl.alt.machines + ' 台</small></p>' : "") +
      (q8 ? '<p class="cz-warn">⚠ Q8_0 speed not measured yet<small class="zhs">Q8_0 速度待補，暫用 Q4_K_M 實測</small></p>' : "") +
      (miss ? '<p class="cz-warn">⚠ ' + miss + " model" + (miss > 1 ? "s" : "") + ' not measured yet, estimated<small class="zhs">個模型尚未實測，暫用估計</small></p>' : "") + "</div>";
    /* every other machine type, memory only: GPUs and machines (台), NVIDIA first, the rest on hover */
    var VORD = { NVIDIA: 0, AMD: 1, Intel: 2 }, others = machineOpts(list).filter(function (o) { return o.g.id !== "rtxpro6000"; }).sort(function (a, b) { return (VORD[a.g.vendor] - VORD[b.g.vendor]) || (a.gpus - b.gpus) || (a.servers - b.servers); });
    var orow = function (o) { return '<div class="cz-orow" title="' + o.g.vram + ' GB per GPU, ' + o.g.perServer + ' GPUs per machine' + (o.g.assumed ? '. Spec assumed 規格為假設' : '') + '"><b>' + o.g.model + "</b><span>" + o.gpus + ' GPU' + (o.gpus > 1 ? "s" : "") + '<small class="zhs">張</small></span><strong>' + o.servers + '<small class="zhs">台</small></strong></div>'; };
    h += '<div class="cz-dr cz-others"><span>Other machines, memory only<small class="zhs">其他機型（只看記憶體）</small></span>' + others.slice(0, 5).map(orow).join("") +
      (others.length > 5 ? '<div class="cz-mrest" tabindex="0"><p class="cz-more">+' + (others.length - 5) + ' AMD · Intel<small class="zhs">更多</small></p><div class="cz-olist">' + others.slice(5).map(orow).join("") + "</div></div>" : "") + "</div>";
    h += '<a class="cz-dl" href="#machines">See the layout<small class="zhs">看配置</small> ↓</a>';
    d.innerHTML = h;
  }
  /* David 2026-12-01: two conditions under the memory budget, ticked when met.
     1. the machines' total VRAM and memory bandwidth are at least 30% above what the plan needs
     2. every GPU (one model each) serves its share of users at the same time at >= 20 tok/s (measured),
        and its memory at the scenario's AVERAGE input still has >= 30% room */
  var BW = 1.792, MARGIN30 = 1.3; /* RTX PRO 6000: 1,792 GB/s per GPU (NVIDIA spec) */
  function drawChecks(list, pl) {
    var el = $("#czChk"); if (!el) return;
    if (!pl) { el.innerHTML = ""; return; }
    var sc = scn(), avgK = ((sc.lo || sc.k) + sc.k) / 2, gpus = pl.machines * GPU_PER, vram = gpus * PRO.vram;
    var need = list.reduce(function (a, x) { return a + x.total; }, 0);
    /* bandwidth: every decode step reads the weights plus the KV of every request on the GPU; 20 steps per second */
    var bwNeed = 0, rows2 = pl.rows.map(function (r) {
      var copies = r.units * pl.sets, per = Math.max(1, Math.ceil(r.x.np / copies));
      var w = C.weightsOf(r.x.m, QUANT).gb, kv = C.kvPerRequestGB(r.x.m, avgK * 1024, KVB);
      bwNeed += copies * (w + per * kv) * TPS / 1000;  /* TB/s for all copies of this model */
      var memAvg = C.modelBudget(r.x.m, { quant: QUANT, context: avgK * 1024, concurrent: per, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD }).total;
      var memOk = PRO.vram * r.k >= memAvg * MARGIN30, sp = r.sp, est = !sp || sp.est || sp.lowEst || sp.interp || sp.beyond;
      var spOk = sp && !sp.slow && per <= sp.np;
      return { r: r, per: per, memAvg: memAvg, memOk: memOk, spOk: spOk, est: est };
    });
    var bwHave = gpus * BW, ok1 = vram >= need * MARGIN30 && bwHave >= bwNeed * MARGIN30;
    var ok2 = rows2.every(function (z) { return z.memOk && z.spOk; }), est2 = rows2.some(function (z) { return z.est; });
    var mark = function (ok, est) { return ok ? (est ? '<b class="cz-ck est" title="Passes on an estimate">✓?</b>' : '<b class="cz-ck ok">✓</b>') : '<b class="cz-ck no">✗</b>'; };
    var h = '<p class="cz-sub">Does it fit?<small class="zhs">是否符合條件</small></p><div class="cz-ctab">';
    /* David 2026-12-01: 1 = Capacity consumption - hardware spec vs the estimate, side by side with >, <, = and how many percent more */
    var cmp = function (en, zh, have, need, unit, d, spec) {
      var r = need > 0 ? have / need : Infinity, sign = Math.abs(r - 1) < 0.005 ? "=" : r > 1 ? ">" : "<", pct = need > 0 ? (r - 1) * 100 : 0, ok = have >= need * MARGIN30;
      return '<div class="cz-cmpr"><span class="cz-cmpk">' + en + '<small class="zhs">' + zh + '</small></span><span class="cz-cmph"><b>' + f1(have, d) + " " + unit + "</b><small>" + spec + "</small></span>" +
        '<span class="cz-cmps">' + sign + '</span><span class="cz-cmpn"><b>' + f1(need, d) + " " + unit + '</b></span><span class="cz-cmpp ' + (ok ? "ok" : "no") + '">' + (pct >= 0 ? "+" : "") + f1(pct, 0) + "%</span></div>";
    };
    h += '<div class="cz-crow">' + mark(ok1) + '<div><p class="cz-ct">1 · Capacity consumption<small class="zhs">容量消耗：硬體規格 vs 預估，需多 30% 以上</small></p>' +
      '<div class="cz-cmp"><div class="cz-cmpr cz-cmphd"><span></span><span>Hardware spec<small class="zhs">硬體規格</small></span><span></span><span>Estimate<small class="zhs">預估</small></span><span>More by<small class="zhs">多出</small></span></div>' +
      cmp("VRAM", "記憶體", vram, need, "GB", 0, pl.machines + " × 8 × " + PRO.vram + " GB") +
      cmp("Bandwidth", "頻寬", bwHave, bwNeed, "TB/s", 1, gpus + " × " + BW + " TB/s") + "</div>" +
      '<p class="cz-cv"><small class="zhs">頻寬預估＝每秒 20 個 token × 每次讀取權重與 KV</small></p></div></div>';
    h += '<div class="cz-crow">' + mark(ok2, est2) + '<div><p class="cz-ct">2 · Each GPU: its users at once at 20+ tok/s, 30% memory room at the average input (' + avgK + 'K)<small class="zhs">每卡一模型：分到的人同時用仍 > 20 tok/s，情境平均長度下記憶體餘裕 > 30%</small></p><ul class="cz-cl">' +
      rows2.map(function (z) { return '<li style="--mc:' + z.r.color + '"><i></i>' + short(z.r.x.name) + ": <b>" + z.per + "</b> at once per " + (z.r.k > 1 ? z.r.k + "-GPU copy" : "GPU") + " " + (z.spOk ? "≤" : ">") + " " + (z.r.sp ? z.r.sp.np + (z.r.sp.plus ? "+" : "") : "?") + (z.spOk ? " ✓" : " ✗") + " · memory " + f1(z.memAvg) + " GB × 1.3 " + (z.memOk ? "≤" : ">") + " " + PRO.vram * z.r.k + " GB" + (z.memOk ? " ✓" : " ✗") + (z.est ? " ⚠" : "") + "</li>"; }).join("") + "</ul></div></div></div>";
    el.innerHTML = h;
  }
  /* Real case (David 2026-12-07): one click loads a real customer example into step 1. The customer is not named on the public page.
     Given: 500 people, 3 models. Not given yet, so assumed and marked "to confirm": 10% at once, Long documents 8K (default category), even usage share. */
  var CASE = { people: 500, ids: ["gemma4-26b", "qwen36-35b", "qwen38-27b"], peak: 20, normal: 10 };   /* David 2026-12-18: normal 10%, peak 20% (was 15% / 30%) */
  function caseOn() {
    var ids = picked(), sh = shareMap();
    return mode() === "multi" && Number(pe.value) === CASE.people && ids.length === CASE.ids.length && CASE.ids.every(function (id) { return ids.indexOf(id) >= 0; }) && !Object.keys(sh).length;
  }
  function drawCase() {
    pk.placeholder = caseOn() ? CASE.peak : DEF_PEAK;
    var on = caseOn(), est = CASE.ids.filter(function (id) { return !MEAS_ID[id]; }).map(function (id) { var m = MODELS.filter(function (x) { return x.id === id; })[0]; return m ? nameOf(m) : id; });
    var names = CASE.ids.map(function (id) { var m = MODELS.filter(function (x) { return x.id === id; })[0]; return m ? nameOf(m) : id; });
    $("#czCase").innerHTML = '<p class="cz-ql"><b>★</b>Real case<small class="zhs">真實案例</small></p><div class="cz-form">' +
      '<button type="button" class="cz-casebtn' + (on ? " on" : "") + '" data-case="load" aria-pressed="' + on + '">' + (on ? "Loaded ✓" : "Load") + '<small class="zhs">' + (on ? "已載入" : "載入") + '</small> · ' + CASE.people + ' people<small class="zhs">人</small> · ' + CASE.ids.length + ' models<small class="zhs">個模型</small></button>' +
      '<button type="button" class="cz-casebtn" data-case="reset">Reset<small class="zhs">重設</small></button>' +
      '<span class="cz-tip" tabindex="0">Details<small class="zhs">說明</small><i>' + names.join(" · ") + '<small>Given 已知: ' + CASE.people + ' people 人, ' + CASE.ids.length + ' models 個模型.</small><small>Given 已知: peak ' + CASE.peak + '% at once = NP ' + Math.ceil(CASE.people * CASE.peak / 100) + ' 巔峰同時使用 ' + CASE.peak + '%；normal 平時 ' + CASE.normal + '% = NP ' + Math.ceil(CASE.people * CASE.normal / 100) + '. Sized for the peak 以巔峰規劃.</small><small>Assumed, to confirm 假設待確認: ' + scn().en + ' ' + scn().k + 'K ' + scn().zh + ', even usage share 平均分配.</small>' +
      (est.length ? '<small>Speed 速度: ' + est.join(", ") + ' estimated like the closest tested model, its own test: not tested yet 以最接近的已測模型估算，自己的測試待測.</small>' : "") + '</i></span></div>';
  }
  function loadCase() {
    write(P, CASE.people); write(K, null); write(S, null); write(MM, "multi"); write(M, JSON.stringify(CASE.ids)); write(SH, null);
    pe.value = CASE.people; pk.value = CASE.peak; render();
  }
  function resetCase() { write(P, null); write(K, null); write(S, null); write(MM, null); write(M, null); write(SH, null); pe.value = 500; pk.value = DEF_PEAK; render(); }
  $("#czCase").addEventListener("click", function (e) { var b = e.target.closest("[data-case]"); if (!b) return; b.dataset.case === "load" ? loadCase() : resetCase(); });
  try { if (/(^|[?&])case=real500(&|$)/.test(location.search)) loadCase(); } catch (e) {}
  /* ---------- 4. Real case plan (David confirmed, 2026-12-07) - everything an estimate 預估 ----------
     Total NP = people x at-once share (default 70%, assumed); expected requests one GPU holds c = 30 (to test) and 22 (Phase 1 need: 350 / 16);
     machines = total NP / (8 x c), rounded up. Level names AI Workstation / AI Server / AI Cluster; thresholds and prices wait for David. */
  var PLAN = { ratio: 70, ratios: [70, 50, 30, 10], cHi: 13, cLo: 10 };
  var PR = "aiso.planRatio"; try { var pr0 = Number(localStorage.getItem(PR)); if (PLAN.ratios.indexOf(pr0) >= 0) PLAN.ratio = pr0; } catch (e) {}
  function tbl(head, rows) { return '<div class="cz-tw"><table class="cz-tb"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; }
  /* ---------- 4. customer block (David 2026-12-07): Customize stays a general calculator; this block is ONE customer's plan.
     The customer name lives only here (CLIENT). Public pages do not name customers: David decides whether to show it or use "Real case". ---------- */
  var CLIENT = { en: "Enterprise case · Phase 1", zh: "企業案例 Phase 1" };   /* David via TPI-Admin 2026-12-15: no customer name on the public page */
  /* each phase uses its OWN use case, taken from the questionnaire's options (data/customize-questionnaire.json); the choice is assumed, to confirm */
  /* each phase picks its OWN input token category (same list as step 1b / benchmark-hub); the picks are assumed, to confirm */
  var VPH = [
    { n: 1, people: 500, cat: "info" },
    { n: 2, people: 4000, cat: "ops" }
  ];
  try { VPH.forEach(function (ph) { var v = localStorage.getItem("aiso.visCat" + ph.n); if (v) ph.cat = v; }); } catch (e) {}
  function vcat(ph) { for (var i = 0; i < SCN.length; i++) if (SCN[i].id === ph.cat) return SCN[i]; return SCN[2] || { id: ph.cat, en: ph.cat, zh: "", k: 8, rng: "" }; }
  function visModelBudget(model, inputK, concurrency) {
    return C.modelBudget(model, {
      quant: QUANT, context: inputK * 1024, concurrent: concurrency, kvBits: KVB,
      runtimeGB: RUNTIME, headroomPct: HEAD
    });
  }

  var VIS_BUDGET_FX = 33, VIS_UPGRADE_THRESHOLD = 3;
  var VIS_SYSTEMS = [
    { id: "rtxpro6000", name: "TPI RTX PRO 6000", label: "基準配置", bandwidth: 1597, memory: "GDDR7",
      specs: "https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/", usd: [120000, 205000],
      image: "pro6000-8gpu-server-cutout.png", alt: "RTX PRO 6000 八卡伺服器外型參考",
      fit: "適合用同一款設備從第一階段逐批擴充。",
      trade: "每卡 96 GB。跨多台部署需要流量分配、機櫃與備援規劃。" },
    { id: "h100", name: "HGX H100", label: "沿用 H100 設備", bandwidth: 3350, memory: "HBM3",
      specs: "https://www.nvidia.com/en-us/data-center/h100/", usd: [295000, 320000],
      image: "hgx-h100-supermicro.jpg", alt: "Supermicro SYS-821GE-TNHR 八卡 HGX H100 伺服器整機照片",
      fit: "已經有 H100 或可共用既有機房時，優先驗證這個選項。",
      trade: "每卡 80 GB，長輸入時的記憶體空間較小。照片為 Supermicro 八卡 HGX H100，實際外型依供應商而異。" },
    { id: "h200", name: "DGX H200", label: "長輸入配置", bandwidth: 4800, memory: "HBM3e",
      specs: "https://www.nvidia.com/en-us/data-center/h200/", usd: [400000, 430000],
      image: "dgx-h200-system.jpg", alt: "NVIDIA DGX H200 伺服器整機照片",
      fit: "每卡 141 GB，可容納更多長輸入的 KV cache。",
      trade: "台數能否縮減取決於該模型及輸入長度的實測吞吐。" },
    { id: "b200", name: "DGX B200", label: "高密度升級", bandwidth: 8000, memory: "HBM3e",
      specs: "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components", usd: [560000, 590000],
      image: "dgx-b200-reference.png", alt: "NVIDIA DGX B200 整機外型",
      fit: "減少整機台數，同時把每卡記憶體提升至 180 GB。",
      trade: "部署前須用實際模型驗證併發、供電及散熱。" },
    { id: "b300", name: "DGX B300", label: "長輸入高密度", bandwidth: 8000, memory: "HBM3e",
      specs: "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components", usd: [655000, 745000],
      image: "dgx-b300-cutout.png", alt: "NVIDIA DGX B300 整機外型",
      fit: "每卡 288 GB，適合評估長輸入、較高密度及後續擴充。",
      trade: "整機預算最高，部署前須核對機房供電、散熱和所需效能。" }
  ];

  function visDemand(phase, ratio) {
    var np = Math.ceil(phase.people * ratio / 100), inputK = vcat(phase).k;
    var shares = C.splitConcurrency(np, CASE.ids.map(function () { return 1; }));
    var models = CASE.ids.map(function (id, index) {
      var model = MODELS.find(function (item) { return item.id === id; });
      return { model: model, np: shares[index], budget: visModelBudget(model, inputK, 1) };
    });
    return { np: np, inputK: inputK, models: models };
  }

  function visCapacity(demand, system) {
    var gpu = C.GPUS.find(function (item) { return item.id === system.id; });
    var usableGB = gpu.vram * USABLE / 100, headroom = 1 + HEAD / 100;
    var models = demand.models.map(function (item) {
      var budget = item.budget;
      var room = usableGB / headroom - budget.weights - budget.runtime;
      return Object.assign({}, item, { memoryNP: Math.max(0, Math.floor(room / budget.perReq)) });
    });
    function cardsAt(speedNP) {
      return models.map(function (item) {
        return item.memoryNP > 0 ? Math.ceil(item.np / Math.min(item.memoryNP, speedNP)) : Infinity;
      });
    }
    function sum(values) { return values.reduce(function (a, b) { return a + b; }, 0); }
    var memoryCards = sum(cardsAt(Infinity));
    return {
      gpu: gpu, usableGB: usableGB, models: models, cardsAt: cardsAt, sum: sum,
      memoryMachines: Math.ceil(memoryCards / gpu.perServer)
    };
  }

  function visPlan(demand, system) {
    var cap = visCapacity(demand, system), bays = cap.gpu.perServer;
    var ratio = system.bandwidth / VIS_SYSTEMS[0].bandwidth;
    var targetNP = Math.floor(PLAN.cHi * ratio);
    var cards = cap.cardsAt(targetNP), plannedCards = cap.sum(cards);
    if (!Number.isFinite(plannedCards)) {
      return { system: system, capacity: cap, machines: null, ratio: ratio, targetNP: targetNP };
    }
    var machines = Math.ceil(plannedCards / bays), installed = machines * bays;
    // Find the smallest per-GPU NP that fits this many machines across all models.
    var low = 1, high = targetNP;
    while (low < high) {
      var mid = Math.floor((low + high) / 2);
      if (cap.sum(cap.cardsAt(mid)) <= installed) high = mid;
      else low = mid + 1;
    }
    return {
      system: system, capacity: cap, machines: machines, minimumNP: low, ratio: ratio,
      targetNP: targetNP, cards: cards, plannedCards: plannedCards, installed: installed,
      usd: system.usd.map(function (price) { return price * machines; })
    };
  }

  function visRecommendedPlan(plans) {
    var base = plans[0];
    if (base.machines !== null && base.machines <= VIS_UPGRADE_THRESHOLD) return base;
    return plans.find(function (plan) {
      return (plan.system.id === "b200" || plan.system.id === "b300") &&
        plan.machines !== null && plan.machines <= VIS_UPGRADE_THRESHOLD;
    }) || base;
  }
  function visBudgetText(usd) {
    var min = Math.floor(usd[0] * VIS_BUDGET_FX / 10000);
    var max = Math.ceil(usd[1] * VIS_BUDGET_FX / 10000);
    return "NT$ " + min.toLocaleString("en-US") + "–" + max.toLocaleString("en-US") + " 萬";
  }

  function visPlanOutput(demand, phase, plans) {
    var recommended = visRecommendedPlan(plans), baseline = plans[0];
    var featured = recommended === baseline ?
      [baseline, plans[1], plans[2]] : [recommended, plans.find(function (plan) { return plan.system.id === "b300"; }), baseline];
    if (new Set(featured).size < featured.length) featured[1] = plans.find(function (plan) { return plan.system.id === "b200"; });
    var cards = featured.map(function (plan) {
      var system = plan.system, gpu = plan.capacity.gpu;
      var photo = "assets/products/" + system.image;
      var photoClass = system.id === "h100" ? ' class="cz-vis-photo-stage"' : "";
      var figures = '<figure><a' + photoClass + ' href="' + photo + '" target="_blank" rel="noopener" aria-label="放大查看 ' +
        system.name + ' 整機照片"><img src="' + photo + '" alt="' + system.alt +
        '" width="320" height="170" loading="lazy"></a><figcaption>每台 ' + gpu.perServer +
        ' 張 GPU · 每卡 ' + gpu.vram + ' GB</figcaption></figure>';
      return '<article><div class="cz-vis-option-img">' + figures + '</div><div>' +
        '<p class="cz-vis-level">' + (plan === recommended && plan.machines !== null ? '優先驗證 · ' : '') + system.label + '</p><h4>' + system.name + '</h4>' +
        (plan.machines === null ? '<p>此情境需評估跨卡配置。</p>' :
          '<strong>' + plan.machines + ' 台</strong><span class="cz-vis-budget">' + visBudgetText(plan.usd) +
          '</span><p>' + plan.installed + ' 張 GPU · 每卡至少 ' + plan.minimumNP + ' NP 達速才可採用</p>') +
        '<p>' + system.fit + '</p><p>' + system.trade + '</p></div></article>';
    }).join("");
    var compare = tbl(["設備", "配置台數", "安裝 GPU", "每卡記憶體", "記憶體下限", "驗收門檻／卡", "硬體預算（未稅）"],
      plans.map(function (plan) {
        var gpu = plan.capacity.gpu;
        return [plan.system.name, plan.machines === null ? "需跨卡" : plan.machines + " 台",
          plan.machines === null ? "—" : plan.installed + " 張", gpu.vram + " GB",
          Number.isFinite(plan.capacity.memoryMachines) ? plan.capacity.memoryMachines + " 台" : "需跨卡",
          plan.machines === null ? "—" : "NP " + plan.minimumNP + " · ≥" + TPS + " tok/s／請求",
          plan.machines === null ? "待配置確認" : visBudgetText(plan.usd)];
      }));
    var message = "";
    if (recommended !== baseline) {
      var baseText = baseline.machines === null ? "基準需跨卡" : "PRO 6000 試算 " + baseline.machines + " 台";
      message = '<p class="cz-vis-output-lead"><b>優先驗證 ' + recommended.system.name + ' × ' + recommended.machines +
        ' 台。</b>' + baseText + '。超過 ' + VIS_UPGRADE_THRESHOLD + ' 台時，先比較高一級的 B200／B300。' +
        '要採用此台數，須在 ' + demand.inputK + 'K 達每卡 NP ' + recommended.minimumNP +
        '，每請求 ≥ ' + TPS + ' tok/s。</p>';
    } else if (baseline.machines === null || baseline.machines > VIS_UPGRADE_THRESHOLD) {
      message = '<p class="cz-vis-output-lead">目前在三台以內的配置仍待驗證。先用下表比較空間、價格與所需效能。</p>';
    }
    return '<p class="cz-vis-output-lead">' + phase.people + ' 人 · <b>NP ' + demand.np +
      '</b> · ' + demand.inputK + 'K · 每請求 ≥ ' + TPS + ' tok/s</p>' + message +
      '<div class="cz-vis-equipment">' + cards + '</div><h4 class="cz-vis-compare-title">方案比較</h4>' +
      '<div class="cz-vis-comparison">' + compare + '</div><p class="cz-fine">驗收門檻依各模型分流與 GPU 分配計算；台數須在對應情境實測達速後確認。記憶體下限只看容量。' +
      'B200 與 B300 的官方每卡記憶體頻寬上限同為 8 TB/s，B300 在這個模型裡的差異主要是 VRAM。' +
      '預算採海外同級整機行情，未稅，未含機櫃、外部網路、安裝與備機。正式價格以台灣供應商報價為準。</p>' +
      '<details class="cz-vis-method" id="czVisPrice"><summary>查看價格依據</summary><p>' +
      VIS_SYSTEMS.map(function (system) {
        return system.name + ' US$' + system.usd[0].toLocaleString("en-US") + '–' +
          system.usd[1].toLocaleString("en-US") + '／台';
      }).join(' · ') + '。匯率採 US$1 ≈ NT$' + VIS_BUDGET_FX + '，查核日 2026/12/07。</p>' +
      '<ul><li><a href="https://nodexservers.com/8x-rtx-pro-6000-server/">NodeX PRO 6000 八卡</a> · ' +
      '<a href="https://ai.upstation.io/p/UPS-GPU-RTXPRO-8">UpStation PRO 6000 八卡</a></li>' +
      '<li><a href="https://gatewellusa.com/ai-compute/p/nvidia-hgx-h100-8gpu">Gatewell HGX H100</a> · ' +
      '<a href="https://gatewellusa.com/ai-compute/quote">Gatewell DGX H200／B300</a> · ' +
      '<a href="https://gatewellusa.com/ai-compute/p/nvidia-dgx-b200">Gatewell DGX B200</a></li>' +
      '<li><a href="https://gpuworld.ai/intl/hardware-part/nvidia-dgx-b300">GPU World DGX B300</a> · ' +
      '<a href="https://rate.bot.com.tw/xrt/quote/l6m/USD/spot">臺灣銀行美金即期匯率</a></li></ul></details>';
  }

  function visMethodology(demand, phase, plans, expanded) {
    var baseline = plans[0], cap = baseline.capacity, headroom = (1 + HEAD / 100).toFixed(2);
    var rows = cap.models.map(function (item, i) {
      var count = baseline.cards ? baseline.cards[i] : 0;
      var peak = count ? Math.ceil(item.np / count) : 0;
      var budget = visModelBudget(item.model, demand.inputK, peak);
      return [short(nameOf(item.model)), item.np,
        f1(item.budget.perReq, 3) + ' GB<details class="cz-kv-detail"><summary>KV 公式</summary>' +
          kvLine(item.model, demand.inputK) + "</details>",
        item.memoryNP, count ? "⌈" + item.np + " ÷ " + Math.min(item.memoryNP, PLAN.cHi) + "⌉ = " + count : "—",
        count ? "⌈" + item.np + " ÷ " + count + "⌉ = " + peak : "—",
        count ? "(" + f1(budget.weights, 3) + " + " + f1(budget.kv, 3) + " + " + f1(budget.runtime, 1) +
          ") × " + headroom + " = " + f1(budget.total) + " GB" : "—"];
    });
    var tool = window.InputTokenSizing, weighted = "";
    if (tool && tool.data) {
      var mix = tool.workload(tool.data), total = mix.reduce(function (sum, item) { return sum + item.count; }, 0);
      var average = mix.reduce(function (sum, item) { return sum + item.count * item.input / total; }, 0);
      weighted = '<p>General 部門加權：' + mix.map(function (item) {
        return f1(100 * item.count / total, 2) + "% × " + item.input + "K";
      }).join(" + ") + " = " + f1(average, 2) +
        'K。混合輸入時逐檔加總各模型的 KV。<a href="benchmark-hub.html#tokens">查看部門資料</a></p>';
    }
    var sensitivity = PLAN.ratios.map(function (ratio) {
      var alternative = visDemand(phase, ratio), capacity = visCapacity(alternative, VIS_SYSTEMS[0]);
      return [ratio + "%", "⌈" + phase.people + " × " + ratio + "%⌉ = " + alternative.np]
        .concat([PLAN.cHi, PLAN.cLo].map(function (target) {
          var cards = capacity.sum(capacity.cardsAt(target));
          return Number.isFinite(cards) ? cards + " 卡／" + Math.ceil(cards / capacity.gpu.perServer) + " 台" : "需跨卡";
        }));
    });
    return '<details class="cz-vis-method" id="czVisMethod"' + (expanded ? " open" : "") + '>' +
      '<summary>View calculations<small class="zhs">查看計算過程</small></summary><div class="cz-method-steps">' +
      '<h4>輸入情境與模型分流</h4><p>' + vcat(phase).en + ' · ' + demand.inputK + 'K = ' +
      (demand.inputK * 1024).toLocaleString("en-US") + ' tokens。⌈' + phase.people + " × " + PLAN.ratio +
      "%⌉ = " + demand.np + " NP，模型並行分為 " + demand.models.map(function (item) { return item.np; }).join(" / ") +
      "。</p>" + weighted +
      '<h4>單卡記憶體與基準 GPU 張數</h4><p>（' + qLabel() + ' 權重＋' + KVB + '-bit KV＋' + RUNTIME +
      ' GB 執行開銷）× ' + headroom + '。PRO 6000 每卡 ' + cap.gpu.vram + ' GB × ' + USABLE +
      '% = ' + f1(cap.usableGB) + ' GB。記憶體上限 NP＝⌊(可用 GB ÷ 餘裕倍率 − 權重 − 執行開銷) ÷ 每請求 KV⌋。' +
      '各模型 GPU 數＝⌈模型 NP ÷ min（記憶體上限、速度假設 NP ' + PLAN.cHi + '）⌉。</p>' +
      tbl(["模型", "模型 NP", "每請求 KV", "記憶體上限 NP", "所需 GPU", "最忙卡 NP", "最忙卡記憶體"], rows) +
      (baseline.machines === null ? "" : '<p>基準以 ' + baseline.plannedCards + ' 張 GPU 規劃，⌈' +
        baseline.plannedCards + ' ÷ ' + cap.gpu.perServer + '⌉ = ' + baseline.machines + ' 台。</p>') +
      '<h4>GPU Methodology · 官方規格與頻寬換算</h4>' +
      '<p>採用同模型、量化與輸入長度的實測優先。缺完整同條件實測時，以 PRO 6000 的規劃 NP ' + PLAN.cHi +
      ' ×（該卡記憶體頻寬 ÷ 1,597 GB/s），向下取整，並以各模型單卡記憶體能容納的 NP 為上限。' +
      '頻寬倍率只是初估，無法替代 ≥ ' + TPS + ' tok/s／請求的實測。</p>' +
      '<div class="cz-vis-comparison">' +
      tbl(["機型／官方規格", "VRAM／卡", "容量 vs PRO 6000", "記憶體頻寬／卡", "頻寬 vs PRO 6000", "頻寬初估 NP／卡"],
        plans.map(function (plan) {
          var system = plan.system, gpu = plan.capacity.gpu;
          return ['<a href="' + system.specs + '">' + system.name + "</a>",
            gpu.vram + " GB " + system.memory, (gpu.vram / PRO.vram).toFixed(2) + "×",
            system.bandwidth.toLocaleString("en-US") + " GB/s", plan.ratio.toFixed(2) + "×",
            "⌊" + PLAN.cHi + " × " + system.bandwidth.toLocaleString("en-US") + " ÷ 1,597⌋ = " + plan.targetNP];
        })) + '</div><p>逐模型算出 GPU 張數後合計，再除以每台卡數向上取整。硬體預算按台數乘單機區間與匯率。</p>' +
      tbl(["機型", "配置的單卡 NP", "逐模型 GPU 配置", "安裝 GPU", "硬體預算"], plans.map(function (plan) {
        return plan.machines === null ? [plan.system.name, "—", "需跨卡", "—", "—"] :
          [plan.system.name, plan.targetNP, plan.cards.join(" + ") + " = " + plan.plannedCards,
            plan.machines + " × " + plan.capacity.gpu.perServer + " = " + plan.installed, visBudgetText(plan.usd)];
      })) +
      '<h4>同時比例對 PRO 6000 的影響</h4>' +
      tbl(["同時比例", "總 NP", "每卡 NP " + PLAN.cHi + " 達速時", "每卡 NP " + PLAN.cLo + " 達速時"], sensitivity) +
      "</div></details>";
  }

  /* ---------- case block (spec 2026-12-07, David confirmed): Use Case -> Calculation (Total Memory Budget) -> Recommended Solutions.
     Everything is computed from the step before: department mix -> requests per input length -> per model / per input memory -> GPUs -> machines.
     Department shares = Taiwan Ministry of Labor 2025 electronic component manufacturing occupation counts (David 2026-12-09) (not the customer's real headcount), adjustable, normalised to 100%.
     Speed per GPU (NP 30 expected, NP 20 conservative) is NOT measured: shown as an estimate. Prices are not given: "to be provided". */
  var VIS_AT_ONCE = 20, VIS_NORMAL = 10, VMIX = "aiso.visMix";   /* David 2026-12-09: two scenarios, normal and peak at once, sized for the peak; David 2026-12-18 「10% 20%」: normal 15% → 10%, peak 30% → 20% */
  var PK1 = Math.ceil(500 * VIS_AT_ONCE / 100).toLocaleString("en-US"), PK2 = Math.ceil(4000 * VIS_AT_ONCE / 100).toLocaleString("en-US");
  /* NP per GPU for the other machines: [conservative, baseline, tight]. ASSUMPTIONS, not measured on AISO (Q4, llama.cpp, 4K/8K/64K mix at 20 tok/s):
     H100 baseline 16 = PRO6000 NP 13 x 1.23 (quote assumption); H200 about 1.23x H100 and B300 about 1.45x H100 (public same-model short-input tests). David 2026-12-09. */
  var VIS_GPU_NP = {
    h100: { np: [13, 16, 20], en: "H100 baseline NP 16 = PRO6000 NP 13 × 1.23 (quote assumption).", zh: "H100 基準 NP 16＝PRO6000 NP 13 × 1.23（報價假設）。" },
    h200: { np: [16, 20, 24], en: "H200 about 1.23× H100 (public same-model short-input test).", zh: "H200 約為 H100 的 1.23 倍（公開同模型短輸入測試）。" },
    b200: { np: [20, 24, 30], en: "B200 taken as B300 (same bandwidth class).", zh: "B200 比照 B300（頻寬同級）。" },
    b300: { np: [20, 24, 30], en: "B300 about 1.45× H100 (B200 used as the reference).", zh: "B300 約為 H100 的 1.45 倍（以 B200 為參考）。" }
  };
  /* GPUs and servers for ONE machine type: every model on its own GPUs (copies = its requests ÷ NP per GPU, memory checked), cards pooled over servers */
  function visGpuTotals(res, people, vram, speeds) {
    var tool = window.InputTokenSizing, np = Math.ceil(people * VIS_AT_ONCE / 100);
    var r = tool.calculate(C, res.groups, [{ number: 1, people: people, np: np }], res.models, {
      gpuGB: vram, perMachine: GPU_PER, quant: QUANT, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD,
      modelShares: res.models.map(function () { return 1; }), speeds: speeds })[0];
    return r && r.totals;
  }
  function visDepts(data) {
    var ws = data.workforceSizingTW || data.workforceSizing, cat = {}; (data.categories || []).forEach(function (c) { cat[c.id] = c; });
    var rows = (data.departments || []).map(function (d) { var c = cat[d.cat] || {}; return { key: d.en, en: d.en, zh: d.zh, use: [c.en || d.cat, c.zh || ""], input: parseFloat(c.rec) || ws.otherInput, base: ws.occupations[d.en] || 0 }; });
    var known = rows.reduce(function (a, r) { return a + r.base; }, 0);
    rows.push({ key: "Other", en: "Other occupations", zh: "其餘未對應職類", use: ["Not mapped, 8K assumed", "未對應，暫用 8K"], input: ws.otherInput, base: Math.max(0, ws.total - known) });
    var saved = {}; try { saved = JSON.parse(localStorage.getItem(VMIX) || "{}") || {}; } catch (e) {}
    rows.forEach(function (r) { var v = Number(saved[r.key]); r.raw = v >= 0 && saved[r.key] !== undefined ? v : 100 * r.base / ws.total; });
    var sum = rows.reduce(function (a, r) { return a + r.raw; }, 0) || 1;
    rows.forEach(function (r) { r.share = 100 * r.raw / sum; });      /* normalised to 100% */
    return rows;
  }
  /* David 2026-12-23 「工程師團隊 一個部門 分成兩種情境 長文本跟一般對話」; shares 70 / 30 set by David 12/22.
     Input lengths reuse the page's own categories: long documents 8K, information & guidance 4K (assumed for the case, to confirm). */
  var VIS_TEAM = [
    /* David 12/29: single LLM call input and the whole-task context are kept apart; peer-reviewed sources only [21]-[24] */
    { key: "Eng long", cat: "longdoc", share: 70, en: "Long documents", zh: "長文本", use: ["SOP / RAG document lookup: look up SOPs", "SOP／RAG 文件查詢：查詢 SOP"],
      act: { one: ["a different real document + question per user, about 4K; 15 requests at once per GPU.", "每人一份不同的真實文件＋問題，約 4K；每卡 15 個同時請求。"],
        out: ["cap 512, the model ends naturally; the real length is recorded.", "上限 512，模型自然結束，記錄實際長度。"],
        kv: ["4,608 reserved per request.", "每請求預留 4,608。"],
        end: ["8 follow-up rounds (the paper [25] averages 7.7); Q&A only about 8K (normal), every round's retrieval kept about 16K (worst case).", "追問 8 輪（論文 [25] 平均 7.7 輪）；只留問答約 8K（平常），保留每輪檢索約 16K（最壞情況）。"] },
      one: ["4K", "paper mean 3,647", "論文平均 3,647", [21], null, "", 1],
      out: ["0.5K", "paper mean 359", "論文平均 359", [21]],
      end: ["16K", "stress-test step; no study statistic in tokens", "壓力測試級距；沒有以 tokens 計的研究統計", [25], ["The full input of the last call; a stress-test step, not a study-proven average. 16K is the R&D stress-test point. [25] gives turns, not tokens.", "最後一次呼叫的完整輸入，是壓力測試級距，不是研究證實的平均。16K 是研發部的壓力測試點；[25] 只給輪數，不是 tokens。"], "", 1] },
    { key: "Eng chat", cat: "info", share: 30, en: "General chat", zh: "一般對話", use: ["Tool calls / data analysis: simple tasks by SOP: call tools, query databases, draw charts", "工具調用／資料分析：依 SOP 完成簡單任務：調用工具、查詢資料庫、繪製圖表"],
      act: { one: ["the first call of a real BFCL task, about 4K.", "BFCL 真實任務的第一次呼叫，約 4K。"],
        out: ["cap 512, the model ends naturally.", "上限 512，模型自然結束。"],
        kv: ["4,608 reserved per request.", "每請求預留 4,608。"],
        end: ["a real task replayed step by step, length grows naturally; 32K and 64K tested as worst cases.", "真實任務一步一步重播，長度自然長；另外測 32K、64K 最壞情況。"] },
      one: ["4K", "case prompt 150–4,000", "案例提示 150～4,000", [23], null, "", 1],
      out: ["0.5K", "paper ≈ 50 per call; 512 is our test cap", "論文每次約 50；512 是測試上限", [23]],
      end: ["64K", "paper: 37K–80K by task", "論文：37K～80K，依任務", [24], ["The full input of the last call; a stress-test step, not a study-proven average. Claude Code on benchmarks (Section IV, Fig. 4): ADE data analysis 37K–60K, GAIA 52.5K–54.5K, Terminal-Bench 63.5K–65.1K, SWE-bench Pro 68.7K–80.1K. 64K is a stress test.", "最後一次呼叫的完整輸入，是壓力測試級距，不是研究證實的平均。Claude Code 跑 benchmark（第 IV 節、圖 4）：資料分析 ADE 37K～60K、GAIA 52.5K～54.5K、Terminal-Bench 63.5K～65.1K、SWE-bench Pro 68.7K～80.1K。64K 當壓力測試。"], "", 1] }
  ];
  /* David 2026-12-24 「4000的是反過來 70% 30%」: Phase 2 (4,000 people) flips the shares - general chat 70%, long documents 30% */
  var VTEAM = "aiso.visTeam";   /* David 2026-12-24 「我是要用這個呈現方式」: the engineering shares are editable like the department table */
  function visShare(t, phase) {
    var p = phase ? (phase.people >= 4000 ? 2 : 1) : 1, o = {}; try { o = JSON.parse(localStorage.getItem(VTEAM) || "{}") || {}; } catch (e) {}
    var d = p === 2 ? 100 - t.share : t.share, long = o["p" + p];
    if (typeof long !== "number" || !isFinite(long)) return d;
    long = Math.max(0, Math.min(100, long)); return t.key === "Eng long" ? long : 100 - long;
  }
  function visTeam(data, phase) {
    var cat = {}; (data.categories || []).forEach(function (c) { cat[c.id] = c; });
    return VIS_TEAM.map(function (t) { return { key: t.key, en: t.en, zh: t.zh, use: t.use, one: t.one, out: t.out, end: t.end, act: t.act, share: visShare(t, phase), input: parseFloat((cat[t.cat] || {}).rec) || 8 }; });
  }
  function visMixGroups(rows) {
    var by = {}; rows.forEach(function (r) { by[r.input] = (by[r.input] || 0) + r.share; });
    return Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return { input: k, count: by[k] }; });
  }
  /* David 2026-12-24 「這邊個memory用一句話描述」: one sentence for the memory need, used on the KPI card and in ① */
  function needLine(np, n) {
    var zhN = ["", "一", "兩", "三", "四", "五"][n] || String(n);
    return "Memory for every request when " + np.toLocaleString("en-US") + " people use it at the peak, " + n + " models combined." +
      '<small class="zhs">巔峰 ' + np.toLocaleString("en-US") + " 人同時使用時，" + zhN + "個模型所有請求加起來需要的記憶體。</small>";
  }
  /* David 2026-12-24 「這邊跟計算整合 重疊話就砍掉」「看如何跟這個整合」: the memory need is step ① of each configuration's calculation;
     the per-GPU use moved into ② ; the formula is written once. Inkling has no architecture data yet, so its need is not invented. */
  function visFillNeed(res, blocks, np) {
    var v5 = document.getElementById("vis500"); if (!v5) return;
    var h = 1 + HEAD / 100, tot = f1(res.budget, 0);
    var eq = function (bs, totTxt) { return '<span class="cz-meq">' + bs.map(function (b, i) { return '<span class="cz-mc' + i + '"><b>' + (b.mem === null ? "?" : f1(b.mem, 1)) + "</b><small>" + b.nm + "</small></span>"; }).join("<i>+</i>") +
      '<i>=</i><span class="tot"><b>' + totTxt + '</b><small>Total<small class="zhs">總計</small></small></span></span>'; };
    var rule = '<ol class="cz-mf cz-mformula"><li>Memory per model = (weights + KV + ' + RUNTIME + ' GB runtime) × (1 + ' + HEAD + '% headroom).<small class="zhs">每模型記憶體＝（權重 + KV + 執行開銷 ' + RUNTIME + ' GB）×（1 + 預留 ' + HEAD + '%）。</small></li>' +
      '<li>KV = requests × GB per request, added over 4K and 8K.<small class="zhs">KV＝請求數 × 每請求 GB，4K、8K 分別相加。</small></li>' +
      '<li>Requests are split by the use-case shares, then evenly over the 3 models.<small class="zhs">請求先依使用情境比例分到各輸入長度，再平均分給 3 個模型。</small></li></ol>';
    /* Inkling 2 Mini takes the third model's requests (it replaces Qwen3.8 in that configuration) */
    var inkKV = function (k) { var tok = k * 1024; return (40 * 2 * 8 * 128 * Math.min(tok, 1024) + 8 * 2 * 8 * 128 * tok) / 1e9; };
    var g3 = (res.rows[2] || { groups: [] }).groups.filter(function (g) { return g.count; });
    var iReq = g3.reduce(function (a, g) { return a + g.count; }, 0), iKV = g3.reduce(function (a, g) { return a + g.count * inkKV(g.input); }, 0), iMem = (19.6 + iKV + RUNTIME) * h;
    var inkB = { nm: "Inkling 2 Mini", mem: iMem, html: '<section class="cz-mbm cz-mk2"><header><b>Inkling 2 Mini</b><span><span class="lg-en">' + iReq + ' requests</span><small class="zhs">' + iReq + ' 筆請求</small></span><strong>' + f1(iMem, 1) + ' GB</strong></header>' +
      '<p class="cz-mbf">(19.6 + ' + f1(iKV, 1) + ' + ' + RUNTIME + ') × ' + h.toFixed(2) + ' = ' + f1(iMem, 1) + ' GB</p><table class="cz-mbt"><tbody>' +
      g3.map(function (g) { return "<tr><th>" + g.input + "K</th><td>" + g.count + " × " + f1(inkKV(g.input), 3) + "</td><td>= " + f1(g.count * inkKV(g.input), 1) + " GB</td></tr>"; }).join("") + "</tbody></table></section>" };
    v5.querySelectorAll("details.cz-mneed").forEach(function (d) {
      var ink = d.dataset.cfg === "ink", open = d.open;
      var bs = ink ? [blocks[0], blocks[1], inkB] : blocks;
      var totTxt = ink ? f1(blocks[0].mem + blocks[1].mem + inkB.mem, 0) + " GB" : tot + " GB";
      d.innerHTML = '<summary><h4>① Memory need (all requests at the peak)<small class="zhs">① 記憶體需求（巔峰全部同時請求）</small></h4><span class="cz-mres cz-msum"><span class="cz-mrl">Memory need per model<small class="zhs">各模型記憶體需求</small></span>' + eq(bs, totTxt) + "</span></summary>" +
        '<div class="cz-msb"><p class="cz-mnote">' + needLine(np, 3) + '</p><p class="cz-mnote">Weights ' + qLabel() + '<small class="zhs">權重 ' + qLabel() + "</small></p>" + rule +
        (ink ? '<p class="cz-mnote">Inkling 2 Mini (R&amp;D, 12/24): 24 layers, 20 sliding (window 1,024) + 4 global, 8 KV heads × 128, KV fp8, Basalt NVFP4 file 19.6 GB. Layers 6–17 loop 3 times; counted as 48 attention layers (40 sliding, 8 global), whether the loop shares KV is to be confirmed (shared: about half the KV).<small class="zhs">Inkling 2 Mini（研發部 12/24）：24 層，20 層滑動視窗（1,024）＋ 4 層全域，KV heads 8 × head dim 128，KV fp8，Basalt NVFP4 檔 19.6 GB。第 6–17 層 loop 3 次，以 48 層 attention（滑動 40、全域 8）計；loop 層 KV 是否共用待確認（共用則 KV 約減半）。</small></p>' : "") +
        '<div class="cz-mbgrid">' + (ink ? [blocks[0], blocks[1], inkB] : blocks).map(function (b) { return b.html; }).join("") + "</div></div>";
      d.open = open;
    });
    v5.querySelectorAll(".cz-mfit").forEach(function (sp) {
      var sum = sp.parentNode.querySelector(".cz-msum.vp" + (np >= 800 ? 2 : 1) + " .tot b"), g = sum ? parseInt(sum.textContent, 10) : NaN;
      if (!isFinite(g)) { sp.innerHTML = ""; return; }
      var cap = Math.round(g * CAP);

      var need = sp.dataset.cfg === "ink" ? blocks[0].mem + blocks[1].mem + inkB.mem : res.budget, tot = f1(need, 0), ok = cap >= need;
      sp.innerHTML = g + " GPUs give " + cap.toLocaleString("en-US") + " GB (" + g + " × " + (CAP) + ") " + (ok ? "≥" : "<") + " need " + tot + " GB: memory is " + (ok ? "enough" : "short") + '.<small class="zhs">' + g + " 張可用 " + cap.toLocaleString("en-US") + " GB（" + g + " × " + (CAP) + "）" + (ok ? "≥" : "<") + " 需求 " + tot + " GB，記憶體" + (ok ? "足夠" : "不足") + "。</small>";
      sp.classList.toggle("bad", !ok);
    });
  }
  function visCalc(rows, ph) {
    var tool = window.InputTokenSizing, models = CASE.ids.map(function (id) { return MODELS.filter(function (m) { return m.id === id; })[0]; }).filter(Boolean);
    var np = Math.ceil(ph.people * VIS_AT_ONCE / 100), groups = visMixGroups(rows);
    var res = tool.calculate(C, groups, [{ number: ph.n, people: ph.people, np: np }], models, {
      gpuGB: PRO.vram, perMachine: GPU_PER, quant: QUANT, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD, modelShares: models.map(function () { return 1; }) })[0];
    res.groups = groups; res.models = models; res.budget = res.rows.reduce(function (a, r) { return a + r.memory; }, 0);
    return res;
  }
  /* the three classes; which one is recommended is decided by the GPU count from step 2, never fixed per phase */
  /* ONE threshold for the level, to be chosen by David (not decided here): from this many 8-GPU servers it is an AI Cluster.
     AI Workstation = up to VIS_WS_MAX_GPUS GPUs in one box (also to confirm). */
  var VIS_CLUSTER_FROM = 4, VIS_WS_MAX_GPUS = 2;   /* David 2026-12-07: Phase 1 (2 servers) = AI Server, Phase 2 (12) = AI Cluster; 4 servers is the cut, to be confirmed by David 待 David 確認 */
  var EXP_TAG = 'Estimate<small class="zhs">預估</small>';
  /* David 2026-12-07: known / expected as a small dot (filled = known, hollow = expected, to be tested); the meaning sits once in the
     summary header, each dot explains itself on hover or keyboard focus */
  /* David 2026-12-08 「不是這樣 是論文的reference」: paper-style references. A number in brackets next to a claim, hover / focus shows one
     line about the source, click jumps to the References at the end of that section. Only sources opened and checked
     (titles, authors and years as shown on each page; what a page does not show is omitted, with one note under each list). Numbers without a source get an
     Assumption tag instead, so it is clear at a glance what is backed and what is assumed. */
  var VREFS = [
    { n: 1, rel: ["high", "U.S. Bureau of Labor Statistics official statistics (government data, real records).", "美國勞工統計局官方統計（政府資料，真實紀錄）。"], tip: ["U.S. BLS occupation shares (kept as a reference only; the department shares now come from the Taiwan Ministry of Labor data [2])", "美國 BLS 產業職類比例（僅作參考；部門比例已改用勞動部資料 [2]）"],
      ref: 'U.S. Bureau of Labor Statistics. Occupational Employment and Wage Statistics (OEWS), May 2023, NAICS 334400.', url: "https://www.bls.gov/oes/2023/may/naics4_334400.htm" },
    { n: 2, rel: ["high", "Taiwan Ministry of Labor official statistics (government open data).", "勞動部官方統計（政府開放資料）。"], tip: ["Taiwan Ministry of Labor: employees by occupation, electronic component manufacturing, July 2025 (the current department shares)", "勞動部 電子零組件製造業按職類別受僱人數，2025 年 7 月（目前部門比例的來源）"],
      ref: '勞動部 Ministry of Labor. 受僱員工人數、每人薪資-製造業(按職類別分). Government open data, listed 2016-12-26, updated yearly.', url: "https://data.gov.tw/dataset/41685" },
    { n: 3, rel: ["high", "Workforce Development Agency official survey (government data).", "勞動部勞動力發展署官方調查（政府資料）。"], tip: ["Workforce Development Agency survey of 80 semiconductor companies: AI use cases (not a usage rate)", "勞動力發展署 80 家半導體企業調查：AI 使用情境（非使用率）"],
      ref: '勞動部勞動力發展署 Workforce Development Agency. 2024 桃竹苗地區半導體製造業 AI 人才運用及產業趨勢調查. 2024.', url: "https://thmr.wda.gov.tw/News_Content.aspx?n=111AB770893608B1&s=C9EEBFB369654E43&sms=C45AA39E4D3F872F" },
    { n: 4, loc: ["Abstract: Practical Guidance, Seeking Information and Writing together are nearly 80% of conversations (OpenAI describes the sample as 1.5 million conversations).", "摘要：實用指引、查資料、寫作三類合計近 80%（OpenAI 說明樣本為 150 萬則對話）。"], rel: ["low", "NBER working paper, not peer reviewed; authors from OpenAI and Harvard; ChatGPT's own usage data. Pending review: whether to keep it.", "NBER 工作論文，未經同行審查；作者來自 OpenAI 與哈佛；ChatGPT 自家使用資料。 待確認是否保留。"], tip: ["How people use ChatGPT: practical guidance, seeking information and writing are nearly 80% of conversations", "ChatGPT 使用方式：實用指引、查資料、寫作合計近八成"],
      ref: 'Chatterji, A., et al. (7 authors). How People Use ChatGPT. NBER Working Paper 34255, September 2025. DOI 10.3386/w34255.', url: "https://www.nber.org/papers/w34255" },
    { n: 5, loc: ["Abstract: software development and writing are nearly half of usage; Section 3.1: Computer and Mathematical occupations 37.2% of queries (data December 2024 – January 2025).", "摘要：軟體開發與寫作合計近一半；第 3.1 節：電腦與數學類職業占 37.2%（資料 2024-12～2025-01）。"], rel: ["low", "arXiv preprint, not peer reviewed; Anthropic's own data, over 4 million conversations. Pending review: whether to keep it.", "arXiv 預印本，未經同行審查；Anthropic 自家資料，超過 400 萬則對話。 待確認是否保留。"], tip: ["Millions of Claude conversations: software development and writing are nearly half of use", "數百萬則 Claude 對話：軟體開發與寫作合計近一半"],
      ref: 'Handa, K., et al. (15 authors). Which Economic Tasks are Performed with AI? Evidence from Millions of Claude Conversations. arXiv:2503.04761, 2025.', url: "https://arxiv.org/abs/2503.04761" },
    { n: 6, rel: ["low", "arXiv preprint (not yet confirmed as peer reviewed); Alibaba production traces, billions of requests. Pending review: whether to keep it.", "arXiv 預印本（尚未確認通過審查）；阿里巴巴正式環境紀錄，數十億筆請求。 待確認是否保留。"], tip: ["Production LLM serving workloads: how requests and their lengths behave", "正式環境 LLM 服務負載：請求與長度的特性"],
      ref: 'Xiang, Y., et al. (6 authors). ServeGen: Workload Characterization and Generation of Large Language Model Serving in Production. arXiv:2505.09999, 2025 (NSDI\'26).', url: "https://arxiv.org/abs/2505.09999" },
    { n: 7, rel: ["high", "ICLR 2024 conference paper (peer reviewed); UC Berkeley and others; 1M real conversations, April–August 2023. Collected on a public demo site, so prompts are shorter than in enterprise use.", "ICLR 2024 會議論文（同行審查）；UC Berkeley 等；100 萬則真實對話（2023-04～08）。資料來自公開試用網站，提示較企業內部短。"], tip: ["1M chat conversations: on average 69.5 tokens per prompt, 214.5 per response, 2.0 turns", "100 萬則對話：平均每則提示 69.5 tokens、回答 214.5、2.0 輪"],
      inp: ["Input length: Section 3.1 Table 1 — 69.5 tokens per prompt on average (Llama 2 tokenizer), 214.5 per response, 2.0 turns.", "輸入長度：第 3.1 節表 1——每則提示平均 69.5 tokens（Llama 2 tokenizer）、回答 214.5、2.0 輪。"],
      ref: 'Zheng, L., et al. (13 authors). LMSYS-Chat-1M: A Large-Scale Real-World LLM Conversation Dataset. arXiv:2309.11998, 2023.', url: "https://arxiv.org/abs/2309.11998" },
    { n: 8, rel: ["low", "arXiv preprint, not peer reviewed. Pending review: whether to keep it.", "arXiv 預印本，未經同行審查。 待確認是否保留。"], tip: ["Coding agents: successful mini-SWE-agent runs typically stay under 20k-30k tokens", "Coding Agent：成功的 mini-SWE-agent 對話多在 2 萬～3 萬 tokens 以下"],
      ref: 'Raju, R., et al. (5 authors). The Limits of Long-Context Reasoning in Automated Bug Fixing. arXiv:2602.16069, 2026.', url: "https://arxiv.org/abs/2602.16069" },
    { n: 9, rel: ["low", "Hugging Face dataset card, not an academic paper; reference only.", "Hugging Face 資料集說明，非學術論文；僅供參考。"], tip: ["Claude Code traces on SWE-bench: input per turn median about 33K-72K tokens, by model", "Claude Code 在 SWE-bench：每輪輸入中位數約 3.3 萬～7.2 萬 tokens，依模型而異"],
      ref: 'Netpreme. netpreme/coding_agent_traces (dataset card). Hugging Face.', url: "https://huggingface.co/datasets/netpreme/coding_agent_traces" },
    { n: 10, rel: ["mid", "NVIDIA official sizing guide (vendor document, not peer reviewed).", "NVIDIA 官方規劃指南（廠商文件，非同行審查）。"], tip: ["NVIDIA sizing guide: 10% of users at once as the base case → normal use 10%", "NVIDIA 規劃指南：同時 10% 為基準 → 一般 10%"],
      ref: 'NVIDIA. RAG Sizing Guidelines. Enterprise RAG Retrieval Scaling and Sizing Guide.', url: "https://docs.nvidia.com/enterprise-reference-architectures/enterprise-rag-retrieval-scaling-and-sizing-guide/latest/rag-sizing-guidelines.html" },
    { n: 11, rel: ["mid", "NVIDIA official product specification.", "NVIDIA 官方產品規格。"], tip: ["RTX PRO 6000 Server Edition: 96 GB GDDR7 per GPU", "RTX PRO 6000 Server Edition：單卡 96 GB GDDR7"],
      ref: 'NVIDIA. NVIDIA RTX PRO 6000 Blackwell Server Edition (product page).', url: "https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/" },
    { n: 12, rel: ["mid", "NVIDIA official product specification.", "NVIDIA 官方產品規格。"], tip: ["H100: 80 GB per GPU, 3.35 TB/s (H100 SXM)", "H100：單卡 80 GB、3.35 TB/s"],
      ref: 'NVIDIA. NVIDIA H100 GPU (product page).', url: "https://www.nvidia.com/en-us/data-center/h100/" },
    { n: 13, rel: ["mid", "NVIDIA official reference architecture.", "NVIDIA 官方參考架構。"], tip: ["HGX AI Factory components: H200 141 GB, B300 288 GB HBM3e, NVLink 1,800 GB/s", "HGX AI Factory 元件：H200 141 GB、B300 288 GB HBM3e、NVLink 1,800 GB/s"],
      ref: 'NVIDIA. Components. NVIDIA HGX AI Factory reference architecture.', url: "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components" },
    { n: 14, rel: ["mid", "Seller's public price list (quote, not a study).", "經銷商公開報價（報價，非研究）。"], tip: ["NodeX: 8× PRO 6000 server from US$121,384 (indicative, 10 Nov 2026)", "NodeX：PRO 6000 八卡整機 US$121,384 起（參考價，2026-11-10）"],
      ref: "NodeX. 8× RTX PRO 6000 Server: Configuration & Price. Updated 10 November 2026.", url: "https://nodexservers.com/8x-rtx-pro-6000-server/" },
    { n: 15, rel: ["mid", "Seller's public price list (quote, not a study).", "經銷商公開報價（報價，非研究）。"], tip: ["UpStation: 8× PRO 6000 server US$177,430 net (3 Nov 2026)", "UpStation：PRO 6000 八卡整機 US$177,430（2026-11-03）"],
      ref: "UpStation. 8x NVIDIA RTX PRO 6000 Blackwell Server Edition, Intel (UPS-GPU-RTXPRO-8). Prices as of 2026-11-03.", url: "https://ai.upstation.io/p/UPS-GPU-RTXPRO-8" },
    { n: 16, rel: ["mid", "Seller's public price list (quote, not a study).", "經銷商公開報價（報價，非研究）。"], tip: ["Gatewell USA: HGX H100 8-GPU, US$295,000–320,000 per system (27 Nov 2026)", "Gatewell USA：HGX H100 八卡每台 US$295,000–320,000（2026-11-27）"],
      ref: "Gatewell USA. NVIDIA HGX H100 8 GPU system. Prices posted November 27, 2026.", url: "https://gatewellusa.com/ai-compute/p/nvidia-hgx-h100-8gpu" },
    { n: 17, rel: ["mid", "Seller's public price list (quote, not a study).", "經銷商公開報價（報價，非研究）。"], tip: ["GPU World: DGX B300 (8 GPUs), US$658,100 per unit", "GPU World：DGX B300 八卡每台 US$658,100"],
      ref: "GPU World. NVIDIA DGX B300 Price & Quote.", url: "https://gpuworld.ai/intl/hardware-part/nvidia-dgx-b300" },
    { n: 18, tip: ["Bank of Taiwan USD spot sell 33.045 (8 Dec 2026)", "臺灣銀行美金即期賣出 33.045（2026-12-08）"],
      ref: "臺灣銀行 Bank of Taiwan. 美金即期匯率 USD spot rate history. 2026-12-08.", url: "https://rate.bot.com.tw/xrt/quote/l6m/USD/spot" },
    { n: 19, rel: ["high", "USENIX FAST 2025 Best Paper (peer reviewed); Moonshot AI and Tsinghua University; a 1-hour sample of real online requests.", "USENIX FAST 2025 最佳論文（同行審查）；月之暗面與清華大學；一小時真實線上請求抽樣。"],
      tip: ["Mooncake (FAST 2025): real online requests, average input 7,590 tokens, output 182", "Mooncake（FAST 2025）：真實線上請求，平均輸入 7,590 tokens、輸出 182"],
      inp: ["Input length: Section 4.2 “Statistical Features”, Figure 5 — average input 7,590 tokens, average output 182 (23,608 requests in a 1-hour sample, Section 4); averages only, no median.", "輸入長度：第 4.2 節「Statistical Features」、圖 5——平均輸入 7,590 tokens、平均輸出 182（第 4 節：一小時抽樣 23,608 筆）；只有平均，無中位數。"],
      ref: "Qin, R., et al. Mooncake: Trading More Storage for Less Computation — A KVCache-centric Architecture for Serving LLM Chatbot. USENIX FAST 2025 (arXiv:2407.00079).", url: "https://www.usenix.org/conference/fast25/presentation/qin" },
    { n: 20, rel: ["high", "ISCA 2024 (ACM/IEEE, peer reviewed); Microsoft and University of Washington; Azure production traces, 20 minutes on 2023-11-11.", "ISCA 2024（ACM/IEEE，同行審查）；Microsoft 與華盛頓大學；Azure 正式環境紀錄，2023-11-11 共 20 分鐘。"], tip: ["Azure production traces (Splitwise): median prompt 1,020 tokens (conversation), 1,500 (coding)", "Azure 正式環境紀錄（Splitwise）：提示中位數 1,020 tokens（對話）、1,500（Coding）"],
      inp: ["Input length: Section III-A “Number of prompt and generated tokens”, Fig. 3(a) — conversation median 1,020 prompt tokens, coding median 1,500 (Azure, 20 minutes, 2023-11-11).", "輸入長度：第 III-A 節「Number of prompt and generated tokens」、圖 3(a)——對話提示中位數 1,020 tokens、Coding 1,500（Azure，20 分鐘，2023-11-11）。"],
      ref: "Patel, P., et al. Splitwise: Efficient Generative LLM Inference Using Phase Splitting. ISCA 2024, DOI 10.1109/ISCA59077.2024.00019 (arXiv:2311.18677).", url: "https://arxiv.org/abs/2311.18677" },
    { n: 21, rel: ["high", "Findings of EMNLP 2026 (ACL, peer reviewed); the numbers come from a real production RAG trace.", "EMNLP 2026 Findings（ACL，同行審查）；數字來自正式環境的 RAG 實際紀錄。"], test: ["4K", "4K", "4K is a test step rounded up from the mean 3,647, not a paper value. The mean already includes system prompt, retrieved passages, history and question.", "4K 是由平均 3,647 上調的測試級距，不是論文數值。這個平均已含系統提示、檢索段落、歷史與問題。"], tip: ["RAGPulse: production RAG trace, input clusters around 3,000 tokens (mean 3,647)", "RAGPulse：正式環境 RAG 紀錄，輸入集中在約 3,000 tokens（平均 3,647）"], out2: ["Section 3.1, Fig. 2: mean ≈ 359 tokens (mostly about 300)", "第 3.1 節、圖 2：平均 ≈ 359 tokens（多數約 300）", "test cap 512", "測試上限 512", "512 is an engineering test cap rounded up from the mean 359; the model stops on its own and is not forced to fill it. Numbers follow the Findings of EMNLP 2026 version (arXiv v1 2511.12979 gives different numbers).", "512 是把平均 359 往上取整的工程測試上限，模型自然結束，不強迫寫滿；以 EMNLP 2026 Findings 版為準（arXiv v1 2511.12979 的數字不同）。"],
      inp: ["Input length: Section 3.1, Fig. 2: mean ≈ 3.7K", "輸入長度：第 3.1 節、圖 2：平均 ≈ 3.7K"],
      ref: "Wang, Z., et al. RAGPulse: A Real-World RAG Workload Capturing Authentic Temporal Reuse Patterns for Efficient Serving. Findings of EMNLP 2026, pp. 7065–7076. DOI 10.18653/2026.findings-emnlp.335.", url: "https://aclanthology.org/2026.findings-emnlp.335" },
    { n: 22, rel: ["mid", "ISCA 2025 (ACM/IEEE, peer reviewed), but about 512 tokens is the experiment setting, not a production statistic; used only as a lower bound.", "ISCA 2025（ACM/IEEE，同行審查），但約 512 tokens 是實驗設定，不是正式環境統計；只當下限。"], test: ["4K", "4K", "Below 4K, so testing 4K covers it; 4K comes from [21].", "低於 4K，測 4K 已涵蓋；4K 依 [21]。"], tip: ["RAGO: RAG serving configuration, 5 passages × about 100 tokens, prompt about 512 tokens", "RAGO：RAG 服務設定，5 段 × 約 100 tokens，提示約 512 tokens"],
      inp: ["Input length: Section 4, Table 3: experiment setting, prompt ≈ 0.5K (lower bound)", "輸入長度：第 4 節、表 3：實驗設定，提示 ≈ 0.5K（下限）"],
      ref: "Jiang, W., et al. RAGO: Systematic Performance Optimization for Retrieval-Augmented Generation Serving. ISCA 2025, pp. 974–989. DOI 10.1145/3695053.3731093.", url: "https://doi.org/10.1145/3695053.3731093" },
    { n: 23, rel: ["high", "USENIX OSDI 2024 (peer reviewed). Scope: specific multi-step LLM applications, not enterprise tool tasks in general.", "USENIX OSDI 2024（同行審查）。適用範圍：特定多步驟 LLM 應用，不等於一般企業工具任務。"], test: ["4K", "4K", "4K is the top of this case, not an average of tool tasks → test 4K.", "4K 是這個案例的上限，不是工具任務平均 → 測 4K。"], out2: ["Section 3, Fig. 3a: output around 50 tokens per call", "第 3 節、圖 3a：每次輸出約 50 tokens", "test cap 512", "測試上限 512", "512 is our test cap, not derived from the paper (about 10× its value); memory is reserved for the cap.", "512 是我們設的測試上限，不是論文推出的（約論文值的 10 倍）；記憶體照上限預留。"], tip: ["Parrot: one multi-step application, 150–4,000 tokens per prompt, output around 50 tokens", "Parrot：特定多步驟應用，每則提示 150～4,000 tokens、每次輸出約 50 tokens"],
      inp: ["Input length: Section 3, Fig. 3a: 0.15K–4K per prompt", "輸入長度：第 3 節、圖 3a：每則 0.15K～4K"],
      ref: "Lin, C., et al. Parrot: Efficient Serving of LLM-based Applications with Semantic Variable. USENIX OSDI 2024, pp. 929–945.", url: "https://www.usenix.org/conference/osdi24/presentation/lin-chaofan" },
    { n: 24, rel: ["mid", "IEEE IISWC 2026 (peer reviewed), but the numbers come from benchmark agent runs, not production traffic.", "IEEE IISWC 2026（同行審查），但數字來自 benchmark 的 Agent 執行，不是正式環境流量。"], test: ["64K, 32K", "64K、32K", "The full input of the last call; a stress-test step, not a study-proven average. Both are test steps we chose, not paper values. The paper differs by task: ADE 37.2K–60.3K, GAIA 52.5K–54.5K, Terminal-Bench 63.5K–65.1K, SWE-bench Pro 68.7K–80.1K. 32K (history compaction) is not in the paper.", "最後一次呼叫的完整輸入，是壓力測試級距，不是研究證實的平均。兩個都是我們指定的測試級距，不是論文數值。論文依任務差很多：ADE 3.72 萬～6.03 萬、GAIA 5.25 萬～5.45 萬、Terminal-Bench 6.35 萬～6.51 萬、SWE-bench Pro 6.87 萬～8.01 萬。32K（壓縮歷史）論文沒有。"], tip: ["Claude Code agent on benchmarks (Qwen3.6-27B, Gemma4-31B): context used per task, mean by task 37.2K–80.1K (max 171K)", "Claude Code Agent 跑 benchmark（Qwen3.6-27B、Gemma4-31B）：每個任務的 context 用量，依任務平均 3.72 萬～8.01 萬（最大 17.1 萬）"],
      inp: ["Input length: Section IV, Fig. 4: by task, mean 37.2K–80.1K", "輸入長度：第 IV 節、圖 4：依任務平均 37.2K～80.1K"],
      ref: "Yuan, Nayak, Kundu, Talati. Agentic AI Workload Characterization. IEEE IISWC 2026, pp. 377–391. DOI 10.1109/IISWC71020.2026.00041.", url: "https://doi.org/10.1109/IISWC71020.2026.00041" },
    { n: 25, rel: ["high", "TACL 2025 (ACL / MIT Press, peer reviewed); human-created English conversations, not usage logs.", "TACL 2025（ACL／MIT Press，同行審查）；人工建立的英文對話，不是使用紀錄。"], test: ["16K", "16K", "The full input of the last call; a stress-test step, not a study-proven average. 16K is the R&D stress-test point.", "最後一次呼叫的完整輸入，是壓力測試級距，不是研究證實的平均。16K 是研發部的壓力測試點。"], tip: ["mtRAG: multi-turn RAG benchmark, 110 conversations averaging 7.7 turns", "mtRAG：多輪 RAG 基準，110 段對話、平均 7.7 輪"],
      lab: ["Turns", "對話輪數"], inp: ["Abstract: 110 conversations, mean 7.7 turns", "摘要：110 段對話，平均 7.7 輪"],
      ref: "Katsis, Y., et al. mtRAG: A Multi-Turn Conversational Benchmark for Evaluating Retrieval-Augmented Generation Systems. TACL 13, 2025, pp. 784–808. DOI 10.1162/tacl.a.19.", url: "https://aclanthology.org/2025.tacl-1.36/" }
  ];
  /* David 12/29「可信度判斷標準跟邏輯是什麼要補上」「取這兩個的數字」「點擊可以看描述」: the grading rule sits at the top of every
     References box (click to open); only high and medium sources are used for numbers on the page */
  var RELRULE = '<details class="cz-relrule"><summary>Reliability criteria<small class="zhs">可信度判斷標準（點擊展開）</small></summary><ul>' +
    '<li><b class="cz-rr high">High 高</b>Peer-reviewed conference or journal with numbers from real usage records; or official government statistics.<small class="zhs">經過同行審查的正式會議或期刊，而且數字來自真實的使用紀錄；或政府官方統計。</small></li>' +
    '<li><b class="cz-rr mid">Medium 中</b>Peer reviewed but the numbers are simulated or an experiment setting; or official vendor specifications, measurements and public price lists.<small class="zhs">經過同行審查，但數字是模擬或實驗設定；或是廠商官方的規格、量測與公開報價。</small></li>' +
    '<li><b class="cz-rr low">Low 低</b></li>' +
    '</ul><p>Rule: numbers on this page use high and medium sources only.<small class="zhs">規則：本頁的數字只用高、中的來源。</small></p></details>';
  function vcite(ns) {
    return '<sup class="cz-cite">' + ns.map(function (n) { var r = VREFS[n - 1];
      return '<a class="cz-cn" href="#czRef' + n + '" data-ref="' + n + '" aria-label="Reference ' + n + ": " + r.tip[0] + '">[' + n + "]<i>" + r.tip[0] + '<small class="zhs">' + r.tip[1] + "</small></i></a>"; }).join("") + "</sup>";
  }
  /* David 12/29 「來回到細項」「每一個出處」: every reference lists the items that cite it, each a link back to that item */
  function linkRefs() {
    $$("details.cz-vrefs").forEach(function (box) {
      var sec = box.closest("section") || box.parentNode;
      $$("ol.cz-vrefl > li[id]", box).forEach(function (li) {
        if (li.querySelector(".cz-vback")) return;
        var n = li.id.split("-").pop(), cites = $$('.cz-cn[data-ref="' + n + '"]', sec);
        if (!cites.length) return;
        var links = cites.map(function (c, k) {
          if (!c.id) c.id = li.id.replace("czRef", "czCite") + "-" + (k + 1);
          var host = c.closest("tr") || c.closest("li") || c.closest("p") || c.parentNode, cell = c.closest("th") || (host.tagName === "TR" ? host.cells[host.cells.length < host.closest("table").rows[0].cells.length ? 0 : 1] || host.cells[0] : host);
          var cl = cell.cloneNode(true); $$(".cz-cite,sup,.cz-cn,input", cl).forEach(function (x) { x.remove(); });
          var zh = $$(".zhs", cl).map(function (x) { var t = x.textContent; x.remove(); return t; }).join(" ").replace(/\s+/g, " ").trim();
          var en = cl.textContent.replace(/\s+/g, " ").trim(); if (!c.closest("th") && host.tagName !== "TR") en = zh = ""; var cut = function (t) { return t.length > 28 ? t.slice(0, 28) + "…" : t; };
          return '<a class="cz-vback" href="#' + c.id + '">↩ ' + cut(en || "Back to text") + '<small class="zhs">' + cut(zh || en || "回到內文") + "</small></a>";
        });
        links = links.filter(function (h, k) { var t = h.replace(/^<a[^>]*>/, ""); return links.findIndex(function (x) { return x.replace(/^<a[^>]*>/, "") === t; }) === k; });
        li.insertAdjacentHTML("beforeend", '<span class="cz-vbacks"><span class="cz-vbk">Used in<small class="zhs">出處用於</small></span>' + links.join("") + "</span>");
      });
    });
  }
  /* David 12/29「點擊可以看描述」: the reliability reason and every "why / ?" explanation open on click (also on phones) */
  function czTap(e) {
    if (e.target.closest(".cz-relsrc")) return false;
    var t = e.target.closest(".cz-tap"); if (t) { var on = t.classList.toggle("open"); t.setAttribute("aria-expanded", on); return true; }
    var q = e.target.closest(".cz-vtest-i[title], .cz-vf-q[title]"); if (!q) return false;
    var nx = q.nextElementSibling; if (nx && nx.classList.contains("cz-qpop")) { nx.remove(); return true; }
    var pop = document.createElement("span"); pop.className = "cz-qpop"; pop.textContent = q.getAttribute("title"); q.insertAdjacentElement("afterend", pop); return true;
  }
  document.addEventListener("click", function (e) { if (czTap(e)) e.preventDefault(); });
  document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && czTap(e)) e.preventDefault(); });
  /* David 12/29 「特別hightlight 1.使用情境」「要看得出來在呼應」: the 1 badge in the 2.2 title jumps to section 1 Use Case */
  document.addEventListener("click", function (e) {
    var a = e.target.closest(".cz-vf-uc"); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var t = ["plan-s1c", "plan-s1"].map(function (id) { return document.getElementById(id); }).filter(function (x) { return x && x.offsetParent; })[0]; if (!t) return;
    t.scrollIntoView({ block: "start" }); t.classList.remove("cz-vhit"); void t.offsetWidth; t.classList.add("cz-vhit");
  }, true);
  document.addEventListener("click", function (e) {
    var a = e.target.closest(".cz-vback"); if (!a) return;
    e.preventDefault(); var c = document.getElementById(a.getAttribute("href").slice(1)); if (!c) return;
    for (var d = c.closest("details"); d; d = d.parentNode.closest("details")) d.open = true;
    var host = c.closest("tr") || c.closest("li") || c.closest("p") || c;
    host.scrollIntoView({ block: "center" }); host.classList.remove("cz-vhit"); void host.offsetWidth; host.classList.add("cz-vhit");
  });
  new MutationObserver(function () { clearTimeout(linkRefs.t); linkRefs.t = setTimeout(linkRefs, 60); }).observe(document.body, { childList: true, subtree: true });
  /* David 12/29 「都一起更新」(ChatGPT Memory Budget report): interactive calculation in 2.1 - input, NP per model and runtime
     basis are adjustable; theoretical (weights + KV), planning value (+ runtime, × 1.15) and measured VRAM are kept apart, and
     the formula error is only shown where the same test point was measured (R&D 12/28 matrix, round 1). */
  var VCALC = { inp: 16, out: 1024, np: [5, 5, 5], rt: "meas" };   /* David 12/29: output tokens count in the KV context too (t = input + output) */
  var VC_M = [["Gemma 4 26B", 17.0, [[25, 8, 256, 1024], [5, 2, 512, 0]], 0], ["Qwen3.6 35B", 22.1, [[10, 2, 256, 0]], 62], ["Qwen3.8 27B", 16.6, [[16, 4, 256, 0]], 147]];
  var VC_MEAS = { 4: { 1: [57.6, 42.1, 2.4], 3: [59.5, 32.8, 7.6], 5: [61.5, 25.0, 13.7] }, 8: { 1: [58.0, 43.1, 4.6], 3: [60.9, 30.1, 15.1], 5: [63.8, 21.2, 26.3] }, 16: { 1: [58.9, 44.2, 9.5], 3: [63.6, 24.8, 31.2], 5: [68.3, 15.6, 55.8] } };
  /* measured peak share of the whole GPU: gpu_mem_peak_mib / 97,887 MiB, R&D 12/28 round 1 */
  var VC_MEAS_P = { 4: { 1: 56.2, 3: 58.2, 5: 60.1 }, 8: { 1: 56.7, 3: 59.5, 5: 62.3 }, 16: { 1: 57.6, 3: 62.1, 5: 66.7 } };
  function vcKV(m, k, o) { var t = k * 1024 + (o || 1024); return m[2].reduce(function (a, g) { return a + g[0] * 2 * g[1] * g[2] * 2 * (g[3] ? Math.min(t, g[3]) : t); }, 0) / 1e9 + m[3] * 1048576 / 1e9; }
  function visCalcTool() {
    var bi = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; }, S = VCALC, rt = S.rt === "meas" ? 0.4 : 5, f = function (v, d) { return v.toFixed(d === undefined ? 1 : d); };
    var T = { w: 0, kv: 0, r: 0, h: 0, sub: 0 };
    var rows = VC_M.map(function (m, i) { var n = S.np[i], kv = n * vcKV(m, S.inp, S.out), b = m[1] + kv + rt; T.w += m[1]; T.kv += kv; T.r += rt; T.sub += b;
      return "<tr><th>" + m[0] + "</th><td>" + n + "</td><td>" + f(m[1]) + "</td><td>" + n + " × " + f(vcKV(m, S.inp, S.out), 3) + " = " + f(kv, 2) + "</td><td>" + f(rt) + "</td><td><b>" + f(b) + "</b></td></tr>"; }).join("");
    var theo = T.w + T.kv, same = S.np[0] === S.np[1] && S.np[1] === S.np[2], ms = same && S.out === 1024 && VC_MEAS[S.inp] && VC_MEAS[S.inp][S.np[0]];
    var users = S.np[0] + S.np[1] + S.np[2], GPU = 96, LINE = 0.9, share = T.sub / GPU, fits = share <= LINE, srv = users * 8, need = srv >= 100 ? 1 : Math.ceil(100 / srv);
    var sel = function (k, v, opts) { return '<select class="cz-vc-in" data-k="' + k + '" aria-label="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; };
    var npo = [1, 2, 3, 4, 5].map(function (n) { return [n, "NP" + n]; });
    var grade = function (v) { return v >= 20 ? '<b class="cz-vm-good">' + f(v) + "</b>" : v >= 12 ? '<b class="cz-vm-ok">' + f(v) + "</b>" : '<b class="cz-vm-bad">' + f(v) + "</b>"; };
    var pct = function (v) { return Math.min(100, v / GPU * 100).toFixed(1) + "%"; }, sp = (share * 100).toFixed(1) + "%";
    return '<div class="cz-vc" id="czVcalc"><div class="cz-vc-ctl">' +
      "<label>" + bi("Input", "輸入") + " " + sel("inp", S.inp, [[4, "4K"], [8, "8K"], [16, "16K"], [32, "32K"]]) + "</label>" +
      "<label>" + bi("Output", "輸出") + " " + sel("out", S.out, [[512, "512（planning 規劃）"], [1024, "1,024（stress test 壓測）"]]) + "</label>" +
      VC_M.map(function (m, i) { return "<label>" + m[0].split(" ")[0] + (i ? m[0].split(" ")[0] === "Qwen3.6" ? "" : "" : "") + " " + sel("np" + i, S.np[i], npo) + "</label>"; }).join("") +
      "<label>" + bi("Runtime", "執行開銷") + " " + sel("rt", S.rt, [["meas", "0.4 GB／model（measured 實測）"], ["cons", "5 GB／model（conservative 保守）"]]) + "</label></div>" +
      '<div class="wq-cap"><table class="cz-tb cz-vmeas-t">' + "<thead><tr><th>" + bi("Model", "模型") + "</th><th>NP</th><th>" + bi("Weights", "權重") + "</th><th>" + bi("KV (users × per user)", "KV（人數 × 每人）") + "</th><th>" + bi("Runtime", "執行開銷") + "</th><th>" + bi("Subtotal", "小計") + "</th></tr></thead><tbody>" + rows +
      '<tr class="cz-vmf-tot"><th>' + bi("Total", "合計") + "</th><td>" + users + "</td><td>" + f(T.w) + "</td><td>" + f(T.kv) + "</td><td>" + f(T.r) + '</td><td><b class="' + (fits ? "cz-vm-good" : "cz-vm-bad") + '">' + f(T.sub) + " GB · " + sp + "</b></td></tr></tbody></table></div>" +
      '<div class="cz-vc-bar" role="img" aria-label="Memory against the whole GPU"><span class="th" style="width:' + pct(theo) + '"></span><span class="pl" style="left:' + pct(theo) + ";width:" + (Math.min(100, T.sub / GPU * 100) - Math.min(100, theo / GPU * 100)).toFixed(1) + '%"></span>' + (ms ? '<i class="ms" style="left:' + pct(ms[0]) + '"></i>' : "") + '<i class="ln" style="left:90%"></i><em>' + bi("90% line · one card 96 GB", "90% 規劃線・一張卡 96 GB") + "</em></div>" +
      '<div class="cz-vc-3"><p><span>' + bi("Theoretical (weights + KV)", "理論估算（權重＋KV）") + "</span><b>" + f(theo) + " GB</b></p>" +
      "<p><span>" + bi("Planning value, theoretical (+ runtime)", "規劃值，理論（＋執行開銷）") + '</span><b class="' + (fits ? "cz-vm-good" : "cz-vm-bad") + '">' + sp + "</b><em>" + bi(f(T.sub) + " GB of the whole GPU", "整張卡的 " + f(T.sub) + " GB") + "</em></p>" +
      "<p><span>" + bi("Measured VRAM (PRO6000)", "實機量測（PRO6000）") + "</span>" + (ms ? "<b>" + VC_MEAS_P[S.inp][S.np[0]].toFixed(1) + "%</b><em>" + bi("peak, of the whole GPU · " + f(ms[0]) + " GB; measured − theoretical " + (ms[0] - theo >= 0 ? "+" : "") + f(ms[0] - theo) + " GB", "峰值占整張卡・" + f(ms[0]) + " GB；實測 − 理論 " + (ms[0] - theo >= 0 ? "+" : "") + f(ms[0] - theo) + " GB") + "</em>" : '<b class="cz-vc-na">' + bi("Not measured", "此測點未量測") + "</b><em>" + bi("measured: NP 1/3/5 equal, 4K/8K/16K", "已測：三模型同 NP 1／3／5，4K／8K／16K") + "</em>") + "</p></div>" +
      '<div class="cz-vc-cap"><p><span class="cz-vc-k"><span class="lg-en">Memory limit</span><small class="zhs">記憶體限制</small></span> ' + (fits ? bi(sp + " of the whole GPU ≤ 85%: fits", "占整張卡 " + sp + " ≤ 85%：放得下") : bi(sp + " of the whole GPU > 85%: does not fit, lower NP or input", "占整張卡 " + sp + " > 85%：放不下，請降低 NP 或輸入")) + "</p>" +
      "<p><span class=\"cz-vc-k\"><span class=\"lg-en\">Speed limit (SLA)</span><small class=\"zhs\">速度限制（SLA）</small></span> " + (ms ? bi("slowest per user ", "每人最慢 ") + grade(ms[1]) + " tok/s · " + bi("first token up to ", "首字最慢 ") + '<b class="' + (ms[2] <= 5 ? "cz-vm-good" : "cz-vm-warn") + '">' + f(ms[2]) + " s</b>" : bi("not measured at this point", "此測點未量測")) + "</p>" +
      "<p><span class=\"cz-vc-k\"><span class=\"lg-en\">Users</span><small class=\"zhs\">可服務人數</small></span> " + bi(users + " per GPU · " + srv + " per 8-GPU server (configuration cap, to be verified) · peak 100 → " + (fits ? need + " server" + (need > 1 ? "s" : "") : "—"), "每卡 " + users + " 人・一台八卡 " + srv + " 人為配置上限，待實測驗證・巔峰 100 人 → " + (fits ? need + " 台" : "—")) + "</p></div>" +
      vfNote(["Planned values are formula results, not measured memory.", "規劃值是公式結果，不是實測顯存。"],
        [["Measured: R&D 12/28, one PRO6000, round 1.", "實測：研發部 12/28，PRO6000 單卡第 1 輪。"],
          ["GB here are 10⁹ bytes. One card is 96 GB. Fits = planning value ≤ 90% of the card (86.4 GB); less than 10% free shows a warning.", "這裡的 GB 是 10⁹ bytes。一張卡 96 GB。放得下＝規劃值 ≤ 一張卡 90%（86.4 GB）；剩餘不到 10% 會跳警告。"],
          ["Changed 12/30: the old rule (× 1.15, then ≤ 96 GB) allowed at most 83.5 GB; the new line allows 87.2 GB, so the same setup fits slightly more easily.", "12/30 調整：舊規則（× 1.15 後 ≤ 96 GB）最多 83.5 GB；新規劃線是 87.2 GB，同樣的配置會比較容易放得下。"],
          ["The old rule adds 5 GB runtime per model; measured runtime is about 1 GB per GPU.", "舊規則每模型加 5 GB 執行開銷；實測每卡約 1 GB。"]],
        ["llama.cpp b12887, Q4_K_M, KV f16.", "llama.cpp b12887、Q4_K_M、KV f16。"]) + "</div>";
  }
  document.addEventListener("change", function (e) {
    var s = e.target.closest(".cz-vc-in"); if (!s) return;
    var k = s.dataset.k, v = s.value;
    if (k === "inp") VCALC.inp = +v; else if (k === "out") VCALC.out = +v; else if (k === "rt") VCALC.rt = v; else VCALC.np[+k.slice(2)] = +v;
    var box = document.getElementById("czVcalc"); if (box) box.outerHTML = visCalcTool();
  });
  function vasm() { return ""; }      // David 2026-12-09: the 'Assumption 假設（無文獻）' badge is removed everywhere
  /* David (2026-12-08): "位置通常都在那個大題的最下面" - each section ends with the references it cites; numbers stay page-wide */
  function visRefs(html, key, ex) {
    var used = {}; html.replace(/data-ref="(\d+)"/g, function (m, n) { used[n] = 1; return m; });
    var list = VREFS.filter(function (r) { return used[r.n]; });
    if (!list.length) return html;   /* David 12/31 「這個沒東西移除」: no empty References (0) */
    html = html.replace(/href="#czRef(\d+)"/g, 'href="#czRef' + key + '-$1"');
    var li = function (r) { return '<li id="czRef' + key + "-" + r.n + '"><b>[' + r.n + "]</b> " + r.ref + ' <a href="' + r.url + '">' + r.url.replace(/^https?:\/\//, "").split("/")[0] + "</a>" + (r.loc ? '<span class="cz-vrefi cz-vrefloc"><span class="lg-en"><b>In the paper</b>' + r.loc[0] + '</span><small class="zhs"><b>論文位置</b>' + r.loc[1] + "</small></span>" : "") +
      (r.rel ? '<span class="cz-vrefi cz-vrel cz-tap ' + r.rel[0] + '" tabindex="0" role="button" aria-expanded="false"><span class="lg-en"><b>Reliability: ' + ({ high: "high", mid: "medium", low: "low" }[r.rel[0]]) + '</b><span class="cz-taph">Source ▸</span><span class="cz-tapx">' + r.rel[1] + ' <a class="cz-relsrc" href="' + r.url + '" target="_blank" rel="noopener">Source: ' + r.url.replace(/^https?:\/\//, "").split("/")[0] + '</a></span></span><small class="zhs"><b>可信度：' + ({ high: "高", mid: "中", low: "低" }[r.rel[0]]) + '</b><span class="cz-taph">點擊出處 ▸</span><span class="cz-tapx">' + r.rel[2] + ' <a class="cz-relsrc" href="' + r.url + '" target="_blank" rel="noopener">出處：' + r.url.replace(/^https?:\/\//, "").split("/")[0] + "</a></span></small></span>" : "") +
      (r.inp ? '<span class="cz-vrefi"><span class="lg-en"><b>' + (r.lab ? r.lab[0] : "Input length") + "</b>" + r.inp[0].replace(/^Input length: /, "") + (r.test ? '<em class="cz-vtest-i"' + (r.test[2] ? ' tabindex="0" title="' + r.test[2] + '"' : "") + '>→ Suggested test ' + r.test[0] + (r.test[2] ? '<i class="cz-vtest-q cz-why">Basis</i>' : "") + "</em>" : "") + '</span><small class="zhs"><b>' + (r.lab ? r.lab[1] : "輸入長度") + "</b>" + r.inp[1].replace(/^輸入長度：/, "") + (r.test ? '<em class="cz-vtest-i"' + (r.test[2] ? ' tabindex="0" title="' + r.test[3] + '"' : "") + '>→ 建議測試 ' + r.test[1] + (r.test[2] ? '<i class="cz-vtest-q cz-why">依據</i>' : "") + "</em>" : "") + "</small></span>" : "") +
      (r.out2 ? '<span class="cz-vrefi"><span class="lg-en"><b>Output length</b>' + r.out2[0] + '<em class="cz-vtest-i" tabindex="0" title="' + r.out2[4] + '">→ Suggested test ' + r.out2[2] + '<i class="cz-vtest-q cz-why">Basis</i></em></span><small class="zhs"><b>輸出長度</b>' + r.out2[1] + '<em class="cz-vtest-i" tabindex="0" title="' + r.out2[5] + '">→ 建議測試 ' + r.out2[3] + '<i class="cz-vtest-q cz-why">依據</i></em></small></span>' : "") + "</li>"; };
    /* David 2026-12-08 「收合呢？？？？」: each section's References is one folded block, title shows the count; the
       citations open it (click handler opens the closest <details>). The older "Show all N" partial fold is gone. */
    var box = '<details class="cz-vis-method cz-vrefs"><summary class="cz-vcalc"><i class="cz-vcarr" aria-hidden="true">▶</i><span class="cz-vct">' +
      'References<small class="zhs">參考文獻（' + list.length + '）</small></span></summary>' + RELRULE + '<ol class="cz-vrefl">' + list.map(li).join("") + "</ol>" +
      (ex && ex.other && ex.other.length ? '<p class="cz-sub cz-vrefh">Other sources<small class="zhs">其他來源</small></p><ul class="cz-vrefl cz-vrefo">' +
        ex.other.map(function (o) { return "<li>" + (o[2] ? '<a href="' + o[2] + '">' + o[0] + "</a>" : o[0]) + '<small class="zhs">' + o[1] + "</small></li>"; }).join("") + "</ul>" : "") +
      '<p class="cz-vrefn">Some details (year, page title) were not found on the source page and are omitted.<small class="zhs">部分來源頁面未標示年份或頁面標題，故省略。</small></p></details>';
    var i = html.lastIndexOf("</section>");
    return html.slice(0, i) + box + html.slice(i);
  }
  function vdot(kind, en, zh) {
    var lab = kind === "k" ? "Known 已知" : "Estimate 預估";
    return '<span class="cz-dot ' + kind + '" tabindex="0" role="img" aria-label="' + lab + ": " + en + " " + zh + '"><i>' + en + '<small class="zhs">' + zh + "</small></i></span>";
  }
  var VDOT_LEGEND = '<span class="cz-dleg"><span class="cz-dot k" aria-hidden="true"></span>Known<small class="zhs">已知</small><span class="cz-dot e" aria-hidden="true"></span>Estimate<small class="zhs">預估</small></span>';
  /* AI Workstation has no checked RTX PRO 6000 workstation photo yet: a drawn illustration, clearly labelled, never the GB10 photo */
  var VIS_WS_ILLU = '<figure class="cz-vill" role="img" aria-label="Illustration: RTX PRO 6000 workstation"><svg viewBox="0 0 120 120" aria-hidden="true">' +
    '<rect x="38" y="10" width="44" height="96" fill="#1d222b" stroke="#c8b875" stroke-width="2"/><rect x="45" y="20" width="30" height="6" fill="#c8b875"/>' +
    '<rect x="45" y="34" width="30" height="40" fill="none" stroke="#8ab4ff" stroke-width="2"/><line x1="49" y1="44" x2="71" y2="44" stroke="#8ab4ff" stroke-width="2"/><line x1="49" y1="54" x2="71" y2="54" stroke="#8ab4ff" stroke-width="2"/><line x1="49" y1="64" x2="71" y2="64" stroke="#8ab4ff" stroke-width="2"/>' +
    '<circle cx="60" cy="90" r="5" fill="none" stroke="#c8b875" stroke-width="2"/><rect x="34" y="106" width="52" height="4" fill="#c8b875"/></svg>' +
    '<figcaption>Illustration<small class="zhs">示意圖，實機照片待補</small></figcaption></figure>';
  var VIS_CLASSES = [
    { id: "ws", en: "AI Workstation", zh: "AI 工作站", note: ["One standalone workstation", "獨立工作站"], maxGpus: VIS_WS_MAX_GPUS, img: null, name: "RTX PRO 6000 workstation" },
    { id: "srv", en: "AI Server", zh: "AI 伺服器", note: ["Below the cluster threshold", "未達叢集門檻"], maxGpus: GPU_PER * (VIS_CLUSTER_FROM - 1), img: "assets/products/pro6000-8gpu-server-cutout.png", name: "PRO6000 8-GPU server" },
    { id: "cl", en: "AI Cluster", zh: "AI 叢集", note: ["Several AI Servers as one resource pool", "多台 AI Server 組成資源池"], maxGpus: Infinity, img: "assets/products/data-center-ai-infrastructure-cutout.png", name: "PRO6000 8-GPU servers" }
  ];
  /* Upgrade hint (David 2026-12-07): more than 3 PRO6000 servers -> compare B200 / B300 / Vera Rubin. Specs only from the NVIDIA
     HGX AI Factory reference architecture (opened and checked 2026-12-07); Vera Rubin has no figure there -> to be added. */
  var VIS_UP_FROM = 3, VIS_UP_SRC = "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components";
  var VIS_UPGRADES = [
    { name: "NVIDIA B200 (HGX, 8 GPUs)", vram: 180, mem: "180 GB HBM3e · up to 8 TB/s", link: "To be added", linkZh: "待補" },
    { name: "NVIDIA B300 (HGX, 8 GPUs)", vram: 288, mem: "288 GB HBM3e · up to 8 TB/s", link: "5th-gen NVLink / NVSwitch, 1,800 GB/s GPU-to-GPU", linkZh: "第五代 NVLink／NVSwitch，GPU 間 1,800 GB/s" },
    { name: "NVIDIA Vera Rubin", vram: 0 }
  ];
  /* one calculation for both places (Summary card 3 and section 3), so the numbers always match */
  function visUpRows(res, people) {
    var budget = res.budget, fmt = function (x) { return x.toLocaleString("en-US"); };
    return VIS_UPGRADES.map(function (u) {
      if (!u.vram) return { u: u, ok: false };
      var g = Math.ceil(budget / u.vram), sv = Math.ceil(g / GPU_PER), users = Math.floor(sv * GPU_PER * u.vram / budget * people);
      return { u: u, ok: true, gpus: g, servers: sv, users: users,
        howEn: sv + " × 8 × " + u.vram + " GB ÷ " + fmt(Math.round(budget)) + " GB × " + fmt(people) + " people (memory only)",
        howZh: sv + " × 8 × " + u.vram + " GB ÷ " + fmt(Math.round(budget)) + " GB × " + fmt(people) + " 人（僅記憶體）" };
    });
  }
  /* Summary card 3: the same three classes as section 3 (+ B200 / B300 / Vera Rubin when PRO6000 needs more than 3 servers) */
  /* Four AI Server options (David 2026-12-07: "pro6000 h100 h200 b300 都是選項"; Workstation is too small and not listed).
     Specs only from pages opened and checked 2026-12-07. PRO6000 is sized by the speed target (NP per GPU, an estimate);
     H100 / H200 / B300 have no speed data on this platform, so they are sized by memory only (marked estimate). */
  var NV_RA = "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components";
  var VIS_MACHINES = [
    { id: "pro", pro2: ["Tested on this platform", "本平台已實測"], con2: ["No NVLink; many servers at scale", "無 NVLink，人多時台數多"], en: "RTX PRO 6000 8-GPU server", zh: "RTX PRO 6000 八卡伺服器", vram: 96, spec: "96 GB GDDR7 per GPU", specZh: "單卡 96 GB",
      specLink: "https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/", img: "assets/products/pro6000-8gpu-server-cutout.png", imgScale: 1.12,
      imgSrc: "Configuration reference from the AISO / TPI server presentation", imgSrcZh: "AISO／TPI 伺服器簡報的配置參考圖",
      pros: ["PRO6000 is already benchmarked on this platform", "本平台已有 PRO6000 實測資料"], cons: ["96 GB per GPU, no NVLink; many servers for 4,000 people", "單卡 96 GB、無 NVLink；4,000 人需要很多台"] },
    { id: "h100", pro2: ["Higher memory bandwidth", "頻寬較 PRO6000 高"], con2: ["80 GB per GPU, the smallest", "單卡 80 GB，四者最小"], en: "NVIDIA H100 (8-GPU HGX)", zh: "NVIDIA H100 八卡", vram: 80, spec: "80 GB per GPU · 3.35 TB/s (H100 SXM)", specZh: "單卡 80 GB · 3.35 TB/s",
      specLink: "https://www.nvidia.com/en-us/data-center/h100/", img: "assets/products/hgx-h100-supermicro-cutout.png",
      imgSrc: "Supermicro SYS-821GE-TNHR product page", imgSrcZh: "Supermicro 產品頁", imgLink: "https://www.supermicro.com/en/products/system/GPU/8U/SYS-821GE-TNHR",
      pros: ["Higher memory bandwidth than PRO6000", "記憶體頻寬高於 PRO6000"], cons: ["80 GB per GPU, the smallest of the four; not tested here", "單卡 80 GB，四者最小；本平台未實測"] },
    { id: "h200", pro2: ["141 GB per GPU", "單卡 141 GB，空間較大"], con2: ["About half the memory of B300", "單卡記憶體約 B300 一半"], en: "NVIDIA H200 (8-GPU HGX)", zh: "NVIDIA H200 八卡", vram: 141, spec: "141 GB HBM3e per GPU · 4.8 TB/s", specZh: "單卡 141 GB HBM3e · 4.8 TB/s",
      specLink: NV_RA, img: "assets/products/dgx-h200-system-cutout.png",
      imgSrc: "START CDC DGX H200 product gallery", imgSrcZh: "START CDC 產品圖", imgLink: "https://startcdc.com/produkt/dgx-h200",
      pros: ["141 GB per GPU: more room for long inputs and larger models", "單卡 141 GB，長輸入與較大模型空間較多"], cons: ["No public price found; not tested here", "查無公開售價；本平台未實測"] },
    /* David 2026-12-10: 4,000 people starts at B200 */
    { id: "b200", pro2: ["Same bandwidth class as B300", "頻寬與 B300 同級"], con2: ["Less memory than B300", "單卡記憶體少於 B300"], en: "NVIDIA B200 (8-GPU)", zh: "NVIDIA B200 八卡", vram: 180, spec: "180 GB HBM3e per GPU · about 8 TB/s (system total 64 TB/s ÷ 8)", specZh: "單卡 180 GB HBM3e · 約 8 TB/s（整機 64 TB/s ÷ 8）",
      specLink: "https://www.nvidia.com/en-us/data-center/dgx-b200/", img: "assets/products/dgx-b200-cutout.png",
      imgSrc: "NVIDIA DGX B200 product page", imgSrcZh: "NVIDIA 官方產品頁", imgLink: "https://www.nvidia.com/en-us/data-center/dgx-b200/",
      pros: ["Bandwidth class of B300", "頻寬與 B300 同級"], cons: ["Not tested here", "本平台未實測"] },
    { id: "b300", pro2: ["Most memory and bandwidth", "記憶體與頻寬最大"], con2: ["Highest price class", "價格最高等級"], en: "NVIDIA B300 (8-GPU HGX)", zh: "NVIDIA B300 八卡", vram: 288, spec: "288 GB HBM3e per GPU · up to 8 TB/s · 5th-gen NVLink 1,800 GB/s", specZh: "單卡 288 GB HBM3e · 最高 8 TB/s · 第五代 NVLink 1,800 GB/s",
      specLink: NV_RA, img: "assets/products/dgx-b300-cutout.png", imgScale: 1.28,
      imgSrc: "NVIDIA DGX B300 product page", imgSrcZh: "NVIDIA 官方產品頁", imgLink: "https://www.nvidia.com/en-us/data-center/dgx-b300/",
      pros: ["Most memory and bandwidth: room for larger, better models", "記憶體與頻寬最高，可跑更大更好的模型"], cons: ["Highest price class; not tested here", "價格最高等級；本平台未實測"] }
  ];
  function visLevel(servers) { return servers >= VIS_CLUSTER_FROM ? ["AI Cluster", "AI 叢集"] : ["AI Server", "AI 伺服器"]; }
  /* David 2026-12-08 「依據目前現有可循售價供參考 實際數字依照市場變化調整」: public list prices only, checked 2026-12-08; H200 has no public purchase price */
  var VPRICE_FX = 33.045, VPRICE_DAY = "2026-12-08";
  var VPRICE = { pro: { usd: [121384, 177430], refs: [14, 15] }, h100: { usd: [295000, 320000], refs: [16] }, h200: null, b300: { usd: [658100, 658100], refs: [17] } };
  function vUsdK(a) { return "US$" + (a[0] === a[1] ? Math.round(a[0] / 1000).toLocaleString("en-US") + "K" : Math.round(a[0] / 1000).toLocaleString("en-US") + "K–" + Math.round(a[1] / 1000).toLocaleString("en-US") + "K"); }
  function vNtd(a) { var w = a.map(function (x) { return Math.round(x * VPRICE_FX / 1e4).toLocaleString("en-US"); }); return "NT$" + (w[0] === w[1] ? w[0] : w[0] + "–" + w[1]) + "萬"; }
  function vPriceTotal(r) { var p = VPRICE[r.m.id]; if (!p) return null; var t = p.usd.map(function (x) { return x * r.servers; });
    var f = r.servers + " × " + vUsdK(p.usd) + " = " + vUsdK(t) + " × " + VPRICE_FX + " ≈ " + vNtd(t);
    return { usd: t, en: f + " (servers × reference price, an estimate)", zh: "台數 × 單台參考價，估算" }; }
  /* David 2026-12-09 「每卡用哪個 model、測試出來的速度」: servers come from the MEASURED single-GPU ladder (PRO6000, llama.cpp Q4_K_M, 12/08),
     per model: NP one GPU holds at >= 20 tok/s per request at the input length -> GPUs per model = its requests / that NP -> servers = GPUs / 8.
     Other machines: the same measured NP x an assumed speed ratio vs PRO6000 (estimate, not measured). */
  var VMC = { pro: "#d9cb8f", h100: "#4fd1b0", h200: "#8ab4ff", b300: "#e59ac0", b200: "#f2a65a" };   /* David 2026-12-09: one colour per machine */
  var LADDER = null, LKEY = { "gemma4-26b": "gemma26", "qwen36-35b": "qwen36", "qwen38-27b": "qwen38" };
  /* David 2026-12-11 「是要補充進去讓整個 scenario 更符合實際，不是要換掉」: the per-input-length ladder (12/08) stays the base;
     the Slot benchmark is ADDED on top of it when the lengths are mixed, and each model takes the stricter of the two. Slot values (R&D numbers): one PRO6000, llama.cpp b11561, Q4_K_M, KV f16, 160K shared pool,
     mixed 4K 2.77% / 8K 83.93% / 64K 13.30%, slowest request >= 20 tok/s. A shared card holds 8 requests, one of them 64K.
     Qwen3.8 fails on a shared card, so it runs split: short-request cards 5, 64K cards 2. First-word target not met. */
  var SLOT = { "gemma4-26b": { mix: 8, long: 1, tps: 25 }, "qwen36-35b": { mix: 8, long: 1, tps: 25 }, "qwen38-27b": { split: true, short: 5, long: 2 } };
  /* David 2026-12-10: PRO6000 = 1.00x, every other GPU compared to it directly, per model. Trial values from public comparisons and extrapolation, NOT measured (B300 Qwen3.8 uses B200 as reference). */
  var LRATIO = { h100: { "gemma4-26b": 1.40, "qwen36-35b": 1.19, "qwen38-27b": 1.74 }, h200: { "gemma4-26b": 1.57, "qwen36-35b": 1.26, "qwen38-27b": 2.14 }, b300: { "gemma4-26b": 1.77, "qwen36-35b": 1.33, "qwen38-27b": 2.53 },
    /* B200 = same per-GPU bandwidth class as B300 (about 8 TB/s), so the same ratios; Qwen3.8's reference was B200 to begin with. Extrapolation, not measured. */
    b200: { "gemma4-26b": 1.77, "qwen36-35b": 1.33, "qwen38-27b": 2.53 } };
  try { fetch("data/benchmark-pro6000/customize-ladder-20261208.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { LADDER = j; render(); } }).catch(function () {}); } catch (e) {}
  try { fetch("data/benchmark-pro6000/customize-ladder-20261208.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { LADDER = j; render(); } }).catch(function () {}); } catch (e) {}
  function ladderNP(modelId, inputK) {
    var key = LKEY[modelId]; if (!LADDER || !key) return null;
    var all = ((LADDER.kv_types || [])[0] || {}).rows || [], ins = {};
    all.forEach(function (r) { if (r.model === key && r.status === "PASS" && r.normalized_tps) ins[r.input] = 1; });
    var lens = Object.keys(ins).map(Number).sort(function (a, b) { return a - b; }); if (!lens.length) return null;
    var want = inputK * 1024, use = lens.filter(function (l) { return l >= want; })[0] || lens[lens.length - 1];   /* next longer tested input (the safe side); beyond the longest tested, the longest */
    var pts = all.filter(function (r) { return r.model === key && r.input === use && r.status === "PASS" && r.normalized_tps; }).sort(function (a, b) { return a.np - b.np; });
    if (pts[0].normalized_tps < 20) return { np: Math.max(1, Math.floor(pts[0].aggregate_tps / 20)), input: use, tps: pts[0].normalized_tps, at: pts[0].np, low: true };
    for (var i = 0; i < pts.length; i++) {
      var next = pts[i + 1];
      if (!next || next.normalized_tps < 20) {
        var np = next ? pts[i].np + (pts[i].normalized_tps - 20) / (pts[i].normalized_tps - next.normalized_tps) * (next.np - pts[i].np) : pts[i].np;
        return { np: Math.max(1, Math.floor(np)), input: use, tps: pts[i].normalized_tps, at: pts[i].np };
      }
    }
    return null;
  }
  function ladderRow(r, res, people) {
    var np = Math.ceil(people * VIS_AT_ONCE / 100), n = res.models.length, rm = LRATIO[r.m.id] || {}, used = [], parts = [], cards = 0, cardsF = 0;
    var longShare = res.groups.reduce(function (a, g) { return a + (g.input > 8 ? g.count : 0); }, 0) / 100;
    var mixed = res.groups.filter(function (g) { return g.count > 0; }).length > 1;
    for (var i = 0; i < n; i++) {
      var mod = res.models[i], s = SLOT[mod.id], q = rm[mod.id] || 1, share = np / n, nl = share * longShare;
      /* base: each input length by its own tested ladder */
      var fl = 0, info = null, ok = true;
      res.groups.forEach(function (g) {
        var L = ladderNP(mod.id, g.input); if (!L) { ok = false; return; }
        if (!info || g.count > info.cnt) info = Object.assign({ cnt: g.count }, L);
        fl += share * (g.count / 100) / Math.max(1, Math.floor(L.np * q));
      });
      if (!ok) return null;
      var cl = Math.max(1, Math.ceil(fl - 1e-9));
      var p = { np: Math.max(1, Math.floor(info.np * q)), why: "ladder" }, c = cl, f = fl;
      /* added on top: what the mixed-traffic Slot benchmark showed */
      if (s && mixed) {
        var cs, fs, alt;
        if (s.split) {
          var a = (share - nl) / (s.short * q), b = nl / (s.long * q), ca = Math.ceil(a - 1e-9), cb = Math.ceil(b - 1e-9);
          cs = ca + cb; fs = a + b; alt = { np: Math.floor(s.short * q), npLong: Math.floor(s.long * q), shortCards: ca, longCards: cb, why: "split" };
        } else {
          var bySlot = share / s.mix, byLong = nl / s.long;
          fs = Math.max(bySlot, byLong) / q; cs = Math.ceil(fs - 1e-9); alt = { np: Math.floor(s.mix * q), why: byLong > bySlot ? "long" : "mix" };
        }
        if (cs > cl) { c = cs; f = fs; p = alt; }
      }
      p.name = short(nameOf(mod)); p.req = share; p.cards = c; p.ladderCards = cl; p.holds = share / f; parts.push(p);
      cards += c; cardsF += f; used.push(p.name + " " + q.toFixed(2) + "×");
    }
    var servers = Math.max(1, Math.ceil(cards / GPU_PER));
    return { servers: servers, cards: cards, users: Math.floor(people * GPU_PER / Math.max(cardsF, 1e-9)), parts: parts, ratios: used.join(", ") };
  }
  /* which rule set the card count, shown with the result */
  var WHY = { ladder: ["per-length benchmark", "各長度實測"], mix: ["Slot: 8 per shared card", "Slot：混合卡 8 筆"], long: ["Slot: one 64K per shared card", "Slot：混合卡只放 1 筆 64K"], split: ["Slot: shared card fails, short and 64K cards split", "Slot：混合卡不達標，長短分卡"] };
  function slotAt(p) { return p.npLong === undefined ? p.np + " per GPU" : p.shortCards + " GPUs × " + p.np + " short + " + p.longCards + " GPUs × " + p.npLong + " at 64K"; }
  function slotAtZh(p) { return p.npLong === undefined ? "每卡 " + p.np + " 筆" : "短請求 " + p.shortCards + " 張 × " + p.np + " 筆＋64K " + p.longCards + " 張 × " + p.npLong + " 筆"; }
  /* ONE calculation for section 3 and Summary card 3 */
  function visMachineRows(res, people, keepAll) {
    var need = res.totals[1]; if (!need) return [];
    var rows = VIS_MACHINES.map(function (m) {
      if (m.id === "pro") {
        var sv = Math.max(1, need.machines), g = sv * GPU_PER;
        return { m: m, basis: "speed", servers: sv, gpus: g, users: Math.floor(g * PLAN.cHi / (VIS_AT_ONCE / 100)),
          howEn: g + " GPUs × NP " + PLAN.cHi + " ÷ " + VIS_AT_ONCE + "% (speed target, an estimate)", howZh: g + " 張 × 每卡 NP " + PLAN.cHi + " ÷ " + VIS_AT_ONCE + "%（速度要求，預估）" };
      }
      if (VIS_GPU_NP[m.id]) {
        var gn = VIS_GPU_NP[m.id], tt = visGpuTotals(res, people, m.vram, gn.np);
        if (tt && tt.every(Boolean)) {
          return { m: m, basis: "trial", servers: tt[1].machines, gpus: tt[1].gpus, users: Math.floor(GPU_PER * tt[1].machines * gn.np[1] / (VIS_AT_ONCE / 100)),
            npLo: gn.np[0], npBase: gn.np[1], npHi: gn.np[2], assumpEn: gn.en, assumpZh: gn.zh,
            exLo: GPU_PER * gn.np[0] / (VIS_AT_ONCE / 100), exHi: GPU_PER * gn.np[2] / (VIS_AT_ONCE / 100), exSvLo: tt[2].machines, exSvHi: tt[0].machines,
            howEn: GPU_PER + " GPUs × NP " + gn.np[0] + "–" + gn.np[2] + " ÷ " + VIS_AT_ONCE + "% at once; servers = each model's GPUs (its requests ÷ NP per GPU), summed ÷ " + GPU_PER + " (baseline NP " + gn.np[1] + ": " + tt[1].gpus + " GPUs)",
            howZh: GPU_PER + " 張 × 每卡 NP " + gn.np[0] + "～" + gn.np[2] + " ÷ 同時 " + VIS_AT_ONCE + "%；台數＝各模型所需卡數（請求數 ÷ 每卡 NP）加總 ÷ " + GPU_PER + "（基準 NP " + gn.np[1] + "：" + tt[1].gpus + " 張）" };
        }
      }
      var gm = Math.ceil(res.budget / m.vram), s2 = Math.ceil(gm / GPU_PER), g2 = s2 * GPU_PER;
      return { m: m, basis: "memory", need: gm, servers: s2, gpus: g2, users: Math.floor(g2 * m.vram / res.budget * people),
        howEn: s2 + " × 8 × " + m.vram + " GB ÷ " + Math.round(res.budget).toLocaleString("en-US") + " GB × " + people.toLocaleString("en-US") + " people (memory only, not tested)",
        howZh: s2 + " × 8 × " + m.vram + " GB ÷ " + Math.round(res.budget).toLocaleString("en-US") + " GB × " + people.toLocaleString("en-US") + " 人（僅記憶體，未實測）" };
    });
    /* recommendation rule, chosen by David 2026-12-07 (option a, fewest servers): PRO6000 while it needs <= VIS_UP_FROM servers; above that, the option with the fewest servers */
    var offered = rows.filter(function (r) { return vmIds(people).indexOf(r.m.id) >= 0; }), pro = offered[0], pick = pro.servers <= VIS_UP_FROM ? pro : offered.reduce(function (a, b) { return b.servers < a.servers ? b : a; });
    rows.forEach(function (r) { r.pick = false; r.skip = vmIds(people).indexOf(r.m.id) < 0; r.level = visLevel(r.servers);
      /* David 2026-12-09: no "Recommended"; show a range, conservative (NP cLo per GPU) to tight (NP cHi per GPU), per server and servers needed */
      var hi = r.exHi || r.users / r.servers, lo = r.exLo || hi * PLAN.cLo / PLAN.cHi;
      /* David 2026-12-09 「數字請用區間整數 ex: 100-150，range 正負值最多 100 人可取平均」: shown range in steps of 50; wider than ±100 -> midpoint ±100.
         Servers needed (svLo / svHi below) still use the exact numbers. */
      var rLo = Math.max(0, Math.floor(lo / 50) * 50), rHi = Math.ceil(hi / 50) * 50;
      if (rHi - rLo > 200) { var mid = Math.round((lo + hi) / 2 / 50) * 50; rLo = Math.max(0, mid - 100); rHi = mid + 100; }
      r.perHi = rHi; r.perLo = rLo;
      r.svLo = r.exSvLo || Math.max(1, Math.ceil(people / hi)); r.svHi = r.exSvHi || Math.max(r.svLo, Math.ceil(people / lo));
      /* David 2026-12-09 「更新評估」 + RD check: H100/H200/B300 are memory-only (not tested), so they get ONE memory cap per server, never a speed range, and are not comparable with PRO6000's speed-based range */
      if (r.basis === "memory") { r.memCap = true; r.perHi = Math.floor(hi / 50) * 50; r.perLo = r.perHi; r.svLo = r.svHi = r.servers; } });
    /* measured override (per model, per card): ladder, tightened by the Slot benchmark */
    if (LADDER) rows.forEach(function (r) {
      var L = ladderRow(r, res, people); if (!L) return;
      var keep = VIS_AT_ONCE; VIS_AT_ONCE = VIS_NORMAL; var LN = ladderRow(r, res, people); VIS_AT_ONCE = keep; r.svNormal = LN ? LN.servers : null;
      r.memCap = false; r.basis = r.m.id === "pro" ? "speed" : "trial"; r.servers = r.svLo = r.svHi = L.servers; r.perLo = r.perHi = Math.max(50, Math.round(L.users / 50) * 50); r.npSrv = Math.round(r.perHi * VIS_AT_ONCE / 100);   /* David 2026-12-09: whole number ending in 0, steps of 50 (206 -> 200, 144 -> 150) */ r.level = visLevel(L.servers);
      r.Lparts = L.parts; r.Lcards = L.cards; r.gpus = L.cards;
      /* David 2026-12-09 「60-80」: at-once per server = design load (users × 30%) up to what one server of shared cards holds */
      r.npCap = GPU_PER * L.parts[0].np;
      r.splitHtml = '<table class="cz-tb"><thead><tr><th>Model<small class="zhs">模型</small></th><th>Requests<small class="zhs">請求</small></th><th>At once / GPU<small class="zhs">每卡同時請求</small></th><th>GPUs<small class="zhs">張</small></th><th>Set by<small class="zhs">由何決定</small></th></tr></thead><tbody>' +
        L.parts.map(function (p) { return "<tr><td>" + p.name + "</td><td>" + Math.round(p.req) + "</td><td>" + (p.npLong === undefined ? p.np : p.np + " / " + p.npLong + " (64K)") + "</td><td>" + p.cards + "</td><td>" + WHY[p.why][0] + '<small class="zhs">' + WHY[p.why][1] + "</small></td></tr>"; }).join("") +
        '<tr><td>Total<small class="zhs">合計</small></td><td>' + Math.round(L.parts.reduce(function (a, p) { return a + p.req; }, 0)) + "</td><td></td><td>" + L.cards + "</td><td></td></tr></tbody></table>" +
        "<small>Servers = " + L.cards + " ÷ " + GPU_PER + " → " + L.servers + ". Per-length benchmark (12/08), tightened by the Slot benchmark (12/10)." + (r.m.id === "pro" ? "" : " " + r.assumpEn) + '<span class="zhs">台數＝' + L.cards + " ÷ " + GPU_PER + " → " + L.servers + "。各長度實測（12/08），再以 Slot 實測（12/10）收緊。</span></small>";
      r.npLo = r.npBase = Math.min.apply(null, L.parts.map(function (p) { return p.np; })); r.npHi = Math.max.apply(null, L.parts.map(function (p) { return p.np; }));
      r.assumpEn = r.m.id === "pro" ? "" : "Trial estimate, not measured: at once per GPU = measured PRO6000 value × " + L.ratios + " (public comparisons and extrapolation).";
      r.assumpZh = r.m.id === "pro" ? "" : "試算、未實測：每卡同時請求＝PRO6000 實測值 × " + L.ratios + "（公開對照與外推）。";
      r.howEn = L.parts.map(function (p) { return p.name + ": " + p.cards + " GPUs (" + slotAt(p) + ")"; }).join("; ") + " → " + L.cards + " GPUs ÷ " + GPU_PER + " = " + L.servers + " servers";
      r.howZh = L.parts.map(function (p) { return p.name + "：" + p.cards + " 張（" + slotAtZh(p) + "）"; }).join("；") + " → " + L.cards + " 張 ÷ " + GPU_PER + " = " + L.servers + " 台";
    });
    var chosen = vmSelected(people), kept = rows.filter(function (r) { return chosen.indexOf(r.m.id) >= 0; });
    return keepAll || !kept.length ? rows : kept;
  }
  /* David 2026-12-09 「最多正負1」: shown server range is at most +-1; a wider normal-to-peak span shows its midpoint +-1 (true values stay on the line below) */
  /* David 2026-12-09 「這邊應該是選擇題 有以下的機器」: the machines are a choice, not one fixed recommendation; section 2 lets the customer pick which to compare */
  var VMSEL = "aiso.visMachines", VM_IDS = ["pro", "h100", "h200", "b300"], VM_BIG = ["pro", "b200", "b300"], VM_SHORT = { pro: "PRO6000", h100: "H100", h200: "H200", b200: "B200", b300: "B300" };
  /* David 2026-12-10 「4000人要用大機器至少b200起跳」: the offered machines depend on the number of people; each group keeps its own selection */
  function vmIds(people) { return people >= 4000 ? VM_BIG : VM_IDS; }
  /* David 1/2 「default Pro6000」: the 500-person case starts with PRO6000 open (was none, 12/28); a new key so earlier saved "none open" does not hide it. Closing it is saved as "none". */
  function vmKey(people) { return people >= 4000 ? VMSEL + "Big3" : VMSEL + "Pro"; }
  function vmSelected(people) { var ids = vmIds(people), raw = read(vmKey(people)), s = (raw || "").split(",").filter(function (x) { return ids.indexOf(x) >= 0; }); return s.length ? s : people >= 4000 ? ids.slice() : raw == null ? ["pro"] : []; }
  function vmPicker(people) {
    var sel = vmSelected(people);
    return '<div class="cz-vmsel"><p class="cz-vmsl">Machines to compare<small class="zhs">要比較的機器</small></p><div class="cz-vmchips">' + vmIds(people).map(function (id) { var on = sel.indexOf(id) >= 0; return '<button type="button" data-people="' + people + '" data-vm="' + id + '" aria-pressed="' + on + '" style="' + (on ? "border-color:" + VMC[id] + ";color:" + VMC[id] : "") + '">' + (on ? "✓ " : "") + VM_SHORT[id] + "</button>"; }).join("") + '</div><p class="cz-fine">' + (people >= 4000 ? "Pick one or more; section 3 and the summary show only these." : "Click a machine to open its details; click again to close.") + '<small class="zhs">' + (people >= 4000 ? "可複選；第 3 節與摘要只顯示選到的機器。" : "點機器展開細節，再點一次收起。") + '</small></p></div>';
  }
  /* R&D 2026-12-17 (tpi-daily/shared/vis-confirm-rd-20261217.md §1–2): one model per GPU; bar first word p95 ≤5 s and ≥20 tok/s per user.
     Replaces the 12/15 preliminary sizing (vLLM 50 per GPU, 3 s bar) on the machine cards. */
  var RD17 = { p1: 1, p1n: 1,   /* David 12/28 「一台八卡 每卡可讓15人使用」: Phase 1 is 1 server (was 2) */ p2: 12, p2n: 7, p2s: 14 };   /* R&D 12/18 at peak 20% / normal 10%: GPUs 13 / 7 and 96 / 49; spares ≈ +10% (96 → about 106 = 14 servers) */
  function rd17Pro() {
    /* David 1/2 「這數字應該是選擇題by model不是定植」: Phase 1 servers per model, same as the 2.2 conclusion (typical) */
    var PM = [["Qwen3.6 35B", ["1 machine, 8 GPUs (1 × 8)", "1 台機器、8 張卡（1×8）"], 5, 22.2, ["1 GPU measured", "單卡實測"]], ["Gemma 4 26B", ["1 machine, 8 GPUs (1 × 8)", "1 台機器、8 張卡（1×8）"], 5, 20.3, ["1 GPU measured", "單卡實測"]],
      ["Inkling 2 Mini", ["2 machines, 12 GPUs (1 × 8, 1 × 4)", "2 台機器、12 張卡（1×8、1×4）"], 3, 18.1, ["whole machine 70 users, 12/31", "整台 70 人 12/31 實測"]], ["Qwen3.8 27B", ["2 machines, 12 GPUs (1 × 8, 1 × 4)", "2 台機器、12 張卡（1×8、1×4）"], 3, 12.6, ["whole machine 70 users, 12/31", "整台 70 人 12/31 實測"]]];
    /* David 1/2 「會有兩種建議」「一個是尚可 一個是即使巔峰也順的配置」: per model, the fewest GPUs that are acceptable (≥10 tok/s, above),
       and the setup that stays smooth at peak (≥20 tok/s per user), both typical scenario, measured; same setup when the first is already ≥20 */
    var PX = [["same"], ["same"],
      [["2 machines, 16 GPUs (2 × 8)", "2 台機器、16 張卡（2×8）"], 3, 22.6, ["whole machine 50 users, 12/31", "整台 50 人 12/31 實測"]],
      [null, 3, null, ["no measured setup reaches 20: 2 × 8 is still 14.5 tok/s (12/31)", "沒有實測配置達到 20：2×8 仍是 14.5 tok/s（12/31）"]]];
    var pg = function (v) { return v >= 20 ? ["#6fdc9a", "excellent", "優異"] : v >= 10 ? ["#e8c46a", "acceptable", "尚可"] : ["#ef8f78", "not recommended", "不建議"]; };
    var pick = '<span class="cz-r17s vp1" style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0">' + PM.map(function (m, i) { return '<button type="button" data-czrd="' + i + '" style="font:inherit;font-size:16px;padding:2px 10px;cursor:pointer;border:1px solid ' + (i ? "rgba(201,191,169,.4);background:transparent;color:#c9bfa9" : "#e8d98a;background:rgba(232,217,138,.15);color:#f3ead8") + '">' + m[0] + "</button>"; }).join("") + "</span>";
    var sch = function (en, zh) { return '<span class="cz-r17s vp1" style="display:block;margin-top:8px;font-size:17px;font-weight:700;color:#e8d98a">' + en + '<small class="zhs">' + zh + "</small></span>"; };
    var pxl = function (x) { if (x[0] === "same") return '<span class="cz-r17s vp1">Same setup as above: already ≥20 tok/s per user<small class="zhs">與上面同一配置：每人已 ≥20 tok/s</small></span>';
      if (!x[0]) return '<span class="cz-r17b vp1" style="color:#e8c46a">' + PK1 + ' users (peak): to be tested<small class="zhs">' + PK1 + ' User（巔峰）：待實測</small></span><span class="cz-r17s vp1">' + x[3][0] + '<small class="zhs">' + x[3][1] + "</small></span>";
      var g = pg(x[2]); return '<span class="cz-r17b vp1">' + PK1 + " users (peak): recommended → " + x[0][0] + '<small class="zhs">' + PK1 + " User（巔峰）：建議配置 → " + x[0][1] + "</small></span>" +
        '<span class="cz-r17s vp1">3 Slots × NP ' + x[1] + " = " + 3 * x[1] + ' users per GPU<small class="zhs">每卡 3 Slots × NP ' + x[1] + "＝" + 3 * x[1] + " 人</small></span>" +
        '<span class="cz-r17s vp1"><b style="font-size:inherit;color:' + g[0] + '">' + x[2].toFixed(1) + " tok/s per user, " + g[1] + '</b> (' + x[3][0] + ')<small class="zhs"><b style="font-size:inherit;color:' + g[0] + '">每人 ' + x[2].toFixed(1) + " tok/s，" + g[2] + "</b>（" + x[3][1] + "）</small></span>"; };
    var pans = PM.map(function (m, i) { var g = pg(m[3]); return '<span data-czrdp="' + i + '"' + (i ? " hidden" : "") + '>' + sch("① Lean setup (≥10 tok/s per user)", "① 精簡配置（每人 ≥10 tok/s）") + '<span class="cz-r17b vp1">' + PK1 + " users (peak): recommended → " + m[1][0] + '<small class="zhs">' + PK1 + " User（巔峰）：建議配置 → " + m[1][1] + "</small></span>" +
      '<span class="cz-r17s vp1">3 Slots × NP ' + m[2] + " = " + 3 * m[2] + ' users per GPU<small class="zhs">每卡 3 Slots × NP ' + m[2] + "＝" + 3 * m[2] + " 人</small></span>" +
      '<span class="cz-r17s vp1"><b style="font-size:inherit;color:' + g[0] + '">' + m[3].toFixed(1) + " tok/s per user, " + g[1] + '</b> (' + m[4][0] + ')<small class="zhs"><b style="font-size:inherit;color:' + g[0] + '">每人 ' + m[3].toFixed(1) + " tok/s，" + g[2] + "</b>（" + m[4][1] + "）</small></span>" + sch("② Smooth even at peak (≥20 tok/s per user)", "② 充裕配置（每人 ≥20 tok/s）") + pxl(PX[i]) + "</span>"; }).join("");
    return '<style>[data-czrdp]>span{display:block}</style><span class="cz-r17pick">' + pick + pans + "</span>" +
      '<span class="cz-r17l vp2">Phase 2: ' + RD17.p2 + ' servers (peak ' + PK2 + ' users; about ' + RD17.p2s + ' with spares)<small class="zhs">Phase 2：' + RD17.p2 + ' 台（巔峰 ' + PK2 + ' 人，含備援約 ' + RD17.p2s + ' 台）</small></span>' +
      '<span class="cz-r17s vp2">Users per GPU: Gemma 4 26B Basalt ≥19 · Qwen3.6 llama.cpp about 10 · Qwen3.8 llama.cpp about 5<small class="zhs">每卡人數：Gemma 4 26B Basalt ≥19 人・Qwen3.6 llama.cpp 約 10 人・Qwen3.8 llama.cpp 約 5 人</small></span>' +
      '<span class="cz-r17s vp2">Bar: first word p95 ≤5 s, ≥20 tok/s per user. Normal use: Phase 2 ' + RD17.p2n + ' servers. Three models one third each (assumed).<small class="zhs">門檻：首字 p95 ≤5 秒、每人 ≥20 tok/s。平時：Phase 2 ' + RD17.p2n + ' 台。三個模型各占 1／3（假設）。</small></span>' +
      '<span class="cz-r17s">R&D 12/30<small class="zhs">研發部 12/30</small> <span class="cz-r17i" tabindex="0" title="12/15 preliminary (vLLM 50 per GPU, 3 s bar, 1 server), superseded by 12/17. 12/15 初步（vLLM 每卡 50 人、3 秒門檻、1 台），已被 12/17 取代。">ⓘ</span></span>';
  }
  /* David 2026-12-17 「依照我們的換算比例求出啊 講的專業一點好嗎 memory budget bandwidth與 model以及使用情境 簡單一句提到」:
     other machines use the page's bandwidth conversion (GPU Methodology): R&D 12/17 users per GPU on PRO 6000 × (memory bandwidth ÷ 1,597 GB/s), rounded down,
     capped by the requests that fit the GPU's memory budget at the case's average input (4K 5%, 8K 90%, 64K 5% = 10.6K; Q4 weights, page memory settings).
     Same three models one third each, same bar; servers = ⌈Σ⌈users ÷ 3 ÷ per GPU⌉ ÷ 8⌉. With PRO 6000 this gives R&D's 2 / 12 (normal 1 / 7) at peak 20% / normal 10% (12/18; was 3 / 18 and 2 / 9 at 30% / 15%). Estimate, not tested. */
  var RD17_PER = [["gemma4-26b", "Gemma 4 26B", 19], ["qwen36-35b", "Qwen3.6", 10], ["qwen38-27b", "Qwen3.8", 5]], RD17_K = 0.05 * 4 + 0.9 * 8 + 0.05 * 64;
  function rd17Est(id) {
    var sys = VIS_SYSTEMS.filter(function (x) { return x.id === id; })[0], gpu = C.GPUS.filter(function (x) { return x.id === id; })[0], models = C.useModels();
    if (!sys || !gpu) return null;
    var ratio = sys.bandwidth / VIS_SYSTEMS[0].bandwidth, room = gpu.vram * USABLE / 100 / (1 + HEAD / 100), capped = false;
    var per = RD17_PER.map(function (x) {
      var m = models.filter(function (y) { return y.id === x[0]; })[0]; if (!m) return { name: x[1], n: 0, mem: 0 };
      var b = C.modelBudget(m, { quant: "q4km", context: RD17_K * 1024, concurrent: 1, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD });
      var mem = Math.max(0, Math.floor((room - b.weights - b.runtime) / b.perReq)), bw = Math.floor(x[2] * ratio);
      if (mem < bw) capped = true;
      return { name: x[1], n: Math.min(bw, mem), mem: mem };
    });
    var sv = function (users) { var g = per.reduce(function (a, x) { return a + (x.n ? Math.ceil(users / 3 / x.n) : Infinity); }, 0); return Number.isFinite(g) ? Math.ceil(g / gpu.perServer) : null; };
    return { ratio: ratio, bw: sys.bandwidth, vram: gpu.vram, per: per, memMin: Math.min.apply(null, per.map(function (x) { return x.mem; })), capped: capped, p1: sv(Math.ceil(500 * VIS_AT_ONCE / 100)), p2: sv(Math.ceil(4000 * VIS_AT_ONCE / 100)), p1n: sv(Math.ceil(500 * VIS_NORMAL / 100)), p2n: sv(Math.ceil(4000 * VIS_NORMAL / 100)) };   /* R&D 12/18: follows the page peak / normal % (was fixed 150 / 1,200 / 75 / 600) */
  }
  function rd17Other(id) {
    var e = rd17Est(id);
    if (!e || e.p1 === null || e.p2 === null) return '<span class="cz-r17u">Not measured; the model does not fit this GPU\'s memory budget.<small class="zhs">未實測；模型放不進此卡記憶體預算。</small></span>';
    var tb = (e.bw / 1000).toFixed(2).replace(/0$/, ""), rx = e.ratio.toFixed(1);
    var mem = e.capped ? ["memory budget " + e.vram + " GB per GPU sets the users per GPU", "記憶體預算每卡 " + e.vram + " GB 為上限"] :
      ["memory budget " + e.vram + " GB per GPU is enough (" + e.memMin + "+ users at the 10.6K average input)", "記憶體預算每卡 " + e.vram + " GB 足夠（平均輸入 10.6K 可放 " + e.memMin + " 人以上）"];
    return '<span class="cz-r17b vp1">' + e.p1 + ' servers (peak ' + PK1 + ' users)<small class="zhs">' + e.p1 + ' 台（巔峰 ' + PK1 + ' 人）</small></span>' +
      '<span class="cz-r17l vp2">Phase 2: ' + e.p2 + ' servers (peak ' + PK2 + ' users)<small class="zhs">Phase 2：' + e.p2 + ' 台（巔峰 ' + PK2 + ' 人）</small></span>' +
      '<span class="cz-r17s"><span class="lg-en">Per GPU: ' + e.per.map(function (x) { return x.name.replace(/ 26B$/, "") + " " + x.n; }).join(" · ") + ' users; normal <span class="vp1">' + e.p1n + '</span><span class="vp2">' + e.p2n + '</span> server(s)</span>' +
      '<small class="zhs">每卡：' + e.per.map(function (x) { return x.name.replace(/ 26B$/, "") + " " + x.n; }).join("・") + ' 人<span class="vp1">；平時 ' + e.p1n + ' 台</span><span class="vp2">；平時 ' + e.p2n + ' 台</span></small></span>' +
      '<span class="cz-r17s"><span class="lg-en">Estimate: bandwidth ' + tb + ' TB/s (' + rx + '× PRO 6000); ' + e.vram + ' GB per GPU ' + (e.capped ? 'limits users' : 'is enough') + '</span>' +
      '<small class="zhs">估算：頻寬 ' + tb + ' TB/s（PRO 6000 的 ' + rx + ' 倍）；每卡 ' + e.vram + ' GB ' + (e.capped ? '為上限' : '足夠') + '</small></span>';
  }
  /* David 2026-12-09: keep the original Servers design (big number, GPUs ÷ 8 line, hardware line) but for each machine the customer picked */
  function vmServers(res, people) {
    var chosen = vmSelected(people); if (!chosen.length) return "";
    var r = v3n(people, V3_PER), n = v3nn(people, V3_PER);
    return '<div class="cz-vkpi cz-vkpi3 cz-vmsv">' + chosen.map(function (id) {
      var m = VIS_MACHINES.filter(function (x) { return x.id === id; })[0]; if (!m) return "";
      var head = '<p style="border-color:' + VMC[id] + '"><span style="color:' + VMC[id] + '">' + VM_SHORT[id] + ' · Servers<small class="zhs">機台數量</small></span>';
      if (id !== "pro") return head.replace("<p ", '<div class="cz-r17c" ') + rd17Other(id) + "<em>" + m.en + ": " + m.spec + '<small class="zhs">' + m.zh + "：" + m.specZh + "</small></em></div>";
      return head.replace("<p ", '<div class="cz-r17c cz-r17p" ') + rd17Pro() + "</div>";
    }).join("") + "</div>";
  }
  /* at once per server, same idea as the people rule: a span wider than 20 shows its midpoint (to 10) +-10 */
  function npRange(r) {
    var lo = r.npSrv, hi = r.npCap > r.npSrv ? r.npCap : r.npSrv;
    if (hi - lo > 20) { var mid = Math.round((lo + hi) / 2 / 10) * 10; lo = mid - 10; hi = mid + 10; }
    return lo === hi ? String(hi) : lo + "–" + hi;
  }
  function visStep3M(res, people) {
    var SHORT = { pro: "PRO6000", h100: "H100", h200: "H200", b200: "B200", b300: "B300" }, chosen = vmSelected(people), r = v3n(people, V3_PER), n = v3nn(people, V3_PER);
    var cards = VIS_MACHINES.filter(function (m) { return chosen.indexOf(m.id) >= 0; }).map(function (m) {
      var more = '<span class="cz-dot k cz-vmd" tabindex="0" role="button" aria-label="Details 詳細：' + m.en + '"><i>' +
        '<b>' + m.en + '</b><small class="zhs">' + m.zh + "</small>" +
        "Spec: " + m.spec + ' · <a href="' + m.specLink + '">source</a><small class="zhs">規格：' + m.specZh + "</small>" +
        "Pro: " + m.pro2[0] + '<small class="zhs">優點：' + m.pro2[1] + "</small>" +
        "Con: " + m.con2[0] + '<small class="zhs">缺點：' + m.con2[1] + "</small>" +
        (m.imgSrc ? "Image: " + (m.imgLink ? '<a href="' + m.imgLink + '">' + m.imgSrc + "</a>" : m.imgSrc) + '<small class="zhs">圖片來源：' + m.imgSrcZh + "</small>" : "") + "</i></span>";
      var body = '<div class="cz-r17c cz-r17m">' + (m.id === "pro" ? rd17Pro() : rd17Other(m.id)) + "</div>";
      return '<article class="cz-vsol cz-vmach"><header><b style="color:' + VMC[m.id] + '">' + SHORT[m.id] + vcite([{ pro: 11, h100: 12, h200: 13, b200: 13, b300: 13 }[m.id]]) + more + "</b></header>" +
        (m.img ? '<figure class="cz-vmimg"><img src="' + m.img + '" alt="' + m.en + '" loading="lazy"' + (m.imgScale ? ' style="transform:scale(' + m.imgScale + ')"' : "") + "></figure>" : '<figure class="cz-vmimg cz-noimg">No product image<small class="zhs">無產品圖</small></figure>') +
        body + "</article>";
    }).join("");
    if (!cards) return "";
    var nSel = Math.min(VIS_MACHINES.filter(function (m) { return chosen.indexOf(m.id) >= 0; }).length, 4);
    return '<div class="cz-vsols cz-vsols4 cz-vn' + nSel + '" style="--vn:' + nSel + '">' + cards + "</div>" +
      '<ul class="cz-vfine cz-vnotes">' +
      '<li><b class="cz-tag n">Note<small class="zhs">提醒</small></b>Bar: first word p95 ≤5 s and ≥20 tok/s per user; RTX PRO 6000, one model per GPU, LiteLLM in front (R&D 12/17). Three models one third each (assumed); the share is to be confirmed by the customer. The 12/15 preliminary figures (vLLM 50 per GPU, 3 s bar) are superseded.<small class="zhs">門檻：首字 p95 ≤5 秒、每人 ≥20 tok/s；RTX PRO 6000，一張卡一個模型，前面以 LiteLLM 分流（研發部 12/17）。三個模型各占 1／3（假設），比例待客戶確認。12/15 初步數字（vLLM 每卡 50 人、3 秒門檻）已被取代。</small></li>' +
      '<li><b class="cz-tag n">Note<small class="zhs">提醒</small></b>Earlier server counts (Slot test of 12/10, memory) are no longer used; they remain only in the Summary notes.<small class="zhs">先前台數（12/10 Slot 測試、記憶體換算）已不採用，只留在摘要備註。</small></li></ul>';
  }
  /* R&D 2026-12-15: one set of numbers for the summary, section 2, section 3 and the routing view.
     Users at once = people x VIS_AT_ONCE % (peak; normal VIS_NORMAL %); Gemma 4 26B, vLLM BF16, 8K input: 5 per GPU at the 3 s bar, 20 with 75% shared opening text. */
  /* R&D 2026-12-15 (corrected): at once = page peak VIS_AT_ONCE % (normal VIS_NORMAL % in brackets), as David set on 12/09; not 70% */
  /* David via TPI-Admin + R&D 2026-12-15: size by random arrival (vLLM 50 per card, preliminary); all at once is the worst case */
  var V3_PER = 50, V3_PER_ONCE = 5, V3_PER_PC = 20, V3_PER_SPEED = 30;
  function v3n(people, per, pct) { var at = Math.ceil(people * (pct || VIS_AT_ONCE) / 100), c = Math.ceil(at / per); return { at: at, cards: c, sv: Math.ceil(c / GPU_PER) }; }
  function v3nn(people, per) { return v3n(people, per, VIS_NORMAL); }
  var V3_UNT = ['3 s bar: untested', '3 秒門檻待測'];
  function v3star(people) { var w = v3n(people, V3_PER_ONCE), wn = v3nn(people, V3_PER_ONCE), p = v3n(people, V3_PER_PC), q = v3nn(people, V3_PER_PC); return '<p class="cz-fine">Worst case, all at once: ' + V3_PER_ONCE + " per GPU → " + w.cards + " GPUs, " + w.sv + " servers (normal " + wn.cards + ", " + wn.sv + "); with prefix cache (75% shared opening text): " + V3_PER_PC + " per GPU → " + p.cards + " GPUs, " + p.sv + " servers (normal " + q.cards + ", " + q.sv + ")" + '<small class="zhs">最壞情況（同時送出）：每卡 ' + V3_PER_ONCE + " 人 → " + w.cards + " 張・" + w.sv + " 台（一般 " + wn.cards + " 張・" + wn.sv + " 台）；有前綴快取（須 75% 共用前文）：每卡 " + V3_PER_PC + " 人 → " + p.cards + " 張・" + p.sv + " 台（一般 " + q.cards + " 張・" + q.sv + " 台）</small></p>"; }
  /* R&D 2026-12-15 (tpi-daily/shared/vis-capacity-3s-20261215.md): users per card at the 3 s bar, measured; no data = 待測, never estimated.
     Card counts assume every user at once is served by Gemma 4 26B at 8K input. */
  var V3 = {
    rows: [
      ["Gemma 4 26B", "vLLM BF16", "", ["20（≥30）", "5（≥30）", "<5（20）", "待測"]],
      ["Gemma 4 26B", "vLLM BF16 + prefix cache", "vLLM BF16＋前綴快取", ["≥50", "20（≥30）", "10（≥30）", "待測"], 1],
      ["Gemma 4 26B", "SGLang BF16", "", ["10（≥30）", "5（20）", "<5（5）", "待測"]],
      ["Gemma 4 26B", "llama.cpp Q4_K_M", "", ["<5（10）", "<5（10）", "<5（5）", "待測"]],
      ["Qwen3.6 35B", "any engine", "任何引擎", ["待測", "待測", "待測", "待測"]],
      ["Qwen3.8 27B", "Q4_K_M", "", ["待測", "待測", "待測", "待測"]],
      ["Qwen3.8 27B", "SGLang BF16", "", ["<5（10）", "<5（5）", "<5（5）", "待測"]]
    ],
    cards: function () {
      var ph = VPH.map(function (x) { return x.people; }), f = function (n) { return n.toLocaleString("en-US"); };
      var cs = function (per) { return ph.map(function (pp) { var r = v3n(pp, per), n = v3nn(pp, per); return [f(r.cards) + " cards · " + r.sv + " servers (normal " + f(n.cards) + " · " + n.sv + ")", f(r.cards) + " 張・" + r.sv + " 台（一般 " + f(n.cards) + " 張・" + n.sv + " 台）"]; }); };
      var NT = ["Not tested", "待測"];
      return [["Random arrival (main)", "陸續到達（主）", "vLLM", V3_PER + '<sup>†</sup>', cs(V3_PER)],
        ["Random arrival", "陸續到達", "Basalt", "30", cs(30)],
        ["Random arrival", "陸續到達", "SGLang", "20", cs(20)],
        ["Random arrival + prefix cache", "陸續到達＋前綴快取", "vLLM", 'Not tested<small class="zhs">待測</small>', [NT, NT]],
        ["All at once (worst case)", "同時送出（最壞）", "vLLM", String(V3_PER_ONCE), cs(V3_PER_ONCE)],
        ["All at once + prefix cache", "同時送出＋前綴快取", "vLLM", String(V3_PER_PC) + " <sup>*</sup>", cs(V3_PER_PC)]];
    }
  };
  function vis3s() {
    var b = function (en, zh) { return zh && zh !== en ? en + '<small class="zhs">' + zh + "</small>" : en; };
    var cell = function (v) { return v === "待測" ? 'Untested<small class="zhs">待測</small>' : v.replace(/（/g, " (").replace(/）/g, ")") + '<small class="zhs">' + v + "</small>"; };
    var star = ' <sup>*</sup>';
    var t1 = '<div class="cz-v3w"><table class="cz-vmini cz-v3"><thead><tr><th>Model · engine<small class="zhs">模型・引擎</small></th><th>4K</th><th>8K</th><th>16K</th><th>64K</th></tr></thead><tbody>' +
      V3.rows.map(function (r) { return "<tr><th>" + b(r[0] + " · " + r[1], r[2] ? r[0] + "・" + r[2] : "") + (r[4] ? star : "") + "</th>" + r[3].map(function (v) { return "<td>" + cell(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    var t2 = '<div class="cz-v3w"><table class="cz-vmini cz-v3"><thead><tr><th>Basis<small class="zhs">依據</small></th><th>Engine<small class="zhs">引擎</small></th><th>Per card<small class="zhs">每卡</small></th>' + VPH.map(function (x, i) { var at = v3n(x.people, 1).at.toLocaleString("en-US"), nt = v3nn(x.people, 1).at.toLocaleString("en-US"); return "<th>Phase " + (i + 1) + " · peak " + at + " at once (normal " + nt + ')<small class="zhs">第' + "一二"[i] + "階段・巔峰同時 " + at + "（一般 " + nt + "）</small></th>"; }).join("") + '</tr></thead><tbody>' +
      V3.cards().map(function (r, i) { return "<tr" + (i ? "" : ' class="cz-v3main"') + "><th>" + b(r[0], r[1]) + "</th><td>" + r[2] + "</td><td>" + r[3] + "</td><td>" + b(r[4][0][0], r[4][0][1]) + "</td><td>" + b(r[4][1][0], r[4][1][1]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return '<p class="cz-vsay">Cards needed at the 3 s bar<small class="zhs">3 秒門檻換算卡數</small></p>' + t2 +
      '<ul class="cz-fine cz-v3n"><li>Random arrival: each user reads the answer and asks again about 30 s later. All at once: everyone presses send in the same second.<small class="zhs">陸續到達＝使用者看完回答、想 30 秒再問；同時送出＝大家同一秒按送出。</small></li>' +
      '<li>† vLLM 50 per card is preliminary: just passes, not tested above 50, 3-minute run.<small class="zhs">† vLLM 每卡 50 人為初步數字：剛過線、未往上測、只測 3 分鐘。</small></li>' +
      '<li>* Needs 75% shared opening text in each request.<small class="zhs">* 須有 75% 共用前文。</small></li>' +
      '<li>Only Gemma 4 26B is tested; Qwen3.6 and Qwen3.8 are untested. 64K input (4.83% of requests) and Q8 are untested.<small class="zhs">只測 Gemma 4 26B；Qwen3.6、Qwen3.8 待測。64K 輸入（占 4.83%）與 Q8 待測。</small></li>' +
      '<li>People at once: normal ' + VIS_NORMAL + '%, peak ' + VIS_AT_ONCE + '% (phase 1 500 people, phase 2 4,000).<small class="zhs">同時使用：一般 ' + VIS_NORMAL + '%、巔峰 ' + VIS_AT_ONCE + '%（第一期 500 人、第二期 4,000 人）。</small></li>' +
      '<li>Bar: first word p95 within 3 s, slowest user ≥20 tok/s, no failures.<small class="zhs">門檻：首字 p95 3 秒內、最慢使用者 ≥20 tok/s、0 失敗。</small></li>' +
      '<li>Test: one RTX PRO 6000 card, 8K input, 2 runs per cell; 8 cards per server; price to be set.<small class="zhs">測試：RTX PRO 6000 單卡、8K 輸入、每格 2 輪；每台 8 卡；價格待定。</small></li></ul>' +
      '<p class="cz-vsay">All at once (worst case): users per card at the 3 s bar<small class="zhs">同時送出（最壞情況）：3 秒門檻下每卡人數</small></p>' + t1 +
      '<p class="cz-fine">Bar: first word p95 within 3 s, slowest user ≥20 tok/s, no failures. Brackets: speed only. One RTX PRO 6000 card, one run per cell, 12/14–12/15.<small class="zhs">門檻：首字 p95 3 秒內、最慢使用者 ≥20 tok/s、0 失敗；括號＝只看速度。RTX PRO 6000 單卡，每格 1 輪，12/14～12/15。</small></p>' +
      '<p class="cz-fine">Speed only (≥' + V3_PER_SPEED + ' per GPU, first-word bar not applied): ' + VPH.map(function (x, i) { var r = v3n(x.people, V3_PER_SPEED); return "Phase " + (i + 1) + " ≤" + r.cards + " GPUs · " + r.sv + " servers"; }).join("; ") + '. Not used for sizing.<small class="zhs">只看速度（每卡 ≥' + V3_PER_SPEED + ' 人、未套首字門檻）：' + VPH.map(function (x, i) { var r = v3n(x.people, V3_PER_SPEED); return "第" + "一二"[i] + "階段 ≤" + r.cards + " 張・" + r.sv + " 台"; }).join("；") + '。不作為規劃依據。</small></p>' +
      '<p class="cz-fine">Other machines (H100, H200, B200, B300): untested at the 3 s bar.<small class="zhs">其他機型（H100、H200、B200、B300）：3 秒門檻待測。</small></p>';
  }
  /* David 2026-12-08 「點擊後下面應該是不同的計算同一個邏輯」: the Summary shows only the selected phase (same layout, other numbers) */
  function visSumHw(rs, phase) {
    var fmt = function (x) { return x.toLocaleString("en-US"); }, SHORT = { pro: "PRO6000", h100: "H100", h200: "H200", b200: "B200", b300: "B300" };
    var all = rs.map(function (r) { return visMachineRows(r, phase.people, true); }), chosen = vmSelected(phase.people);
    var cell = function (r) { return r && !r.skip ? '<span class="cz-vlc' + (r.pick ? " pick" : "") + '" title="' + r.howEn + " / " + r.howZh + '">' + (r.svLo === r.svHi ? r.svLo : r.svLo + "–" + r.svHi) + "台 · 每台 " + (r.memCap ? "≤ " + fmt(r.perHi) + " 人（記憶體上限）" : (r.perLo === r.perHi ? fmt(r.perHi) : fmt(r.perLo) + "–" + fmt(r.perHi)) + " 人") + (r.npSrv ? " · 同時 " + npRange(r) + " 請求" : "") + "</span>" : "—"; };
    var rows = VIS_MACHINES.map(function (m, i) {
      if (chosen.indexOf(m.id) < 0 || all.every(function (list) { return !list[i] || list[i].skip; })) return "";
      var r0 = all[0][i] || {};
      var tipEn = m.en + ": " + m.spec + ". " + (r0.basis === "speed" ? "Sized by the Slot benchmark of 12/10." : r0.basis === "trial" ? "Scenario estimate, assumed NP " + r0.npLo + "–" + r0.npHi + " per GPU, to be measured." : "Sized by memory only, not tested.") + " " + (r0.howEn || "—") + ". + " + m.pros[0] + ". − " + m.cons[0] + ".";
      var tipZh = m.zh + "：" + m.specZh + "。" + (r0.basis === "speed" ? "依 12/10 Slot 實測。" : r0.basis === "trial" ? "情境估算，假設每卡 NP " + r0.npLo + "～" + r0.npHi + "，待實測。" : "僅記憶體估算，未實測。") + (r0.howZh || "—") + "。＋" + m.pros[1] + "；－" + m.cons[1] + "。";
      return '<span class="cz-vln" style="color:' + VMC[m.id] + '">' + SHORT[m.id] + vdot("e", tipEn, tipZh) + "</span>" + all.map(function (list) { return cell(list[i]); }).join("");
    }).join("");
    return '<div class="cz-vlist cz-vlist1"><span class="cz-vlh">' + phase.people.toLocaleString("en-US") + ' people<small class="zhs">' + phase.people.toLocaleString("en-US") + ' 人</small></span><span class="cz-vlh">Servers · users per server · requests at once<small class="zhs">台數・每台人數・同時請求</small></span>' + rows + "</div>" +
      '<p class="cz-vupnote">Hover or tap ○ for details · full cards in 3' + vdot("e", "PRO6000 by the Slot benchmark of 12/10; other machines are trial estimates, not measured. Q4 MoE models: Gemma 4 26B, Qwen3.6-35B, Qwen3.8-27B. Workstation (max " + VIS_WS_MAX_GPUS + " GPUs) is too small, not listed.", "PRO6000 依 12/10 Slot 實測；其他機型為試算、未實測。以 Q4 MoE 模型（Gemma 4 26B、Qwen3.6-35B、Qwen3.8-27B）估算。工作站最多 " + VIS_WS_MAX_GPUS + " 張，容納不下，不列。") + '<small class="zhs">滑過或點 ○ 看細節 · 完整卡片見 3</small></p>';
  }
  function visUpgrade(res, people) {
    var need = res.totals[1]; if (!need || need.machines <= VIS_UP_FROM) return "";
    var fmt = function (x) { return x.toLocaleString("en-US"); }, budget = res.budget, proMem = Math.ceil(budget / PRO.vram);
    var tba = 'To be added<small class="zhs">待補</small>';
    var rows = VIS_UPGRADES.map(function (u) {
      if (!u.vram) return "<tr><th>" + u.name + "</th><td>" + tba + "</td><td>" + tba + "</td><td>" + tba + "</td><td>" + tba + "</td></tr>";
      var c = visUpRows(res, people).filter(function (x) { return x.u === u; })[0], g = c.gpus, sv = c.servers, users = c.users;
      return "<tr><th>" + u.name + "</th><td>" + u.mem + ' <a href="' + VIS_UP_SRC + '">NVIDIA</a></td><td>' + u.link + '<small class="zhs">' + u.linkZh + "</small></td><td>" +
        g + " GPUs · " + sv + (sv === 1 ? " server" : " servers") + vdot("e", "Memory only, not tested", "僅記憶體估算，尚無實測") + "</td><td>≈ " + fmt(users) + vdot("e", sv + " × 8 × " + u.vram + " GB ÷ " + fmt(Math.round(budget)) + " GB × " + fmt(people) + " people", sv + " × 8 × " + u.vram + " GB ÷ " + fmt(Math.round(budget)) + " GB × " + fmt(people) + " 人") + "</td></tr>";
    }).join("");
    return '<div class="cz-vup"><p class="cz-sub">Consider upgrading<small class="zhs">可考慮升級</small></p>' +
      '<p>' + need.machines + " PRO6000 servers is more than " + VIS_UP_FROM + ", so a larger GPU is worth comparing. This estimate is based on the use case of the current three models: Gemma 4 26B, Qwen3.6-35B, Qwen3.8-27B (Q4)." +
      '<small class="zhs">PRO6000 超過 ' + VIS_UP_FROM + " 台，可比較更大的 GPU。此估算基於目前三個模型（Gemma 4 26B、Qwen3.6-35B、Qwen3.8-27B，Q4）的使用情境。</small></p>" +
      '<div class="cz-tw"><table class="cz-t"><thead><tr><th>Model<small class="zhs">機型</small></th><th>Memory per GPU<small class="zhs">單卡記憶體</small></th><th>Interconnect<small class="zhs">互連</small></th><th>Memory only<small class="zhs">僅記憶體估算</small></th><th>Users (estimate)<small class="zhs">預估承載人數</small></th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<p class="cz-fine">Memory only: GPUs = Total Memory Budget ' + fmt(Math.round(budget)) + " GB ÷ memory per GPU; users = server memory ÷ budget × " + fmt(people) + ". Speed is not counted: by memory alone PRO6000 would also need only " + proMem + " GPUs, the " + need.gpus + " come from the speed target. " +
      "Pros: room for larger or better models, more bandwidth and NVLink. Cons: higher price, not tested on this platform." +
      '<small class="zhs">僅記憶體：GPU 數 ＝ 總記憶體預算 ' + fmt(Math.round(budget)) + " GB ÷ 單卡記憶體；人數 ＝ 機台記憶體 ÷ 預算 × " + fmt(people) + "。未計速度：只看記憶體 PRO6000 也只要 " + proMem + " 張，" + need.gpus + " 張是速度要求算出來的。優點：可跑更大／更好的模型，頻寬更高、有 NVLink。缺點：價格高，本平台尚無實測。</small></p></div>";
  }
  /* the three solution classes, ONE calculation used by section 3 AND Summary card 3 (David 2026-12-07) */
  function visClassRows(res) {
    var need = res.totals[1]; if (!need) return [];
    var pick = VIS_CLASSES.filter(function (k) { return need.gpus <= k.maxGpus; })[0];
    return VIS_CLASSES.map(function (k) {
      var fits = need.gpus <= k.maxGpus, servers = k.id === "cl" ? Math.max(VIS_CLUSTER_FROM, need.machines) : k.id === "srv" ? Math.max(1, need.machines) : 1;
      var gpus = k.id === "ws" ? Math.min(need.gpus, k.maxGpus) : servers * GPU_PER, capNP = gpus * PLAN.cHi;
      return { k: k, fits: fits, pick: k === pick, need: need.gpus, servers: servers, gpus: gpus, capNP: capNP, users: Math.floor(capNP / (VIS_AT_ONCE / 100)) };
    });
  }
  function visStep3(res) {
    var need = res.totals[1], low = res.totals[2], floor = res.totals[0];      /* [memory only, NP 30, NP 20] */
    if (!need) return '<p class="cz-warn">A model does not fit one GPU at this input; a multi-GPU copy is needed.<small class="zhs">某模型在此輸入長度放不下單卡，需跨卡配置。</small></p>';
    var pick = VIS_CLASSES.filter(function (k) { return need.gpus <= k.maxGpus; })[0];
    var cards = visClassRows(res).map(function (c) {
      var k = c.k, fits = c.fits, servers = c.servers, gpus = c.gpus, capNP = c.capNP, users = c.users;
      var reason = fits ? (k === pick ? "Smallest class that holds " + need.gpus + " GPUs (NP " + PLAN.cHi + " per GPU) for NP " + res.np.toLocaleString("en-US") + "<small class=\"zhs\">能放下 " + need.gpus + " 張（每卡 NP " + PLAN.cHi + "）、承載 NP " + res.np.toLocaleString("en-US") + " 的最小等級</small>" : "Also fits, larger than needed<small class=\"zhs\">也放得下，但超出需求</small>")
        : "Does not fit: needs " + need.gpus + " GPUs" + (need.machines > 1 ? " (" + need.machines + " servers = " + need.machines * GPU_PER + " Slots)" : "") + ", this class holds up to " + k.maxGpus + "<small class=\"zhs\">放不下：需要 " + need.gpus + " 張" + (need.machines > 1 ? "（" + need.machines + " 台共 " + need.machines * GPU_PER + " 張）" : "") + "，此等級最多 " + k.maxGpus + " 張</small>";
      var NO = 'Does not fit<small class="zhs">放不下：需要 ' + need.gpus + " 張，此等級最多 " + k.maxGpus + " 張</small>", NA = 'Not applicable<small class="zhs">不適用</small>';
      var row = function (en, zh, v) { return "<tr><th>" + en + '<small class="zhs">' + zh + "</small></th><td>" + v + "</td></tr>"; };
      return '<article class="cz-vsol' + (k === pick ? " pick" : "") + (fits ? "" : " no") + '"><header><b>' + k.en + '<small class="zhs">' + k.zh + "</small></b>" + (k === pick ? '<em>Recommended<small class="zhs">推薦</small></em>' : "") + "</header>" +
        (k.img ? '<img src="' + k.img + '" alt="' + k.name + '" loading="lazy">' : VIS_WS_ILLU) +
        '<p class="cz-vnote">' + k.name + '<small class="zhs">' + k.note[1] + "</small></p><table class=\"cz-vt\"><tbody>" +
        (row("GPU", "型號與單卡記憶體", "RTX PRO 6000 Blackwell · " + PRO.vram + " GB") +
        row("GPUs", "GPU 數量", fits ? gpus + (k.id === "ws" ? " (max " + k.maxGpus + ")" : "") + vdot("e", "NP " + PLAN.cHi + " per GPU, an estimate", "以每卡 NP " + PLAN.cHi + " 估算") : NO) +
        row("Servers", "台數", fits ? servers + vdot("e", "NP " + PLAN.cHi + " per GPU, an estimate", "以每卡 NP " + PLAN.cHi + " 估算") : NA) +
        row("Recommended users", "建議使用人數", fits ? "≈ " + users.toLocaleString("en-US") + vdot("e", "GPUs × NP " + PLAN.cHi + " ÷ " + VIS_AT_ONCE + "%", "GPU 數 × 每卡 NP " + PLAN.cHi + " ÷ " + VIS_AT_ONCE + "%") : NA) +
        row("Concurrent requests", "同時請求", fits ? "≈ " + capNP.toLocaleString("en-US") + " (" + gpus + " × " + PLAN.cHi + ")" + vdot("e", "NP " + PLAN.cHi + " per GPU, an estimate", "以每卡 NP " + PLAN.cHi + " 估算") : NA) +
        row("Price", "預估價格", "To be provided<small class=\"zhs\">待提供</small>") +
        row("Why", "推薦原因", reason) +
        row("Benchmark", "驗證狀態", 'Not tested yet<small class="zhs">待測</small>') + "</tbody></table></article>");
    }).join("");
    return '<div class="cz-vsols">' + cards + '</div><p class="cz-fine">Recommended users = GPUs × NP ' + PLAN.cHi + ' per GPU ÷ ' + VIS_AT_ONCE + '% at once. NP ' + PLAN.cHi +
      ' per GPU is an estimate from the single-GPU ladder test (NP ' + PLAN.cLo + ' per GPU would need ' + (low ? low.gpus + " GPUs / " + low.machines + " servers" : "cross-GPU copies") + '; memory alone needs ' + (floor ? floor.gpus : "—") + ' GPUs). Spare machines not included.' +
      '<small class="zhs">建議使用人數 = GPU 數 × 每卡 NP ' + PLAN.cHi + ' ÷ 同時 ' + VIS_AT_ONCE + '%。每卡 NP ' + PLAN.cHi + ' 是依單卡階梯實測的估算（若每卡只撐 ' + PLAN.cLo + '：' + (low ? low.gpus + " 張／" + low.machines + " 台" : "需跨卡") + '；只看記憶體：' + (floor ? floor.gpus : "—") + ' 張）。未含備援。</small></p>';
  }
  /* one-page meeting summary: Phase 1 / Phase 2 side by side, every number tagged Known or Estimate (0 measured so far) */
  function visPickFor(res) {
    var c = visClassRows(res).filter(function (x) { return x.pick; })[0]; if (!c) return null;
    return { k: c.k, need: c.need, gpus: c.gpus, servers: c.servers, users: c.users };
  }

  /* per-section Sources / Basis box (same style everywhere; the Known/Estimate legend stays once, in Summary) */
  function vsrcItem(en, zh, how, link) { return "<li><b>" + en + '<small class="zhs">' + zh + "</small></b> " + (link ? '<a href="' + link + '">' + how + "</a>" : how) + "</li>"; }
  function vsrcBox(en, zh, items) { return '<span class="cz-vsrc" tabindex="0"><b class="cz-vsrcb">' + en + '<small class="zhs">' + zh + "</small></b><ul>" + items + "</ul></span>"; }
  function vhead(h, box, legend) { return '<header class="cz-vsh cz-vsech">' + h + '<div class="cz-vsr">' + (legend ? VDOT_LEGEND : "") + box + "</div></header>"; }
  /* section heading, same size as the Research step titles (rayserve .rs-step h2: 24px): mark + English, Chinese small beside */
  function vh(mark, en, zh) { return '<h3 class="cz-vh"><i>' + mark + "</i><span>" + en + '<small class="zhs">' + zh + "</small></span></h3>"; }
  /* Summary (David 2026-12-07): three parts only - 1 use case and shares, 2 total need from the Methodology, 3 hardware to buy.
     One plain sentence each plus the key numbers; levels, NP per GPU and prices live in the sections below. */
  function visSummary(rows, phase) {
    var rs = [phase].map(function (ph) { var r = visCalc(rows, ph); r.pick = visPickFor(r); return r; });
    var ws = window.InputTokenSizing && window.InputTokenSizing.data ? window.InputTokenSizing.data.workforceSizing : {};
    var EM = function () { return ""; };
    var mix = '<table class="cz-vmini"><thead><tr><th>Input length<small class="zhs">輸入長度</small></th>' + rs[0].groups.map(function (g) { return "<th>" + g.input + "K</th>"; }).join("") + '</tr></thead><tbody><tr><th>Share of requests<small class="zhs">請求佔比</small></th>' + rs[0].groups.map(function (g) { return "<td>" + f1(g.count, 1) + "%</td>"; }).join("") + "</tr></tbody></table>";
    var pair = function (en, zh, f, dot) { return "<tr><th>" + en + '<small class="zhs">' + zh + "</small></th>" + rs.map(function (r) { return "<td>" + f(r) + dot + "</td>"; }).join("") + "</tr>"; };
    var rsN = [phase].map(function (ph) { var keep = VIS_AT_ONCE; VIS_AT_ONCE = VIS_NORMAL; try { return visCalc(rows, ph); } finally { VIS_AT_ONCE = keep; } });
    var head = '<tr><th>' + phase.people.toLocaleString("en-US") + ' people<small class="zhs">' + phase.people.toLocaleString("en-US") + ' 人</small></th><th>Normal use ' + VIS_NORMAL + '%<small class="zhs">一般使用 ' + VIS_NORMAL + '%</small></th><th>Peak use ' + VIS_AT_ONCE + '%<small class="zhs">巔峰使用 ' + VIS_AT_ONCE + '%</small></th></tr>';
    var two = function (en, zh, f, dot) { return "<tr><th>" + en + '<small class="zhs">' + zh + "</small></th><td>" + f(rsN[0]) + "</td><td>" + f(rs[0]) + dot + "</td></tr>"; };
    var part = function (n, en, zh, sayEn, sayZh, body) { return '<div class="cz-vpart" role="link" tabindex="0" data-go="plan-s' + n + '" aria-label="' + en + ' – go to section ' + n + '"><p class="cz-vpn"><i>' + n + "</i><span>" + en + '<small class="zhs">' + zh + "</small></span></p>" + (sayEn ? '<p class="cz-vsay">' + sayEn + '<small class="zhs">' + sayZh + "</small></p>" : "") + body + "</div>"; };
    var p1 = part(1, "Use case and shares", "使用情境與佔比",
      phase.people >= 4000 ? "Engineering team: general chat 70%, long documents 30%." : "Engineering team: long documents 70%, general chat 30%.",
      phase.people >= 4000 ? "工程師團隊：一般對話 70%、長文本 30%。" : "工程師團隊：長文本 70%、一般對話 30%。",
      "");
    var p2 = part(2, "Total need (Methodology)", "總使用量（Methodology）",
      "", "",
      '<table class="cz-vmini">' + head +
        two("Concurrent requests", "同時請求", function (r) { return r.np.toLocaleString("en-US"); }, EM("", "")) +
        (phase.n === 1 ? two("Memory per GPU (measured, 15 users)", "每卡記憶體（實測，每卡 15 人）", function () { return "66.7%"; }, "") :
          two("Total Memory Budget", "總記憶體預算", function (r) { return f1(r.budget, 0) + " GB"; }, EM("", ""))) + "</table>" +
        '<ul class="cz-vfine">' +
        '<li><a href="https://docs.nvidia.com/reference-architectures/enterprise-rag-retrieval-scaling-and-sizing-guide/rag-sizing-guidelines" target="_blank" rel="noopener">NVIDIA RAG Sizing Guidelines</a><span class="cz-vfine-d"><span class="lg-en">: 10% at once as the baseline → normal 10%</span><small class="zhs">：同時 10% 為基準 → 一般 10%</small></span></li>' +
        '<li><a href="https://support.ptc.com/help/codebeamer_ai/en/codebeamer/install_guide/ig_chd_infra_sizing_guide.html" target="_blank" rel="noopener">PTC Codebeamer sizing guide</a><span class="cz-vfine-d"><span class="lg-en">: peak about 2–3 × average → peak 20%, twice normal</span><small class="zhs">：巔峰約為平均 2～3 倍 → 巔峰 20%，一般的 2 倍</small></span></li>' +
        '<li><a href="https://lenovopress.lenovo.com/lp2130-lenovo-llm-sizing-guide" target="_blank" rel="noopener">Lenovo LLM sizing guide</a><span class="cz-vfine-d"><span class="lg-en">: plan for the peak → machine count from peak 20%</span><small class="zhs">：以巔峰規劃 → 機器數依巔峰 20% 計算</small></span></li></ul>');
    var p3 = part(3, "Hardware to buy", "需購買的硬體",
      "", "",
      '<p class="cz-s17b vp1">Phase 1 (peak ' + PK1 + ' users): ' + RD17.p1 + ' servers<small class="zhs">Phase 1（巔峰 ' + PK1 + ' 人）：' + RD17.p1 + ' 台</small></p>' +
      '<p class="cz-s17b vp2">Phase 2 (peak ' + PK2 + ' users): ' + RD17.p2 + ' servers (about ' + RD17.p2s + ' with spares)<small class="zhs">Phase 2（巔峰 ' + PK2 + ' 人）：' + RD17.p2 + ' 台（含備援約 ' + RD17.p2s + ' 台）</small></p>' +
      '<p class="cz-fine vp1">One 8-GPU server, each GPU serving 15 users at once with three models (5 per model); 8 × 15 = 120 ≥ peak 100 is a configuration cap, to be verified by measurement (set 12/28; round 1 measured 15 per GPU).<small class="zhs">一台八卡，每卡三個模型、可讓 15 人同時使用（各 5 人）；8 × 15 ＝ 120 ≥ 尖峰 100 是配置上限，待實測驗證（12/28 訂定；第 1 輪實測每卡 15 人）。</small></p>' +
      '<p class="cz-fine vp2">Gemma 4 26B ≥19 per GPU, Qwen3.6 about 10, Qwen3.8 about 5; bar: first word p95 ≤5 s, ≥20 tok/s per user (R&D 12/17).<small class="zhs">Gemma 4 26B ≥19 人／卡、Qwen3.6 約 10、Qwen3.8 約 5；門檻首字 p95 ≤5 秒、每人 ≥20 tok/s（研發部 12/17）。</small></p>' +
      '<details class="cz-v3old"><summary>ⓘ 12/15 preliminary figures (superseded by 12/17)<small class="zhs">ⓘ 12/15 初步數字（已被 12/17 取代）</small></summary>' + vis3s() + '<p class="cz-fine">Earlier estimate, without the 3 s first-word bar; no longer used. PRO6000 from the 12/10 Slot test; other machines from memory only.<small class="zhs">先前估算，未套 3 秒首字門檻，已不採用。PRO6000 依 12/10 Slot 測試推算；其他機型僅依記憶體換算。</small></p>' + visSumHw(rs, phase) + "</details>");
    return '<section class="cz-vsumm"><header class="cz-vsh">' + vh("Σ", "Summary", "摘要") + '<p class="cz-vnote">All figures are estimates until tested<small class="zhs">實測前皆為預估</small></p></header>' +
      /* David 12/28 「這邊應該要跟第一點整合吧」: use case and total need are one card; hardware becomes 2 */
      '<div class="cz-vparts cz-vparts2">' + p1.replace(/<\/div>$/, "").replace("<span>Use case and shares<small class=\"zhs\">使用情境與佔比</small>", "<span>Use case and total need<small class=\"zhs\">使用情境與總使用量</small>") + p2.replace(/^<div[^>]*><p class="cz-vpn">[\s\S]*?<\/p>/, "") + p3.replace("<i>3</i>", "<i>2</i>") + "</div></section>";
  }
  /* ---------- Routing 分流 (David 2026-12-07): one LiteLLM entry -> three model pools -> each GPU; peak load per GPU; what happens when a GPU or a server fails.
     Every number is an estimate (NP 30 per GPU assumed); the LiteLLM evidence is quoted from the research page as it states it. ---------- */
  /* David 12/28 「可附上分流research進行動畫」: Phase 1 routing on the one-GPU basis (8 GPUs, three models each, 5 users per model), animated */
  function visRoute8() {
    /* David 1/2 「你要做示意圖或動畫就要有不同model的切換」: one diagram per model, same setup as the 2.2 conclusion (typical) */
    var MOD = [["Qwen3.6 35B", 5, 120, "8 × 15", ["1 GPU measured: 22.2 tok/s per user, 69.5 GB per GPU.", "單卡實測：每人 22.2 tok/s、每卡 69.5 GB。"]],
      ["Gemma 4 26B", 5, 120, "8 × 15", ["1 GPU measured: 20.3 tok/s per user, 59.7 GB per GPU.", "單卡實測：每人 20.3 tok/s、每卡 59.7 GB。"]],
      ["Inkling 2 Mini", 3, 70, "8 × 9 seats", ["12/31 whole machine, 70 users: 18.1 tok/s per user, 55.1 GB per GPU; the other 30 users on a 4-GPU machine.", "12/31 整台 70 人實測：每人 18.1 tok/s、每卡 55.1 GB；另 30 人放 4 卡那台。"]],
      ["Qwen3.8 27B", 3, 70, "8 × 9 seats", ["12/31 whole machine, 70 users: 12.6 tok/s per user, 53.2 GB per GPU; the other 30 users on a 4-GPU machine.", "12/31 整台 70 人實測：每人 12.6 tok/s、每卡 53.2 GB；另 30 人放 4 卡那台。"]]];
    var bi = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; };
    var one = function (M, mi) {
    var nm = M[0], NPv = M[1], C3 = [[nm + " Slot 1", "#4fd1b0", "Slot 1"], [nm + " Slot 2", "#3fb597", "Slot 2"], [nm + " Slot 3", "#6fdcc0", "Slot 3"]];
    var W = 800, H = 330, lx = W / 2, uy = 36, ly = 118, cw = 94, ch = 100, gy = 210, gx = (W - 8 * cw) / 2;
    var cards = "", paths = "", dots = "";
    for (var i = 0; i < 8; i++) {
      var x = gx + i * cw, y = gy, cx = x + (cw - 6) / 2, id = "czR8p" + mi + "_" + i;
      paths += '<path id="' + id + '" d="M' + lx + " " + (ly + 28) + " C" + lx + " " + (ly + 70) + " " + cx + " " + (gy - 50) + " " + cx + " " + gy + '" fill="none" stroke="rgba(157,184,140,.45)" stroke-width="1.5"/>';
      cards += '<g><rect x="' + x + '" y="' + y + '" width="' + (cw - 6) + '" height="' + ch + '" rx="6" fill="rgba(255,255,255,.04)" stroke="#a89c88"/><text x="' + (x + 8) + '" y="' + (y + 20) + '" fill="#f3efe5" font-size="15" font-weight="700">GPU ' + (i + 1) + "</text>" +
        C3.map(function (m, k) { var by = y + 30 + k * 22; return '<rect x="' + (x + 6) + '" y="' + by + '" width="' + (cw - 18) + '" height="17" rx="3" fill="rgba(255,255,255,.06)"/><rect class="cz-r8bar" x="' + (x + 6) + '" y="' + by + '" width="' + (cw - 18) + '" height="17" rx="3" fill="' + m[1] + '" style="animation-delay:' + ((i * 3 + k) * 0.17).toFixed(2) + 's"/><text x="' + (x + 10) + '" y="' + (by + 13) + '" fill="#14110d" font-size="12" font-weight="700">' + m[2] + " ×" + NPv + "</text>"; }).join("") + "</g>";
      for (var k = 0; k < 3; k++) dots += '<circle r="4" fill="' + C3[k][1] + '"><animateMotion dur="2.4s" repeatCount="indefinite" begin="' + ((i * 3 + k) * 0.1).toFixed(1) + 's"><mpath href="#' + id + '"/></animateMotion></circle>';
    }
    var svg = '<svg class="cz-rsvg cz-r8" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Users to LiteLLM to 8 GPUs, ' + nm + ' in 3 Slots on each GPU, NP ' + NPv + ' per Slot">' + paths +
      '<rect x="' + (lx - 70) + '" y="' + (uy - 28) + '" width="140" height="50" rx="6" fill="rgba(255,255,255,.06)" stroke="#a89c88"/><text x="' + lx + '" y="' + (uy - 2) + '" text-anchor="middle" fill="#f3efe5" font-size="20" font-weight="700">' + M[2] + '</text><text x="' + lx + '" y="' + (uy + 16) + '" text-anchor="middle" fill="#cfc7b4" font-size="14">' + M[3] + "</text>" +
      '<path d="M' + lx + " " + (uy + 22) + " L" + lx + " " + (ly - 28) + '" stroke="#d6b26b" stroke-width="2"/>' +
      '<rect x="' + (lx - 60) + '" y="' + (ly - 28) + '" width="120" height="56" rx="6" fill="rgba(214,178,107,.14)" stroke="#d6b26b" stroke-width="2"/><text x="' + lx + '" y="' + (ly + 6) + '" text-anchor="middle" fill="#f3efe5" font-size="18" font-weight="700">LiteLLM</text>' +
      cards + '<g class="cz-r8dots">' + dots + "</g></svg>";
    return '<div data-czr8p="' + mi + '"' + (mi ? " hidden" : "") + '><p class="cz-sub">' + bi("Routing: LiteLLM sends each request to the least busy Slot (" + nm + ", 8 GPUs × 3 Slots × NP " + NPv + ")", "分流：LiteLLM 把每個請求送到最空的 Slot（" + nm + "，8 GPU × 3 Slots × NP " + NPv + "）") + "</p>" + svg +
      /* David 1/2 「看不懂」: one line instead of the per-slot table */
      '<p style="text-align:center;font-size:20px;font-weight:700;color:#f3ead8;margin:6px 0 4px">' + bi("3 Slots × " + NPv + " per Slot = " + 3 * NPv + " per GPU → 8 GPUs × " + 3 * NPv + " = " + 24 * NPv + (M[2] !== 24 * NPv ? " seats (" + M[2] + " users)" : " users"), "每卡 3 Slots × 每 Slot " + NPv + " 人 ＝ " + 3 * NPv + " 人 → 8 卡 × " + 3 * NPv + " ＝ " + 24 * NPv + (M[2] !== 24 * NPv ? " 個座位（放 " + M[2] + " 人）" : " 人")) + "</p>" +
      '<p class="cz-fine">' + bi(M[4][0], M[4][1]) + ' <a href="litellm-report.html">' + bi("LiteLLM routing research →", "LiteLLM 分流研究 →") + "</a></p></div>"; };
    return '<div class="cz-route cz-vroute" id="plan-routing"><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 8px">' +
      MOD.map(function (M, mi) { return '<button type="button" data-czr8="' + mi + '" style="font:inherit;font-size:17px;padding:4px 12px;cursor:pointer;border:1px solid ' + (mi ? "rgba(201,191,169,.4);background:transparent;color:#c9bfa9" : "#e8d98a;background:rgba(232,217,138,.15);color:#f3ead8") + '">' + M[0] + "</button>"; }).join("") + "</div>" +
      MOD.map(one).join("") + "</div>";
  }
  function visRouting(res, phase) {
    if (phase.n === 1) return visRoute8();
    var r = v3n(phase.people, V3_PER), servers = r.sv, used = r.cards, gpus = servers * GPU_PER, idle = gpus - used, fmt = function (x) { return x.toLocaleString("en-US"); };
    var est = function (en, zh) { return vdot("e", en, zh); };
    var pools = [{ name: "Gemma 4 26B", g: used, color: "#d9cb8f" }, { name: "Qwen3.6 35B", g: 0, color: "#4fd1b0" }, { name: "Qwen3.8 27B", g: 0, color: "#8ab4ff" }];
    var W = 700, rowH = 54, H = 40 + pools.length * rowH + 20, y0 = 40;
    var svg = '<svg class="cz-rsvg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Users to LiteLLM to three model pools">' +
      '<rect x="6" y="' + (H / 2 - 26) + '" width="110" height="52" fill="rgba(255,255,255,.06)" stroke="#a89c88"/><text x="61" y="' + (H / 2 - 2) + '" text-anchor="middle" fill="#f3efe5" font-size="17" font-weight="700">' + fmt(r.at) + '</text><text x="61" y="' + (H / 2 + 18) + '" text-anchor="middle" fill="#cfc7b4" font-size="15">at once</text>' +
      '<path d="M116 ' + H / 2 + 'L150 ' + H / 2 + '" stroke="#d6b26b" stroke-width="2"/><rect x="150" y="' + (H / 2 - 28) + '" width="96" height="56" fill="rgba(214,178,107,.14)" stroke="#d6b26b" stroke-width="2"/><text x="198" y="' + (H / 2 + 6) + '" text-anchor="middle" fill="#d6b26b" font-size="16" font-weight="800">LiteLLM</text>' +
      pools.map(function (x, i) {
        var y = y0 + i * rowH, sq = Math.min(x.g, 32), size = x.g > 16 ? 9 : 12, gap = 2, cells = "";
        for (var j = 0; j < sq; j++) cells += '<rect x="' + (420 + (j % 16) * (size + gap)) + '" y="' + (y + 6 + Math.floor(j / 16) * (size + gap)) + '" width="' + size + '" height="' + size + '" fill="' + x.color + '"/>';
        if (!x.g) cells = '<text x="420" y="' + (y + 25) + '" fill="#cfc7b4" font-size="15">Untested 待測</text>';
        return '<path d="M246 ' + H / 2 + 'L290 ' + (y + 20) + '" stroke="#9db88c" stroke-width="2"' + (x.g ? "" : ' stroke-dasharray="4 4"') + '/><rect x="290" y="' + y + '" width="120" height="40" fill="rgba(157,184,140,.12)" stroke="' + x.color + '"/>' +
          '<text x="300" y="' + (y + 25) + '" fill="#f3efe5" font-size="15" font-weight="700">' + x.name + "</text>" + cells +
          (x.g ? '<text x="' + (W - 6) + '" y="' + (y + 25) + '" text-anchor="end" fill="#cfc7b4" font-size="15">' + x.g + " GPUs</text>" : "");
      }).join("") + "</svg>";
    var rowsT = pools.map(function (x) {
      return ['<i class="cz-rsw" style="background:' + x.color + '"></i>' + x.name, 'To be set<small class="zhs">待定</small>',
        x.g ? x.g : 'Untested<small class="zhs">待測</small>', x.g ? V3_PER + ' (random arrival)<small class="zhs">' + V3_PER + " 人（陸續到達）</small>" : 'Untested<small class="zhs">待測</small>'];
    });
    var after = (servers - 1) * GPU_PER, srvOk = after >= used;
    var failOne = '<p class="cz-rlead">' + idle + " idle GPUs: one failed GPU is " + (idle ? "covered after a model is loaded onto a spare card" : "not covered") + "; a whole server failing leaves " + after + " GPUs for " + used + " needed" + (srvOk ? "." : ", so add 1 spare server.") + est("From the card count, not tested", "依卡數推算，未實測") +
      '<small class="zhs">閒置 ' + idle + " 張：壞一張卡" + (idle ? "可由備用卡載入模型後接手" : "沒有備用") + "；整台故障剩 " + after + " 張、需要 " + used + " 張" + (srvOk ? "。" : "，需加 1 台備援。") + "</small></p>";
    var evOne = '<p class="cz-rlead">LiteLLM routing was tested on two PRO6000 GPUs only, not on this cluster. <a href="litellm-report.html">Source</a><small class="zhs">LiteLLM 分流只在兩張 PRO6000 實測，非本機群。</small></p>';
    var routeOpen = Boolean(document.querySelector("#czVisRoute[open]"));
    return '<div class="cz-route cz-vroute" id="plan-routing">' +
      (function () { var p2 = r.at > 100, sv = p2 ? RD17.p2 : RD17.p1, gp = p2 ? 96 : 8, lay = p2 ? ["one model per GPU (R&D 12/17)", "一張卡一個模型（研發部 12/17）"] : ["Qwen3.6 35B in 3 Slots × NP 5 on each GPU, 15 users per GPU (12/30)", "每卡 Qwen3.6 35B 3 Slots × NP 5，每卡 15 人（12/30）"]; return '<p class="cz-rlead">At peak, LiteLLM spreads ' + fmt(r.at) + " users at once over " + gp + " PRO6000 GPUs in " + sv + (sv === 1 ? " server, " : " servers, ") + lay[0] + "; a busy GPU is skipped. The routing details below still use the 12/15 preliminary figures." + est("Not tested on this cluster", "尚未在此機群實測") + '<small class="zhs">巔峰時 LiteLLM 把同時 ' + fmt(r.at) + " 人分到 " + sv + " 台 PRO6000 的 " + gp + " 張卡，" + lay[1] + "；忙碌的卡略過。下方分流細節仍為 12/15 初步數字。</small></p>"; })() +
      '<details class="cz-vis-method" id="czVisRoute"' + (routeOpen ? " open" : "") + '><summary class="cz-vcalc"><i class="cz-vcarr" aria-hidden="true">▶</i><span class="cz-vct"><span class="cz-vshow">View Routing (12/15 preliminary)<small class="zhs">看分流細節（12/15 初步）</small></span><span class="cz-vhide">Hide<small class="zhs">收起</small></span></span></summary>' +
      svg + '<p class="cz-sub">Per GPU at peak<small class="zhs">巔峰時每卡</small></p>' +
      tbl(['Pool<small class="zhs">模型池</small>', 'Share<small class="zhs">分配比例</small>', 'GPUs<small class="zhs">張</small>', 'Per GPU<small class="zhs">每卡</small>'], rowsT) +
      '<p class="cz-fine">Assumption: all users at once on Gemma 4 26B (8K, vLLM, 3 s bar, random arrival); the three-model share is to be set.<small class="zhs">假設：同時使用者全部在 Gemma 4 26B（8K、vLLM、3 秒門檻、陸續到達）；三模型分配比例待定。</small></p>' +
      '<p class="cz-sub">When something fails<small class="zhs">故障時</small></p>' + failOne +
      '<p class="cz-sub">Evidence<small class="zhs">依據</small></p>' + evOne + "</details></div>";
  }
  function drawPlanTables() {
    var el = $("#czPlanT"); if (!el) return;
    var tool = window.InputTokenSizing, phase = VPH[visPhaseNumber - 1];
    $("#plan").dataset.activePhase = phase.n;
    var t = $("#czVisT"); if (t) t.innerHTML = CLIENT.en + '<small class="zhs">' + CLIENT.zh + "</small>";
    var tc = $("#czVisTab"); if (tc) tc.innerHTML = CLIENT.en + '<small class="zhs">' + CLIENT.zh + "</small>";
    $$("#czVisPages a").forEach(function (link) {
      var item = VPH[Number(link.dataset.visPhase) - 1];
      if (item.n === phase.n) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
      var ppl = item.people.toLocaleString("en-US");
      link.querySelector("[data-phase-people]").innerHTML = '<span class="lg-en">' + ppl + ' people</span><small class="zhs">' + ppl + " 人</small>";
      var atOnce = Math.ceil(item.people * VIS_AT_ONCE / 100).toLocaleString("en-US");
      link.querySelector("[data-phase-scenario]").innerHTML = '<span class="lg-en">Peak ' + VIS_AT_ONCE + "% → " + atOnce + ' at once</span><small class="zhs">巔峰使用情境 ' + VIS_AT_ONCE + "% → " + atOnce + " 人</small>";
    });
    if (!tool || !tool.data) { el.innerHTML = '<p class="cz-wait">Loading the department data<small class="zhs">載入部門資料中</small></p>'; return; }
    var open = Boolean(el.querySelector("#czVisMethod[open]"));
    var rows = visDepts(tool.data), vrows = visTeam(tool.data, phase), resG = visCalc(rows, phase), res = visCalc(vrows, phase), np = res.np, ws = tool.data.workforceSizing;
    var avg = resG.groups.reduce(function (a, g) { return a + g.count * g.input / 100; }, 0);
    /* step 1: use case */
    var deptRows = rows.map(function (r) {
      return ['<span class="cz-anchor" id="plan-dept-' + String(r.key).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + '"></span>' + r.en + '<small class="zhs">' + r.zh + "</small>", '<input class="cz-vmix" type="number" min="0" max="100" step="0.01" data-k="' + r.key.replace(/"/g, "&quot;") + '" value="' + f1(r.share, 2) + '" aria-label="' + r.en + ' share"> %',
        r.use[0] + '<small class="zhs">' + r.use[1] + "</small>", r.input + "K"];
    });
    var s1 = '<section class="cz-vis-step" id="plan-s1">' + vhead(vh(1, "Use Case", "使用情境"), "", true) +
      '<p class="cz-vsum cz-v1line"><span class="cz-nw">People<small class="zhs">人數</small> <b>' + phase.people.toLocaleString("en-US") + "</b>" + vdot("k", "Customer input", "客戶提供") + '</span><span class="cz-nw">Department shares<small class="zhs">部門比例</small>' +
        vcite([1, 2]) + "</span></p>" +
      '<p class="cz-fine cz-v1fine">Shares are an industry reference; edit one, the total stays 100%.<small class="zhs">比例為產業參考，可調整，總和自動 100%。</small> <a href="benchmark-hub.html#tokens">By department</a></p>' +
      /* David 2026-12-08 「這三小」: say what the button does; BLS only in the hover note */
      '<div class="cz-vmixbar"><button type="button" class="cz-casebtn cz-vreset" id="czVmixReset">Reset shares<small class="zhs">還原預設比例</small></button>' +
      '<p>Back to the default department mix' + vdot("e", "The default shares come from the Taiwan Ministry of Labor data [2] (electronic component manufacturing, July 2025).", "預設比例來自勞動部資料 [2]（電子零組件製造業，2025 年 7 月）。") + '<small class="zhs">回到頁面預設的部門比例</small></p></div>' +
      '<div class="wq-cap cz-vcap" tabindex="0">' + tbl(['Department<small class="zhs">部門</small>', 'Share<small class="zhs">比例</small>', 'Use case<small class="zhs">使用情境</small>' + vcite([3, 4, 5]), 'Input<small class="zhs">輸入</small>'], deptRows) +
        (deptRows.length > 5 ? '<p class="wq-more">5 of ' + deptRows.length + ' · More<small class="zhs">更多</small></p>' : "") + "</div>" +
      '<p class="cz-vsum">' + resG.groups.map(function (g) { return "<b>" + g.input + "K</b> " + f1(g.count, 2) + "%"; }).join(" · ") + ' · weighted ≈ ' + f1(avg, 2) + 'K<small class="zhs">加權平均只作摘要；記憶體依各輸入長度分別計算</small>' +
        vcite([6, 7, 8, 9]) + vasm("The split over 4K / 8K / 64K is ours: 4K is a conservative cap that also holds system prompts and documents; R&D coding uses a 64K-class input because the sources range from about 20K to 72K.", "4K／8K／64K 的佔比是我們的設定：4K 是含系統提示與文件的保守上限；研發 Coding 用 64K 級，因為來源從約 2 萬到 7.2 萬都有。") + '</p>' +
      '</section>';
    /* step 2: calculation, Total Memory Budget first */
    /* David 2026-12-07 「一樣的跟加總的」「同一塊可以呈現得更好理解 加總的也是」: one block per model (name once, subtotal in the block
       title), the total as one line of subtotals joined by + ; the 4K / 8K / 64K rows stay small inside each block */
    var h = 1 + HEAD / 100;
    var memBlocks = res.rows.map(function (r, i) {
      var w = C.weightsOf(res.models[i], QUANT).gb, nm = short(nameOf(res.models[i])).replace(/-(\d)/, " $1");
      var req = r.groups.reduce(function (a, g) { return a + g.count; }, 0), kv = r.groups.reduce(function (a, g) { return a + g.count * g.perRequest; }, 0);
      var lines = r.groups.filter(function (g) { return g.count; }).map(function (g) {
        return "<tr><th>" + g.input + "K</th><td>" + g.count + " × " + f1(g.perRequest, 3) + "</td><td>= " + f1(g.count * g.perRequest, 1) + " GB</td></tr>";
      }).join("");
      return { nm: nm, mem: r.memory, html: '<section class="cz-mbm cz-mk' + i + '"><header><b>' + nm + '</b><span><span class="lg-en">' + req + ' requests</span><small class="zhs">' + req + ' 筆請求</small></span><strong>' + f1(r.memory, 1) + ' GB</strong></header>' +
        '<p class="cz-mbf">(' + f1(w, 1) + ' + ' + f1(kv, 1) + ' + ' + RUNTIME + ') × ' + h.toFixed(2) + ' = ' + f1(r.memory, 1) + ' GB</p>' +
        '<table class="cz-mbt"><tbody>' + lines + "</tbody></table></section>" };
    });
    var memTotal = '<div class="cz-mbsum"><p class="cz-mbl">Total Memory Budget<small class="zhs">記憶體總需求</small></p><p class="cz-mbeq">' +
      memBlocks.map(function (b) { return '<span><b>' + f1(b.mem, 1) + '</b><small>' + b.nm + "</small></span>"; }).join('<i>+</i>') +
      '<i>=</i><span class="tot"><b>' + f1(res.budget, 0) + ' GB</b><small>Total 總計</small></span></p></div>';
    /* David's mock (2026-12-07): three cells - requests, memory, GPUs - then the hardware line, then the folded calculations */
    var gp = res.totals[1], gpLow = res.totals[2];
    /* David 12/28 「計算要有什麼」「1.2.3.」: in Phase 1 the Calculation step holds only the three parts */
    var s2 = phase.n === 1 ? '<section class="cz-vis-step" id="plan-s2">' + vhead(vh(2, "Calculation", "計算"), "", true) + visMeasured() + "</section>" :
      '<section class="cz-vis-step" id="plan-s2">' + vhead(vh(2, "Calculation", "計算"), "", true) +
      '<p class="cz-vsum">People<small class="zhs">人數</small> <b>' + phase.people.toLocaleString("en-US") + "</b>" + vdot("k", "Customer input", "客戶提供") + " × " + VIS_AT_ONCE + '% at once<small class="zhs">同時使用</small>' + vdot("e", "Assumption", "假設") +
        vasm("At once = people who have a question waiting or being answered at the same peak moment; each one holds its KV cache memory. " + VIS_AT_ONCE + "% at once is a design stress case; no paper supports it. Public sizing uses 10% of users at once as the base case, matching normal use 10% [10]; agents and reasoning keep requests on the GPU longer, so real use can be higher. Little's law: requests at once ≈ people × questions per minute × seconds per answer ÷ 60; at 20 tokens/s a 1,024-token answer takes about 51 s.",
          "「同時」＝巔峰時刻有問題在等待或回答中的人數比例，每一筆都佔用 KV cache 記憶體。同時 " + VIS_AT_ONCE + "% 是設計壓力情境，沒有論文支持。公開規劃以使用者 10% 同時為基準，對應一般 10% [10]；Agent／推理佔用 GPU 更久，實際可能更高。Little's law：同時請求 ≈ 人數 × 每分鐘提問數 × 每個回答佔用秒數 ÷ 60；每秒 20 tokens、1,024 tokens 的回答約 51 秒。") + vcite([10]) + "</p>" +
      '<div class="cz-vkpi cz-vkpi3"><p><span>Concurrent Requests<small class="zhs">同時請求數</small></span><b>' + np.toLocaleString("en-US") + vdot("e", "From the " + VIS_AT_ONCE + "% at-once assumption", "由同時 " + VIS_AT_ONCE + "% 假設推算") + '</b><em>' + phase.people.toLocaleString("en-US") + " × " + VIS_AT_ONCE + '%</em></p>' +
      (phase.n === 1 ? '<p><span>Memory per GPU (measured)<small class="zhs">每卡記憶體（實測）</small></span><b>66.7% <small class="cz-kpi-of">of the GPU</small></b><em>Three models, 5 users each (15 per GPU), 16K peak 65,285 MiB of 97,887 MiB; 4K 60.1% · 8K 62.3%.<small class="zhs">三個模型各 5 人（每卡 15 人），16K 峰值 65,285 MiB／整張卡 97,887 MiB；4K 60.1%・8K 62.3%。</small><span class="cz-kpi-rec">All below 85%, the line that keeps 15% headroom.<small class="zhs">都低於 85%，也就是保留 15% 餘裕的規劃線。</small></span></em></p>' :
      '<p><span>Memory Budget<small class="zhs">記憶體需求</small></span><b>' + f1(res.budget, 0) + ' GB' + vdot("e", "Weights + KV + runtime, from the assumed mix", "依假設的部門比例推算") + '</b><em>' + needLine(np, res.models.length) + '<span class="cz-nw"> · ' + qLabel() + '</span></em></p>') +
      /* David 2026-12-09: machines are not decided yet, so section 2 stops at the memory and request need and offers the machines as a choice */
      '</div>' + vmPicker(phase.people) + vmServers(res, phase.people) +
      visRouting(res, phase) +
      '<p class="cz-vbridge">Based on the memory need and the speed requirement above, we recommend the following equipment.<small class="zhs">依據上述記憶體需求及推論效能要求，推薦以下設備方案。</small></p></section>';
    var s3 = '<section class="cz-vis-step" id="plan-s3">' + vhead(vh(3, "Recommended Solutions", "設備推薦"), "") + (phase.n === 1 ? vmPicker(phase.people) + vmServers(res, phase.people) + visRouting(res, phase) : "") + visStep3M(res, phase.people) + (phase.n === 2 ? (function () { var r = v3n(phase.people, V3_PER); return '<div class="cz-vwhy"><p class="cz-sub">Why Server → Cluster<small class="zhs">為什麼從 Server 走到 Cluster</small></p><p>' + r.at.toLocaleString("en-US") + " at once need " + r.cards + " GPUs at " + V3_PER + " per GPU; one server holds " + GPU_PER + ", so " + r.sv + " servers join one pool behind LiteLLM. Same per-GPU logic as Phase 1, only more servers." + '<small class="zhs">同時 ' + r.at.toLocaleString("en-US") + " 人、每卡 " + V3_PER + " 人，需要 " + r.cards + " 張 GPU；一台最多 " + GPU_PER + " 張，所以 " + r.sv + " 台組成一個資源池，由 LiteLLM 分流。每卡的算法和第一階段相同，只是台數變多。</small></p></div>"; })() : "") + "</section>";
    /* David 2026-12-08 「依據的意義跟 reference 差不多，合併即可」: the old Sources / Basis boxes now live inside each section's References block;
       links already numbered are not repeated, links not cited go under Other sources, items without literature under Assumptions */
    var VX = {
      s1: { other: [["Ministry of Labor survey notes", "勞動部調查說明", "https://www.mol.gov.tw/1607/1632/1633/90814/post"]],
        asm: [["Department shares are recalculated from the Ministry of Labor data [2], 2025 (July-end employees, electronic component manufacturing, industry code 26). Its finest level is not semiconductor manufacturing (261) alone; the mapping from occupations to departments is ours. The U.S. BLS data [1] is kept as a reference only.", "部門比例已用勞動部 2025 年資料 [2] 重算（7 月底受僱員工人數，電子零組件製造業，行業代碼 26）；其最細行業並非單獨的半導體製造業（261）；職類對應部門為本頁建議映射。美國 BLS [1] 僅作參考。"],
          ["The WDA survey [3] helps design the use cases only; it is not an AI usage rate or an at-once ratio.", "勞動力發展署調查 [3] 只輔助設計使用情境，不是員工 AI 使用率或同時使用比例。"],
          ["Usage shares and " + VIS_AT_ONCE + "% at once: assumption, to be confirmed by the customer.", "使用比例與同時 " + VIS_AT_ONCE + "%：假設，待客戶確認。"],
          ["Taiwan company data: to be added.", "台灣公司資料：待補。"],
          ["Azure LLM inference traces: to be checked.", "Azure 推論紀錄相關論文：待核對。"]] },
      s2: { other: [["LiteLLM research (routing and backup, as the page states it)", "LiteLLM 研究（分流與備援，頁面自述）", "litellm-report.html"]],
        asm: [["Concurrent requests = people × " + VIS_AT_ONCE + "% at once.", "同時請求 = 人數 × 同時 " + VIS_AT_ONCE + "%。"],
          ["Memory budget: our formula (weights + KV cache + runtime, 15% headroom once), shown in View Calculation.", "記憶體預算：本頁公式（權重＋KV＋執行開銷，15% 餘裕只算一次），見 View Calculation。"],
          ["" + V3_PER + " users per GPU, random arrival (preliminary): Gemma 4 26B, vLLM, 8K, 3 s bar (R&D 12/15). Worst case all at once: " + V3_PER_ONCE + ".", "每卡 " + V3_PER + " 人（陸續到達，初步）：Gemma 4 26B、vLLM、8K、3 秒門檻（研發部 12/15 實測）。最壞情況同時送出：" + V3_PER_ONCE + " 人。"],
          ["Routing was measured on 2 PRO6000 GPUs and on AISO1 + PRO6000, not on this cluster.", "分流實測範圍：PRO6000 兩張卡與 AISO1＋PRO6000，非本機群。"]] },
      s3: { other: [["Images: the source of each picture is in the card's ● details", "圖片：來源在各卡 ● 詳細裡", ""]],
        asm: [["Gemma 4 26B measured at the 3 s bar; Qwen3.6 / Qwen3.8, 64K, Q8 and other machines untested. Price to be set.", "Gemma 4 26B 已在 3 秒門檻實測；Qwen3.6／Qwen3.8、64K、Q8 與其他機型待測。價格待定。"]] } };
    /* David 2026-12-22 「移動要 但vis改精簡」: the case keeps a short step 1 (people + input mix); the full table lives in General 1 Use */
    var pn = phase.people >= 4000 ? 2 : 1, bi = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; };
    /* David 12/29 「這邊的ui你覺得有什麼問題」: one format per cell - big value in K, one short line, details in the ○ hover */
    /* David 12/29「這邊看不懂 你這樣呈現要放每個框框 然後寫實際測試 然後不能點擊」: every cell says plainly what the test really sends */
    /* David 12/29「你這樣更新看不出來哪個是哪個」「下面的英文數字A0 A1也沒意義」: codes are gone; the same number ①–⑨ marks a cell above and its test below */
    var actl = function (a, n) { var one = n && n.trim().length === 1 ? "①②③④⑤⑥⑦⑧⑨".indexOf(n.trim()) + 1 : 0; return a ? '<span class="cz-vact' + (one ? " cz-vc" + one : "") + '">' + (n ? n.split(/\s+/).map(function (c) { var k = "①②③④⑤⑥⑦⑧⑨".indexOf(c) + 1; return k ? '<a class="cz-vnum cz-vjump cz-vc' + k + '" href="#plan-case-' + k + '" data-case="' + k + '">' + c + "</a>" : '<b class="cz-vnum">' + c + "</b>"; }).join(" ") : "") + bi("Actual test: " + a[0], "實際測試：" + a[1]) + "</span>" : ""; };
    var cell = function (c, a, n) { return '<td class="cz-vtk"><b>' + c[0] + "</b>" + (c[6] ? '<span class="cz-vtag">' + bi("Test", "建議測試") + "</span>" : "") + (c[4] ? vdot("e", c[4][0], c[4][1]) : "") + (c[3].length ? vcite(c[3]) : "") + '<span class="cz-vtk-s">' + c[1] + '<small class="zhs">' + c[2] + "</small></span>" + actl(a, n) + "</td>"; };
    var teamRows = vrows.map(function (r, k) {
      var N = r.key === "Eng long" ? ["①", "①", "①", "② ③"] : ["④", "④", "④", "⑤ ⑥"];
      return (k === 0 ? '<tr><th rowspan="' + vrows.length + '">Engineers<small class="zhs">工程師</small></th>' : "<tr>") +
        '<td class="cz-vsc">' + r.en + '<small class="zhs">' + r.zh + "</small></td>" +
        '<td><input class="cz-vmix cz-vteam" type="number" min="0" max="100" step="1" data-k="' + r.key + '" data-ph="' + pn + '" value="' + f1(r.share, 0) + '" aria-label="' + r.en + ' share"> %</td>' +
        "<td>" + r.use[0] + '<small class="zhs">' + r.use[1] + "</small></td>" +
        cell(r.one, r.act && r.act.one, N[0]) + cell(r.out, r.act && r.act.out, N[1]) +
        '<td class="cz-vtk"><b>' + (4.096 + parseFloat(r.out[0])).toFixed(1) + 'K</b><span class="cz-vtk-s">' + bi("4,096 + 512; stress test 5,120", "4,096＋512；壓測 5,120") + "</span>" + actl(r.act && r.act.kv, N[2]) + "</td>" +
        cell(r.end, r.act && r.act.end, N[3]) + "</tr>";
    }).join("");
    var s1c = '<section class="cz-vis-step cz-v1c" id="plan-s1c">' + vhead(vh(1, "Use Case", "使用情境"), "", true) +
      '<p class="cz-vsum cz-v1line"><span class="cz-nw">People<small class="zhs">人數</small> <b>' + phase.people.toLocaleString("en-US") + '</b>' + vdot("k", "Customer input", "客戶提供") + '</span></p>' +
      '<p class="cz-fine cz-v1fine">Share source: provided internally by the customer' + (pn === 2 ? " (Phase 2 reversed, 12/24)" : "") + '; edit one, the other makes 100%.<small class="zhs">比例來源：客戶內部提供' + (pn === 2 ? "（Phase 2 反過來，12/24）" : "") + '，可調整，另一項自動補到 100%。</small></p>' +
      '<div class="cz-vmixbar"><button type="button" class="cz-casebtn cz-vreset" id="czVteamReset">Reset shares<small class="zhs">還原預設比例</small></button>' +
      '<p>Back to the default shares' + vdot("e", "To confirm with the customer", "待客戶確認") + '<small class="zhs">回到頁面預設的比例</small></p></div>' +
      '<div class="wq-cap cz-vcap"><table class="cz-tb"><thead><tr><th>Department<small class="zhs">部門</small></th><th>Use case<small class="zhs">使用情境</small></th><th>Share<small class="zhs">比例</small></th><th>Tasks<small class="zhs">內容</small>' +
        '</th><th>Single LLM call input<small class="zhs">單次 LLM 輸入</small></th><th>Single LLM call output<small class="zhs">單次 LLM 輸出</small></th><th>KV context (input + output)<small class="zhs">KV 計算 context（輸入＋輸出）</small></th><th>Whole task (agent / RAG flow)<small class="zhs">整個流程（Agent／RAG）</small></th></tr></thead><tbody>' + teamRows + "</tbody></table></div>" +
      /* David 12/29「目前的測試匹配到使用情境的部分加上去」: each use-case cell names its test case; the full list folds below (R&D plan, all to be tested) */
      '<details class="cz-vkvd cz-vcases" id="plan-cases"><summary>' + bi("Results of ①–⑨ in the table above · all done on PRO6000-HPE-2 12/29–12/30 (click to open)", "上表 ①～⑨ 的測試結果：PRO6000-HPE-2 12/29～12/30 全部完成（點擊展開）") + "</summary>" +
        /* David 12/29「這邊展開就全開了」: opening the list shows one closed line per case; each case opens on its own */
        '<div class="cz-vcase-list">' +
        [["Long documents","長文本","Single call 4K","單次 4K","A0","Full input about 4K; output ends naturally (cap 512).","完整輸入約 4K，輸出自然結束（上限 512）。"],
        ["Long documents","長文本","Whole task (main)","整個流程（主要）","A1","8 follow-ups on one document, new retrieval every round, only Q&A kept, about 8K.","同一份文件追問 8 輪，每輪重新檢索，只留問答，約 8K。"],
        ["Long documents","長文本","Whole task 16K","整個流程 16K","A2-16K","Keep earlier rounds' passages until close to 16K; a stress-test step.","保留前幾輪相關檢索段落，長到接近 16K；壓力測試級距。"],
        ["General chat","一般對話","Single call 4K","單次 4K","B0","Tool definitions + the task, about 4K.","工具定義＋交辦，約 4K。"],
        ["General chat","一般對話","Whole task (main)","整個流程（主要）","B1","Replay of real tool tasks; context grows naturally.","真實工具任務重播，context 自然長。"],
        ["General chat","一般對話","Whole task 32K / 64K","整個流程 32K／64K","B2-32K · B3-64K","Accumulate to 32K / 64K; stress-test steps.","累積到 32K／64K；壓力測試級距。"],
        ["70 / 30 mix","70／30 混合","Peak 100 users","巔峰 100 人","C-100","Whole 8-GPU machine, 8 → 16 → 24 → 48 → 72 → 100 requests at once.","整台 8 卡，同時 8→16→24→48→72→100 個請求。"],
        ["Everyday use","日常使用","—","—","R-staggered","Start times spread out within 120 s, 30–120 s pauses between follow-ups.","每人在 120 秒內錯開開始，追問之間停 30～120 秒。"],
        ["Worst case","最壞情況","—","—","W-aligned","Everyone at the longest last round at the same time.","所有人同時在最長的最後一輪。"]].map(function (r, i) {
          /* David 12/29「這邊才能點擊 但應該是benchmark result那邊有結果才可以導過去」: a code links only once its result is on Benchmark Result
             (r[7] = [url, result en, result zh]); until then it is plain text and the status says to be tested */
          /* David 12/29「記得kv cache reuse 要避開(除非延續的harness)」: only a session's own follow-up may reuse its own earlier turns */
          var RU = [["None (0 every request)", "不重用（每筆 0）"], ["Own earlier turns only; no-reuse run as well", "只重用自己前面的對話；另測不重用"], ["None (0 every request)", "不重用（每筆 0）"], ["None (0 every request)", "不重用（每筆 0）"], ["Own earlier steps only; no-reuse run as well", "只重用自己前面的步驟；另測不重用"], ["None (0 every request)", "不重用（每筆 0）"], ["Follow-ups: own turns only; single calls: none", "追問只重用自己的；單次不重用"], ["Own earlier turns only", "只重用自己前面的對話"], ["None (0 every request)", "不重用（每筆 0）"]][i];
          /* 12/30: all 9 run on PRO6000-HPE-2; results checked by R&D (hpe2-retest-report.html, appendix A): TTFT p95 worst round · slowest decode tok/s */
          var R = "hpe2-retest-report.html", BR = "benchmark-result.html#membudget-hpe2-";
          var DN = [[BR + "s16", "TTFT p95 11.3 s · slowest 10.2 tok/s", "首字 p95 11.3 秒・最慢 10.2 tok/s"], [BR + "s16", "TTFT p95 3.7 s · slowest 13.6 tok/s", "首字 p95 3.7 秒・最慢 13.6 tok/s"], [BR + "s16", "TTFT p95 12.1 s · slowest 7.4 tok/s", "首字 p95 12.1 秒・最慢 7.4 tok/s"],
            [BR + "s16", "TTFT p95 10.1 s · slowest 3.9 tok/s, short answers", "首字 p95 10.1 秒・最慢 3.9 tok/s（回答短）"], [BR + "s16", "TTFT p95 2.6 s · slowest 12.0 tok/s", "首字 p95 2.6 秒・最慢 12.0 tok/s"], [BR + "s16", "TTFT p95 52.7 / 73.1 s · slowest 4.4 / 6.9 tok/s", "首字 p95 52.7／73.1 秒・最慢 4.4／6.9 tok/s"],
            [R + "#multigpu", "up to 72 at once acceptable; 100 slowest 11.3 tok/s", "72 人以內可接受；100 人最慢 11.3 tok/s"], [BR + "c8", "TTFT p95 0.94 s · slowest 33.7 tok/s", "首字 p95 0.94 秒・最慢 33.7 tok/s"], [BR + "c9", "TTFT p95 24.3 s · slowest 5.9 tok/s", "首字 p95 24.3 秒・最慢 5.9 tok/s"]];
          var done = r[7] || DN[i], num = "①②③④⑤⑥⑦⑧⑨".charAt(i), code = done ? '<a class="cz-vnum cz-vcase-on cz-vc' + (i + 1) + '" href="' + done[0] + '">' + num + "</a>" : '<b class="cz-vnum cz-vc' + (i + 1) + '">' + num + "</b>";
          var st = '<span class="cz-vcase-st' + (done ? " ok" : "") + '">' + (done ? bi("Done · " + done[1], "完成・" + done[2]) : bi("To be tested", "待測")) + "</span>";
          return '<details class="cz-vcase-it cz-vci' + (i + 1) + '" id="plan-case-' + (i + 1) + '"><summary>' + code + '<span class="cz-vcase-nm">' + bi(r[0] + (r[2] === "—" ? "" : " · " + r[2]), r[1] + (r[3] === "—" ? "" : "・" + r[3])) + "</span>" + st + "</summary>" +
            (function () {
              /* David 12/30「呈現方式應該是清楚些 模擬測試情境 目的 結果」: scenario, purpose, method, GPUs, KV reuse, result (PRO6000-HPE-2, R&D appendix A) */
              var CD = [["One engineer asks one question about a long SOP or search result, about 4K tokens.", "工程師針對一份長 SOP 或搜尋結果問一個問題，約 4K token。", "How fast one long question is answered when 1–5 users per model share one GPU.", "一張卡每模型 1～5 人時，單次長文本問題的回應速度。", "1 GPU; 1–5 users per model, up to 15 per GPU", "1 張卡；每模型 1～5 人，每卡最多 15 人", [6.2, 11.34], [33.8, 10.2], 10.2, "91%", 61.7, "s16"], ["Follow-up questions on the same document, 8 rounds.", "針對同一份文件連續追問 8 輪。", "Whether reusing a user's own earlier turns keeps follow-ups fast; also run without reuse.", "重用自己前面的對話能否讓追問保持快速；另測不重用。", "1 GPU; 1–5 users per model", "1 張卡；每模型 1～5 人", [1.0, 3.72], [29.0, 13.6], 10.0, "86%", 68.1, "s16"], ["The whole long-text flow, growing to about 16K.", "長文本整個流程，長到約 16K。", "Stress step: the longest long-text context on one GPU.", "壓力級距：單卡最長的長文本 context。", "1 GPU; 3 users per model", "1 張卡；每模型 3 人", [5.06, 12.08], [23.1, 7.4], 7.1, "65%", 69.0, "s16"], ["One tool-calling request: tool definitions plus the task, about 4K.", "一次工具呼叫：工具定義＋交辦，約 4K。", "Speed of a single tool call under 1–5 users per model.", "每模型 1～5 人時單次工具呼叫的速度。", "1 GPU; 1–5 users per model", "1 張卡；每模型 1～5 人", [6.51, 10.05], null, 3.9, "44%", 61.7, "s16"], ["A real tool task replayed step by step; answers are short (about 44 tokens).", "真實工具任務一步步重播；回答短，平均約 44 token。", "Whether multi-step tool work stays responsive with its own cache; also run without reuse.", "多步工具任務用自己的快取能否保持順暢；另測不重用。", "1 GPU; 1–5 users per model", "1 張卡；每模型 1～5 人", [0.77, 2.58], [18.1, 12.0], 7.7, "56%", 86.0, "s16"], ["Chat with a 32K or 64K real document.", "一般對話帶 32K 或 64K 真實文件。", "Stress step: how long first token takes with very long inputs.", "壓力級距：超長輸入時首字要等多久。", "1 GPU; 1–3 users (32K), 1–2 (64K)", "1 張卡；32K 1～3 人、64K 1～2 人", [49.62, 73.11], [33.6, 6.9], 2.5, "50%", 72.3, "s16"], ["Peak: 8 → 100 users send at the same time, 70 / 30 long text and tools.", "巔峰：8 → 100 人同時送出，長文本與工具 70／30。", "How many users one 8-GPU machine serves at once, and where it turns red.", "一台 8 卡同時能服務幾人、在哪一級開始轉紅。", "8 GPUs; 8 users use 3 GPUs, 16 use 6, 24+ use all 8", "8 張卡；8 人用 3 張、16 人用 6 張、24 人以上 8 張全用", [0.54, 1.87], [29.5, 11.3], 4.1, "88.5% (≥100)", 75.3, "c7"], ["Daily use: 100 users arrive within 120 s and pause 30–120 s between turns.", "日常使用：100 人在 120 秒內陸續進來，追問間停 30～120 秒。", "Whether 100 people in normal use stay green.", "100 人正常使用時是否全綠。", "8 GPUs; at most 13 requests in flight", "8 張卡；整台同時最多 13 個", [0.47, 0.94], [110.0, 33.7], 27.9, "100%", 75.2, "c8"], ["Worst case: 100 users send their longest last turn within 0.5 s, no cache.", "最壞情況：100 人 0.5 秒內一起送最長的最後一輪，不用快取。", "The upper bound of waiting when everyone hits at once.", "所有人同時送出時等待時間的上限。", "8 GPUs; 10–15 per GPU at that moment", "8 張卡；那一刻每卡 10～15 個", [17.56, 24.3], [29.5, 5.9], 1.5, "55–71%", 80.6, "c9"]];
              var c = CD[i], g = function (v) { return v >= 20 ? "g" : v >= 12 ? "o" : "r"; };
              var sl = c[7] ? c[7][1] : c[8];
              var K = function (k, en, zh, v, u) { return '<span class="cz-vk cz-vk-' + k + '"><b>' + v + "<small>" + u + "</small></b><i>" + bi(en, zh) + "</i></span>"; };
              return '<div class="cz-vbox"><p class="cz-vsc">' + bi(c[0], c[1]) + '</p><p class="cz-vmeta">' + bi(c[4] + " · KV: " + RU[0], c[5] + "　·　KV：" + RU[1]) + "</p>" +
                '<div class="cz-vks">' + K(c[6][1] <= 5 ? "g" : "o", "TTFT p95", "首字 p95", c[6][1].toFixed(1), " s") + K(g(sl), c[7] ? "Slowest, ≥100 tokens" : "Slowest", c[7] ? "最慢（≥100 token）" : "最慢", sl.toFixed(1), " tok/s") +
                K("n", "Memory per GPU", "每卡顯存", c[10].toFixed(1), " GB") + '<a class="cz-vmore" href="benchmark-result.html#membudget-hpe2-' + (i < 6 ? "case-" + (i + 1) : c[11]) + '">' + bi("Full result →", "完整結果 →") + "</a>" + (i < 6 ? '<span class="cz-vsrc">' + bi(i === 2 ? "Numbers: the 3-users-per-model cell (the most tested at 16K)." : i === 5 ? "Numbers: 64K, 2 users per model." : "Numbers: the 5-users-per-model cell (15 per GPU).", i === 2 ? "數字取自：每模型 3 人那格（16K 測到的最多人數）。" : i === 5 ? "數字取自：64K、每模型 2 人那格。" : "數字取自：每模型 5 人那格（每卡 15 人）。") + "</span>" : "") + "</div></div>";
            })() + "</details>"; }).join("") +
        "</div>" +
        '<details class="cz-vcase-it cz-vcase-notes"><summary><span class="cz-vcase-nm">' + bi("Machine, KV rule, pass bar", "機器、KV 規則、合格標準") + '</span></summary><ul class="cz-fine cz-vdef"><li>' + bi("Machine: PRO6000-HPE-2 (8 GPUs). ①–⑥ on one GPU first, then ⑦–⑨ on the whole machine. The same number marks the cell above.", "機器：PRO6000-HPE-2（8 張卡）。先單卡跑 ①～⑥，再整台跑 ⑦～⑨。編號和上表格子裡的編號相同。") + "</li><li>" +
        bi("KV reuse: never between different people, cells, rounds, GPUs or models; every document is used once. Only a person's own follow-up may reuse their own earlier turns (set 12/29).", "KV 重用：不同人、不同格、不同輪、不同卡、不同模型之間一律不重用，每份文件只用一次；只有同一個人的追問可以重用自己前面的對話（12/29 訂定）。") + "</li><li>" +
        bi("Pass: first token p95 ≤ 5 s, every request ≥ 20 tok/s, 0 failures.", "合格標準：首字 p95 ≤ 5 秒、每個請求 ≥ 20 tok/s、0 失敗。") + "</li></ul></details></details>" +
      /* David 12/29「移除」: the memory-estimate box under the use-case table is removed (the numbers live in 2.1 / 2.2) */
      "</section>";   /* David 12/29: the industry-mix link moved to the top of the page (under the title) */
    /* David 2026-12-22: step 1 Use Case moved from the 500-person case to General 1 Use (#czUseMix) */
    var um = $("#czUseMix"); if (um) um.innerHTML = '<div class="cz-vb cz-vis-phase-content">' + visRefs(s1, "1", VX.s1) + "</div>";
    /* David 2026-12-24 「使用情境 應該在前」「重複的地方太多」: step 1 sits above the case card, once */
    /* David 2026-12-24 「使用情境 計算方式 機台配置」: order is 1 use case, 2 calculation, then the case sizing card and 3 machines; summary last */
    var uf = $("#czUseFirst"), v5 = $("#vis500");
    if (uf && v5) uf.parentNode.insertBefore(v5, uf.nextSibling);   /* keep the static case card safe before redrawing */
    if (uf) uf.innerHTML = ('<div class="cz-vb cz-vis-phase-content">' + visRefs(s1c, "1c") + visRefs(s2, "2", VX.s2) + '</div>').replace(/\b1 servers\b/g, "1 server");
    /* David 2026-12-24 「計算融合」: the case sizing card (memory budget, GPUs, servers) is part of step 2 Calculation */
    visFillNeed(res, memBlocks, np);
    $$("#czUseFirst details.cz-vrefs").forEach(function (d) { var sm = d.querySelector("summary"); if (sm && /[（(]0[）)]/.test(sm.textContent)) d.remove(); });   /* no empty References (0) */
    var s2el = document.getElementById("plan-s2"); if (uf && v5 && s2el) { var kp = s2el.querySelector(":scope > .cz-vkpi"); if (kp) kp.after(v5); else s2el.appendChild(v5); }
    el.innerHTML = ('<div class="cz-vb cz-vis-phase-content">' + (uf ? "" : s1c + visRefs(s2, "2", VX.s2)) + visRefs(s3, "3", VX.s3) + "</div>")   /* David 12/31 「這應該是最上面summary的吧」「移調」: the bottom Σ Summary block is removed */.replace(/\b1 servers\b/g, "1 server");
  }
  /* David 2026-12-28 「從 1.Memory budget 2.三Model(gemma4...) 目前參數配置及速度 3.建議配置 巔峰使用狀況 機台」,
     「這邊補上三種input token 以及相對速度數據」「證明可行」, 「一台八卡 每卡可讓15人使用」: R&D's measured run, Phase 1 only */
  /* R&D 12/30 (David: Customize 2.1 / 2.2 show how the formula held up): measured check on PRO6000-HPE-2, numbers checked by R&D;
     first layer = the points, the per-item table is folded */
  function czVerify(n) {
    /* David 12/30 「都一句話」「描述」: every point is one sentence; the reasons and conditions are folded */
    var bi = function (en, zh) { return "<span>" + en + '<small class="zhs">' + zh + "</small></span>"; }, R = "#ef8f78", G = "#6fdc9a", A = "#e8c46a";
    var li = function (c, en, zh) { return '<li style="margin:2px 0"' + (c ? ' class="x" ' : "") + ">" + (c ? '<b style="color:' + c + '">' + bi(en, zh) + "</b>" : bi(en, zh)) + "</li>"; };
    var more = function (rows) { return '<details style="margin-top:6px"><summary style="font-size:16px;cursor:pointer;color:#c9bfa9">' + bi("Notes (click)", "說明（點開）") + '</summary><ul style="margin:4px 0 0 22px;font-size:16px;line-height:1.55">' + rows.map(function (r) { return "<li>" + bi(r[0], r[1]) + "</li>"; }).join("") + "</ul></details>"; };
    var cond = ["Condition: one model at a time, 8 GPUs, 13 users per GPU, llama.cpp b12887, KV f16; typical measured = nvidia-smi peak with 100 users; the 2.1 coefficients come from load-only runs (NP 13, typical and extreme); GB = 10⁹.", "條件：一次一個模型、8 卡、每卡 13 人、llama.cpp b12887、KV f16；一般實測＝100 人時 nvidia-smi 每卡高峰；每人 KV 分開 係數來自只載入實測（13 Slot，一般與極端）；GB＝10⁹。"];
    var box = function (inner) { return '<div style="border:1px solid rgba(232,217,138,.55);padding:10px 14px;margin:8px 0 14px">' + '<b style="display:block;font-size:19px;color:#e8d98a;margin-bottom:6px">' + bi("Measured check (12/30 PRO6000-HPE-2)", "實測驗證（12/30 PRO6000-HPE-2）") + "</b>" + inner + "</div>"; };
    var so = '<p style="font-size:19px;margin:0 0 6px"><b style="color:' + G + '">' + bi("So: memory is not the limit; speed is.", "所以：記憶體不是瓶頸，速度才是。") + "</b></p>";
    /* David 12/30 「base on 這個情況下更新公式」「這樣公式才合理」 (relayed by R&D): 2.1 switches to the 2.1 formula from the HPE-2 load-only measurements */
    var SS = [["Gemma 4 26B", "17.0", "20.6 KB", "0.38", "23.2", "39.6"], ["Qwen3.6 35B", "22.1", "20.6 KB", "0.08", "24.5", "40.9"], ["Qwen3.8 27B", "16.6", "65.6 KB", "0.14", "22.3", "74.7"], ["Inkling 2 Mini", "16.6", "33.0 KB", "0.29", "22.3", "48.7"]];
    var sst = '<div class="cz-tw"><table class="cz-tb"><thead><tr>' + [bi("Model", "模型"), bi("Weights (GB)", "權重（GB）"), bi("KV per token", "每 token KV"), bi("Runtime per user (GB)", "每人開銷（GB）"), bi("Typical, 13 users (GB)", "一般 13 人（GB）"), bi("Extreme, 13 users (GB)", "極端 13 人（GB）")].map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + SS.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    var two = function (a, b) { return '<p style="font-size:19px;margin:0 0 4px;color:#e8d98a"><b>' + bi("After measuring:", "實測後：") + "</b></p>" + '<ol style="margin:0 0 6px 22px;font-size:18px">' + a + b + "</ol>"; };
    /* David 12/30 「這邊在幹嗎」: 2.1 shows the formula and its parameters first; the measured check is one small line under them */
    var box1 = function (inner) { return '<div style="border:1px solid rgba(232,217,138,.55);padding:10px 14px;margin:8px 0 14px">' + '<b style="display:block;font-size:19px;color:#e8d98a;margin-bottom:6px">' + bi("Memory formula", "記憶體公式") + "</b>" + inner + "</div>"; };
    var chk = '<p style="font-size:16px;color:#c9bfa9;margin:8px 0 0">' + bi("Measured check (12/30 PRO6000-HPE-2): within 5% of the load measurements (1 Slot × NP 13; 3 Slots × NP 1–4); the old formula (5 GB runtime × 1.15) was 24–25% too high.", "實測驗證（12/30 PRO6000-HPE-2）：和載入實測差 ≤5%（1 Slot × NP 13；3 Slots × NP 1～4）；舊公式（開銷 5 GB、再乘 1.15）高估 24～25%。") + "</p>";
    /* David 12/30 「這裡就是秀完整的公式 整合我們的實測」「微調公式」「不用一堆文字敘述」: formula + one table with the measurements */
    if (n === 1) {
      /* David 12/31 「不是舊推導 是公式」「新的是數據」「這兩個要吻合」「數據支撐公式」「不是兩個東西」「不然前面公式意義何在」;
         R&D 12/31 (5 points): ①②③ use the 12/30 coefficients and start from slots × NP; worked cases = the measured 1 GPU × 3 slots × NP 1/3/4/5, typical and extreme;
         formula against load values (llama.cpp sizes KV at start); 1 slot × NP 13 only fitted the coefficients; the 12/28 three-models-on-one-GPU derivation is removed.
         Full coefficients (R&D formula_split_slot_20261230.json): weights GB, runtime per user = overhead / 13, KV per token KB (1 KB = 1,000 B); shown rounded.
         Load per GPU GB, 12/30 PRO6000-HPE-2: typical MiB Gemma 52213/54553/55723/56893, Qwen3.6 64441/65359/65815/66277, Qwen3.8 47965/50593/51907/53221, Inkling 49759/52087/53251/54421;
         extreme = extreme_1gpu_3slots_np1345_20261230.md (Qwen3.8 NP 4/5 over the card, not run). Speed = per-user median tok/s of the same runs (the 2.2 tables). */
      /* R&D 1/1: 6 users per GPU (3 slots × NP 2), 12/31 measured, final report section 3.4 — data column only, not used for ★, conclusions or ⑤ until David sets the threshold.
         [GB, median, slowest, first-token p95 s, % of answers ≥ 10] typical / extreme */
      window.CZ_SIX = window.CZ_SIX || { "Gemma 4 26B": [[56.4, 55.2, 24.8, 1.9, 100], [64.1, 34.3, 12.0, 16.8, 100]], "Qwen3.6 35B": [[68.4, 51.4, 25.8, 1.9, 100], [76.2, 37.4, 15.3, 15.6, 100]],
        "Qwen3.8 27B": [[51.8, 18.7, 10.3, 5.1, 100], [76.1, 13.8, 5.6, 45.4, 80.6]], "Inkling 2 Mini": [[53.9, 26.6, 16.6, 4.9, 100], [66.5, 18.2, 6.7, 50.9, 78.5]] };
      window.czSix = function (B, name, s, fgb) { var x = window.CZ_SIX[name][s], gc = function (v) { return v >= 20 ? "#6fdc9a" : v >= 10 ? "#e8c46a" : "#ef8f78"; }, d = fgb ? (x[0] - fgb) / fgb * 100 : null;
        return '<td style="background:rgba(201,191,169,.06)"><span style="display:block;font-size:16px;color:#c9bfa9">' + B("12/31 measured, not yet in the recommendation or machine count (threshold pending)", "12/31 實測，尚未納入建議與台數（等門檻決定）") + "</span>" +
          '<b style="color:' + gc(x[1]) + '">' + x[1].toFixed(1) + "</b>" + B(" / slowest ", "／最慢 ") + '<b style="color:' + gc(x[2]) + '">' + x[2].toFixed(1) + "</b> tok/s" +
          '<span style="display:block;font-size:16px;color:' + (x[4] >= 98 ? "#c9bfa9" : "#e8c46a") + '">' + B("≥10: " + x[4] + "% of answers", "≥10 的回答 " + x[4] + "%") + "</span>" +
          '<span style="display:block;font-size:16px;color:' + (x[3] > 5 ? "#e8c46a" : "#c9bfa9") + '">' + B("first token p95 " + x[3].toFixed(1) + " s", "首字 p95 " + x[3].toFixed(1) + " 秒") + "</span>" +
          '<span style="display:block;font-size:16px;color:#c9bfa9">' + (fgb ? B("formula " + fgb.toFixed(1) + " → measured ", "公式 " + fgb.toFixed(1) + " → 實測 ") : B("measured ", "實測 ")) + x[0].toFixed(1) + " GB" + (d != null ? " (" + (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(1) + "%)" : "") + "</span></td>"; };
      window.czSixNote = function (B) { return '<p style="font-size:16px;color:#c9bfa9;margin:4px 0 0"><b>' + B("Notes", "備註") + "</b>" + B(": 6 users per GPU: typical has only 33–60 valid answers; only per-user speed was computed, whole-GPU total and range were not.", "：每卡 6 人：一般情境有效回答只有 33～60 筆；只算了每人速度，整卡合計與範圍未算。") + "</p>"; };
      var M4 = [["Gemma 4 26B", 17.035, 4.91 / 13, 20.6, [54.7, 57.2, 58.4, 59.7], [58.7, 68.7, 73.7, 78.7], [80.5, 27.1, 23.7, 20.3], [56.9, 21.1, 13.9, 12.0], [71.1, 20.6, 13.7, 13.0], [41.0, 8.0, 4.1, 4.1]],
        ["Qwen3.6 35B", 22.135, 1.1 / 13, 20.6, [67.6, 68.5, 69.0, 69.5], [71.5, 80.0, 84.3, 88.6], [75.6, 31.1, 25.0, 22.2], [62.0, 18.5, 14.6, 12.8], [72.9, 21.7, 17.4, 14.6], [47.4, 7.4, 5.4, 4.9]],
        ["Qwen3.8 27B", 16.564, 1.79 / 13, 65.6, [50.3, 53.1, 54.4, 55.8], [62.6, 89.5, null, null], [22.1, 11.6, 10.4, 9.3], [19.9, 8.1, null, null], [21.8, 8.2, 7.0, 6.5], [18.1, 3.4, null, null]],
        ["Inkling 2 Mini", 16.6, 3.71 / 13, 33.0, [52.2, 54.6, 55.8, 57.1], [58.8, 73.3, 80.6, 87.8], [33.5, 19.4, 13.5, 11.5], [30.4, 8.5, 5.7, 5.1], [32.5, 12.3, 8.3, 7.6], [26.1, 3.2, 1.3, 1.7]]];
      var CARD = 96, LIM = 86.4, NPS = [1, 3, 4, 5], LEN = [4608, 66048];
      /* first token (s) per NP 1/3/4/5, typical / extreme, 1 GPU × 3 Slots 12/30 (same as 2.2) */
      var TTF21 = { "Qwen3.6 35B": [[1.0, 3.1, 3.9, 5.1], [11.0, 19.8, 23.2, 22.8]], "Gemma 4 26B": [[1.2, 3.0, 4.1, 5.1], [11.7, 21.2, 26.6, 26.0]], "Inkling 2 Mini": [[2.4, 6.9, 9.5, 11.6], [45.5, 57.9, 67.9, 78.2]], "Qwen3.8 27B": [[2.6, 8.0, 10.2, 13.0], [38.4, 51.6, null, null]] };
      var pu = function (r, s) { return r[2] + r[3] * LEN[s] / 1e6; }, gpu = function (r, s, P) { return 3 * (r[1] + P * pu(r, s)); };
      var pc = function (gb) { return gb / CARD * 100; }, f1 = function (x) { return x.toFixed(1); };
      var REAL = 102.6; /* David 12/31: card 96 GB, warn above 86.4 (less than 10% free); R&D 12/31: cells above 86.4 but under the real 102.6 GB ran fine, so amber warning, not red */
      var hot = function (gb, t) { return gb > REAL ? '<span style="color:' + R + '">' + t + "</span>" : gb > LIM ? '<span style="color:' + A + '">' + t + "</span>" : t; };
      /* David 12/31 「原來的三個公式得到結果的公式呢」: each output shows the numbers put into that step's formula, then the result.
         Coefficients to 2–3 decimals (R&D 12/31 agreed), ② is the exact sum, only ③ is rounded, so each line checks by hand and ③ equals the
         full-coefficient value in the tables below. Integers in thousandths. */
      var K = function (x, d) { return Math.round(x * Math.pow(10, d)); }, t3 = function (x) { return (x / 1000).toFixed(3); };
      var ch = function (r, s, P) { P = P || 5; var rt = K(r[2], 3), W = K(r[1], 2) * 10, u = K(r[2] + r[3] * LEN[s] / 1e6, 3) /* R&D 1/2: round the sum once, same as the table */, slot = W + P * u; return { rt: rt, W: W, u: u, slot: slot, g: Math.round(3 * slot / 100) / 10 }; };
      var cbar = function (w, m) { return '<span style="display:flex;height:12px;margin:4px 0;background:rgba(201,191,169,.12);border:1px solid rgba(201,191,169,.4)"><i style="width:' + Math.min(100, pc(w)).toFixed(1) + '%;background:#d9cb8f"></i><i style="width:' + Math.min(100 - pc(w), pc(m - w)).toFixed(1) + '%;background:#9fd8ff"></i></span>'; };
      var key = function (c, en, zh) { return '<span style="display:inline-flex;align-items:center;gap:6px"><i style="display:inline-block;width:14px;height:14px;background:' + c + '"></i>' + bi(en, zh) + "</span>"; };
      /* one table per scenario: formula → load-measured per GPU, the gap, share of a 96 GB card; last column what 3 → 15 users costs in memory and speed */
      /* David 12/31 「空間塞得下是一個，還有實際跑起來的速度」「兩個都要」「你這個圖會誤導」: every cell shows fits (memory, no green) and speed
         (per-user median / full-load slowest, HPE2 12/30, full_load_tps_1gpu_3slots_20261231); the row header gives the users per GPU where the slowest user is still ≥ 10 */
      var sg = function (v) { return v >= 20 ? G : v >= 10 ? A : R; }, sl = function (v) { return v >= 20 ? bi("excellent", "速度優異") : v >= 10 ? bi("acceptable", "尚可") : bi("not recommended", "不建議"); };
      var spd = function (md, lo) { return '<span class="cz-inl" style="display:block;margin-top:4px;font-weight:700;color:' + sg(md) + '">' + bi("Speed ", "速度 ") + md.toFixed(1) + bi(" / slowest ", "／最慢 ") + '<span style="color:' + sg(lo) + '">' + lo.toFixed(1) + "</span>" + bi(" tok/s: ", " tok/s：") + sl(md) + (lo < 10 ? '<span style="color:' + R + '">' + bi(", slowest under 10", "，最慢 <10") + "</span>" : "") + "</span>"; };
      /* David 12/31 「兩個都列出來 用點條列式 先講可行度 ex : 容量: 可容納 實測速度: 優異, 尚可, 慢」: two bullets first, GB below */
      var two = function (fit, md, lo) {
        var gl = md == null ? bi("not tested", "未測") : (md >= 20 ? bi("excellent ", "優異 ") : md >= 10 ? bi("acceptable ", "尚可 ") : bi("slow ", "慢 ")) + md.toFixed(1) + (lo != null && lo < 10 ? bi(" (slowest " + lo.toFixed(1) + ")", "（最慢 " + lo.toFixed(1) + "）") : "");
        return '<ul class="cz-inl" style="margin:0 0 4px 18px;padding:0;font-size:17px;font-weight:700">' +
          '<li style="color:' + (fit ? "#f3ead8" : R) + '">' + bi("Capacity: ", "容量：") + (fit ? bi("fits", "可容納") : bi("over the capacity limit", "超過容量限制")) + "</li>" +
          '<li style="color:' + (md == null ? "#c9bfa9" : sg(md)) + '">' + bi("Measured speed: ", "實測速度：") + gl + "</li></ul>"; };
      var cap = function (r, s) { var u = 0; NPS.forEach(function (P, k) { if (r[8 + s][k] != null && r[8 + s][k] >= 10) u = 3 * P; }); return u; };
      var tbl = function (s) {
        var D = [], top = [0, ""], over = [], drop = [];
        var body = M4.map(function (r) { var w = 3 * r[1], ms = r[4 + s], sp = r[6 + s], last = 0;
          var tds = NPS.map(function (P, k) { var f = gpu(r, s, P), m = ms[k], h = '<span class="cz-occ-h">' + bi(3 * P + " users · NP " + P, 3 * P + " 人・NP " + P) + "</span>";
            if (m == null) return "<td>" + h + two(false, null, null) + bi("formula ", "公式 ") + '<b style="color:' + R + '">' + f1(f) + " GB</b><br>" + '<span style="color:' + R + '">' + bi("over a full card, not run", "超過整張卡，不跑") + "</span></td>";
            var fr = Math.round(f * 10) / 10, d = (m - fr) / fr * 100; D.push(d); /* gap from the shown values, so it can be checked by hand */ last = k; if (m > top[0]) top = [m, r[0]]; if (m > LIM) over.push([r[0], 3 * P, m]);
            return "<td>" + h + two(m <= CARD, sp[k], r[8 + s][k]) + '<span style="white-space:nowrap;font-size:16px;color:#c9bfa9">' + f1(f) + " → " + f1(m) + " GB</span> " +
              '<b style="color:' + (Math.abs(d) <= 5 ? "#c9bfa9" : R) + '">' + (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(1) + "%</b>" + cbar(w, m) +
              hot(m, bi("card " + pc(m).toFixed(0) + "%", "佔卡 " + pc(m).toFixed(0) + "%")) + (m > LIM ? '<span style="display:block;color:' + A + '">' + bi("over the 86.4 GB safe limit; ran fine (" + (m / REAL * 100).toFixed(0) + "% of the real 102.6 GB)", "超過 86.4 GB 保守上限；實測跑得動（佔實際 102.6 GB 的 " + (m / REAL * 100).toFixed(0) + "%）") + "</span>" : "") + "</td>"; });
          tds.splice(1, 0, window.czSix(bi, r[0], s, Math.round(gpu(r, s, 2) * 10) / 10)); tds = tds.join("");
          var dm = ms[last] - ms[0], ds = (1 - sp[last] / sp[0]) * 100; drop.push(ds);
          return "<tr><th>" + r[0] + '<span style="display:block;font-size:16px;font-weight:400;color:#c9bfa9">' + bi("weights × 3 = ", "權重 × 3＝") + f1(w) + " GB · " + pc(w).toFixed(0) + "%</span>" + '<span class="cz-inl" style="display:block;font-size:16px;margin-top:4px;color:' + (cap(r, s) ? A : R) + '">' + (cap(r, s) ? bi("Usable (slowest ≥ 10): " + cap(r, s) + " per GPU", "可用（最慢 ≥10）：每卡 " + cap(r, s) + " 人") : bi("Slowest under 10 even at 3", "3 人最慢就 <10")) + "</span></th>" + tds +
            "<td>" + '<span class="cz-occ-h">' + bi("3 → " + 3 * NPS[last] + " users", "3 → " + 3 * NPS[last] + " 人") + "</span>" + (last < 3 ? bi("(to " + 3 * NPS[last] + " users) ", "（到 " + 3 * NPS[last] + " 人）") : "") +
            '<p style="margin:0">' + bi("Memory +" + f1(dm) + " GB (card +" + pc(dm).toFixed(1) + "%)", "顯存 +" + f1(dm) + " GB（佔卡 +" + pc(dm).toFixed(1) + "%）") + "</p>" +
            '<p style="margin:4px 0 0;color:' + R + ';font-weight:700">' + bi("Speed −" + ds.toFixed(0) + "%", "速度 −" + ds.toFixed(0) + "%") + "</p></td></tr>"; }).join("");
        var th = '<div class="cz-tw"><table class="cz-tb cz-occ"><thead><tr>' + [bi("Model", "模型"), bi("3 users", "3 人") + "<br>NP 1", bi("6 users", "6 人") + "<br>NP 2", bi("9 users", "9 人") + "<br>NP 3", bi("12 users", "12 人") + "<br>NP 4", bi("15 users", "15 人") + "<br>NP 5", bi("3 → 15 users", "3 → 15 人")].map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>";
        return { D: D, top: top, over: over, lo: Math.min.apply(null, drop), hi: Math.max.apply(null, drop), html: th + body + "</tbody></table></div>" + window.czSixNote(bi) };
      };
      var T0 = tbl(0), T1 = tbl(1), DA = T0.D.concat(T1.D);
      var rng = function (D) { var a = Math.min.apply(null, D), b = Math.max.apply(null, D), sg = function (x) { return (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1) + "%"; }; return sg(a) + "～" + sg(b); };
      var head = function (en, zh, sumEn, sumZh, col) { return '<p style="font-size:18px;font-weight:700;margin:12px 0 2px">' + bi(en, zh) + "</p>" + '<p style="font-size:17px;margin:0 0 6px;color:' + col + ';font-weight:700">' + bi(sumEn, sumZh) + "</p>"; };
      var ov = T1.over.map(function (o) { return [o[0] + " " + o[1] + " users (" + f1(o[2]) + " GB)", o[0] + " " + o[1] + " 人（" + f1(o[2]) + " GB）"]; });
      var data = '<div style="border:1px solid rgba(232,217,138,.45);padding:8px 12px;margin-top:12px">' +
        '<p style="font-size:19px;font-weight:700;margin:0 0 4px;color:#e8d98a">' + bi("Measured data behind ③: 1 GPU × 3 Slots, load per GPU, 12/30", "支撐 ③ 的實測數據：1 GPU × 3 Slots，每卡載入值，12/30") + "</p>" +
        '<p style="font-size:18px;font-weight:700;margin:0 0 6px;color:#f3ead8">' + bi("The formula holds: all " + DA.length + " measured cells are within ±5% (typical " + rng(T0.D) + ", extreme " + rng(T1.D) + ").", "公式成立：實測 " + DA.length + " 格全部在 ±5% 內（一般 " + rng(T0.D) + "、極端 " + rng(T1.D) + "）。") + "</p>" +
        '<p style="font-size:16px;margin:0 0 6px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;color:#c9bfa9">' + bi("Each cell: formula → measured (GB), the gap = (measured − formula) ÷ formula, and the share of one 96 GB card; limit 90% = 86.4 GB. Fitting does not mean usable: the speed line gives the per-user median / slowest in tok/s (green ≥ 20, amber 10–20, red < 10).", "每格：公式 → 實測（GB）、差＝（實測 − 公式）÷ 公式、佔一張 96 GB 卡的 %；上限 90%＝86.4 GB。放得下不等於能用：速度那行是每人中位／最慢 tok/s（綠 ≥20、橘 10～20、紅 <10）。") +
        key("#d9cb8f", "model (3 copies of the weights)", "模型（3 份權重）") + key("#9fd8ff", "users (KV + runtime)", "使用者（KV＋執行開銷）") + "</p>" +
        head("Typical · 4,608 per user", "一般・每人 4,608", "Holds: the fullest card is " + pc(T0.top[0]).toFixed(0) + "% (" + T0.top[1] + ", " + f1(T0.top[0]) + " GB), all under the limit; 3 → 15 users makes each person " + T0.lo.toFixed(0) + "–" + T0.hi.toFixed(0) + "% slower.", "撐得住：最滿 " + pc(T0.top[0]).toFixed(0) + "%（" + T0.top[1] + "，" + f1(T0.top[0]) + " GB），全部在上限內；3 → 15 人每人慢 " + T0.lo.toFixed(0) + "～" + T0.hi.toFixed(0) + "%。", "#f3ead8") + T0.html +
        head("Extreme · 66,048 per user", "極端・每人 66,048", "Warning, over the 86.4 GB safe limit but ran fine: " + ov.map(function (o) { return o[0]; }).join(", ") + "; Qwen3.8 at 12 and 15 users is over the capacity limit. Each person " + T1.lo.toFixed(0) + "–" + T1.hi.toFixed(0) + "% slower.", "警告，超過 86.4 GB 保守上限但實測跑得動：" + ov.map(function (o) { return o[1]; }).join("、") + "；Qwen3.8 12、15 人超過容量限制。每人慢 " + T1.lo.toFixed(0) + "～" + T1.hi.toFixed(0) + "%。", A) + T1.html +
        '<p class="cz-fine">' + bi("The coefficients were fitted on 1 Slot × NP 13 load runs, so that set matches by construction and is not counted as a check. Load = memory right after start (llama.cpp sizes the KV then), which is what the formula gives; the running peak is about 0.4–0.5 GB higher. Speed = per-user median of the same runs (the 2.2 tables). Steps ①②③ show the coefficients to 2–3 decimals; the formula values in these tables use them in full (e.g. weights 17.035, runtime 4.91 ÷ 13 = 0.3777), so a hand check at other user counts can differ by 0.1.", "係數是從 1 Slot × NP 13 的載入實測算出來的，那一組本來就對得上，不算驗證。載入＝啟動後的顯存（llama.cpp 啟動時就把 KV 配好），公式算的就是它；跑起來的高峰約再多 0.4～0.5 GB。速度＝同一批實測的每人中位數（2.2 的表）。①②③ 的係數取到 2～3 位小數；這兩張表的公式值用完整係數算（例：權重 17.035、每人開銷 4.91 ÷ 13＝0.3777），其他人數自己驗算可能差 0.1。") + "</p></div>";
      /* David 12/31 「分兩類 一般跟極端；公式是什麼、實際數字（小字）套進去是什麼、得到的數字；一步一步推到總 memory 跟機器的關係，為何可行」:
         one box per scenario, steps ① → ④: formula (violet), the numbers put in (small, muted), the result (green; amber over 86.4 GB, red over the card),
         ending at one 8-GPU machine and a conclusion (memory, machine vs peak, measured speed at 15 users). Machine count logic as 2.2 (3 slots × NP 5 = 15 per GPU). */
      var PK = np() || 100, MC = 8, NPU = 15; /* ⑤ uses cap() above (slowest user ≥ 10 tok/s), the same rule as 2.3 */
      var gcol = function (g) { return g > CARD ? R : g > LIM ? A : G; };
      var grade = function (v) { return v >= 20 ? [G, "excellent", "速度優異"] : v >= 10 ? [A, "fair", "尚可"] : [R, "not advised", "不建議"]; };
      var ln = function (r, expr, res) { return '<p style="font-size:16px;margin:2px 0;display:flex;flex-wrap:wrap;gap:0 10px"><span style="color:#e8d98a;min-width:112px">' + r[0] + '</span><span><span class="cz-nw" style="color:#c9bfa9">' + expr + '</span> <span class="cz-nw">= ' + res + "</span></span></p>"; };
      var st = function (no, en, zh, fen, fzh, body) { return '<div style="margin:0 0 12px"><p style="font-size:18px;font-weight:700;margin:0 0 2px;color:#9fd8ff">' + no + " " + bi(en, zh) + '</p><p style="font-size:20px;font-weight:700;margin:0 0 6px;padding:6px 10px;border-left:4px solid #e8d98a;background:rgba(232,217,138,.12);color:#f3ead8">' + bi(fen, fzh) + "</p>" + body + "</div>"; };
      var cl = function (c, t) { return '<b style="color:' + c + '">' + t + "</b>"; };
      var grp = function (s, P) {
        var C = M4.map(function (r) { return ch(r, s, P); }), Ls = LEN[s].toLocaleString("en-US"), gs = C.map(function (c) { return c.g; });
        var each = function (f) { return M4.map(function (r, i) { return f(r, C[i]); }).join(""); };
        var ok = [], warn = [], no = [];
        M4.forEach(function (r, i) { var g = gs[i]; (g > CARD ? no : g > LIM ? warn : ok).push(r[0] + " " + g.toFixed(1)); });
        var li = function (en, zh) { return "<li>" + bi(en, zh) + "</li>"; }, mn = Math.min.apply(null, gs), mx = Math.max.apply(null, gs);
        var allOk = !warn.length && !no.length;
        var U = M4.map(function (r) { return cap(r, s); }), NM = U.map(function (u) { return u ? Math.ceil(PK / u / MC) : null; });
        var bym = []; NM.forEach(function (n, i) { var k = n == null ? "x" : n; var f = bym.filter(function (b) { return b[0] === k; })[0]; if (f) f[1].push(M4[i][0].split(" ")[0]); else bym.push([k, [M4[i][0].split(" ")[0]]]); });
        bym.sort(function (a, b) { return (a[0] === "x" ? 99 : a[0]) - (b[0] === "x" ? 99 : b[0]); });
        var mEn = bym.map(function (b) { return b[1].join(", ") + " " + (b[0] === "x" ? "no usable setup" : b[0] + (b[0] > 1 ? " machines" : " machine")); }).join("; "),
          mZh = bym.map(function (b) { return b[1].join("、") + " " + (b[0] === "x" ? "沒有可用設定" : b[0] + " 台"); }).join("；"), oneAll = bym.length === 1 && bym[0][0] === 1;
        var byu = []; U.forEach(function (u, i) { var f = byu.filter(function (b) { return b[0] === u; })[0]; if (f) f[1].push(M4[i][0].split(" ")[0]); else byu.push([u, [M4[i][0].split(" ")[0]]]); });
        byu.sort(function (a, b) { return b[0] - a[0]; });
        var head = cl(oneAll ? G : A, bi("Conclusion: " + (allOk ? "memory fits all four" : "memory: ") + (allOk ? "" : [ok.length ? ok.map(function (x) { return x.split(" ")[0]; }).join(", ") + " fit" : "", warn.length ? warn.map(function (x) { return x.split(" ")[0]; }).join(", ") + " over the safe limit" : "", no.length ? no.map(function (x) { return x.split(" ")[0]; }).join(", ") + " over the capacity limit" : ""].filter(Boolean).join(", ")),
          "結論：" + (allOk ? "顯存四個模型都放得下" : "顯存：") + (allOk ? "" : [ok.length ? ok.map(function (x) { return x.split(" ")[0]; }).join("、") + " 放得下" : "", warn.length ? warn.map(function (x) { return x.split(" ")[0]; }).join("、") + " 超過保守上限" : "", no.length ? no.map(function (x) { return x.split(" ")[0]; }).join("、") + " 超過容量限制" : ""].filter(Boolean).join("，"))));
        /* David 1/2 「你沒提到速度」: the conclusion also names the speed grade per model (same rule as the list below) */
        var spg = [[G, "suitable", "適合", []], [A, "acceptable", "尚可", []], [R, "not recommended", "不建議", []]];
        M4.forEach(function (r, i) { if (gs[i] > CARD) return; var v = P === 2 ? window.CZ_SIX[r[0]][s][1] : r[6 + s][NPS.indexOf(P)]; if (v == null) return; spg[v >= 20 ? 0 : v >= 10 ? 1 : 2][3].push(r[0].split(" ")[0]); });
        spg = spg.filter(function (x) { return x[3].length; });
        if (spg.length) head += cl("#f3ead8", bi("; speed: ", "；速度：")) + spg.map(function (x) { return cl(x[0], bi(x[3].join(", ") + " " + x[1], x[3].join("、") + " " + x[2])); }).join('<span class="lg-en">, </span><small class="zhs" data-lg="1" style="font-size:inherit">，</small>');
        var lis = allOk ? li("VRAM: " + mn.toFixed(1) + "–" + mx.toFixed(1) + " GB per GPU (" + pc(mn).toFixed(0) + "–" + pc(mx).toFixed(0) + "% of a card), all under the 86.4 GB limit", "VRAM（顯存空間）：每卡 " + mn.toFixed(1) + "～" + mx.toFixed(1) + " GB（佔卡 " + pc(mn).toFixed(0) + "～" + pc(mx).toFixed(0) + "%），都在 86.4 GB 上限內") :
          (ok.length ? li("VRAM under the limit: " + ok.join(", ") + " GB", "VRAM（顯存空間）在上限內：" + ok.join("、") + " GB") : "") +
          (warn.length ? li("Over the 86.4 GB safe limit: " + warn.join(", ") + " GB (ran fine on 12/30)", "超過 86.4 GB 保守上限：" + warn.join("、") + " GB（12/30 實測跑得動）") : "") +
          (no.length ? li("Over the capacity limit: " + no.join(", ") + " GB (" + 3 * P + " users per GPU)", "超過容量限制：" + no.join("、") + " GB（每卡 " + 3 * P + " 人）") : "");
        /* David 1/2 「選完配置下面要有一個model的list 綠色(適合), 黃色(尚可), 紅色(不建議) 與下面2.2邏輯相同」: per-user median at this setup (≥20 / 10–20 / <10), over 96 GB = does not fit */
        var mlist = M4.map(function (r, i) { var g = gs[i], v = P === 2 ? window.CZ_SIX[r[0]][s][1] : r[6 + s][NPS.indexOf(P)], c, t;
          if (g > CARD) { c = R; t = bi("over the capacity limit", "超過容量限制"); } else if (v == null) { c = "#c9bfa9"; t = bi("to be measured", "待實測"); } /* David 1/2: no 放不下 / 沒跑 */ else if (v >= 20) { c = G; t = bi("suitable", "適合"); } else if (v >= 10) { c = A; t = bi("acceptable", "尚可"); } else { c = R; t = bi("not recommended", "不建議"); }
          /* David 1/2 「速度 : Model(status: ex: 適合), TPS..., TTFT...」: slowest = r[8 + s], first token from the same 12/30 1-GPU run */
          var k = NPS.indexOf(P), sl = k >= 0 ? r[8 + s][k] : null, tf = k >= 0 && TTF21[r[0]] ? TTF21[r[0]][s][k] : null;
          return '<li style="color:' + c + '"><b>' + r[0] + "</b>" + bi(" (", "（") + t + bi(")", "）") + (v != null && g <= CARD ? bi(", TPS " + v.toFixed(1) + (sl != null ? " / slowest " + sl.toFixed(1) : "") + " tok/s" + (tf != null ? ", TTFT " + tf.toFixed(1) + " s" : ""), "，TPS " + v.toFixed(1) + (sl != null ? "／最慢 " + sl.toFixed(1) : "") + " tok/s" + (tf != null ? "，TTFT " + tf.toFixed(1) + " 秒" : "")) : "") + "</li>"; }).join("");
        lis += "<li>" + bi("Speed (" + 3 * P + " per GPU):", "速度（每卡 " + 3 * P + " 人）：") + '<ul style="margin:2px 0 0 18px">' + mlist + "</ul></li>";
        /* David 1/2 「這三部能不能合併成一行呈現 左中右 然後下面有相對應的數字 並且可以選model呈現」「就不會拉得那麼長那麼開」「output就是GB」:
           ① ② ③ side by side, each: formula → the numbers put in → the result in GB; one model at a time (model buttons above) */
        var col = function (no, en, zh, fen, fzh, expr, res, note) { return '<div style="border:1px solid rgba(159,216,255,.35);padding:8px 10px;min-width:0">' +
          '<p style="font-size:18px;font-weight:700;margin:0 0 4px;color:#9fd8ff">' + no + " " + bi(en, zh) + "</p>" +
          '<p style="font-size:17px;font-weight:700;margin:0 0 6px;padding:4px 8px;border-left:4px solid #e8d98a;background:rgba(232,217,138,.12);color:#f3ead8">' + bi(fen, fzh) + "</p>" +
          '<p style="font-size:16px;margin:0;color:#c9bfa9">' + expr + "</p>" + '<p style="font-size:22px;font-weight:700;margin:2px 0 0">' + res + "</p>" +
          (note ? '<p style="font-size:16px;margin:2px 0 0;color:#c9bfa9">' + note + "</p>" : "") + "</div>"; };
        var row = M4.map(function (r, i) { var c = C[i], k = NPS.indexOf(P), m = P === 2 ? window.CZ_SIX[r[0]][s][0] : r[4 + s][k];
          return '<div data-cz21mp="' + i + '"' + (i ? " hidden" : "") + '><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px;margin:0 0 10px">' +
            col("①", "KV per user", "每人 KV", "runtime + KV per token × length", "每人開銷 ＋ 每 token KV × 長度", t3(c.rt) + " + " + r[3].toFixed(1) + " KB × " + Ls, cl(G, t3(c.u) + " GB")) +
            col("②", "Per Slot", "每個 Slot", "weights + NP × ①", "權重 ＋ NP × ①", (c.W / 1000).toFixed(2) + " + " + P + " × " + t3(c.u), cl(G, t3(c.slot) + " GB")) +
            col("③", "Per GPU", "每卡", "Slots × ② ≤ 86.4 GB", "Slots × ② ≤ 86.4 GB", "3 × " + t3(c.slot), cl(gcol(c.g), c.g.toFixed(1) + " GB"),
              bi("card " + pc(c.g).toFixed(0) + "%" + (m != null ? " · measured " + f1(m) + " GB" : "") + (c.g > CARD ? " · over the capacity limit" : ""), "佔卡 " + pc(c.g).toFixed(0) + "%" + (m != null ? "・實測 " + f1(m) + " GB" : "") + (c.g > CARD ? "・超過容量限制" : ""))) +
            "</div></div>"; }).join("");
        return '<div>' +
          '<p style="font-size:20px;font-weight:700;margin:0 0 8px;color:#f3ead8">' + bi(s ? "Extreme · 66,048 tokens per user" : "Typical · 4,608 tokens per user", s ? "極端・每人 66,048 tokens" : "一般・每人 4,608 tokens") + "</p>" +
          row +
'<div style="border:2px solid ' + (allOk ? G : A) + ';padding:8px 12px"><p style="font-size:18px;margin:0 0 4px">' + head + '</p><ul style="margin:0 0 0 18px;font-size:16px">' + lis + "</ul></div></div>"; };
      /* David 12/31 「好比最大96GB 每個配置是多少 哪些可以因為低於..哪些緊繃 因為」「哪些不行 因為超過」「都需要一個數字」:
         the result first — every model × users per GPU at 3 slots, one number each (load-measured; formula where it does not fit), grouped against the 96 GB card */
      var verdict = (function () {
        /* David 12/31 「每個配置得到的x,y,z是什麼因此...適不適合」: per model and users per GPU, x (GB per user), y (GB per slot), z (GB per GPU) and the verdict against 96 GB */
        var x3 = function (r, s) { return ch(r, s).u / 1000; } /* David 1/1 「這圖應該對應」: same x as step ① above */, y3 = function (r, s, P) { return Math.round((Math.round(r[1] * 100) / 100 + P * x3(r, s)) * 1000) / 1000; }, z1 = function (r, s, P) { return Math.round(3 * y3(r, s, P) * 10) / 10; };
        var vd = function (z) { return z > CARD ? [R, ""] : /* David 1/2 「放不下移掉 沒跑改超過容量限制」 */ z > LIM ? [A, bi(" tight", " 緊繃")] : ["#6fdc9a", ""]; };
        var cnt = [0, 0, 0];
        var tb = function (s) { return '<div class="cz-tw" style="margin-top:8px"><table class="cz-tb"><thead><tr><th>' + bi("Model", "模型") + "</th><th>" + bi("x (①)", "x（①）") + "</th>" + [1, 2, 3, 4, 5].map(function (P) { return "<th>" + bi("z · " + 3 * P + " users", "z・" + 3 * P + " 人") + "</th>"; } /* same words as the NP buttons, so the header stays on one line */).join("") + "</tr></thead><tbody>" +
          M4.map(function (r, i) { return '<tr data-cz21mp="' + i + '"' + (i ? " hidden" : "") + "><th>" + r[0] + "</th><td><b>" + x3(r, s).toFixed(3) + "</b></td>" + [1, 2, 3, 4, 5].map(function (P, k0) { var k = P === 2 ? -1 : NPS.indexOf(P), z = z1(r, s, P), v = vd(z), m = k < 0 ? window.CZ_SIX[r[0]][s][0] : r[4 + s][k]; if (k >= 0) cnt[z > CARD ? 2 : z > LIM ? 1 : 0]++;
            return '<td class="cz-inl" data-cz21nc="' + P + '"' + (P === 5 ? ' style="box-shadow:inset 0 0 0 2px #e8d98a"' : "") + '><b style="color:' + v[0] + '">' + z.toFixed(1) + v[1] + "</b>" + (m != null ? '<span style="display:block;font-size:16px;color:#c9bfa9">' + bi("meas. " + f1(m), "實測 " + f1(m)) + "</span>" : z > CARD ? '<span style="display:block;font-size:16px;white-space:nowrap;color:' + R + '">' + bi("over the capacity limit", "超過容量限制") + "</span>" : "") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; };
        var body = '<div data-cz21p="0">' + tb(0) + '</div><div data-cz21p="1" hidden>' + tb(1) + "</div>";
        /* David 12/31 「目的是什麼 公式 以及相對應實測的數據 得到結論」: four labelled parts */
        var lb = function (en, zh) { return '<b style="display:inline-block;min-width:88px;color:#e8d98a">' + bi(en, zh) + "</b>"; };
        /* David 1/2 「呈現的看起來是整合的」: same frame as ① ② ③ above, a thin line between */
        return '<div style="border-top:1px solid rgba(232,217,138,.35);margin:12px 0 0;padding:10px 0 0">' +
          '<p style="margin:0 0 4px;font-size:18px">' + lb("Purpose", "目的") + "每張 Pro6000 放幾個 Slot、每個 Slot 同時幾人" + "</p>" +
          '<p style="margin:0 0 4px;font-size:18px">' + lb("Formula", "公式") + "x＝" + bi("runtime + KV/token × length", "每人開銷＋每 token KV × 長度") + "；y＝" + bi("weights", "權重") + "＋NP × x；z＝3 × y（GB）</p>" +
          '<p style="margin:0;font-size:18px">' + lb("Measured", "實測") + '<span style="color:#6fdc9a">' + bi("green ≤86.4", "綠 ≤86.4") + '</span>・<span style="color:' + A + '">' + bi("tight 86.4–96", "緊繃 86.4～96") + '</span>・<span style="color:' + R + '">' + bi("&gt;96 over the capacity limit", "&gt;96 超過容量限制") + "</span></p>" + body +
          '<p style="margin:8px 0 2px;font-size:18px">' + lb("Conclusion", "結論") + bi("formula within ±5% of measured. Typical: 15 per GPU for all. Extreme: Gemma 15, Qwen3.6 and Inkling 12, Qwen3.8 6.", "公式和實測差 ±5% 內。一般：每卡 15 人都可以。極端：Gemma 15 人、Qwen3.6 與 Inkling 12 人、Qwen3.8 6 人。") + "</p></div>"; })();
      /* 平台部 12/31 asked whether 2.1 repeats itself (steps x/y/z and the result box now give the formula and z vs measured; David 「精簡再精簡」):
         the formula line, the Gemma worked example and the full measured tables are dropped or folded; the two step-by-step groups stay (David asked for them) */
      var tbtn = function (v, en, zh) { return '<button type="button" data-cz21="' + v + '" style="font-size:17px;padding:6px 16px;cursor:pointer;border:1px solid ' + (v ? "rgba(201,191,169,.4);background:transparent;color:#c9bfa9" : "#e8d98a;background:rgba(232,217,138,.15);color:#f3ead8") + '">' + bi(en, zh) + "</button>"; };
      /* David 1/1 「一般跟極端可以點擊分開」: one scenario at a time, typical first */
      return box1('<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;align-items:center"><b style="font-size:17px;color:#e8d98a;min-width:88px">' + bi("Use case", "使用情境") + "</b>" + tbtn(0, "Typical · 4,608 per user", "一般・每人 4,608") + tbtn(1, "Extreme · 66,048 per user", "極端・每人 66,048") + "</div>" +
        /* David 1/2 「Pro6000每卡(Slot=? 最大配置 ex:3)」「np=2(6人)...可以用圖呈現」: label + each button drawn as 3 slots with NP users each */
        '<p style="margin:0 0 4px;font-size:17px;font-weight:700;color:#e8d98a"><span class="lg-en">PRO6000 per GPU: 3 Slots (max setup)</span><small class="zhs" data-lg="1">Pro6000 每卡：Slot＝3（最大配置）</small></p><div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;align-items:center">' + [1, 2, 3, 4, 5].map(function (P) { var dots = function () { var d = ""; for (var q = 0; q < P; q++) d += '<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#6fdcc0;margin:1px"></i>'; return d; };
          var sl = [0, 1, 2].map(function () { return '<span style="display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;width:26px;min-height:22px;border:1px solid rgba(111,220,192,.55);border-radius:3px;padding:1px">' + dots() + "</span>"; }).join("");
          return '<button type="button" data-cz21n="' + P + '" style="font-size:16px;padding:4px 10px;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;gap:3px;border:1px solid ' + (P === 5 ? "#e8d98a;background:rgba(232,217,138,.15);color:#f3ead8" : "rgba(201,191,169,.4);background:transparent;color:#c9bfa9") + '"><span style="display:inline-flex;gap:3px">' + sl + "</span>" + bi("NP " + P + " (" + 3 * P + " users)", "NP＝" + P + "（" + 3 * P + " 人）") + "</button>"; }).join("") + "</div>" +
        /* David 1/2 「可以選model呈現」: which model ① ② ③ show */
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;align-items:center"><b style="font-size:17px;color:#e8d98a;min-width:88px">' + bi("Model", "模型") + "</b>" + M4.map(function (r, i) { return '<button type="button" data-cz21m="' + i + '" style="font-size:17px;padding:6px 14px;cursor:pointer;border:1px solid ' + (i ? "rgba(201,191,169,.4);background:transparent;color:#c9bfa9" : "#e8d98a;background:rgba(232,217,138,.15);color:#f3ead8") + '">' + r[0] + "</button>"; }).join("") + "</div>" +
        '<div style="border:1px solid rgba(232,217,138,.45);padding:10px 12px;margin:0 0 12px">' + [0, 1].map(function (q) { return '<div data-cz21p="' + q + '"' + (q ? " hidden" : "") + ">" + [1, 2, 3, 4, 5].map(function (P) { return '<div data-cz21g="' + P + '"' + (P === 5 ? "" : " hidden") + ">" + grp(q, P) + "</div>"; }).join("") + "</div>"; }).join("") + verdict + "</div>" +
        '<details class="cz-kv-detail" style="margin-top:12px"><summary style="font-size:18px">' + bi("Full measured data: gap %, card % and speed per cell", "完整實測：每格差 %、佔卡 %、速度") + "</summary>" + data + "</details>"); }
    var rows = [["Gemma 4 26B", "17.0", "3.4 / 4.1", "5.0 / 1.3", "×1.15 (+3.8) / 0", "29.2 / 22.2", "−24%"],
      ["Qwen3.6 35B", "22.1", "1.5 / 2.2", "5.0 / 0.6", "+4.3 / 0", "33.0 / 24.7", "−25%"],
      ["Qwen3.8 27B", "16.6", "4.3 / 6.1", "5.0 / 0.1", "+3.9 / 0", "29.7 / 22.5", "−24%"],
      ["Inkling 2 Mini", "16.6", bi("KV + runtime measured 5.1 (not split yet)", "KV＋執行開銷 實測 5.1（尚未拆項）"), "—", "—", bi("measured 21.7", "實測 21.7"), "—"]];
    var tb = '<div class="cz-tw"><table class="cz-tb"><thead><tr>' + [bi("Model", "模型"), bi("Weights", "權重"), bi("KV (formula / measured)", "KV（公式／實測）"), bi("Runtime (formula / measured)", "執行開銷（公式／實測）"), bi("Margin", "餘裕"), bi("Total (formula / measured)", "合計（公式／實測）"), bi("Gap", "差距")].map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (c, k) { return "<td" + (k === 6 && c !== "—" ? ' style="color:' + R + ';font-weight:700"' : "") + ">" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    return box(two(li(G, "Each GPU used 21.7–24.7 of 96 GB for the 4 models (13 users): about a quarter, so the limit is speed, not memory.", "4 個模型每卡實測 21.7～24.7／96 GB（每卡 13 人），只用約 1／4：瓶頸是速度，不是顯存。"),
        li(R, "The old page formula was 24–25% too high; the 2.1 formula is within 3%.", "舊頁面公式高估 24～25%；2.1 公式差不到 3%。")) +
      '<p class="cz-fine">' + bi(cond[0], cond[1]) + "</p>");
  }

  /* David 12/29 「套用到我目前模擬的model之前先呈現完整公式 如剛貼給你chatgpt的整理方式」「請整理成報告」: 2.1 shows the whole
     formula (1-14, formula 6, the three models' KV parameters and their substitution) before 2.2 applies it to the three models.
     Weights are the Q4_K_M files on the PRO6000 (R&D preflight 12/28); measured memory is VC_MEAS (R&D 12/28, one PRO6000, round 1). */
  var VF_W = [17.04, 22.13, 16.56], VF_K = [4, 8, 16];
  function vfBi(en, zh) { return '<span class="lg-en">' + en + '</span><small class="zhs">' + zh + "</small>"; }   /* PF_UI: wrap EN so bold numbers stay inside it */
  function vfTable(head, rows, cls) {
    var c = function (v) { return typeof v === "string" ? v : vfBi(v[0], v[1]); };
    return '<div class="cz-vf-w"><table class="cz-tb cz-vmeas-t ' + (cls || "") + '"><thead><tr>' + head.map(function (h) { return "<th>" + c(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r.cls ? ' class="' + r.cls + '"' : "") + ">" + r.map(function (v, i) { return (i ? "<td>" : "<th>") + c(v) + (i ? "</td>" : "</th>"); }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  function vfKV(k) { return VC_M.reduce(function (a, m) { return a + vcKV(m, k); }, 0); }
  /* David 12/29 「這裡的主要框架很不清楚」「2.1記憶體需求拆成三個步驟細講計算方式」「2.2也是」「帶入目前的模型下去每一步得到什麼」:
     2.1 and 2.2 share the same three steps (requests at once → KV per request → memory and users per GPU); 2.1 lists the
     formulas of each step, 2.2 puts the current three models into each step and ends it with what that step gives */
  function vfStep(n, en, zh) { return '<p class="cz-sub cz-vf-step">' + vfBi("Step " + n + " · " + en, "步驟 " + n + "・" + zh) + "</p>"; }
  function vfKh(k, en, zh) { return '<p class="cz-vf-h cz-vf-kh"><span class="cz-vf-no">' + k + "</span>" + vfBi(en, zh) + "</p>"; }
  /* David 12/29 「步驟算不算標題」「標題要幹嗎」「你的ＵＩskill 在幹嗎」: every heading folds - Step n and 3a-3e become <details open> */
  function czFold(root) {
    var lvl = function (el) { return !el || el.nodeType !== 1 ? 0 : el.classList.contains("cz-vf-step") ? 1 : el.classList.contains("cz-vf-kh") ? 2 : el.matches("details.cz-fold1") ? 1 : el.matches("details.cz-fold2") ? 2 : 0; };
    [1, 2].forEach(function (L) {
      $$(L === 1 ? "p.cz-vf-step" : "p.cz-vf-kh", root).forEach(function (h) {
        var d = document.createElement("details"); d.className = "cz-fold cz-fold" + L;
        var sm = document.createElement("summary"); sm.className = h.className; sm.innerHTML = h.innerHTML; d.appendChild(sm);
        var n = h.nextSibling; while (n) { var nx = n.nextSibling, k = lvl(n); if (k && k <= L) break; d.appendChild(n); n = nx; }
        h.parentNode.replaceChild(d, h);
      });
    });
  }
  document.addEventListener("click", function (e) {
    var li = e.target.closest(".cz-vf-flow li"); if (!li) return;
    var ol = li.parentNode, i = Array.prototype.indexOf.call(ol.children, li), d = null, n = ol.nextElementSibling, k = 0;
    while (n) { if (n.matches && n.matches("details.cz-fold1")) { if (k === i) { d = n; break; } k++; } n = n.nextElementSibling; }
    if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  new MutationObserver(function () { if (document.querySelector("p.cz-vf-step, p.cz-vf-kh")) czFold(document); }).observe(document.documentElement, { childList: true, subtree: true });
  /* David 12/29 「這樣一坨看的人視覺上很辛苦也非常不清楚 請套用到整個介面」(PF_UI): a note is a bold one-line conclusion
     plus one-sentence bullets; versions, sources and working go into the ? hover */
  function vfQ(en, zh) { var t = (en + "\n" + zh).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); return '<i class="cz-vtest-q cz-vf-q" tabindex="0" title="' + t + '">?</i>'; }
  function vfNote(head, items, hov) {
    return '<div class="cz-vf-note"><p class="cz-vf-nh">' + vfBi(head[0], head[1]) + (hov ? vfQ(hov[0], hov[1]) : "") + '</p><ul class="cz-vf-l">' +
      items.map(function (it) { return "<li>" + vfBi(it[0], it[1]) + "</li>"; }).join("") + "</ul></div>";
  }
  function vfFold(id, k, en, zh) { return '<details class="cz-vf-fold" id="' + id + '"><summary><span class="cz-vf-no">' + k + "</span>" + vfBi(en, zh) + '<span class="cz-vf-hint">' + vfBi(" (click to open)", "（點擊展開）") + "</span></summary>"; }
  function vfRes(en, zh) { return '<p class="cz-vf-res">' + vfBi("Result: " + en, "得到：" + zh) + "</p>"; }
  function vfFlow(items) {
    return '<ol class="cz-vf-flow">' + items.map(function (it, i) {
      return '<li><span class="cz-vf-fn">' + (i + 1) + '</span><span class="cz-vf-ft">' + vfBi(it[0], it[1]) + "</span>" + (it[2] ? '<span class="cz-vf-fr">' + vfBi(it[2], it[3]) + "</span>" : "") + "</li>";
    }).join("") + "</ol>";
  }
  function vfDefs() {
    var bi = vfBi, f3 = function (v) { return v.toFixed(3); };
    var A = [["1", ["Requests at once", "同時請求數"], "C = N × p", "N, p"],
      ["2", ["Requests per input length", "各長度請求數"], "C<sub>i</sub> = C × r<sub>i</sub>", "#1, r<sub>i</sub>"],
      ["3", ["Requests per model", "各模型請求數"], "C<sub>m,i</sub> = C<sub>i</sub> × s<sub>m</sub>", "#2, s<sub>m</sub>"],
      ["4", ["Tokens per request", "每請求總 tokens"], "T<sub>i</sub> = T<sub>in,i</sub> + T<sub>out</sub>", "T<sub>in</sub>, T<sub>out</sub>"],
      ["5", ["KV per token, per attention layer", "每 token、每 attention 層 KV"], "e<sub>ℓ</sub> = 2 × H<sub>KV,ℓ</sub> × D<sub>ℓ</sub> × b", "H<sub>KV</sub>, D<sub>ℓ</sub>, b"],
      ["6", ["KV cache per request", "每請求 KV cache"], "KV<sub>m</sub>(T) " + '<a class="cz-vback cz-vf-open" href="#vfF6">' + vfBi("▸ Open formula 6", "▸ 點擊展開公式 6") + "</a>", "#4, #5"],
      ["7", ["KV per model", "每模型 KV 合計"], "K<sub>m</sub> = Σ<sub>i</sub> C<sub>m,i</sub> × KV<sub>m</sub>(T<sub>i</sub>)", "#3, #6"],
      ["8", ["Planned memory per model", "每模型規劃顯存"], "M<sub>m</sub> = (M<sub>w,m</sub> + K<sub>m</sub> + R<sub>m</sub>) × (1 + h)", "#7, M<sub>w</sub>, R, h"],
      ["9", ["Total memory budget", "總 Memory Budget"], "M<sub>total</sub> = Σ<sub>m</sub> M<sub>m</sub>", "#8"]];
    var B = [["10", ["Usable memory per GPU", "GPU 規劃可用顯存"], "U = V<sub>GPU</sub> × u", "V<sub>GPU</sub>, u"],
      ["11", ["Slots memory allows", "記憶體允許 Slot 數"], "N<sub>mem,m</sub> = ⌊(U ÷ (1 + h) − M<sub>w,m</sub> − R<sub>m</sub>) ÷ KV<sub>m</sub>⌋", "#10, #6, M<sub>w</sub>, R, h"],
      ["12", ["Slots per GPU", "每卡有效 Slot 數"], "N<sub>m</sub> = min(N<sub>mem,m</sub>, N<sub>speed,m</sub>)", "#11, N<sub>speed</sub>"],
      ["13", ["GPUs per model", "每模型所需 GPU 卡數"], "G<sub>m</sub> = ⌈C<sub>m</sub> ÷ N<sub>m</sub>⌉", "#3, #12"],
      ["14", ["Total GPUs", "總 GPU 卡數"], "G = Σ<sub>m</sub> G<sub>m</sub>", "#13"]];
    var SYM = [["N", ["People", "總人數"], ["500 (Phase 1)", "500（第一階段）"]], ["p", ["Share at once (peak)", "同時比例（巔峰）"], "20%"],
      ["s<sub>m</sub>", ["Traffic per model", "各模型分配"], ["1/3 each", "各 1/3"]], ["T<sub>out</sub>", ["Output tokens", "輸出 tokens"], "1,024"],
      ["b", ["Bytes per KV value", "每個 KV 數值 bytes"], "2 (f16)"],
      ["R<sub>m</sub>", ["Runtime per model", "每模型執行開銷"], ["5 GB, old assumption; 3d corrects it with measured values", "5 GB，舊假設；3d 用實測校正"]],
      ["h", ["Headroom", "預留"], "15%"], ["V<sub>GPU</sub> × u", ["GPU memory × usable share", "每卡顯存 × 可用比例"], "96 GB × 90% = 86.4 GB"],
      ["N<sub>speed</sub>", ["Speed bar", "速度門檻"], ["first token p95 ≤ 5 s, ≥ 20 tok/s per user, 0 failures", "首字 p95 ≤ 5 秒、每人 ≥ 20 tok/s、0 失敗"]]];
    var MP = [[["Full-attention layers", "全注意力層數"], "5", "10", "16"],
      [["Full-attention KV per token per layer (2 × H_KV × D × 2 B)", "全注意力每 token 每層 KV（2 × H_KV × D × 2 B）"], "2 × 2 × 512 × 2 = 4,096 B", "2 × 2 × 256 × 2 = 2,048 B", "2 × 4 × 256 × 2 = 4,096 B"],
      [["Sliding-window layers", "滑動視窗層數"], "25", "0", "0"],
      [["Sliding KV per token per layer", "滑動視窗每 token 每層 KV"], "2 × 8 × 256 × 2 = 8,192 B", "—", "—"],
      [["Window W", "視窗 W"], "1,024", "—", "—"],
      [["Linear layers", "線性層數"], "0", "30", "48"],
      [["Linear state per request S_linear", "每請求線性狀態 S_linear"], "0", "62 MiB", "147 MiB"],
      [["Q4_K_M weights (files on the PRO6000)", "Q4_K_M 權重（PRO6000 實際檔案）"], VF_W[0].toFixed(2) + " GB", VF_W[1].toFixed(2) + " GB", VF_W[2].toFixed(2) + " GB"]];
    var KR = VF_K.map(function (k) { var t = k * 1024 + 1024, v = VC_M.map(function (m) { return vcKV(m, k); });
      return [k + "K + 1K (T = " + t.toLocaleString("en-US") + ")"].concat(v.map(f3)).concat(["<b>" + f3(vfKV(k)) + " GB</b>"]); });
    return { A: A, B: B, SYM: SYM, MP: MP, KR: KR };
  }
  /* David 12/29 「步驟2.1 還是不夠清楚 先一個個來」: every step says what it works out, what you need first, the formulas
     (no "Uses" column) and what it hands on to the next step */
  function vfGoal(en, zh) { return '<p class="cz-vf-goal">' + vfBi("Works out: " + en, "算出：" + zh) + "</p>"; }
  function vfLab(en, zh) { return '<p class="cz-vf-lab">' + vfBi(en, zh) + "</p>"; }
  function vfIn(rows) {
    return vfLab("What you need first", "先要知道的數字") + '<div class="cz-vf-w"><table class="cz-tb cz-vmeas-t cz-vf-t cz-vf-in"><thead><tr><th>' + vfBi("Symbol", "符號") + "</th><th>" + vfBi("Meaning", "意思") + "</th></tr></thead><tbody>" +
      rows.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + vfBi(r[1], r[2]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function vfNext(lab, items) {
    return '<div class="cz-vf-next">' + vfLab(lab[0], lab[1]) + "<ul>" +
      items.map(function (it) { return '<li><span class="cz-vf-hd"><b>' + it[0] + "</b> →</span> " + vfBi(it[1], it[2]) + "</li>"; }).join("") + "</ul></div>";
  }
  function visFormula() {
    var d = vfDefs(), bi = vfBi, H = ["#", ["Item", "項目"], ["Formula", "公式"]];
    var t3 = function (rows) { return vfLab("Formulas", "公式") + vfTable(H, rows.map(function (r) { return r.slice(0, 3); }), "cz-vf-t cz-vf-ab cz-vf-f3"); };
    return vfFlow([["Requests at once", "同時請求數"], ["KV per request", "每請求 KV"], ["Memory and users per GPU", "每卡顯存與人數"]]) +
      '<p class="cz-fine">' + bi("Values of every symbol: 2.2 parameter table.", "每個符號的數值見 2.2 計算參數總表。") + "</p>" +

      vfStep(1, "Requests at once and tokens per request", "同時請求數與每請求 tokens") +
      vfGoal("how many requests run at the same time, and how long each one is.", "同一時間有幾個請求、每個請求多長。") +
      vfIn([["N", "People", "總人數"], ["p", "Share using it at once (peak)", "同時使用比例（巔峰）"],
        ["r<sub>i</sub>", "Share of each input length (4K / 8K / 16K)", "各輸入長度的比例（4K／8K／16K）"], ["s<sub>m</sub>", "Share of traffic per model", "各模型分到的比例"],
        ["T<sub>in,i</sub>", "Input tokens of length i", "輸入 tokens"], ["T<sub>out</sub>", "Output tokens", "輸出 tokens"]]) +
      t3(d.A.slice(0, 4)) +
      vfNext(["Hands on to the next step", "交給下一步"], [["T<sub>i</sub>", "Step 2: KV per request.", "步驟 2：算每請求 KV（每個請求多長）。"],
        ["C<sub>m,i</sub>", "Step 3: memory and GPUs.", "步驟 3：算顯存與卡數（每個模型有幾個請求）。"]]) +

      vfStep(2, "KV cache per request", "每請求 KV cache") +
      vfGoal("how much GPU memory one request's KV cache takes on each model.", "一個請求的 KV cache 在每個模型上佔多少顯存。") +
      vfIn([["T<sub>i</sub>", "Tokens per request (step 1)", "每請求 tokens（步驟 1）"], ["H<sub>KV,ℓ</sub>", "KV heads of layer ℓ", "第 ℓ 層的 KV head 數"],
        ["D<sub>ℓ</sub>", "Head size of layer ℓ", "第 ℓ 層的 head 維度"], ["b", "Bytes per KV value (2 = f16)", "每個 KV 數值的 bytes（2＝f16）"],
        ["W<sub>ℓ</sub>", "Sliding-window length", "滑動視窗長度"], ["S<sub>linear,m</sub>", "Fixed state of the linear layers", "線性層的固定狀態"],
        ["Full / Sliding", "Layer types and counts per model (values in 2.2, 2a)", "各模型的層種類與層數（數值見 2.2 的 2a）"]]) +
      t3(d.A.slice(4, 6)) +
      /* David 12/29 「公式的部分點擊展開 公式的顏色要不同」: full forms fold (closed), formulas in their own colour */
      vfFold("vfF6", bi("Formula 6", "公式 6"), "Full form", "完整形式") +
      '<div class="cz-fx">KV<sub>m</sub>(T) = Σ<sub>ℓ∈Full</sub> e<sub>ℓ</sub> × T + Σ<sub>ℓ∈Sliding</sub> e<sub>ℓ</sub> × min(T, W<sub>ℓ</sub>) + S<sub>linear,m</sub></div>' +
      '<ul class="cz-vf-l"><li>' + bi("Full attention: KV grows with every token.", "全注意力：KV 隨 token 數增加。") + "</li>" +
      "<li>" + bi("Sliding window: keeps at most W tokens.", "滑動視窗：最多保留視窗長度 W。") + "</li>" +
      "<li>" + bi("Linear attention: a fixed state S_linear per request.", "線性注意力：每請求固定狀態 S_linear。") + "</li></ul></details>" +
      vfNext(["Hands on to the next step", "交給下一步"], [["KV<sub>m</sub>(T<sub>i</sub>)", "Step 3: formulas 7 and 11.", "步驟 3：公式 7、11。"]]) +

      vfStep(3, "Memory, users per GPU and GPUs", "每卡顯存、人數與卡數") +
      vfGoal("how much memory each model needs, how many users one GPU holds, and how many GPUs in all.", "每個模型要多少顯存、一張卡放得下幾人、總共要幾張卡。") +
      vfIn([["C<sub>m,i</sub>", "Requests per model and length (step 1)", "各模型、各長度請求數（步驟 1）"], ["KV<sub>m</sub>(T<sub>i</sub>)", "KV per request (step 2)", "每請求 KV（步驟 2）"],
        ["M<sub>w,m</sub>", "Model weights (Q4_K_M files)", "模型權重（Q4_K_M 檔）"], ["R<sub>m</sub>", "Runtime per model (5 GB old assumption; 3d corrects it with measured values)", "每模型執行開銷（5 GB 舊假設；3d 用實測校正）"],
        ["h", "Headroom (15%)", "預留（15%）"], ["V<sub>GPU</sub> × u", "GPU memory × usable share (96 GB × 90% = 86.4 GB)", "每卡顯存 × 可用比例（96 GB × 90%＝86.4 GB）"],
        ["N<sub>speed,m</sub>", "Slots the speed bar allows (measured)", "速度門檻允許的 Slot 數（實測）"]]) +
      t3(d.A.slice(6).concat(d.B)) +
      vfFold("vfF7", bi("Formula 7", "公式 7"), "How KV adds up", "KV 怎麼累積") +
      '<ul class="cz-vf-l"><li>' + bi("Every request running at once holds its own KV until it ends.", "每個同時進行的請求各佔一份 KV，到結束才釋放。") + "</li>" +
      "<li>" + bi("Each share grows token by token up to T = input + output.", "每份隨 token 增加，最多到 T＝輸入＋輸出。") + "</li>" +
      "<li>" + bi("llama.cpp reserves the maximum at start: context = NP × (input + 1,024).", "llama.cpp 啟動時先配好上限：ctx ＝ NP ×（輸入＋1,024）。") + "</li></ul></details>" +
      vfFold("vfF11", bi("Formula 11", "公式 11"), "Three models on one GPU", "三模型同卡") +
      '<p class="cz-vf-n">' + bi("Formulas 13 and 14 assume each model has its own GPUs. Three models on one GPU share one memory limit, so their Slots cannot be added up:", "公式 13、14 用在各模型獨占 GPU。三模型同卡共用一份顯存，不能把各模型的 Slot 上限直接相加：") + "</p>" +
      '<div class="cz-fx">NP<sub>mem,ABC</sub> = ⌊(U ÷ (1 + h) − Σ M<sub>w</sub> − Σ R) ÷ (KV<sub>A</sub> + KV<sub>B</sub> + KV<sub>C</sub>)⌋</div></details>' +
      vfNext(["What this step gives", "這一步得到"], [["M<sub>total</sub>", "the memory budget.", "總 Memory Budget。"],
        ["N<sub>m</sub>", "users per GPU; 2.2 step 3 gives 15 per GPU, 5 per model.", "每卡人數；2.2 步驟 3 得到每卡 15 人、每模型 5 人。"],
        ["G", "GPUs and servers, in 2.3.", "卡數與台數，見 2.3。"]]);
  }

  /* 2.2 steps 1 and 2 with the current models: the parameter table, requests at once, then KV per request */
  function visPlugIn() {
    var d = vfDefs(), bi = vfBi, f3 = function (v) { return v.toFixed(3); };
    var KVR = VF_K.map(function (k) { return "<b>" + f3(vfKV(k)) + " GB</b> (" + k + "K)"; });
    /* 測試部 12/30 (David: merge into one): the old parameter table is folded into the configurator's "values put in" panel */
    return vfStep(1, "Requests at once", "同時請求數") +
      '<div class="cz-fx">C = N × p = 500 × 20% = <b>100</b><br>C<sub>m</sub> = C × s<sub>m</sub> = 100 × 1/3 ≈ <b>33.3</b><br>T = T<sub>in</sub> + T<sub>out</sub> = 4,096 / 8,192 / 16,384 + 1,024 = <b>5,120 / 9,216 / 17,408</b></div>' +
      '<p class="cz-fine">' + bi("Formula 2 (share per input length): here 4K, 8K and 16K are each calculated on their own.", "公式 2（各長度比例）：這裡 4K、8K、16K 各自單獨計算。") + "</p>" +
      vfRes("<b>100</b> requests at once, about <b>33</b> per model; T = <b>5,120 / 9,216 / 17,408</b> tokens per request.", "同時 <b>100</b> 個請求，每模型約 <b>33</b> 個；每請求 T＝<b>5,120／9,216／17,408</b> tokens。") +
      vfStep(2, "KV per request, three models", "三個模型的每請求 KV") +
      vfKh("2a", "KV parameters of the three models (formula 5)", "三個模型的 KV cache 參數（公式 5）") +
      vfTable([["Parameter", "參數"], "Gemma 4 26B (A)", "Qwen3.6 35B (B)", "Qwen3.8 27B (C)"], d.MP, "cz-vf-t cz-vf-mp") +
      vfKh("2b", "Formula 6 for each model", "三個模型代入公式 6") +
      '<div class="cz-fx">KV<sub>A</sub>(T) = [5 × 4,096 × T + 25 × 8,192 × min(T, 1,024)] ÷ 10<sup>9</sup><br>KV<sub>B</sub>(T) = [10 × 2,048 × T + 62 × 2<sup>20</sup>] ÷ 10<sup>9</sup><br>KV<sub>C</sub>(T) = [16 × 4,096 × T + 147 × 2<sup>20</sup>] ÷ 10<sup>9</sup></div>' +
      vfTable([["Input + output", "輸入＋輸出"], "Gemma 4 26B", "Qwen3.6 35B", "Qwen3.8 27B", ["KV_ABC, one request each", "KV_ABC（三模型各 1 請求）"]], d.KR, "cz-vf-t") +
      '<p class="cz-fine">' + bi("GB = 10⁹ bytes; MiB = 2²⁰ bytes. Per request, in GB.", "GB＝10⁹ bytes；MiB＝2²⁰ bytes。每請求，單位 GB。") + "</p>" +
      vfRes("one request on each model needs " + KVR.join(" / ") + ".", "三模型各 1 個請求需要 " + KVR.join("／") + "。");
  }
  /* 2.2 steps 1-4: the planning formula with the old runtime (5 GB per model), the NP1/3/4/5 estimate, the fit check, then
     the measured correction (R_actual) and the KV check against the 9 measured loads */
  function vfChart(plan) {
    var COL = ["#338ced", "#e76624", "#00a888"], X = function (n) { return 4 + (n - 1) / 4 * 92; }, Y = function (v) { return (100 - v) / 50 * 100; };
    var svg = "", dots = "";
    VF_K.forEach(function (k, j) {
      var fp = [1, 3, 4, 5].map(function (n) { return [X(n), Y(plan(j, n)), n, plan(j, n)]; }), mp = [1, 3, 5].map(function (n) { return [X(n), Y(VC_MEAS[k][n][0]), n, VC_MEAS[k][n][0]]; });
      var pts = function (a) { return a.map(function (p) { return p[0].toFixed(2) + "," + p[1].toFixed(2); }).join(" "); };
      svg += '<polyline points="' + pts(fp) + '" fill="none" stroke="' + COL[j] + '" stroke-width="2" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>' +
        '<polyline points="' + pts(mp) + '" fill="none" stroke="' + COL[j] + '" stroke-width="2" vector-effect="non-scaling-stroke"/>';
      dots += fp.map(function (p) { return '<span class="cz-npc-d f" style="left:' + p[0].toFixed(2) + "%;top:" + p[1].toFixed(2) + "%;--c:" + COL[j] + '" title="' + k + "K · NP" + p[2] + " · old formula 舊公式 " + p[3].toFixed(1) + ' GB"></span>'; }).join("") +
        mp.map(function (p) { return '<span class="cz-npc-d" style="left:' + p[0].toFixed(2) + "%;top:" + p[1].toFixed(2) + "%;--c:" + COL[j] + '" title="' + k + "K · NP" + p[2] + " · measured 實測 " + p[3].toFixed(1) + ' GB"></span>'; }).join("");
    });
    var grid = [100, 90, 80, 70, 60, 50].map(function (v) { return '<div class="cz-npc-g" style="top:' + Y(v) + '%"><span>' + v + "</span></div>"; }).join("");
    return '<div class="cz-npc" role="img" aria-label="Memory per GPU: old formula (dashed) against measured (solid) and the 86.4 GB limit">' +
      '<p class="cz-npc-u">GB</p><div class="cz-npc-p">' + grid + '<div class="cz-npc-lim" style="top:' + Y(86.4).toFixed(2) + '%"><span>86.4</span></div>' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + svg + "</svg>" + dots + "</div>" +
      '<div class="cz-npc-x">' + [1, 3, 4, 5].map(function (n) { return '<span style="left:' + X(n) + '%">NP' + n + "</span>"; }).join("") + "</div>" +
      '<div class="cz-npc-lg">' + VF_K.map(function (k, j) { return '<span><i class="k" style="--c:' + COL[j] + '"></i>' + k + "K</span>"; }).join("") +
      '<span><i class="ds"></i>' + vfBi("Old formula (dashed)", "舊公式預估（虛線）") + '</span><span><i class="sl"></i>' + vfBi("Measured (solid)", "實測（實線）") + '</span><span><i class="lm"></i>' + vfBi("Limit 86.4 GB (96 × 90%)", "上限 86.4 GB（96 × 90%）") + "</span></div></div>";
  }
  function visSim() {
    var bi = vfBi, f = function (v, d) { return v.toFixed(d === undefined ? 1 : d); };
    var W = VF_W.reduce(function (a, b) { return a + b; }, 0), KV = VF_K.map(vfKV), CAP = 86.4, C115 = CAP / 1.15;
    var plan = function (j, n) { return (W + 15 + n * KV[j]) * 1.15; }, ok = function (v) { return v <= CAP ? "cz-vm-good" : "cz-vm-bad"; };
    var P2 = VF_K.map(function (k, j) { return [k + "K"].concat([1, 3, 4, 5].map(function (n) { var v = plan(j, n); return '<b class="' + ok(v) + '">' + f(v, 2) + "</b>"; })); });
    var nOld = VF_K.map(function (k, j) { return Math.floor((C115 - W - 15) / KV[j]); });
    var P3 = VF_K.map(function (k, j) { return [k + "K", f(KV[j], 3) + " GB", "⌊" + f(C115 - W - 15, 2) + " ÷ " + f(KV[j], 3) + "⌋ = <b>" + nOld[j] + "</b>"]; });
    var R = [], rmax = 0;
    var P4 = [];
    VF_K.forEach(function (k, j) { [1, 3, 5].forEach(function (n) {
      var m = VC_MEAS[k][n][0], wk = W + n * KV[j], r = m - wk, po = plan(j, n), pn = m * 1.15; rmax = Math.max(rmax, r); R.push(r);
      P4.push(['<span class="cz-nw">' + k + "K × " + n + "</span>", "<b>" + f(m) + "</b>", f(wk, 2), f(r, 2), '<span class="cz-nw"><b class="' + ok(po) + '">' + f(po) + '</b> → <b class="' + ok(pn) + '">' + f(pn) + "</b></span>"]);
    }); });
    var rlo = Math.min.apply(null, R), nNew = VF_K.map(function (k, j) { return Math.floor((C115 - W - rmax) / KV[j]); });
    /* measured KV slope: least squares of each model's load memory on ctx and slots over the 9 loads (fit error <= 1 MiB) */
    var KVC = [["Gemma 4 26B", "20.0 → <b>21.0</b>", "+5%", "200 → <b>201</b>"], ["Qwen3.6 35B", "20.0 → <b>21.0</b>", "+5%", "62 → <b>64</b>"], ["Qwen3.8 27B", "64.0 → <b>65.0</b>", "+2%", "147 → <b>150</b>"]];
    return vfStep(3, "Memory and users per GPU", "每卡顯存與人數") + vfKh("3a", "Three models on one GPU, planning formula", "三模型同卡代入（規劃公式）") +
      '<div class="cz-fx">M<sub>w</sub> = 17.04 + 22.13 + 16.56 = <b>' + f(W, 2) + " GB</b><br>R = 3 × 5 = <b>15 GB</b><br>M<sub>ABC</sub> = [" + f(W, 2) + " + NP × (KV<sub>A</sub> + KV<sub>B</sub> + KV<sub>C</sub>) + 15] × 1.15 = <b>(" + f(W + 15, 2) + " + NP × KV<sub>ABC</sub>) × 1.15</b></div>" +
      vfNote(["R = 5 GB per model is the old assumption; 3d replaces it with the measured value.", "R＝每模型 5 GB 是舊假設，3d 改用實測。"],
        [["Weights are the files on the PRO6000: 55.73 GB in all.", "權重用 PRO6000 上的實際檔案：合計 55.73 GB。"]],
        ["Earlier research used 56.77 GB of Q4_K_M files from another source.", "原研究用另一來源的 Q4_K_M 檔，合計 56.77 GB。"]) +
      vfKh("3b", "Planned memory per GPU, NP 1 / 3 / 4 / 5 (formula estimate)", "NP1／3／4／5 每卡規劃顯存（公式預估）") +
      vfTable([["Input", "輸入"], "NP1 × 3", "NP3 × 3", "NP4 × 3", "NP5 × 3"], P2) +
      '<p class="cz-fine">' + bi("GB, including 5 GB runtime per model and 15% headroom; a formula result, not measured. Green ≤ 86.4 GB fits, red > 86.4 GB.", "單位 GB，含每模型 5 GB 執行開銷與 15% 預留；公式結果，不是實測。綠 ≤ 86.4 GB 放得下，紅 > 86.4 GB。") + "</p>" +
      vfKh("3c", "Does it fit? (old formula)", "放不放得下（舊公式）") +
      '<div class="cz-fx">U = 96 × 0.9 = <b>86.4 GB</b>　U ÷ 1.15 = <b>' + f(C115, 2) + " GB</b><br>NP<sub>mem,ABC</sub> = ⌊(" + f(C115, 2) + " − " + f(W, 2) + " − 15) ÷ KV<sub>ABC</sub>⌋</div>" +
      vfTable([["Input", "輸入"], "KV<sub>ABC</sub>", ["Users per model that fit", "每模型放得下人數"]], P3) +
      '<p class="cz-vf-n">' + bi("By the old formula, 5 users per model never fit (at most " + nOld.join(" / ") + "), so it was measured.", "照舊公式，每模型 5 人都放不下（最多 " + nOld.join("／") + " 人），所以實測。") + "</p>" +
      vfKh("3d", "Correct the formula with measured memory", "用實測校正公式") +
      '<div class="cz-fx">M<sub>actual</sub> = M<sub>weights,GPU</sub> + M<sub>KV,allocated</sub> + M<sub>compute</sub> + M<sub>other</sub><br>R<sub>actual</sub> = M<sub>actual</sub> − M<sub>weights,GPU</sub> − M<sub>KV,allocated</sub><br>M<sub>planned,new</sub> = M<sub>actual,validated</sub> × (1 + h<sub>policy</sub>)</div>' +
      vfTable([["Input × users", "輸入 × 人數"], ["Measured", "實測"], ["Weights + KV", "權重＋KV"], "R<sub>actual</sub>", ["Planned: old → new", "規劃值：舊 → 新"]], P4, "cz-vf-p4") +
      '<p class="cz-fine">' + bi("GB per GPU, users per model. Measured = M_actual; Weights + KV by the formula; new = M_actual × 1.15. Green ≤ 86.4 GB, red > 86.4 GB.", "每卡 GB，人數為每模型。實測＝M_actual；權重＋KV 用公式；新＝M_actual × 1.15。綠 ≤ 86.4 GB，紅 > 86.4 GB。") + "</p>" +
      '<p class="cz-vf-n">' + bi("Runtime for all three models is " + f(rlo, 2) + "–" + f(rmax, 2) + " GB measured, not 15 GB. With the corrected value every case fits under 86.4 GB.", "三個模型合計的執行開銷實測 " + f(rlo, 2) + "–" + f(rmax, 2) + " GB，不是 15 GB。改用實測後，每個情境都在 86.4 GB 內。") + "</p>" +
      '<div class="cz-fx">NP<sub>mem,ABC</sub> = ⌊(' + f(C115, 2) + " − " + f(W, 2) + " − " + f(rmax, 2) + ") ÷ KV<sub>ABC</sub>⌋ = <b>" + nNew[0] + "</b> (4K) / <b>" + nNew[1] + "</b> (8K) / <b>" + nNew[2] + "</b> (16K)</div>" +
      '<p class="cz-fine">' + bi("Estimate from memory only. Above 5 users per model the speed is not measured; 2.3 plans 5 per model.", "只看記憶體的估算；每模型 5 人以上的速度未實測，2.3 仍以每模型 5 人規劃。") + "</p>" +
      vfChart(plan) +
      '<details class="cz-vkvd"><summary>' + bi("KV formula against the measured loads (click to open)", "KV 公式對實測（點擊展開）") + "</summary>" +
      vfTable([["Model", "模型"], ["Per context token, formula → measured (KiB)", "每 ctx token，公式 → 實測（KiB）"], ["Difference", "差"], ["Fixed per request, formula → measured (MiB)", "每請求固定，公式 → 實測（MiB）"]], KVC) +
      vfNote(["Measured = GPU memory after loading, on one PRO6000.", "實測＝PRO6000 單卡載入後的顯存。"],
        [["While running, the peak is about 0.2 GB higher.", "執行時峰值約再多 0.2 GB。"],
          ["Weights use the file sizes, so R_actual also holds compute buffers and the CUDA context.", "權重用檔案大小，所以 R_actual 也含計算緩衝與 CUDA context。"],
          ["Measured KV is the slope of each model's 9 loads (error ≤ 1 MiB).", "KV 實測是每模型 9 次載入的斜率（誤差 ≤ 1 MiB）。"]],
        ["llama.cpp b12887, Q4_K_M, KV f16, context = NP × (input + 1,024). The log split of the weights was not kept. Gemma's fixed part is its 25 sliding layers × 1,024 tokens.",
          "llama.cpp b12887、Q4_K_M、KV f16、ctx ＝ NP ×（輸入＋1,024）。權重的 log 分項未保存。Gemma 的固定量是 25 層滑動視窗 × 1,024 tokens。"]) +
      '<p class="cz-fine"><a href="benchmark-result.html#membudget">' + bi("All 9 cases: Benchmark Result →", "9 個情境完整結果：Benchmark Result →") + "</a></p></details>";
  }
  /* David 12/29 「我們每次input token都一樣 不是會kv cache reuse ?」 */
  function visReuse() {
    var bi = vfBi;
    return '<details class="cz-vkvd"><summary>' + bi("Same input every time: is KV reused? (click to open)", "每次輸入一樣，KV 會重用嗎？（點擊展開）") + "</summary>" +
      '<p class="cz-vf-a">' + bi("No, not in this test.", "這次測試沒有重用。") + "</p>" +
      '<ul class="cz-vf-l"><li>' + bi("Every request starts with its own number; a prefix cache only reuses an identical opening.", "每筆開頭加不同編號；前綴快取只重用「開頭完全相同」的部分。") + "</li>" +
      "<li>" + bi("cache_prompt: false on each request; the servers run --no-cache-prompt and --cache-ram 0.", "每筆設 cache_prompt: false；伺服器開 --no-cache-prompt、--cache-ram 0。") + "</li>" +
      "<li>" + bi("Proof: each request computed 4,078–16,372 input tokens, 99.5% or more of 4,096–16,384, and the slowest first token grows with users (4K: 2.4 s → 13.7 s).", "證據：每筆實際計算 4,078–16,372 個輸入 tokens，是 4,096–16,384 的 99.5% 以上；最慢首字隨人數增加（4K：2.4 秒 → 13.7 秒）。") + "</li>" +
      "<li>" + bi("Round 1 restarted the containers for every cell, so there was no earlier round to reuse; rounds 2–3 (same server, back to back, a different real article for every request) will be run once the design is approved.", "第 1 輪每格都重開容器，沒有前一輪可重用；第 2、3 輪（同一個 server 連續跑、每筆用不同的真實文章）等設計確認後再測。") + "</li>" +
      "<li>" + bi("Memory: llama.cpp reserves KV from the context at start, so reuse saves recomputing (first token), not this memory.", "記憶體：llama.cpp 啟動時就依 ctx 配好 KV，重用省的是重算（首字），不是這裡的顯存。") + "</li>" +
      "<li>" + bi("Reuse is tested on its own: R&D 12/17, Gemma 4 26B vLLM, 2,048-token shared opening, prefix cache on vs off: median first token −76%, completed requests +14%.", "重用另外測：研發部 12/17，Gemma 4 26B vLLM、共用開頭 2,048 tokens，前綴快取開對關：首字中位 −76%、完成請求 +14%。") + "</li></ul></details>";
  }
  function visMeasured() {
    var g = function (v) { return v >= 20 ? ["good", "Good", "優"] : v >= 12 ? ["ok", "Acceptable", "可接受"] : ["bad", "Fail", "不合格"]; };
    var spd = function (a) { return a.map(function (v) { return '<b class="cz-vm-' + g(v)[0] + '">' + v.toFixed(1) + "</b>"; }).join(" / "); };
    var tag = function (a) { var k = g(Math.min.apply(null, a)); return '<span class="cz-vm-tag cz-vm-' + k[0] + '">' + k[1] + '<small class="zhs">' + k[2] + "</small></span>"; };
    var bi = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; };
    var th = function (cells) { return "<thead><tr>" + cells.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead>"; };
    var notes = function (items, extra) { return '<details class="cz-vmeas-n"><summary>' + bi("Notes", "備註") + "</summary><ul>" + items.map(function (n) { return "<li>" + bi(n[0], n[1]) + "</li>"; }).join("") + "</ul>" + (extra || "") + "</details>"; };
    /* David 12/28 「完整memory budget計算細節」「他是計算的開頭」: weights + KV per user × 5 users per model, then the measured check */
    var KVU = [["Gemma 4 26B", 17.0, [0.315, 0.398, 0.566], [19.5, 20.0, 20.8]], ["Qwen3.6 35B", 22.1, [0.170, 0.254, 0.422], [23.2, 23.7, 24.5]], ["Qwen3.8 27B", 16.6, [0.490, 0.758, 1.295], [18.8, 20.1, 22.9]]];
    var INP = ["4K", "8K", "16K"], MEAS = [61.5, 63.8, 68.3];
    var wSum = KVU.reduce(function (a, m) { return a + m[1]; }, 0);
    var kvSum = INP.map(function (_, j) { return KVU.reduce(function (a, m) { return a + 5 * m[2][j]; }, 0); });
    /* David 12/28 「每個要能展開跟收放」, 12/29 「預設是收起點擊才展開」: each part 2.1–2.3 is a <details>, closed by default */
    var fold = function (h) { var e = h.lastIndexOf("</div>"); h = h.slice(0, e) + "</details>" + h.slice(e + 6); return h.replace(/^<div class="([^"]+)"><h4>/, '<details class="$1"><summary><h4>').replace("</h4>", "</h4></summary>"); };
    /* David 12/29 「套用到我目前模擬的model之前先呈現完整公式 如剛貼給你chatgpt的整理方式」「公式在這裡」: 2.1 is the full formula; the simulation moves to 2.2 */
    /* David 12/28 「之前完整的kv計算方式呢」: KV worked out from each model's structure (shown in 2.2 step 2) */
    var layer = '<details class="cz-vkvd"><summary>' + bi("Layer by layer, 5 users per model (click to open)", "逐層代入，每模型 5 人（點擊展開）") + '</summary>' +
      (function () {
        var SPEC = [["Gemma 4 26B", [[25, 8, 256, 1024, "sliding", "滑動視窗"], [5, 2, 512, 0, "global", "全域"]], 0],
          ["Qwen3.6 35B", [[10, 2, 256, 0, "attention", "注意力"]], 62], ["Qwen3.8 27B", [[16, 4, 256, 0, "attention", "注意力"]], 147]];
        var TOK = [5120, 9216, 17408], f3 = function (v) { return v.toFixed(3); }, nf = function (v) { return v.toLocaleString("en-US"); };
        return SPEC.map(function (m, mi) {
          var line = m[1].map(function (g) { return g[0] + " × 2 × " + g[1] + " × " + g[2] + " × 2 B × " + (g[3] ? "min(t, " + nf(g[3]) + ")" : "t"); }).join(" + ") + (m[2] ? " + " + m[2] + " MB" : "");
          var per = m[1].map(function (g) { return bi(g[0] + " " + g[4] + " layers × " + g[1] + " KV heads × head " + g[2] + " = " + nf(g[0] * 2 * g[1] * g[2] * 2) + " B per token" + (g[3] ? " (at most " + nf(g[3]) + " tokens)" : ""), g[0] + " 層" + g[5] + " × " + g[1] + " KV heads × head " + g[2] + "＝每 token " + nf(g[0] * 2 * g[1] * g[2] * 2) + " B" + (g[3] ? "（最多 " + nf(g[3]) + " tokens）" : "")); }).join("<br>") + (m[2] ? "<br>" + bi("plus a fixed state of " + m[2] + " MB per user", "另加每人固定 state " + m[2] + " MB") : "");
          var rows = TOK.map(function (t, j) {
            var parts = m[1].map(function (g) { return g[0] * 2 * g[1] * g[2] * 2 * (g[3] ? Math.min(t, g[3]) : t) / 1e9; }), st = m[2] * 1048576 / 1e9, kv = parts.reduce(function (a, b) { return a + b; }, 0) + st;
            return "<tr><th>" + INP[j] + " (t = " + nf(t) + ")</th><td>" + parts.map(f3).concat(m[2] ? [f3(st)] : []).join(" + ") + " = <b>" + f3(kv) + "</b></td><td>× 5 = <b>" + (5 * kv).toFixed(2) + "</b></td></tr>";
          }).join("");
          return '<div class="cz-vkv cz-mk' + mi + '"><p class="cz-vkv-h">' + m[0] + '</p><p class="cz-vkv-s">' + per + '</p><p class="cz-vkv-f">KV = ' + line + "</p>" +
            '<div class="wq-cap"><table class="cz-tb cz-vmeas-t">' + th([["Input (tokens)", "輸入（tokens）"], ["KV per user (GB)", "每人 KV（GB）"], ["5 users (GB)", "5 人（GB）"]]) + "<tbody>" + rows + "</tbody></table></div></div>";
        }).join("");
      })() +
      '<p class="cz-fine">' + bi("t = input + 1,024 output tokens; 2 = K and V; 2 B = f16. 1 GB = 10⁹ bytes; 1 MB = 1,048,576 bytes.", "t＝輸入＋輸出 1,024 tokens；2＝K 與 V；2 B＝f16。1 GB＝10⁹ bytes；1 MB＝1,048,576 bytes。") + "</p></details>";
    /* David 12/31 「這裡每一公式要得到什麼 物理單位」「跟下面每個配置的對應又對的起來」: three steps, each with what it gives and its unit,
       numbered the same as ① ② ③ below; the old 12/28 three-models derivation (requests, 4K/8K/16K) moved to the 2.2 test list */
    var stepMap = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin:6px 0 10px">' + [
      ["1", "KV per user", "每人 KV", "how much memory one user holds", "一個人佔多少顯存", "GB per user", "GB／人", "① below", "x = runtime per user + KV per token × length", "x ＝ 每人開銷 ＋ 每 token KV × 每人長度",
        "Runtime per user = runtime at 1 Slot × NP 13 ÷ 13; KV per token per model; length: typical 4,608, extreme 66,048 tokens (12/30 load measurement).", "每人開銷＝1 Slot × NP13 的開銷 ÷ 13；每 token KV 依模型而定；長度：一般 4,608、極端 66,048 tokens（12/30 載入實測）。"],
      ["2", "Memory per Slot", "每個 Slot 顯存", "one copy of the model + its NP users", "一份模型＋它的 NP 個人", "GB per Slot", "GB／Slot", "② below", "y = weights + NP × x", "y ＝ 權重 ＋ NP × x",
        "Weights = Q4_K_M model in GPU memory; NP = users at once in that Slot.", "權重＝Q4_K_M 模型載入顯存；NP＝這個 Slot 同時服務的人數。"],
      ["3", "Memory per GPU", "每卡顯存", "compared with the 96 GB card", "和 96 GB 卡比", "GB per GPU", "GB／卡", "③ and the result box", "z = Slots × y ≤ 86.4 GB (96 GB × 90%)", "z ＝ Slots × y ≤ 86.4 GB（96 GB × 90%）",
        "Slots = 3 copies of the model on one GPU; ≤ 86.4 GB (90% of 96) fits, 86.4–96 tight, above 96 over the capacity limit.", "Slots＝同一張卡放 3 份模型；≤86.4 GB（96 的 90%）放得下，86.4～96 緊繃，>96 超過容量限制。"]].map(function (x) {
        return '<div style="border-left:4px solid #9fd8ff;background:rgba(159,216,255,.07);padding:8px 12px"><p style="margin:0;font-size:21px;font-weight:700;color:#9fd8ff">' + bi("Step " + x[0] + " · " + x[1], "步驟 " + x[0] + "・" + x[2]) + "</p>" + '<p style="margin:6px 0 0;font-size:17px;font-weight:700;padding:6px 10px;border-left:4px solid #e8d98a;background:rgba(232,217,138,.12);color:#f3ead8">' + bi(x[8], x[9]) + "</p>" +
          '<p style="margin:2px 0 0;font-size:17px">' + bi("Unit: ", "單位：") + '<b style="color:#e8d98a">' + bi(x[5], x[6]) + "</b>" + '<span style="color:#c9bfa9">' + bi(" · " + x[7], x[0] === "3" ? "・對應下方 ③ 與結果框" : "・對應下方 " + "①②"[+x[0] - 1]) + "</span></p>" + '<p style="margin:4px 0 0;font-size:16px;color:#c9bfa9">' + bi(x[10], x[11]) + "</p></div>"; }).join("") + "</div>";
    var s1 = '<div class="cz-vmeas-p"><h4>' + bi("2.1 Memory formulas: how much memory one GPU needs", "2.1 記憶體公式：算出每卡需要多少顯存") + "</h4>" + /* David 12/31 「這個公式是2.1的怎麼跑到2.2去」「2.1需要這個當主軸配上數據支撐」: steps 1-3 lead 2.1, the measured data follows */ stepMap + czVerify(1) + "</div>"; /* R&D 12/31: the 12/28 three-models-on-one-GPU derivation (visFormula) is no longer shown in 2.1 */
    var cfg = [["Engine", "引擎", "llama.cpp b12887 (baseline, no optimisation)", "llama.cpp b12887（基線，不含優化）"],
      ["Weights", "權重", "Q4_K_M: Gemma 4 26B, Qwen3.6 35B, Qwen3.8 27B", "Q4_K_M：Gemma 4 26B、Qwen3.6 35B、Qwen3.8 27B"],
      ["KV cache", "KV 快取", "f16, sized at start from the context", "f16，啟動時依 ctx 配好"],
      ["Users per model", "每模型同時人數", "NP 1 / 3 / 5; context = NP × (input + 1,024)", "NP1／3／5，ctx ＝ NP ×（輸入＋1,024）"],
      ["Output", "輸出", "1,024 tokens per request (paper mean 359 [21]; the longer value is used as a stress test)", "測試輸出 1,024 tokens（論文平均 359 [21]，壓力測試取較長值）"],
      ["Other", "其他", "batch 1024, ubatch 512, Flash Attention on, prompt cache off", "batch 1024、ubatch 512、Flash Attention on、prompt cache 關"]];
    var sp = [["4K", [57.2, 60.1, 42.1], [43.4, 43.6, 32.8], [31.9, 32.6, 25.0]], ["8K", [54.8, 60.1, 43.1], [35.9, 35.8, 30.1], [24.7, 28.0, 21.2]], ["16K", [52.9, 58.2, 44.2], [28.5, 30.2, 24.8], [18.7, 19.4, 15.6]]];
    var tt = [["4K", "2.4", "7.6", "13.7"], ["8K", "4.6", "15.1", "26.3"], ["16K", "9.5", "31.2", "55.8"]];
    /* David 12/29 「模擬呈現到這裡」: 2.2 applies the formula to the three models, then the configuration and speed */
    var s2 = '<div class="cz-vmeas-p"><h4>' + '<span class="lg-en">2.2 Enterprise case: the memory each model needs in the <a class="cz-vf-uc" href="#plan-s1c" title="Go to 1 Use Case"><i>1</i>Use Case</a>, by the 2.1 formulas</span><small class="zhs">2.2 導入企業案例：依 2.1 記憶體公式，算出各模型在<a class="cz-vf-uc" href="#plan-s1c" title="跳到 1 使用情境"><i>1</i>使用情境</a>下所需的顯存量</small>' + "</h4>" +
      (function () {
        /* David 12/30「這邊要具體呈現每個model在卡上面的數字」: each step box lists the number for each model */
        var nm = VC_M.map(function (m) { return m[0]; }), L = function (rows, en, zh) { return '<span class="cz-vf-ml">' + rows.map(function (r) { return "<span><i>" + r[0] + "</i><b>" + r[1] + "</b></span>"; }).join("") + "</span>" + (en ? '<span class="cz-vf-mt">' + vfBi(en, zh) + "</span>" : ""); };
        var j = function (a, sep) { return a.map(function (v) { return v.toFixed(sep ? 1 : 3); }).join(" / "); };
        var s1 = L([[nm[0], "34"], [nm[1], "33"], [nm[2], "33"]], "100 at once in all", "合計 100 個同時請求");
        var s2 = L(VC_M.map(function (m) { return [m[0], j(VF_K.map(function (k) { return vcKV(m, k); })) + " GB"]; }), "per request · 4K / 8K / 16K input + 1,024 output", "每請求・輸入 4K／8K／16K＋輸出 1,024");
        var s3 = L(VC_M.map(function (m) { return [m[0] + " × 5", j(VF_K.map(function (k) { return m[1] + 5 * vcKV(m, k); }), 1) + " GB"]; }), "15 per GPU · weights + KV, 4K / 8K / 16K; measured total 61.5 / 63.8 / 68.3 GB", "每卡 15 人・權重＋KV，4K／8K／16K；實測合計 61.5／63.8／68.3 GB");
        /* David 12/30 「這邊更新了嗎」「新的model」「一次一個的」: the steps now show the 12/30 test, one model at a time on all 8 GPUs, 4 models, measured
           (R&D-checked breakdown); the Phase 1 plan (3 models on one GPU) is kept folded below */
        var N4 = ["Gemma 4 26B", "Qwen3.6 35B", "Qwen3.8 27B", "Inkling 2 Mini"], E1 = [1.13, 0.99, 3.02];
        var n1 = L([["100 ÷ 8", "12.5 → NP 13"]], "users per GPU; one model at a time, the 4 models tested in turn", "每卡人數；一次只放一個模型，4 個模型輪流測");
        var KPT = [20.6, 20.6, 65.6, 33.0];
        var n2 = L(N4.map(function (m, k) { return [m, (KPT[k] * 4608 / 1e6).toFixed(3) + " / " + (KPT[k] * 66048 / 1e6).toFixed(2) + " GB"]; }),
          "per user · KV per token × Slot: typical 4,608 / extreme 66,048 tokens (2.1 formula, 2.1)", "每人・每 token KV × 每 Slot：一般 4,608／極端 66,048 tokens（每人 KV 分開 公式，2.1）");
        var old = vfFlow([["Requests at once, per model", "同時請求數（每模型）", s1, s1], ["KV per request, per model", "每請求 KV（每模型）", s2, s2], ["Memory per model on one GPU", "每模型在一張卡上的顯存", s3, s3]]);
        /* David 12/30 「這區拉得有點長」「更新一下整合」: steps 1–2 become one compact table with the per-GPU totals */
        var TT = [[23.2, 39.6], [24.5, 40.9], [22.3, 74.7], [22.3, 48.6]], sb = function (en, zh) { return "<span>" + bi(en, zh) + "</span>"; };
        var cmp = '<p style="font-size:18px;font-weight:700;margin:6px 0 4px">' + sb("100 users ÷ 8 GPUs = 12.5 → NP 13 per GPU (one model at a time)", "100 人 ÷ 8 卡 ＝ 每卡 12.5 → NP 13（一次一個模型）") + "</p>" +
          '<div class="cz-tw"><table class="cz-tb"><thead><tr><th>' + sb("Model", "模型") + "</th><th>" + sb("KV per user, typical / extreme", "每人 KV：一般／極端") + "</th><th>" + sb("Per GPU, 13 users: typical / extreme", "每卡 13 人：一般／極端") + "</th></tr></thead><tbody>" +
          N4.map(function (m, k) { return "<tr><th>" + m + "</th><td>" + (KPT[k] * 4608 / 1e6).toFixed(3) + " / " + (KPT[k] * 66048 / 1e6).toFixed(2) + " GB</td><td><b>" + TT[k][0].toFixed(1) + "</b> / <b>" + TT[k][1].toFixed(1) + "</b> GB</td></tr>"; }).join("") + "</tbody></table></div>" +
          '<p class="cz-fine">' + sb("KV per user = KV per token × length per user (typical 4,608; extreme 66,048, 30 / 70 mix); formula in 2.1.", "每人 KV＝每 token KV × 每人長度（一般 4,608；極端 66,048，30／70 混合）；公式見 2.1。") + "</p>";
        /* David 12/30 「這一定要放最上面」「這裡」: 2.2 opens with the configurator; earlier tests go into one 「配置測試清單」 fold, each row switches the configurator */
        var so = '<p style="font-size:19px;margin:6px 0"><b style="color:#6fdc9a">' + sb("So: 1 GPU × 3 Slots — at NP 1 all 4 models give each user >20 tok/s; up to NP 5 (15 users per GPU) Qwen3.6 and Gemma stay ≥20.", "所以：1 GPU × 3 Slots，NP 1 時 4 個模型每人都 >20 tok/s；到 NP 5（每卡 15 人）Qwen3.6、Gemma 仍 ≥20。") + "</b></p>";
        var LT = [["12/30", ["Typical", "一般"], "8 GPUs × 1 Slot × NP 13", ["KV per user split, 4 models", "每人 KV 分開，4 個模型"], "Qwen3.6 15.7・Gemma 10.5・Inkling 9.4・Qwen3.8 8.9", "7.1–14.6 s", "22.4–24.7 GB", ["measured", "實測"], { i: 1, j: 0, k: 1, p: 13, n: 8 }],
          ["12/30", ["Typical", "一般"], "8 GPUs × 1 Slot × NP 13", ["unified KV, comparison", "unified，對照"], "Qwen3.6 16.8・Gemma 10.5・Qwen3.8 9.9・Inkling 5.6", "7.4–31.9 s", "21.7–24.7 GB", ["measured", "實測"], { i: 1, j: 0, k: 1, p: 13, n: 8 }],
          ["12/30", ["Extreme", "極端"], ["Comparison: chat / long text in separate Slots (12/30, not the main design): 2 Slots, chat NP 4 × 64K + long text NP 9 × 16K", "對照：對話／長文本分開 Slot（12/30，非主設計）：2 Slots，對話 NP 4 × 64K＋長文本 NP 9 × 16K"], ["comparison; 8 GPUs, 104 users", "對照設計；8 卡 104 人"], ["chat: Qwen3.6 10.1–10.7・Gemma 9.9–10.1・Qwen3.8 4.7–4.9", "對話：Qwen3.6 10.1～10.7・Gemma 9.9～10.1・Qwen3.8 4.7～4.9"], ["chat 46–108 s", "對話 46～108 s"], ["Qwen3.6 54.5, Gemma 48.6, Qwen3.8 62.1 GB (formula ±2%)", "Qwen3.6 54.5、Gemma 48.6、Qwen3.8 62.1 GB（公式 ±2%）"], ["measured", "實測"], null],
          ["12/30", ["Extreme", "極端"], "8 GPUs × 1 Slot × NP 13", ["old method: every user at 64K", "舊算法：每人都按 64K"], "—", "—", "39.7–74.9 GB", ["load measured", "載入實測"], { i: 1, j: 1, k: 1, p: 13, n: 8 }],
          ["12/30", ["Typical", "一般"], "1 GPU × 3 Slots × NP 1", ["≥30 requests per cell, 0 failures", "每格 ≥30 筆、失敗 0"], "Gemma 80.5・Qwen3.6 75.6・Inkling 33.5・Qwen3.8 22.1", "1.0–2.6 s", "50.3–67.6 GB", ["measured", "實測"], { i: 1, j: 0, k: 3, p: 1 }],
          ["12/30", ["Typical", "一般"], "1 GPU × 3 Slots × NP 3 / 4 / 5", ["4 models, ≥30 requests per cell", "4 個模型，每格 ≥30 筆"], ["NP 5: Qwen3.6 22.2・Gemma 20.3・Inkling 11.5・Qwen3.8 9.3", "NP 5：Qwen3.6 22.2・Gemma 20.3・Inkling 11.5・Qwen3.8 9.3"], "3.0–13.0 s", ["NP 5: 55.8–69.5 GB (formula −1.4% to +4.3%)", "NP 5：55.8～69.5 GB（公式 −1.4%～+4.3%）"], ["measured", "實測"], { i: 1, j: 0, k: 3, p: 3 }],
          ["12/28", ["Typical", "一般"], ["1 GPU × 3 models × NP 5", "1 GPU × 3 模型 × NP 5"], ["old design", "舊設計"], ["see below", "見下方"], "—", ["see below", "見下方"], ["old design", "舊設計"], { i: 9, j: 0, k: 3, p: 5, n: 8 }]];
        var cv = function (x) { return typeof x === "string" ? x : sb(x[0], x[1]); };
        var lst = '<div class="cz-tw"><table class="cz-tb cz-cfgl"><thead><tr>' + [["Date", "日期"], ["Scenario", "情境"], ["Setup", "配置"], ["Per-user tok/s", "每人 tok/s"], ["First token p95", "首字 p95"], ["Per GPU", "每卡顯存"], ["Source", "來源"]].map(function (h) { return "<th>" + sb(h[0], h[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          LT.map(function (r) { return "<tr data-cfg='" + JSON.stringify(r[8]) + "' style=\"cursor:pointer\" title=\"switch the configurator\"><td>" + r[0] + "</td><td>" + cv(r[1]) + "</td><td><b>" + cv(r[2]) + "</b><br><small style=\"font-size:16px;color:#c9bfa9\">" + cv(r[3]) + "</small></td><td>" + cv(r[4]) + "</td><td>" + r[5] + "</td><td>" + cv(r[6]) + "</td><td>" + cv(r[7]) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
          '<p class="cz-fine">' + sb("Click a row to switch the configurator above to that setup. Slot = one copy of the model on a GPU; NP = users at once per Slot.", "點一列，上方配置器切到那組設定。Slot＝同一張卡上的一份模型；NP＝每個 Slot 的同時人數。") + "</p>";
        /* David 12/30 「這個成果就很適合呈現在計算裡面」: one-GPU 3-slot speeds sit right under the configurator, each cell switches it */
        /* 測試部 12/30: peak memory per GPU, MiB (one card 97,887 MiB); shown as GB (10⁹) and share of a card, never "/96" */
        var MEM = { "Qwen3.6 35B": [64813, 65731, 66187, 66649], "Gemma 4 26B": [52593, 54939, 56109, 57279], "Inkling 2 Mini": [50227, 52555, 53723, 54895], "Qwen3.8 27B": [48055, 50701, 52015, 53329] };
        var RNG = { /* 測試部 12/31 full_load_tps_1gpu_3slots_20261231: full-load answers only (≥80% of the others running): [slowest, fastest, mean, answers]; grades stay on the median */
            "Qwen3.6 35B": [{ 1: [72.9, 99.4, 76.5, 31], 3: [21.7, 44.3, 30.1, 27], 4: [17.4, 40.5, 25.1, 41], 5: [14.6, 41.4, 21.5, 56] }, { 1: [47.4, 76.7, 61.9, 122], 3: [7.4, 44.3, 21.6, 244], 4: [5.4, 36.2, 16.0, 370], 5: [4.9, 38.1, 14.3, 461] }],
            "Gemma 4 26B": [{ 1: [71.1, 88.2, 79.6, 31], 3: [20.6, 58.4, 27.9, 29], 4: [13.7, 40.1, 24.2, 47], 5: [13.0, 32.7, 20.1, 53] }, { 1: [41.0, 69.0, 55.8, 123], 3: [8.0, 43.3, 21.7, 226], 4: [4.1, 37.2, 16.0, 355], 5: [4.1, 35.5, 13.2, 464] }],
            "Inkling 2 Mini": [{ 1: [32.5, 39.9, 33.8, 37], 3: [12.3, 27.4, 18.6, 39], 4: [8.3, 22.9, 13.5, 57], 5: [7.6, 20.6, 11.3, 76] }, { 1: [26.1, 32.6, 30.3, 118], 3: [3.2, 21.3, 9.8, 235], 4: [1.3, 18.3, 7.0, 371], 5: [1.7, 16.2, 5.7, 490] }],
            "Qwen3.8 27B": [{ 1: [21.8, 22.8, 22.1, 32], 3: [8.2, 16.0, 10.8, 23], 4: [7.0, 14.5, 10.2, 40], 5: [6.5, 16.6, 9.2, 53] }, { 1: [18.1, 23.1, 19.9, 120], 3: [3.4, 16.6, 8.7, 239] }] },
            /* David 12/31 「用條列式的 前面有冒號 TPS一類 首字(TTFT)一類」 */
            hd = function (en, zh) { return '<small class="cz-inl" style="display:block;font-size:16px;line-height:1.35;margin-top:4px;color:#e8d98a;font-weight:700">' + sb(en, zh) + "</small>"; },
            li = function (en, zh, v, col) { return '<small class="cz-inl" style="display:block;font-size:16px;line-height:1.35;color:#c9bfa9">• ' + sb(en + ": ", zh + "：") + '<span style="color:' + (col || "#f3ead8") + '">' + v + "</span></small>"; },
            gcl = function (x) { return x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"; },
            tpsL = function (med, R4, whole) { return hd("TPS", "TPS") + li("Per user, median", "每人中位數", "<b>" + med.toFixed(1) + "</b>", gcl(med)) + (R4 ? li("Per user, full-load range", "每人滿載區間", '<span style="color:' + gcl(R4[0]) + '">' + R4[0].toFixed(1) + '</span>～<span style="color:' + gcl(R4[1]) + '">' + R4[1].toFixed(1) + "</span>") + li("Per user, full-load mean", "每人滿載平均", '<span style="color:' + gcl(R4[2]) + '">' + R4[2].toFixed(1) + "</span>" + (R4[3] < 30 ? sb(" (small sample, " + R4[3] + ")", "（樣本較少，" + R4[3] + " 筆）") : "")) : "") + li("Whole GPU total", "整卡合計", whole != null ? String(whole) : sb("not recorded", "未記錄")); },
            ttL = function (en, zh, v) { return hd("First token (TTFT)", "首字（TTFT）") + li(en, zh, v.toFixed(1) + sb(" s", " 秒"), v <= 5 ? "#6fdc9a" : "#e8c46a"); };
        var SPD = [["Qwen3.6 35B", 1, [[75.6, 161, 1.0], [31.1, 213, 3.1], [25.0, 227, 3.9], [22.2, 258, 5.1]]], ["Gemma 4 26B", 0, [[80.5, 154, 1.2], [27.1, 183, 3.0], [23.7, 200, 4.1], [20.3, 222, 5.1]]], ["Inkling 2 Mini", 3, [[33.5, 78, 2.4], [19.4, 118, 6.9], [13.5, 113, 9.5], [11.5, 123, 11.6]]], ["Qwen3.8 27B", 2, [[22.1, 50, 2.6], [11.6, 78, 8.0], [10.4, 91, 10.2], [9.3, 104, 13.0]]]], NPS = [1, 3, 4, 5];
        var gc = function (v) { return v >= 20 ? "#6fdc9a" : v >= 10 ? "#e8c46a" : "#ef8f78"; };
        /* David 12/30 「這裡要有兩格能切換的表 一般或極端」 */
        /* 2.1 formula, typical: weights + NP × (runtime per user + KV per user at 4,608 tokens) per slot */
        var FMT = { "Qwen3.6 35B": [22.1, 0.1795], "Gemma 4 26B": [17.0, 0.4718], "Inkling 2 Mini": [16.6, 0.4367], "Qwen3.8 27B": [16.6, 0.4407] };
        /* David 12/31 「然後要看得出建議」: per model and scenario, the recommended cell = most users with median ≥ 20 tok/s, else ≥ 10 */
        /* David 1/2 「一個是尚可 一個是即使巔峰也順的配置」「2.2 2.3的建議都是」: two picks per model: the most users per GPU still ≥20 (smooth at peak) and the most still ≥10 (fewest machines) */
        var recI = function (meds) { var k = -1, q; for (q = 0; q < meds.length; q++) if (meds[q] != null && meds[q] >= 20) k = q; return k; },
          recA = function (meds) { var k = -1, q; for (q = 0; q < meds.length; q++) if (meds[q] != null && meds[q] >= 10) k = q; return k; },
          pick2 = function (q, rk, ra, v) { return q !== rk && q !== ra ? "" : (q === rk && q === ra ? badge(v, 2) : q === rk ? badge(v, 1) : badge(v, 0)); },
          badge = function (v, kind) { var L = [["Lean setup (acceptable)", "精簡配置（尚可）"], ["Ample setup", "充裕配置"], ["Lean setup, also ample", "精簡配置，亦為充裕配置"]][kind == null ? (v >= 20 ? 1 : 0) : kind];
            return '<span class="cz-inl" style="display:inline-block;font-size:16px;font-weight:700;padding:1px 8px;margin-bottom:4px;border-radius:6px;background:' + gcl(v) + ';color:#10141c">★ ' + sb(L[0], L[1]) + "</span><br>"; };
        /* David 12/31 「兩個都列出來 用點條列式 先講可行度 ex : 容量: 可容納 實測速度: 優異, 尚可, 慢」: every cell opens with capacity and measured speed */
        /* 研發部 12/31: extreme whole-GPU tok/s, extreme_1gpu_3slots_np1345_20261230 */
        var EXW = { "Qwen3.6 35B": [120, 128, 135, 153], "Gemma 4 26B": [107, 120, 124, 145], "Inkling 2 Mini": [53, 49, 54, 59], "Qwen3.8 27B": [40, 48, null, null] };
        var TSL = { "Qwen3.6 35B": [72.9, 21.7, 17.4, 14.6], "Gemma 4 26B": [71.1, 20.6, 13.7, 13.0], "Inkling 2 Mini": [32.5, 12.3, 8.3, 7.6], "Qwen3.8 27B": [21.8, 8.2, 7.0, 6.5] };
        var two2 = function (fit, md, lo) {
          var gl = md == null ? sb("not tested", "未測") : (md >= 20 ? sb("excellent ", "優異 ") : md >= 10 ? sb("acceptable ", "尚可 ") : sb("slow ", "慢 ")) + md.toFixed(1) + (lo != null && lo < 10 ? sb(" (slowest " + lo.toFixed(1) + ")", "（最慢 " + lo.toFixed(1) + "）") : "");
          return '<ul class="cz-inl" style="margin:0 0 6px 18px;padding:0;font-size:17px;font-weight:700"><li style="color:' + (fit ? "#f3ead8" : "#ef8f78") + '">' + sb("Capacity: ", "容量：") + (fit ? sb("fits", "可容納") : sb("does not fit", "放不下")) + "</li>" +
            '<li style="color:' + (md == null ? "#c9bfa9" : gcl(md)) + '">' + sb("Measured speed: ", "實測速度：") + gl + "</li></ul>"; };
        /* David 12/31 「這個應該用一個標題 不然這上下很亂」: one title over both measured tables (ivory), one gold line under it */
        /* David 12/31 「像上面就有Q:請球...」: same Q style as the slot animation; two-scenarios.js moves this block under the conclusion line */
        var zq = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; };
        var spd = '<details class="tst-q cz-spdq"><summary><b>' + zq("Q: What did the configuration above measure?", "Q：上面這個配置實測得到什麼？") + "</b><span>" + zq("Hover or click to open", "滑過或點擊展開") + '</span></summary><div class="tst-qb">' +
          /* David 1/1 「應該是上面什麼配置情況下得到以下數據以及推薦」: say which configuration the numbers belong to, then the recommendation */
          '<p class="cz-spdcf">' + sb("Configuration above: ", "上面選的配置：") + '<span class="cz-spdsel" style="color:#e8d98a"></span>' + sb(", 3 Slots per GPU → measured data and recommendation below", "・每卡 3 Slots → 下面是實測數據與推薦") + "</p>" +
          '<div class="cz-spdtab" style="display:none;gap:8px;margin:0 0 6px"><button type="button" data-spd="0" class="on" style="font-size:16px;padding:6px 14px;border:1px solid #e8d98a;background:rgba(232,217,138,.15);color:#f3ead8;cursor:pointer">' + sb("Typical · 4,608 per user", "一般・每人 4,608") + '</button><button type="button" data-spd="1" style="font-size:16px;padding:6px 14px;border:1px solid rgba(201,191,169,.4);background:transparent;color:#c9bfa9;cursor:pointer">' + sb("Extreme · 66,048 per user", "極端・每人 66,048") + "</button></div>" +
          /* David 12/30 「下面那一行看起來跟這個表格不一定有直接關係」「顏色也可以加入」: the colour key sits right above the table */
          /* David 1/2 「這邊屬於描述不要呈現在這裡 旁邊用補充說明」「這邊也放進去」: the key row keeps only the colours, ★ and the yellow frame;
             the grading rules and the test logic (moved from the slot animation) sit in 補充說明 beside it */
          '<div class="cz-spdkey">' + [["#6fdc9a", "≥20 excellent", "≥20 速度優異"], ["#e8c46a", "10–20 acceptable", "10～20 尚可"], ["#ef8f78", "<10 not recommended", "<10 不建議"]].map(function (c) { return '<span class="cz-spdk"><i class="sw" style="background:' + c[0] + '"></i><b style="color:' + c[0] + '">' + sb(c[1], c[2]) + "</b></span>"; }).join("") +
            '<span class="cz-spdk"><i class="st">★</i><b>' + sb("recommended", "推薦") + '</b></span><span class="cz-spdk"><i class="fr"></i><b>' + sb("picked above", "上面選的設定") + "</b></span>" +
            '<span class="cz-note" tabindex="0"><b class="cz-note-t">' + sb("Notes ⓘ", "補充說明 ⓘ") + '</b><span class="cz-note-p" role="note"><b class="cz-note-h">' + sb("How to read", "怎麼看") + "</b><ul>" +
            [["★ Recommended: the most users per GPU at ≥20 tok/s per user; if none, at ≥10.", "★ 推薦：每人 ≥20 tok/s 中每卡人數最多；沒有就取 ≥10。"], ["Yellow frame = the setup picked above; click a cell to change it.", "黃框＝上面選的設定；點格子可換設定。"], ["Grades use the per-user median.", "分級看每人中位數。"], ["Full load = answers while at least 80% of users were running.", "滿載＝至少 80% 的人同時在用時的回答。"], ["First token p95 ≤5 s is green.", "首字 p95 ≤5 秒為綠色。"], ["One card is 96 GB.", "一張卡 96 GB。"], ["Each cell has ≥30 requests and 0 failures.", "每格至少 30 筆、失敗 0。"]].map(function (x) { return "<li>" + sb(x[0], x[1]) + "</li>"; }).join("") + '</ul><b class="cz-note-h">' + sb("Test logic", "測試邏輯") + "</b><ol>" +
            [["Long text and chat share the same Slot; each user asks one type all run: 70% long text, 30% chat, rounded (15 × 70% = 10.5 → 11).", "長文本和對話混在同一個 Slot；每人整場只問同一種題型：70% 長文本、30% 對話，四捨五入（15 × 70%＝10.5 → 11 人）。"], ["Each user asks the next question right after an answer, no pause.", "每個人問完一題，馬上問下一題，中間沒有停頓。"], ["Questions come in question-bank order, each used once; cache off, no KV reuse.", "題目照題庫順序領，每題只用一次；cache 關閉，不重用 KV。"], ["A round ends when every user has finished at least one question; 3 rounds; at most 512 answer tokens.", "每個人都至少問完一題才算一輪，共 3 輪；每題最多回答 512 token。"], ["Speed per answer: median = median of all answers; slowest = slowest answer; answers under 100 tokens are not counted.", "速度用每一次回答算：中位數＝所有回答的中位數；最慢＝最慢的一次回答；回答少於 100 token 的不算。"], ["Each user's KV is its own block, not shared (no --kv-unified).", "每個人的 KV 各自一塊，不共用（沒有 --kv-unified）。"], ["Extreme: 64K and 16K are the scenario limits; the actual question medians are 52K and 8K.", "極端：64K、16K 是情境的上限，實際題目中位數是 52K 和 8K。"], ["Control: the 2-Slot control puts chat in one Slot and long text in the other; users never switch Slots.", "對照組：2 Slots 是一個 Slot 只放對話、一個只放長文本，人不換 Slot。"]].map(function (x) { return "<li>" + sb(x[0], x[1]) + "</li>"; }).join("") + "</ol></span></span></div>" +
          '<div data-spdp="1">' + '<p class="cz-spdh">' + sb("Extreme (chat 64K + long text 16K)", "極端情境（對話 64K＋長文本 16K）") + '<span class="cz-spdm"></span></p><div class="cz-tw"><table class="cz-tb"><thead><tr><th>' + sb("Model", "模型") + "</th>" + [1, 2, 3, 4, 5].map(function (P) { return "<th>NP " + P + "<br>" + sb("(3 Slots per GPU, " + 3 * P + " users)", "（每卡 3 Slots、共 " + 3 * P + " 人）") + "</th>"; }).join("") + "</tr></thead><tbody>" +
          /* R&D 12/30 (David 「這兩個除了 input token 不同其他是一樣的」): extreme = same design as typical, 1 GPU × 3 slots × NP, 30 / 70 mix, 66,048 per user;
             per-GPU GB is the 2.1 formula (0e0a459b) until the run; over 96 GB does not fit (red), over 86.4 GB (90%) amber */
          [["Qwen3.6 35B", 1, [70.7, 79.4, 83.7, 88.1], [[62.0, 47.4, 11.0, 71.5], [18.5, 7.4, 19.8, 80.0], [14.6, 5.4, 23.2, 84.3], [12.8, 4.9, 22.8, 88.6]]], ["Gemma 4 26B", 0, [56.3, 66.7, 72.0, 77.2], [[56.9, 41.0, 11.7, 58.7], [21.1, 8.0, 21.2, 68.7], [13.9, 4.1, 26.6, 73.7], [12.0, 4.1, 26.0, 78.7]]], ["Inkling 2 Mini", 3, [57.2, 72.0, 79.4, 86.8], [[30.4, 26.1, 45.5, 58.8], [8.5, 3.2, 57.9, 73.3], [5.7, 1.3, 67.9, 80.6], [5.1, 1.7, 78.2, 87.8]]], ["Qwen3.8 27B", 2, [63.1, 89.9, 103.3, 116.7], [[19.9, 18.1, 38.4, 62.6], [8.1, 3.4, 51.6, 89.5], null, null]]].map(function (r) {
            var gcol = function (x) { return x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"; };
            var rk = recI(r[3].map(function (m) { return m && m[0] != null ? m[0] : null; })), ra = recA(r[3].map(function (m) { return m && m[0] != null ? m[0] : null; }));
            return "<tr><th>" + r[0] + "</th>" + r[2].map(function (g, k) { var P = [1, 3, 4, 5][k], no = g > 96, m = r[3][k]; /* R&D 12/30: per-user median / slowest; chat 64K first token p95 */
              var body = m && m[0] != null ? tpsL(m[0], RNG[r[0]][1][P], EXW[r[0]] ? EXW[r[0]][k] : null) + ttL("p95", "p95", m[2]) : '<b style="color:' + (no ? "#ef8f78" : "#c9bfa9") + '">' + (no ? sb("does not fit, not run", "放不下，不跑") : sb("running", "跑中")) + "</b>";
              return "<td data-cfg='" + JSON.stringify({ i: r[1], j: 1, k: 3, p: P }) + "' style=\"cursor:pointer" + (k === rk || k === ra ? ";outline:2px dashed " + gcl(m[0]) + ";outline-offset:-4px" : "") + "\">" + pick2(k, rk, ra, m && m[0]) + two2(!no, m && m[0] != null ? m[0] : null, m ? m[1] : null) + body + hd("VRAM", "顯存") + (m && m[3] ? li("Measured", "實測", m[3].toFixed(1) + " GB" + sb(" (" + Math.round(m[3] / 0.96) + "% of a card)", "（佔一張卡 " + Math.round(m[3] / 0.96) + "%）") + (m[3] > 86.4 ? sb(" ⚠ under 10% free", " ⚠ 剩餘不到 10%") : ""), m[3] > 96 ? "#ef8f78" : m[3] > 86.4 ? "#e8c46a" : null) + li("Formula", "公式", g.toFixed(1) + " GB") : li("Formula", "公式", g.toFixed(1) + " GB", no ? "#ef8f78" : null) + li("±5% range", "±5% 區間", (g * 0.95).toFixed(1) + "～" + (g * 1.05).toFixed(1) + " GB")) + "</td>"; }).map(function (t, q) { return q === 1 ? window.czSix(sb, r[0], 1, Math.round(5 * (r[2][0] + r[2][1])) / 10) + t : t; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
          '<p class="cz-fine">' + sb("Same as typical except the length per user: 66,048 tokens (both scenarios are 1 GPU × 3 Slots, 30 / 70 mix). Memory per GPU: load-measured 12/30 (2.1 formula in brackets, all within ±5%); cells that do not fit show the formula and its ±5% range; one card is 96 GB, red = over a full card.  all 14 cells measured 12/30; Qwen3.8 runs NP 1 / 3 only. The 12/30 chat / long text separate-slot run (a comparison, not the main design) is in the test list.", "與一般只差每人長度：66,048 tokens（兩個情境都是 1 GPU × 3 Slots、30／70 混合）。每卡顯存為 12/30 載入實測（括號內為 2.1 公式，全部在 ±5% 內）；放不下的格子只有公式與 ±5% 區間；一張卡 96 GB，紅色＝超過整張卡。14 格已於 12/30 全部實測；Qwen3.8 只跑 NP 1／3。12/30「對話／長文本分開 Slot」（對照，非主設計）的實測放在配置測試清單。") + "</p></div>" +
          '<style>.cz .cz-tb .cz-inl small.zhs{display:inline;margin:0}</style><div data-spdp="0">' + '<p class="cz-spdh">' + sb("Typical (chat 4K + long text 4K)", "一般情境（對話 4K＋長文本 4K）") + '<span class="cz-spdm"></span></p>' +
          '<div class="cz-tw"><table class="cz-tb"><thead><tr><th>' + sb("Model", "模型") + "</th>" + [1, 2, 3, 4, 5].map(function (n) { return "<th>NP " + n + sb(" (3 Slots per GPU, " + 3 * n + " users)", "（每卡 3 Slots、共 " + 3 * n + " 人）") + "</th>"; }).join("") + "</tr></thead><tbody>" +
          SPD.map(function (r) { var rk = recI(r[2].map(function (c) { return c ? c[0] : null; })), ra = recA(r[2].map(function (c) { return c ? c[0] : null; })); return "<tr><th>" + r[0] + "</th>" + r[2].map(function (c, q) { return c ? "<td data-cfg='" + JSON.stringify({ i: r[1], j: 0, k: 3, p: NPS[q] }) + "' style=\"cursor:pointer" + (q === rk || q === ra ? ";outline:2px dashed " + gcl(c[0]) + ";outline-offset:-4px" : "") + "\">" + pick2(q, rk, ra, c[0]) + two2(true, c[0], TSL[r[0]] ? TSL[r[0]][q] : null) + tpsL(c[0], RNG[r[0]] && RNG[r[0]][0][NPS[q]], c[1]) + ttL("p95", "p95", c[2]) + (MEM[r[0]] ? hd("VRAM", "顯存") + li("Measured", "實測", (MEM[r[0]][q] * 1048576 / 1e9).toFixed(1) + " GB" + sb(" (" + Math.round(MEM[r[0]][q] * 1.048576 / 960) + "% of a card)", "（佔一張卡 " + Math.round(MEM[r[0]][q] * 1.048576 / 960) + "%）")) + (FMT[r[0]] ? li("Formula", "公式", (3 * (FMT[r[0]][0] + NPS[q] * FMT[r[0]][1])).toFixed(1) + " GB") : "") : "") + "</td>" : "<td>" + sb("running", "跑中") + "</td>"; }).map(function (t, q) { return q === 1 ? window.czSix(sb, r[0], 0, FMT[r[0]] ? Math.round(30 * (FMT[r[0]][0] + 2 * FMT[r[0]][1])) / 10 : null) + t : t; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + window.czSixNote(sb) +
          "</div></div></details>";
        return '<div style="border:1px solid rgba(159,216,255,.5);padding:8px 12px;margin:8px 0"><p style="font-size:18px;font-weight:700;margin:0 0 4px"><span class="cz-vf-fn">3</span> ' + bi("Memory per GPU: pick model, scenario, Slots per GPU, NP per Slot and GPUs", "每卡顯存：選模型、情境、每卡 Slot 數、每個 Slot 人數與卡數") + "</p>" +
          '<div data-ts-tubes="config"></div>' + spd + "</div>" + /* David 12/31 「看起來是兩個區塊 其實是同一件事」: the measured table sits inside the configurator box */
          '<details class="cz-vkvd"><summary>' + sb("Configuration test list", "配置測試清單") + "</summary>" + lst + "</details>"; /* David 1/1 「公式得計算請在2.1描述清楚 不是放在2.2」: formula parts left 2.2 */
      })() +
      notes([["First word, slowest request: 13.7 s (4K) to 55.8 s (16K), the worst case with 15 requests sent at once.", "首字最慢一筆：13.7 秒（4K）到 55.8 秒（16K），是 15 人同時送出的最壞情況。"],
        ["Round 1 measured; rounds 2 and 3 still to run.", "第 1 輪實測，還要補第 2、3 輪。"],
        ["Test output is 1,024 tokens (paper mean 359 [21], longer value as a stress test). Cutting it to 512 lowers KV by only about 0.3 GB per GPU at 15 users, so these figures stand.", "測試輸出 1,024 tokens（論文平均 359 [21]，壓力測試取較長值）。改成 512 時每卡 15 人的 KV 只少約 0.3 GB，記憶體數字不變。"],
        ["Measured is GPU memory after loading, three models on one GPU, 5 users per model; 8 GPUs give 768 GB (8 × 96).", "實測為載入後顯存，三個模型同一張卡、每模型 5 人；8 張卡共 768 GB（8 × 96）。"],
        ["The old formula gives 86.9–94.5 GB at 5 users per model because it adds 5 GB runtime per model (3b); the measured runtime replaces it (3d).", "舊公式在每模型 5 人時算出 86.9–94.5 GB，因為每模型多加 5 GB 開銷（3b）；改用實測開銷（3d）。"]]) +
      vfKh("3e", "Speed (formula 12): current configuration and speed", "速度（公式 12）：目前參數配置及速度") +
      '<div class="wq-cap"><table class="cz-tb cz-vmeas-t cz-vmeas-cfg"><tbody>' + cfg.map(function (c) { return "<tr><th>" + bi(c[0], c[1]) + "</th><td>" + bi(c[2], c[3]) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<div class="wq-cap"><table class="cz-tb cz-vmeas-t">' + th([["Input", "輸入"], ["1 per model (3 in all)", "每模型 1 人（共 3）"], ["3 per model (9 in all)", "每模型 3 人（共 9）"], ["5 per model (15 in all)", "每模型 5 人（共 15）"]]) +
      "<tbody>" + sp.map(function (r) { return "<tr><th>" + r[0] + "</th>" + [r[1], r[2], r[3]].map(function (a) { return "<td>" + spd(a) + " " + tag(a) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
      vfNote(["Each cell is the slowest user's tok/s: Gemma / Qwen3.6 / Qwen3.8.", "每格是最慢使用者的 tok/s：Gemma／Qwen3.6／Qwen3.8。"],
        [["Grades (set 12/28): 20 or more good, 12–20 acceptable, under 12 fail.", "分級（12/28 訂定）：20 以上優、12–20 可接受、未滿 12 不合格。"],
          ["No KV reuse: every request computed its full input (see “Is KV reused?” below).", "沒有 KV 重用：每筆都完整計算輸入（見下方「KV 會重用嗎？」）。"]]) +
      notes([["One round per cell; all 135 requests finished, 1,024 output tokens each. First word is the slowest request, not p95.", "每格 1 輪，135 筆全部成功、每筆輸出 1,024；首字是最慢一筆，不是 p95。"]],
        '<p class="cz-vmeas-nt">' + bi("Slowest first word (all requests sent at once)", "最慢首字（全部同時送出的最壞情況）") + '</p><div class="wq-cap"><table class="cz-tb cz-vmeas-t">' + th([["Input", "輸入"], ["3 in all", "共 3 人"], ["9 in all", "共 9 人"], ["15 in all", "共 15 人"]]) +
        "<tbody>" + tt.map(function (r) { return "<tr><th>" + r[0] + "</th>" + r.slice(1).map(function (v) { return '<td class="' + (parseFloat(v) <= 5 ? "cz-vm-good" : "cz-vm-warn") + '">' + v + ' s</td>'; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
        '<p><a href="live-tests.html">' + bi("Live Tests →", "Live Tests 實測紀錄 →") + "</a></p>") +
      visReuse() +
      '<div class="cz-vproof"><p class="cz-vproof-h">' + bi("Result: proof it works", "得到：證明可行") + "</p><ol>" +
      /* David 12/30 「這也是都是舊的資料」: 12/30 one-GPU 3-slot results replace the 12/28 three-models list */
      "<li>" + bi("Each GPU: one model in 3 Slots × NP 5 = 15 users (12/30).", "每張卡：同一個模型 3 Slots × NP 5＝15 人（12/30）。") + "</li>" +
      "<li>" + bi("Memory: 3 Slots × NP 1 / NP 3 measured 67.6 / 68.5 GB (Qwen3.6); NP 5 about 69 GB by the 2.1 formula (estimate).", "記憶體：3 Slots × NP 1／NP 3 實測 67.6／68.5 GB（Qwen3.6）；NP 5 依 2.1 公式約 69 GB（推估）。") + "</li>" +
      "<li>" + bi("Speed at NP 5 (median per user): Qwen3.6 22.2, Gemma 20.3 tok/s (≥20); at NP 4 Inkling 13.5, Qwen3.8 10.2.", "NP 5 速度（每人中位數）：Qwen3.6 22.2、Gemma 20.3 tok/s（≥20）；NP 4 時 Inkling 13.5、Qwen3.8 10.2。") + "</li></ol></div>" +
      /* David 12/29「測試結果跟狀態要同步到計算的 2.2 2.3」: status from data/hpe2-plan.json, the file Benchmark's Next test reads */
      "</div>";   /* David 1/2 「？？移除」: the 12/29 HPE-2 retest list (.cz-hpe2) is no longer shown here */
    /* R&D 12/29: the 12/28 run covered long documents only (4K / 8K / 16K); 64K tool calls were not in it, so 2.3 waits for the
       mixed retest (T5 / T5C) instead of showing a server count. No estimated numbers here until then. */
    var steps = [["One GPU: three models, 5 users each = 15 users; memory 60.1% / 62.3% / 66.7% of the whole GPU (4K / 8K / 16K).", "每張卡：三個模型各 5 人，共 15 人；顯存占整張卡 60.1%／62.3%／66.7%（4K／8K／16K）。"],
      ["Speed: slowest user 25.0 at 4K, 21.2 at 8K (good), 15.6 at 16K (acceptable); 12/28, one round, output forced to 1,024: retest pending.", "速度：每人最慢 4K 25.0、8K 21.2（優），16K 15.6（可接受）；12/28 單輪、輸出強制 1,024，待重測。"]];
    /* R&D 12/30 (David 「這邊應該是結論 用 xxx model 在什麼情境下能跑」「速度」「怎樣的意思是幾台」「你的卡怎麼分佈的」): conclusion table led by speed, machines per model and scenario,
       then the shared tube chart drawn for the machines the peak needs; the earlier 72-vs-100 result moves into the details */
    var sbi = function (en, zh) { return "<span>" + bi(en, zh) + "</span>"; };
    var gc = function (x) { return x >= 20 ? "#6fdc9a" : x >= 10 ? "#e8c46a" : "#ef8f78"; }, gw = function (x) { return x >= 20 ? sbi("excellent", "速度優異") : x >= 10 ? sbi("acceptable", "尚可") : sbi("not recommended", "不建議"); };
    /* R&D 12/30 18:59 (David: 「20以上」「10以下不可行」): 2.3 uses the 1 GPU × 3 slots results; 1 slot × 13 moves to the test list */
    /* R&D 12/30 conclusion (1 GPU × 3 slots, both scenarios; per-user median; single-GPU measured × 8): machines for 100 users */
    /* David 12/31 「推估的好幾台不應該這樣線性增加 應該要回到公式memory budget」「公式跟數字秀出來」「4台視32卡誒」: machines from the 2.1 memory budget at 1 GPU × 3 slots:
       NP max = floor((86.4 / 3 − weights) / (runtime per user + KV per user)), users per GPU = 3 × NP, GPUs = ceil(100 / users per GPU), machines = ceil(GPUs / 8) */
    /* David 12/31 「參照這」: same bulleted layout as the 2.2 measured table */
    var hd3 = function (en, zh) { return '<small class="cz-inl" style="display:block;font-size:16px;line-height:1.35;margin-top:4px;color:#e8d98a;font-weight:700">' + sbi(en, zh) + "</small>"; },
      li3 = function (en, zh, v, col) { return '<small class="cz-inl" style="display:block;font-size:16px;line-height:1.35;color:#c9bfa9">• ' + sbi(en + ": ", zh + "：") + '<span style="color:' + (col || "#f3ead8") + '">' + v + "</span></small>"; };
    /* David 12/31 「2.3 怎麼變跟2.2一樣」: 2.3 answers only how many machines; speed stays in 2.2 */
    /* David 12/31 「很像一機器其實可以，實際有些 model 速度慢到不行」: users per GPU come from speed, not memory — the most measured users per GPU
       (3 / 9 / 12 / 15 at 3 slots) where the slowest user is still ≥ 10 tok/s (HPE2 12/30, full-load slowest); memory is the measured load at that setup */
    var WM = [["Qwen3.6 35B", [30.8, 19.6, 100, 5.2, 68.9], [42.0, 26.3, 100, 3.8, 68.9], [21.6, 4.7, 92.7, 25.5, 80.4, "7"], [31.2, 6.3, 97.0, 19.0, 80.4, "3"]],
      ["Gemma 4 26B", [28.1, 15.4, 100, 5.6, 57.6], [43.9, 18.3, 100, 3.9, 57.6], [20.4, 4.0, 88.4, 26.3, 69.1, "12"], [27.8, 4.7, 95.9, 20.9, 69.1, "4"]],
      ["Inkling 2 Mini", [18.1, 10.1, 100, 7.2, 55.1], [22.6, 12.0, 100, 5.0, 55.1], [10.8, 1.9, 54.3, 58.0, 73.8, "46", "no"], [15.9, 2.3, 78.2, 53.1, 73.8, "22"]],
      ["Qwen3.8 27B", [12.6, 8.7, 91.4, 8.1, 53.2, "9"], [14.5, 9.2, 97.5, 5.8, 53.2, "2.5"], [8.5, 2.3, 38.4, 50.9, 89.6], [11.8, 2.6, 58.7, 45.7, 89.6, "41"]]];
    /* David 1/2 「gemma4 明明可以一台8卡」: first column = 1 machine × 8 GPUs, 15 per GPU, from the 1-GPU 3 Slots × NP 5 run (David 1/2 「用by slot的」); memory = load measured */
    var WM1 = { "Qwen3.6 35B": [[22.2, 14.6, null, 5.1, 69.5], [12.8, 4.9, null, 22.8, 88.6]], "Gemma 4 26B": [[20.3, 13.0, null, 5.1, 59.7], [12.0, 4.1, null, 26.0, 78.7]],
      "Inkling 2 Mini": [[11.5, 7.6, null, 11.6, 57.1], [5.1, 1.7, null, 78.2, 87.8]], "Qwen3.8 27B": [[9.3, 6.5, null, 13.0, 55.8], null] };
    var wgc = function (v) { return v >= 20 ? "#6fdc9a" : v >= 10 ? "#e8c46a" : "#ef8f78"; };
    /* R&D 1/1 per-cell sentence: grade by median (≥20 / 10–20 / <10), then share of answers <10 and, for extreme, first-token p95 */
    var wtag = function (k) { if (k < 0) return ""; var L = [["Lean setup (acceptable)", "精簡配置（尚可）"], ["Ample setup", "充裕配置"], ["Lean setup, also ample", "精簡配置，亦為充裕配置"]][k];
      return '<span style="display:inline-block;font-size:16px;font-weight:700;padding:1px 8px;margin-bottom:4px;border-radius:6px;background:' + (k ? "#6fdc9a" : "#e8c46a") + ';color:#10141c">★ ' + sbi(L[0], L[1]) + "</span><br>"; };
    /* David 1/2: per row, fewest GPUs that are acceptable (≥10, not "not recommended", memory ≤86.4) and fewest that stay ≥20 */
    var wpick = function (c) { var ok = function (x) { return x && x[6] !== "no" && x[0] >= 10 && x[4] <= 86.4; }, sm = function (x) { return x && x[6] !== "no" && x[0] >= 20 && x[4] <= 86.4; };
      var pa = -1, ps = -1; c.forEach(function (x, i) { if (pa < 0 && ok(x)) pa = i; if (ps < 0 && sm(x)) ps = i; }); return c.map(function (x, i) { return i === pa && i === ps ? 2 : i === ps ? 1 : i === pa ? 0 : -1; }); };
    var wcell = function (x, j, tg, one) { if (!x) return '<td class="cz-inl"><b style="color:#ef8f78">' + sbi("Over the capacity limit", "超過容量限制") + "</b></td>"; var g = x[6] === "no" ? ["Not recommended", "不建議"] /* David 1/2 「標不建議」 */ : x[0] >= 20 ? ["Fast", "速度優異"] : x[0] >= 10 ? ["OK", "尚可"] : ["Not recommended", "不建議"];
      var tail = (x[2] >= 100 ? sbi(", every answer ≥ 10", "，每次回答都 ≥10") : x[5] ? sbi(", " + x[5] + "% of answers < 10", "，" + x[5] + "% 回答 <10") : "") + (j && !one ? sbi(", first token p95 ~" + Math.round(x[3]) + " s", "，首字 p95 約 " + Math.round(x[3]) + " 秒") : "");
      return '<td class="cz-inl"' + (tg >= 0 ? ' style="outline:2px dashed ' + (tg ? "#6fdc9a" : "#e8c46a") + ';outline-offset:-4px"' : "") + ">" + wtag(tg) + '<b style="color:' + (x[6] === "no" ? "#ef8f78" : wgc(x[0])) + '">' + sbi(g[0] + " (" + x[0].toFixed(1) + ")", g[1] + "（" + x[0].toFixed(1) + "）") + "</b>" + tail +
      '<small style="display:block;font-size:16px;color:#c9bfa9">' + sbi("slowest " + x[1].toFixed(1) + " · first token " + (one ? "" : "p95 ") + x[3].toFixed(1) + " s", "最慢 " + x[1].toFixed(1) + "・首字 " + (one ? "" : "p95 ") + x[3].toFixed(1) + " 秒") + "</small>" +
      '<small style="display:block;font-size:16px;color:' + (x[4] > 86.4 ? "#e8c46a" : "#c9bfa9") + '">' + x[4].toFixed(1) + " GB" + (x[4] > 86.4 ? sbi(" ⚠ over the 86.4 limit", " ⚠ 超過上限 86.4") : "") + "</small></td>"; };
    var wtab = function (j, en, zh) { return '<p style="font-size:17px;font-weight:700;color:#e8d98a;margin:10px 0 4px">' + sbi(en, zh) + '</p><div class="cz-tw"><table class="cz-tb"><thead><tr><th>' + sbi("Model", "模型") + "</th><th>" + sbi("100 users: 1 machine × 8 GPUs (15 per GPU, 1 GPU measured)", "100 人：1 台 8 卡（每卡 15 人，單卡實測）") + "</th><th>" + sbi("100 users: 8 GPUs + 4 GPUs (this 8-GPU machine takes 70)", "100 人：8 卡＋4 卡（這台 8 卡承擔 70 人）") + "</th><th>" + sbi("100 users: 2 machines × 8 GPUs (50 each)", "100 人：2 台 8 卡（每台 50 人）") + "</th></tr></thead><tbody>" +
      WM.map(function (r) { var o = WM1[r[0]][j], tg = wpick([o, r[1 + 2 * j], r[2 + 2 * j]]); return "<tr><th>" + r[0] + "</th>" + wcell(o, j, tg[0], 1) + wcell(r[1 + 2 * j], j, tg[1]) + wcell(r[2 + 2 * j], j, tg[2]) + "</tr>"; }).join("") + "</tbody></table></div>"; };
    var wm = '<p style="font-size:17px;margin:6px 0 4px">' + sbi("70%: 70 of the 100 users on the 8-GPU machine, whole machine measured 12/31; the other 30 on 4 GPUs is lighter (7.5 vs 8.75 per GPU). 50%: two 8-GPU machines, 50 users each, whole machine measured 12/31.", "70%：100 人的 70% 放 8 卡那台，12/31 整台實測；另外 30 人放 4 卡，每卡 7.5 人，比 8.75 人輕。50%：兩台 8 卡各 50 人，12/31 整台實測。") + "</p>" +
      wtab(0, "Typical (chat 4K + long text 4K)", "一般情境（對話 4K＋長文本 4K）") + wtab(1, "Extreme (chat 64K + long text 16K)", "極端情境（對話 64K＋長文本 16K）") +
      '<p style="font-size:16px;color:#c9bfa9;margin:6px 0 0">' + sbi("Per GPU 3 Slots × NP 3, one model on all 8 GPUs, cache off, 3 rounds, 0 failures; speed per user over answers ≥ 100 tokens.", "每卡 3 Slots × NP3，一個模型占 8 卡，cache 關，3 輪，失敗 0；每人速度只算輸出 ≥100 tokens 的回答。") + "</p>" +
      '<p style="font-size:16px;color:#c9bfa9;margin:4px 0 0"><b>' + sbi("Notes", "備註") + "</b>" + sbi(": extreme 70 users is faster than one GPU because 21 chat users cannot be spread evenly over 8 GPUs, so 3 GPUs have one chat user fewer; GPUs with the same mix as one GPU are within ±10%. 50 users is slower than one GPU because typical answers fall into two groups, long-text-only (faster) and mixed with chat (slower); the whole machine has fewer of the faster group, so the median is lower.", "：極端 70 人比單卡快，是因為 21 位對話者沒辦法平均分到 8 張卡，有 3 張卡少 1 位對話；和單卡組成相同的卡，速度差在 ±10% 內。50 人比單卡慢，是因為一般情境的回答分成兩群：只有長文本的較快、混了對話的較慢；整台時快的那群比例較低，所以中位數較低。") + "</p>";
    /* David 1/1 「我不要這種亂推的」「根本不準」: single-GPU × 8 machine counts removed; 2.3 shows only the measured whole machine */
    /* David 1/2 「這邊應該就是每個model兩種情境配置的機器數跟卡數」「會有兩種建議」「一個是尚可 一個是即使巔峰也順的配置」:
       conclusion first: per model and scenario, machines and GPUs for ① fewest machines (≥10 tok/s) and ② smooth at peak (≥20 tok/s).
       Typical = the PRO6000 machine card (Qwen3.6 / Gemma from the 1-GPU test, others from the 12/31 whole machine); extreme = the 12/31 whole-machine table below
       (fewest GPUs not "not recommended" and within 86.4 GB). No measured setup → "to be tested" / "no setup", never an estimate. */
    var C23 = [["Qwen3.6 35B", [["1 machine · 8 GPUs", "1 台・8 卡", "1 × 8", 22.2, ["1 GPU measured", "單卡實測"]], "same"], [["2 machines · 12 GPUs", "2 台・12 卡", "8 + 4", 21.6, ["whole machine 12/31", "整台 12/31 實測"]], "same"]],
      ["Gemma 4 26B", [["1 machine · 8 GPUs", "1 台・8 卡", "1 × 8", 20.3, ["1 GPU measured", "單卡實測"]], "same"], [["1 machine · 8 GPUs", "1 台・8 卡", "1 × 8", 12.0, ["1 GPU measured, 78.7 GB", "單卡實測，78.7 GB"]], ["2 machines · 12 GPUs", "2 台・12 卡", "8 + 4", 20.4, ["whole machine 12/31", "整台 12/31 實測"]]]],
      ["Inkling 2 Mini", [["2 machines · 12 GPUs", "2 台・12 卡", "8 + 4", 18.1, ["whole machine 12/31", "整台 12/31 實測"]], ["2 machines · 16 GPUs", "2 台・16 卡", "2 × 8", 22.6, ["whole machine 12/31", "整台 12/31 實測"]]],
        [["2 machines · 16 GPUs", "2 台・16 卡", "2 × 8", 15.9, ["whole machine 12/31; 8 + 4 not recommended", "整台 12/31 實測；8＋4 不建議"]], ["tbt", "no measured setup reaches 20", "沒有實測配置達到 20"]]],
      ["Qwen3.8 27B", [["2 machines · 12 GPUs", "2 台・12 卡", "8 + 4", 12.6, ["whole machine 12/31", "整台 12/31 實測"]], ["tbt", "no measured setup reaches 20 (2 × 8: 14.5)", "沒有實測配置達到 20（2×8 為 14.5）"]],
        [["none", "memory 89.6 GB over the 86.4 GB limit", "顯存 89.6 GB 超過上限 86.4"], ["none", "memory 89.6 GB over the 86.4 GB limit", "顯存 89.6 GB 超過上限 86.4"]]]];
    var c23c = function (x, prev) {
      if (x === "same") x = prev;
      if (x[0] === "tbt" || x[0] === "none") return '<td class="cz-inl"><b style="font-size:20px;color:' + (x[0] === "none" ? "#ef8f78" : "#e8c46a") + '">' + sbi(x[0] === "none" ? "No setup" : "To be tested", x[0] === "none" ? "無可行配置" : "待實測") + '</b><small style="display:block;font-size:16px;color:#c9bfa9">' + sbi(x[1], x[2]) + "</small></td>";
      return '<td class="cz-inl"><b style="font-size:20px;color:#f3ead8">' + sbi(x[0], x[1]) + '</b><small style="display:block;font-size:16px;color:#c9bfa9">' + x[2] + " · " + '<span style="color:' + wgc(x[3]) + '">' + x[3].toFixed(1) + " tok/s</span> · " + sbi(x[4][0], x[4][1]) + "</small></td>"; };
    var c23 = '<p style="font-size:17px;font-weight:700;color:#e8d98a;margin:6px 0 4px">' + sbi("Conclusion: machines and GPUs for 100 users (peak)", "結論：100 人（巔峰）要幾台、幾張卡") + "</p>" +
      '<div class="cz-tw"><table class="cz-tb"><thead><tr><th rowspan="2">' + sbi("Model", "模型") + '</th><th colspan="2">' + sbi("Typical (chat 4K + long text 4K)", "一般情境（對話 4K＋長文本 4K）") + '</th><th colspan="2">' + sbi("Extreme (chat 64K + long text 16K)", "極端情境（對話 64K＋長文本 16K）") + "</th></tr><tr>" +
      [0, 1].map(function () { return "<th>" + sbi("① Lean setup (≥10 tok/s)", "① 精簡配置（≥10 tok/s）") + "</th><th>" + sbi("② Ample setup (≥20 tok/s)", "② 充裕配置（≥20 tok/s）") + "</th>"; }).join("") + "</tr></thead><tbody>" +
      C23.map(function (r) { return "<tr><th>" + r[0] + "</th>" + c23c(r[1][0]) + c23c(r[1][1], r[1][0]) + c23c(r[2][0]) + c23c(r[2][1], r[2][0]) + "</tr>"; }).join("") + "</tbody></table></div>" +
      '<p style="font-size:16px;color:#c9bfa9;margin:4px 0 10px">' + sbi("tok/s = median per user. 8 + 4: the 4-GPU part (30 users) is not measured on its own. Extreme first token p95 is about 19–53 s in every setup (table below). Measured tables below.", "tok/s＝每人中位數。8＋4：承擔 30 人的 4 卡部分沒有單獨實測。極端情境每種配置的首字 p95 約 19～53 秒（見下表）。實測表在下面。") + "</p>";
    var s3 = '<div class="cz-vmeas-p cz-vmeas-rec"><h4>' + /* David 1/2 「各模型不同情境建議配置」; each cell already names its source (1 GPU / whole machine 12/31) */ bi("2.3 Recommended setup per model and scenario", "2.3 各模型不同情境建議配置") + "</h4>" +
      c23 + wm + "</div>";
    return '<div class="cz-vmeas" id="vis500p1">' + [s1, s2, s3].map(fold).join("") + "</div>";
  }
  /* PRO6000-HPE-2 retest status (shared with benchmark-hub.html Next test). Numbers appear only when R&D has checked them and put them in res. */
  var HPE2 = null, hbi = function (en, zh) { return en + '<small class="zhs">' + zh + "</small>"; }, HPE2L = { todo: ["To be tested", "待測"], run: ["Testing", "測試中"], done: ["Done", "完成"] };
  function hpe2St(o) { o = o || { st: "todo" }; var t = HPE2L[o.st] || HPE2L.todo;
    return '<b class="cz-hst ' + (o.st || "todo") + '">' + hbi(t[0] + (o.prog ? " · " + o.prog[0] : ""), t[1] + (o.prog ? "・" + o.prog[1] : "")) + "</b>" + (o.res ? " " + hbi(o.res[0], o.res[1]) : ""); }
  /* 2.2 estimate for one GPU of HPE-2: the 2.1 formula (modelBudget) summed over the three models, context = llama.cpp ctx-size per model (R&D 12/29) */
  function hpe2Est(ctx) {
    var all = [].concat(C.MODELS || [], C.VIS_MODELS || [], C.GEMMA26 ? [C.GEMMA26] : []), t = 0;
    var wk = 0; ["gemma4-26b", "qwen36-35b", "qwen38-27b"].forEach(function (id) { var m = all.filter(function (x) { return x.id === id; })[0];
      if (m) { var b = C.modelBudget(m, { quant: "q4km", context: ctx, concurrent: 1, kvBits: 16, runtimeGB: RUNTIME, headroomPct: HEAD }); t += b.total; wk += b.weights + b.kv; } });
    return { total: t.toFixed(1), wkv: wk.toFixed(1) };
  }
  function hpe2Fill() {
    if (!HPE2) return;
    [].forEach.call(document.querySelectorAll(".cz-hpe2:not([data-done])"), function (el) {
      el.setAttribute("data-done", "1");
      var C = HPE2.cases || {}, NUM = ["①", "②", "③", "④", "⑤", "⑥"], h = '<p class="cz-hpe2-h">' + hbi("12/29 retest (PRO6000-HPE-2)", "12/29 重測（PRO6000-HPE-2）") + "</p><ul>";
      if (el.getAttribute("data-k") === "c22") {
        h += NUM.map(function (x, i) { var c = C[i + 1] || {};
          return "<li>" + x + " " + hpe2St(c) + (c.mem != null ? [].concat(c.mem).map(function (mv, q) { var cx = (c.ctx || [])[q], e = cx ? hpe2Est(cx) : null;
            return '<br><span class="cz-hmem">' + (c.ctx_note && c.ctx.length > 1 ? hbi(String(c.ctx_note[0]).split(" / ")[q] + " ", String(c.ctx_note[1]).split("／")[q] + " ") : "") +
              hbi("Measured " + Number(mv).toFixed(1) + " GB", "實測 " + Number(mv).toFixed(1) + " GB") + "</span>" +
              (e ? hbi("｜", "｜") + '<span class="cz-hwk">' + hbi("Weights + KV " + e.wkv + " GB", "權重＋KV " + e.wkv + " GB") + "</span>" + hbi("｜", "｜") + '<span class="cz-hest">' +
                hbi("Planning value, with runtime and " + HEAD + "% headroom: " + e.total + " GB", "規劃值（含 runtime 與 " + HEAD + "% 餘量）" + e.total + " GB") + "</span>" : "") +
              hbi(" per GPU", "／卡"); }).join("") : "") + "</li>"; }).join("") + "</ul>" +
          '<p class="cz-fine">' + hbi("One GPU, three models on it, 3 rounds per cell; R&D recomputed every request (0 failures, 0 cache-rule breaks). Measured ≈ weights + KV + about 1 GB per model; the planning value adds a safety margin. Planning value = the 2.1 formula: each model's (weights + KV + runtime) × (1 + headroom), KV from each model's llama.cpp ctx at the largest users tested. Measured = nvidia-smi peak, in GB (10⁹ bytes).",
            "單卡、三個模型同卡、每格 3 輪；研發部從每筆請求重算（0 失敗、0 違反 cache 規則）。實測 ≈ 權重＋KV＋每模型約 1 GB；規劃值多留的是安全餘量。規劃值＝2.1 同一套公式：三個模型各自（權重＋KV＋runtime）×（1＋餘量），KV 用各模型 llama.cpp ctx（測到的最大人數）。實測是 nvidia-smi 峰值，單位 GB（10⁹ bytes）。") + "</p>";
      } else {
        /* colors from HPE2.grades (set 12/28): tok/s >=20 green, 12-20 amber, <12 red; first token <=5 s green, >5 s amber */
        var G = HPE2.grades || { tok: [20, 12], ttft: [5] }, gk = function (v) { return v >= G.tok[0] ? "g" : v >= G.tok[1] ? "o" : "r"; };
        h += (HPE2.runs7 || []).filter(function (r) { return r.st !== "cancel"; }).map(function (r) {
          var lv = (r.lv || []).map(function (x) {
            if (x.rerun) return '<br><span class="cz-h7">' + hbi(x.n + " at once: rerunning", x.n + " 人同時：重跑中") + (x.why ? hbi(" (" + x.why[0] + ")", "（" + x.why[1] + "）") : "") + "</span>";
            return '<br><span class="cz-h7">' + hbi(x.n + " at once" + (x.partial ? " (" + x.rounds + " rounds so far)" : "") + ": ", x.n + " 人同時" + (x.partial ? "（目前 " + x.rounds + " 輪）" : "") + "：") +
              '<b class="' + (x.ttft <= G.ttft[0] ? "g" : "o") + '">' + hbi("first token p95 " + x.ttft + " s", "首字 p95 " + x.ttft + " 秒") + "</b>" + hbi("｜", "｜") +
              '<b class="' + gk(x.tok100) + '">' + (x.tok != null ? hbi("slowest " + x.tok100.toFixed(1) + " tok/s (≥100 tokens; all " + x.tok.toFixed(1) + ")", "每人最慢 " + x.tok100.toFixed(1) + " tok/s（≥100 token；全部 " + x.tok.toFixed(1) + "）") : hbi("slowest " + x.tok100.toFixed(1) + " tok/s (≥100 tokens)", "每人最慢 " + x.tok100.toFixed(1) + " tok/s（≥100 token）")) + "</b>" + hbi("｜", "｜") +
              hbi(x.pct + "% ≥20 tok/s｜" + x.mem.toFixed(1) + " GB per GPU｜" + x.fail + " failed of " + x.req.toLocaleString("en-US"), "≥20 tok/s 佔 " + x.pct + "%｜" + x.mem.toFixed(1) + " GB／卡｜" + x.fail + " 失敗（" + x.req.toLocaleString("en-US") + " 筆）") + "</span>" + (x.note ? '<br><span class="cz-fine">' + hbi(x.note[0], x.note[1]) + "</span>" : ""); }).join("");
          /* whole-machine comparison with direct (R&D): worse = red with the % change */
          if (r.whole) lv += (r.whole.rows || []).map(function (w) { var val = Array.isArray(w.l) ? hbi(w.l[0], w.l[1]) : w.l, bs = r.whole.base || ["direct", "直連"],
              k = /^p\d/.test(w.k) ? (parseFloat(w.l) <= G.ttft[0] ? "g" : "o") : "r";  /* first token by grades: green <=5 s, else amber, never red (set 12/28) */
            return '<br><span class="cz-h7">' + hbi(w.en + ": " + bs[0] + " " + w.d + " → ", w.zh + "：" + bs[1] + " " + w.d + " → ") + '<b class="' + k + '">' + val + (w.pct != null ? "（" + String(w.pct).replace("-", "−") + "%）" : "") + "</b></span>"; }).join("");
          if (r.notes) lv += r.notes.slice(0, 1).map(function (t) { return '<br><span class="cz-fine">' + hbi(t[0], t[1]) + "</span>"; }).join("");
          return "<li>" + (r.lbl ? hbi("⑦ " + r.lbl[0], "⑦ " + r.lbl[1]) : hbi("⑦ Peak 100 users · " + r.en, "⑦ 巔峰 100 人・" + r.zh)) + " " + hpe2St(r) + lv + "</li>"; }).join("") +
          /* ⑨ is a worst-case reference only (R&D 12/29): not used for the machine count; first token amber (no red), tok/s per grades */
          /* ⑧ daily-use reference (R&D 12/29): not used for the machine count either */
          ((C[8] || {}).st === "done" ? '<li class="cz-h7">' + hbi("Daily-use reference (⑧): 100 people using it over time, at most 13 requests running at once; ", "日常參考（⑧）：100 人陸續使用，同時在跑最多 13 個請求，") +
            '<b class="g">' + hbi("first-token p95 0.9 s, all ≥20 tok/s.", "首字 p95 0.9 秒、全部 ≥20 tok/s。") + "</b></li>" : "") +
          ((C[9] || {}).st === "done" ? '<li class="cz-h7">' + hbi("Worst-case reference (⑨): all 100 send their last question at once, cache off; ", "最壞情況參考（⑨）：100 人同時送出最後一題、cache 全關，") +
            '<b class="o">' + hbi("first-token p95 ≈24 s,", "首字 p95 約 24 秒，") + "</b> " + '<b class="' + gk(6) + '">' + hbi("slowest users 6–10 tok/s", "最慢的人 6～10 tok/s") + "</b>" +
            hbi("; machine planning still follows ⑦.", "；機台規劃仍以 ⑦ 為準。") + "</li>" : "") + "</ul>" +
          '<p class="cz-fine">' + hbi("8 GPUs × 3 models × 5 Slots; per 100 users 70 long-document, 30 tool tasks; first token = worst of 3 rounds. Read speed from the ≥100-token value: the all-requests slowest is pulled down by very short tool replies. LiteLLM and LiteLLM + Redis are added when tested. The direct run used only new questions, none repeated.",
            "8 卡 × 3 模型 × 5 Slots；每 100 人 70 人長文本、30 人工具任務；首字取 3 輪最差一輪。速度看 ≥100 token 那個值：全部請求的最慢值被很短的工具回應拉低。LiteLLM、LiteLLM＋Redis 測到再補。直連組全部用新題目，沒有重複。") + "</p>";
      }
      el.innerHTML = h;
    });
  }
  fetch("data/hpe2-plan.json?nc=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    HPE2 = j; hpe2Fill(); if (j && window.MutationObserver) new MutationObserver(hpe2Fill).observe(document.body, { childList: true, subtree: true }); }, function () {});
  function renderWorkforce(data, toNP) {
    var tool = window.InputTokenSizing, ids = picked();
    var models = ids.map(function (id) { return MODELS.find(function (model) { return model.id === id; }); });
    var phases = [1, 2].map(function (number) {
      var count = people(number);
      return { number: number, people: count, np: count ? toNP(count) : 0 };
    });
    var mix = tool.workload(data);
    var results = tool.calculate(C, mix, phases, models, {
      gpuGB: CAP, perMachine: GPU_PER, quant: QUANT, kvBits: KVB,
      runtimeGB: RUNTIME, headroomPct: HEAD, modelShares: weights(ids)
    });
    var selected = results.find(function (phase) { return phase.number === PHASE; }) || results[0];
    var output = tool.liveMachines(results, levelOf);
    $("#czMem").innerHTML = selected ? tool.liveMemory(selected) : MSG;
    $("#czChk").innerHTML = "";
    $("#czPlan").innerHTML = output || MSG;
    $("#czWhy").innerHTML = "";
    $("#czRec").innerHTML = "";
    $("#czDash").innerHTML = '<p class="cz-dh">Result<small class="zhs">結果</small></p>' +
      results.map(function (phase) {
        var count = phase.totals[1], level = count && levelOf(count.gpus, count.machines);
        if (phase.number === 2) return '<div class="cz-phr cz-phoff" aria-disabled="true"><span>Phase 2</span><span>Next stage<small class="zhs">下一階段</small></span></div>';
        return '<button type="button" class="cz-phr' + (phase === selected ? ' on' : '') + '" data-ph="' + phase.number + '">' +
          '<span>Phase ' + phase.number + ' · NP ' + phase.np + '</span><span>' +
          (level ? level.en + ' × ' + level.n + ' 台' : '單卡配置不可用') + '</span></button>';
      }).join("") +
      (results.length ? '<p class="cz-warn">NP ' + PLAN.cHi + ' per GPU, estimate<small class="zhs">以每卡 NP ' + PLAN.cHi + ' 估算（單卡階梯實測）</small></p><a class="cz-dl" href="#machines">See GPU and machine counts<small class="zhs">看 GPU 與台數</small> ↓</a>' : MSG);
  }
  function render() {
    var n = np();
    var n1 = people(1), n2 = people(2), f = function (v) { return Math.max(1, Math.ceil(v * peak() / 100)); };
    out.textContent = (n1 ? "Phase 1 " + n1 + " × " + peak() + "% = NP " + f(n1) : "—") + (n2 ? " · Phase 2 " + n2 + " × " + peak() + "% = NP " + f(n2) : "") + (n1 && !Number(pk.value) && caseOn() ? " · Phase 1 normal " + CASE.normal + "% = NP " + Math.ceil(n1 * CASE.normal / 100) : "");
    drawCase(); drawScn(); drawMods();
    var mixed = workforceMode();
    $$("#memory .cz-open, #machines .cz-open, #machines .cz-other").forEach(function (el) { el.hidden = Boolean(mixed); });
    if (mixed) { renderWorkforce(mixed, f); drawPlanTables(); return; }
    var list = n ? budgets() : [], pl = n ? plan(list) : null, sc = scn();
    /* questions are not all the same length: also size for the short end of the scenario; we recommend the long (safe) end */
    if (pl && sc.lo && TESTED_LEN(sc.lo) !== TESTED_LEN(sc.k)) { var ps = plan(list, sc.lo); pl.alt = { k: TESTED_LEN(sc.lo) / 1024, people: ps.setPeople, machines: ps.machines }; }
    drawMem(list); drawChecks(list, pl); drawPlan(pl); drawRec(list); drawDash(list, pl); drawPlanTables();
  }
  window.addEventListener("aiso-scn", function () { render(); });
  window.addEventListener("aiso-workforce", function () { render(); });
  /* load every PRO6000 speed source; redraw as each arrives */
  SRC.forEach(function (src) { fetch(src.file).then(function (r) { return r.json(); }).then(function (d) { src.rows = src.pick.call(src, d); render(); }).catch(function () {}); });

  $("#czDash").addEventListener("click", function (e) { var b = e.target.closest("[data-ph]"); if (!b || e.target.closest(".cz-tip")) return; PHASE = 1; render(); });   /* Phase 2 not evaluated (set 12/28) */
  $("#czPlanT").addEventListener("click", function (e) {
    var b = e.target.closest("[data-vm]"); if (!b) return;
    var n = Number(b.dataset.people), s = vmSelected(n), id = b.dataset.vm, k = s.indexOf(id); if (k >= 0) { if (s.length > 1 || n < 4000) s.splice(k, 1); } else s.push(id);
    write(vmKey(n), vmIds(n).filter(function (x) { return s.indexOf(x) >= 0; }).join(",") || "none"); render();
  });
  /* Summary cards jump to their section (David 2026-12-07); no hash change, so the phase router is not touched */
  function goPart(e) { var c = e.target.closest(".cz-vpart[data-go]"); if (!c || e.target.closest(".cz-dot") || e.target.closest(".cz-v3old")) return false; var t = document.getElementById(c.dataset.go); if (t) t.scrollIntoView({ block: "start" }); return true; }
  $("#czPlanT").addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".cz-vpart[data-go]")) { e.preventDefault(); goPart(e); } });
  var planClick = function (e) { var cn = e.target.closest(".cz-cn"); if (cn) { e.preventDefault(); var li = document.getElementById(cn.getAttribute("href").slice(1)); if (li) { var fold = li.closest("details"); if (fold && !fold.open) fold.open = true; li.scrollIntoView({ block: "center" }); li.classList.remove("hit"); void li.offsetWidth; li.classList.add("hit"); } return; } if (goPart(e)) return; if (e.target.closest("#czVmixReset")) { try { localStorage.removeItem(VMIX); } catch (x) {} drawPlanTables(); } if (e.target.closest("#czVteamReset")) { try { localStorage.removeItem(VTEAM); } catch (x) {} drawPlanTables(); } };
  $("#czPlanT").addEventListener("click", planClick); if ($("#czUseMix")) $("#czUseMix").addEventListener("click", planClick);
  window.addEventListener("aiso-workforce", function () { if (!$("#plan").hidden) drawPlanTables(); });
  var planChange = function (e) {
    if (e.target.classList.contains("cz-vteam")) { var ot = {}; try { ot = JSON.parse(localStorage.getItem(VTEAM) || "{}") || {}; } catch (x) {} var v = Math.max(0, Math.min(100, Number(e.target.value) || 0)); ot["p" + e.target.dataset.ph] = e.target.dataset.k === "Eng long" ? v : 100 - v; try { localStorage.setItem(VTEAM, JSON.stringify(ot)); } catch (x) {} drawPlanTables(); return; }
    if (e.target.classList.contains("cz-vmix")) { var o = {}; try { o = JSON.parse(localStorage.getItem(VMIX) || "{}") || {}; } catch (x) {} $$("#czUseMix .cz-vmix, #czPlanT .cz-vmix").forEach(function (i) { o[i.dataset.k] = Math.max(0, Number(i.value) || 0); }); try { localStorage.setItem(VMIX, JSON.stringify(o)); } catch (x) {} drawPlanTables(); return; }
    if (e.target.classList.contains("cz-vcat")) { var ph = VPH[Number(e.target.dataset.ph) - 1]; ph.cat = e.target.value; try { localStorage.setItem("aiso.visCat" + ph.n, ph.cat); } catch (x) {} drawPlanTables(); return; }
    if (e.target.id !== "czPlanR") return; PLAN.ratio = Number(e.target.value); try { localStorage.setItem(PR, String(PLAN.ratio)); } catch (x) {} drawPlanTables(); };
  $("#czPlanT").addEventListener("change", planChange); if ($("#czUseFirst")) { $("#czUseFirst").addEventListener("change", planChange); $("#czUseFirst").addEventListener("click", planClick); } if ($("#czUseMix")) $("#czUseMix").addEventListener("change", planChange);
  $("#czScn").addEventListener("click", function (e) { var b = e.target.closest(".cz-sc"); if (!b) return; write(S, b.dataset.id); render(); });
  $("#czQuant").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; QUANT = b.dataset.q === "q8" ? "q8" : "q4km"; write(Q, QUANT); render(); });
  $("#czMode").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; write(MM, b.dataset.m); write(M, JSON.stringify(picked())); render(); });
  $("#czMods").addEventListener("change", function (e) {
    var inp = e.target.closest("[data-share]"); if (!inp) return;
    var o = shareMap(), ids = picked(), w = weights(ids);
    ids.forEach(function (id, i) { if (!(Number(o[id]) > 0)) o[id] = w[i] * 100 / w.reduce(function (a, b) { return a + b; }, 0); });
    o[inp.dataset.share] = Math.min(100, Math.max(1, Number(inp.value) || 1)); write(SH, JSON.stringify(o)); render();
  });
  $("#czMods").addEventListener("click", function (e) {
    var sh = e.target.closest("[data-sh]");
    if (sh) { var ids = picked(), o = shareMap(); ids.forEach(function (id, i) { o[id] = sh.dataset.sh === "even" ? 1 : (i === 0 ? 80 : 20 / (ids.length - 1)); }); write(SH, JSON.stringify(o)); render(); return; }
    var b = e.target.closest(".cz-mod"); if (!b) return;
    var ids = picked(), id = b.dataset.id;
    if (mode() === "single") ids = [id];
    else if (ids.indexOf(id) >= 0) { if (ids.length > 1) ids = ids.filter(function (x) { return x !== id; }); }
    else ids = ids.concat(id);
    write(M, JSON.stringify(ids)); render();
  });
  function put() { var n = Math.round(Number(pe.value)), n2 = Math.round(Number(pe2.value)), p = Number(pk.value); if (n2 >= 1 && n2 <= 100000) write(P2, n2); else if (pe2.value === "") write(P2, null); if (n >= 1 && n <= 100000) write(P, n); else if (pe.value === "") write(P, null); if (p > 0 && p <= 100) write(K, p); else if (pk.value === "") write(K, null); render(); }
  /* David 2026-12-01: the scenario starts from 500 people until someone types another number */
  function pull() { pe.value = Number(read(P)) || pe.value || 500; pe2.value = Number(read(P2)) || pe2.value || 4000; if (Number(read(K))) pk.value = Number(read(K)); render(); }
  pull(); pe.addEventListener("input", put); pe2.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull);
  /* David 12/30「這邊應該是點擊可以跳到下方細節」: a number in a use-case cell opens its test case in the list below */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.cz-vjump"); if (!a) return;
    var t = document.getElementById("plan-case-" + a.dataset.case); if (!t) return;
    e.preventDefault();
    for (var x = t; x; x = x.parentElement) if (x.tagName === "DETAILS") x.open = true;
    t.scrollIntoView({ block: "center", behavior: "smooth" });
    t.classList.add("cz-vflash"); setTimeout(function () { t.classList.remove("cz-vflash"); }, 1600);
  });
})();
/* R&D 12/30: a row of the 2.3 conclusion table switches the shared tube chart (two-scenarios.js) to that model and scenario */
document.addEventListener("click", function (e) { var tr = e.target.closest && e.target.closest(".cz-23t tr[data-ti]"); if (!tr || !window.TSTubes) return; window.TSTubes.sync(+tr.dataset.ti, +tr.dataset.tj); var t = document.querySelector(".cz-23tubes"); if (t) t.scrollIntoView({ block: "nearest", behavior: "smooth" }); });

/* 配置測試清單: a row click switches the shared configurator */
/* David 12/31 「請球那個放到這下面」: order is pickers → conclusion → Q measured → Q slots; move the measured Q into the configurator slot */
setInterval(function () { document.querySelectorAll(".tst-meas").forEach(function (m) { if (m.querySelector(".cz-spdq")) return; var q = document.querySelector(".cz-spdq"); if (!q) return; m.appendChild(q);
  if (!q.dataset.hv) { q.dataset.hv = "1"; q.querySelector("summary").addEventListener("mouseenter", function () { if (!q.open && matchMedia("(hover:hover)").matches) q.open = true; }); } }); }, 400);
document.addEventListener("click", function (e) { var tr = e.target.closest && e.target.closest("[data-cfg]"); if (!tr || !window.TSTubes || !window.TSTubes.setConfig) return; window.TSTubes.setConfig(JSON.parse(tr.getAttribute("data-cfg"))); var sec = tr.closest(".cz-vmeas-p"), h = (sec && sec.querySelector("[data-ts-tubes=config]")) || document.querySelector("[data-ts-tubes=config]"); if (h && !tr.closest(".cz-23t")) h.scrollIntoView({ behavior: "smooth", block: "start" }); });

document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-spd]"); if (!b) return; var w = b.parentElement, v = b.getAttribute("data-spd");
  w.querySelectorAll("[data-spd]").forEach(function (x) { var on = x === b; x.style.borderColor = on ? "#e8d98a" : "rgba(201,191,169,.4)"; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; });
  var p = w.parentElement; p.querySelectorAll("[data-spdp]").forEach(function (d) { d.hidden = d.getAttribute("data-spdp") !== v; });
  if (window.TSTubes && window.TSTubes.setConfig) window.TSTubes.setConfig({ j: v === "1" ? 1 : 0 }); }); /* David 12/31: switching typical / extreme only changes the scenario, never the GPU count */
/* 2.1 typical / extreme switch (data-cz21 buttons, data-cz21p panels inside the same box) */
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-cz21n]"); if (!b) return; var v = b.getAttribute("data-cz21n"), box = b.parentElement.parentElement;
  box.querySelectorAll("[data-cz21n]").forEach(function (x) { var on = x === b; x.style.borderColor = on ? "#e8d98a" : "rgba(201,191,169,.4)"; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; });
  box.querySelectorAll("[data-cz21g]").forEach(function (d) { d.hidden = d.getAttribute("data-cz21g") !== v; });
  box.querySelectorAll("[data-cz21nc]").forEach(function (c) { c.style.boxShadow = c.getAttribute("data-cz21nc") === v ? "inset 0 0 0 2px #e8d98a" : ""; }); });
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-cz21]"); if (!b) return; var v = b.getAttribute("data-cz21"), box = b.parentElement.parentElement;
  box.querySelectorAll("[data-cz21]").forEach(function (x) { var on = x === b; x.style.borderColor = on ? "#e8d98a" : "rgba(201,191,169,.4)"; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; });
  box.querySelectorAll("[data-cz21p]").forEach(function (d) { d.hidden = d.getAttribute("data-cz21p") !== v; }); });
/* 2.1 model switch (data-cz21m buttons, data-cz21mp rows inside the same box) */
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-cz21m]"); if (!b) return; var v = b.getAttribute("data-cz21m"), box = b.parentElement.parentElement;
  box.querySelectorAll("[data-cz21m]").forEach(function (x) { var on = x === b; x.style.borderColor = on ? "#e8d98a" : "rgba(201,191,169,.4)"; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; });
  box.querySelectorAll("[data-cz21mp]").forEach(function (d) { d.hidden = d.getAttribute("data-cz21mp") !== v; }); });
/* model switch shared by the Phase 1 servers card (data-czrd) and the routing diagram (data-czr8): same model order, clicking either sets both */
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-czrd],[data-czr8]"); if (!b) return; var v = b.getAttribute("data-czrd") || b.getAttribute("data-czr8");
  document.querySelectorAll("[data-czrd],[data-czr8]").forEach(function (x) { var on = (x.getAttribute("data-czrd") || x.getAttribute("data-czr8")) === v; x.style.borderColor = on ? "#e8d98a" : "rgba(201,191,169,.4)"; x.style.background = on ? "rgba(232,217,138,.15)" : "transparent"; x.style.color = on ? "#f3ead8" : "#c9bfa9"; });
  document.querySelectorAll("[data-czrdp],[data-czr8p]").forEach(function (d) { d.hidden = (d.getAttribute("data-czrdp") || d.getAttribute("data-czr8p")) !== v; }); });
