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
  links.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var s = document.getElementById(a.dataset.t); if (s) { frames.forEach(open); target = a.dataset.t; until = Date.now() + 3000; s.scrollIntoView({ block: "start" }); history.replaceState(null, "", "#" + a.dataset.t); } }); });
  function mark() {
    var cur = secs[0], y = 88 + (document.getElementById("czToc").offsetHeight || 60) + 40;
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s; });
    links.forEach(function (a) { a.classList.toggle("on", a.dataset.t === cur.dataset.s); });
  }
  window.addEventListener("scroll", mark, { passive: true }); mark();
  /* opened from the Customize menu (customize.html#memory): go to that step and hold it while the frame above settles; old step names still work */
  var OLD = { needs: "start", select: "use", inputs: "use", users: "use", scenario: "use", fit: "memory", speed: "machines", prove: "machines" };
  var h0 = (location.hash || "").slice(1); h0 = OLD[h0] || h0;
  if (h0 && document.getElementById(h0)) { frames.forEach(open); target = h0; until = Date.now() + 4000; history.replaceState(null, "", "#" + h0); holdTarget(); }

  /* ---------- 2. machine selection ---------- */
  var C = window.SizingCore; if (!C) return;
  var P = "aiso.people", K = "aiso.peak", S = "aiso.scenario", M = "aiso.models", MM = "aiso.modelMode";
  var pe = $("#czPeople"), pk = $("#czPeak"), out = $("#czOut");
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
  var MODELS = C.useModels();      /* VIS first, then the PRO6000-tested models; real Q4_K_M / Q8_0 file sizes */
  var nameOf = function (m) { return m.name.replace(/（.*?）/g, ""); };
  var moe = function (m) { return /MoE|A\d+B/.test(m.name); };

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} }
  function f1(n, d) { d = d == null ? 1 : d; return Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function peak() { var p = Number(pk.value); return p > 0 && p <= 100 ? p : DEF_PEAK; }
  function np() { var n = Number(pe.value); return n >= 1 ? Math.max(1, Math.ceil(n * peak() / 100)) : 0; }
  function scn() { var id = read(S) || "typ"; for (var i = 0; i < SCN.length; i++) if (SCN[i].id === id) return SCN[i]; return SCN[2]; }
  function mode() { return read(MM) === "single" ? "single" : "multi"; }      /* default: multiple models (VIS example) */
  function picked() {
    var ids; try { ids = JSON.parse(read(M) || "null"); } catch (e) { ids = null; }
    if (!Array.isArray(ids) || !ids.length) ids = C.USE_VIS.slice();      /* default example: 世界先進 (VIS) */
    ids = ids.filter(function (id) { return MODELS.some(function (m) { return m.id === id; }); });
    if (mode() === "single") ids = ids.slice(0, 1);
    return ids.length ? ids : ["gemma4-26b"];
  }

  /* b. scenario cards */
  function drawScn() {
    var cur = scn();
    $("#czScn").innerHTML = SCN.map(function (x) {
      var on = cur.id === x.id;
      return '<button type="button" role="radio" aria-checked="' + on + '" class="cz-sc' + (on ? " on" : "") + '" data-id="' + x.id + '"><b>' + x.en + '<small class="zhs">' + x.zh + '</small></b><span>' + x.rng + " → " + x.k + "K context</span></button>";
    }).join("");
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
  function kvLine(m) {
    var T = scn().k * 1024, B = KVB / 8, gb = function (v) { return f1(v / 1e9, 3); }, parts = [];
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
    { file: MEAS_FILE, ids: MEAS_ID, label: "llama.cpp Q4_K_M, 1 GPU", gpus: 1, pick: function (d) { var b = (d.kv_types || []).filter(function (t) { return t.key === "baseline"; })[0]; return b ? b.rows.filter(function (r) { return r.status === "PASS"; }).map(function (r) { return { model: r.model, np: r.np, input: r.input, tps: r.normalized_tps, agg: r.aggregate_tps }; }) : []; } },
    { file: "data/benchmark-pro6000/AISO_PRO6000_aiDAPTIV305_GPTOSS20B_live.json", ids: { "gptoss-20b": "GPT-OSS-20B", "gemma4-26b": "Gemma-4-26B" }, label: "vLLM, original precision, 1 GPU", gpus: 1, pick: vis },
    { file: "data/benchmark-pro6000/AISO_PRO6000_vLLM_VIS_20260825.json", ids: { "gptoss-120b": "GPT-OSS-120B", "llama33-70b": "Llama-3.3-70B" }, label: "vLLM, 4 GPUs", gpus: 4, pick: vis }
  ];
  function vis(d) { return (d.pro6000_runs || []).filter(function (r) { return r.output === 1024 && (!r.status || r.status === "PASS") && r.normalized_tps && r.normalized_tps.without != null; }).map(function (r) { return { model: r.model, np: r.np, input: r.input, tps: r.normalized_tps.without, agg: r.aggregate_tps ? r.aggregate_tps.without : null }; }); }
  function fromSrc(src, id, k) {
    var key = src.ids[id]; if (!key || !src.rows) return null;
    var len = TESTED_LEN(k), rows = src.rows.filter(function (r) { return r.model === key && r.input === len; });
    if (!rows.length) return null;
    var top = Math.max.apply(null, rows.map(function (r) { return r.np; })), low = rows.reduce(function (a, r) { return r.np < a.np ? r : a; });
    var pass = rows.filter(function (r) { return r.tps >= TPS; }), base = { len: len, src: src.label, gpus: src.gpus };
    if (!pass.length) {
      /* already below 20 tok/s at the lowest NP tested: NP 1 -> really slow; higher -> all requests together / 20 tok/s, marked as an estimate */
      if (low.np === 1) return Object.assign(base, { np: 1, plus: false, tps: low.tps, slow: true });
      return Object.assign(base, { np: Math.max(1, Math.floor((low.agg || low.tps * low.np) / TPS)), plus: false, tps: TPS, lowEst: low.np });
    }
    var best = pass.reduce(function (a, r) { return r.np > a.np ? r : a; });
    /* the next tested NP is already below 20 tok/s: the real limit lies in between, so estimate it on a straight line between the two tested points */
    var next = rows.filter(function (r) { return r.np > best.np; }).reduce(function (a, r) { return !a || r.np < a.np ? r : a; }, null);
    if (next && next.tps < TPS && best.tps > next.tps) {
      var npI = Math.floor(best.np + (best.tps - TPS) / (best.tps - next.tps) * (next.np - best.np));
      if (npI > best.np) return Object.assign(base, { np: npI, plus: false, tps: TPS, slow: false, interp: { lo: best.np, loT: best.tps, hi: next.np, hiT: next.tps } });
    }
    return Object.assign(base, { np: best.np, plus: best.np === top, tps: best.tps, slow: false });
  }
  function speedOf(id, k) {
    var out = null;
    SRC.forEach(function (src) { var r = fromSrc(src, id, k); if (r && (!out || r.np / r.gpus > out.np / out.gpus)) out = r; });
    return out;
  }
  function plan(list, kk) {
    kk = kk || scn().k;
    var ctx = kk * 1024, m = list.length, wt = weights(list.map(function (x) { return x.m.id; })), wsum = wt.reduce(function (a, b) { return a + b; }, 0);
    var rows = list.map(function (x, i) {
      var bud = function (c) { return C.modelBudget(x.m, { quant: QUANT, context: ctx, concurrent: c, kvBits: KVB, runtimeGB: RUNTIME, headroomPct: HEAD }).total; };
      /* no speed data yet: borrow the closest measured model (same kind, similar size) and say so; bigger models stay memory only */
      var sp = speedOf(x.m.id, kk), est = null;
      if (!sp && x.m.params <= 40) { est = moe(x.m) ? "gemma4-26b" : "gemma4-31b"; sp = speedOf(est, kk); if (sp) sp.est = est; }
      if (sp && QUANT === "q8") sp = Object.assign({}, sp, { q8: true });      /* Q8_0 speed not measured yet: flagged, not reused silently */
      var k = 1; while (bud(1) > k * CAP && k < 64) k *= 2;              /* GPUs one copy needs (tensor parallel when the weights do not fit one GPU) */
      if (sp && !sp.est && sp.gpus > k) k = sp.gpus;                     /* measured on 4 GPUs -> one copy = 4 GPUs */
      var memNp = 1; while (memNp < 512 && bud(memNp + 1) <= k * CAP) memNp++; /* requests whose KV still fits one copy */
      var cap = sp ? Math.min(sp.np, memNp) : memNp;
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
    return { rows: rows, setMachines: setMachines, setConc: setConc, setPeople: setPeople, sets: sets, machines: sets * setMachines, gpus: sets * setMachines * GPU_PER, used: rows.reduce(function (a, r) { return a + r.gpus; }, 0) };
  }
  var MSG = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>';
  var short = function (n) { return n.replace(/ A\dB$/, "").replace(/-A\dB$/, ""); };
  function slots(pl) { var out = []; pl.rows.forEach(function (r) { for (var g = 0; g < r.gpus; g++) out.push({ r: r, head: g % r.k === 0 }); }); return out; }
  function whyText(r) {
    var sp = r.sp;
    if (!sp) return "memory only: KV for " + r.memNp + " requests fits; speed not measured yet";
    if (sp.q8 && !sp.est) return "Q8_0 speed not measured yet (待補): using the " + sp.src + " run, " + sp.np + (sp.plus ? "+" : "") + " requests at " + sp.len / 1024 + "K";
    if (sp.est) return "estimated like " + nameOf(MODELS.filter(function (q) { return q.id === sp.est; })[0] || { name: sp.est }) + " (" + sp.np + (sp.plus ? "+" : "") + " requests at " + sp.len / 1024 + "K); its own test is pending";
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
      '<p class="cz-conc2">' + pe.value + " × " + peak() + "% = NP " + np() + " ÷ " + pl.setConc + " per machine = " + (pl.alt ? '<span class="cz-tip" tabindex="0">' : "") + "<strong>" + pl.machines + "</strong> machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台</small>' +
      (pl.alt ? "<i>Questions vary in length: long (" + TESTED_LEN(scn().k) / 1024 + "K) " + pl.setPeople + " people per machine · " + pl.machines + " 台; short (" + pl.alt.k + "K) " + pl.alt.people + " people · " + pl.alt.machines + " 台. Sized for long questions.<small>問題有長有短：以長問題估算，比較保險。</small></i></span>" : "") + " · " + pl.gpus + " GPUs" + '<small class="zhs">張</small></p>';
    /* David 2026-12-01: key numbers only; the long / short range and the LiteLLM routing are one hover away */
    html += '<p class="cz-router"><span class="cz-tip" tabindex="0"><b>LiteLLM</b> routing<small class="zhs">分流</small><i>Routes each request to the least busy GPU of its model; all full → waits or goes to the next machine.<small>送到該模型最空的卡；都滿了就排隊或轉下一台。</small></i></span></p>';
    for (var mm = 0; mm < pl.setMachines; mm++) {
      html += '<div class="cz-box">' + (pl.setMachines > 1 ? '<p class="cz-boxh">Machine ' + (mm + 1) + '<small class="zhs">第 ' + (mm + 1) + " 台</small></p>" : '<p class="cz-boxh">One RTX PRO 6000 8-GPU machine<small class="zhs">一台 8 卡機</small></p>') + '<div class="cz-slots">';
      for (var g = 0; g < GPU_PER; g++) {
        var s = sl[mm * GPU_PER + g];
        if (!s) { html += '<div class="cz-slot free"><b>GPU ' + (g + 1) + '</b><span>Free<small class="zhs">空</small></span></div>'; continue; }
        var r = s.r, ppl = Math.floor(r.cap / per);
        html += '<div class="cz-slot" style="--mc:' + r.color + '"><b>GPU ' + (g + 1) + "</b><span>" + short(r.x.name) + "</span>" +
          (s.head ? "<em>" + r.cap + (r.sp && r.sp.plus ? "+" : "") + ' at once<small class="zhs">同時</small></em><i>≈ ' + ppl + ' people<small class="zhs">人</small></i>' : '<em>TP part<small class="zhs">同一份模型</small></em>') + "</div>";
      }
      html += "</div></div>";
    }
    if (pl.sets > 1) html += '<p class="cz-rep">× ' + pl.sets + " — the same machine repeated, LiteLLM spreads the users over them<small class=\"zhs\">同樣配置複製 " + pl.sets + " 份，由 LiteLLM 分流</small></p>";
    el.innerHTML = html;
    /* per model: GPUs x requests per GPU (measured at 20 tok/s, or memory only) */
    $("#czWhy").innerHTML = '<p class="cz-sub">Per GPU<small class="zhs">每張卡撐多少</small></p>' + pl.rows.map(function (r) {
      var sp = r.sp, why = whyText(r);
      return '<div class="cz-why" style="--mc:' + r.color + '"><p class="cz-wn"><i></i>' + r.x.name + "</p>" +
        '<p class="cz-wl"><b>' + r.gpus + " GPU" + (r.gpus > 1 ? "s" : "") + "</b> × <b>" + r.cap + (sp && sp.plus ? "+" : "") + "</b> at once" + (r.k > 1 ? " (one copy = " + r.k + " GPUs)" : "") + " = <b>" + r.hold + '</b><small class="zhs">張 × 每張同時 = 合計</small></p>' +
        '<p class="cz-wf' + (sp && !sp.est && !sp.lowEst && !sp.interp ? "" : " warn") + '">' + (sp && !sp.est && !sp.lowEst && !sp.interp ? "" : "⚠ ") + why + "</p></div>";
    }).join("") +
      '<p class="cz-fine">Machine full = its weakest model is full (users are split by the usage share). Speed: RTX PRO 6000 runs on the platform (llama.cpp Q4_K_M up to NP 5; vLLM up to NP 30 on one GPU, NP 32-100 on 4 GPUs); each model names its source, "+" means it may hold more.<small class="zhs">依使用比例，最先滿的模型滿了，這台就滿了；速度依 PRO6000 實測（llama.cpp 與 vLLM，各模型標出來源）；「+」表示可能撐更多。</small></p>';
  }

  /* the result panel beside the choices: conclusion first, assumptions in Notes */
  var NOTES = '<div class="cz-notes" tabindex="0"><span class="cz-nb">Notes<small class="zhs">備註</small></span><div class="cz-nf"><ul>' +
    "<li>At once: " + DEF_PEAK + "% when not given<small class=\"zhs\">未填時同時比例 " + DEF_PEAK + "%</small></li>" +
    "<li>Every request keeps 20 tok/s or more<small class=\"zhs\">每個請求至少 20 tok/s</small></li>" +
    "<li>Weights " + qLabel() + (QUANT === "q8" ? " (Q8_0 speed not measured yet, Q4_K_M runs used and flagged ⚠; Q8_0 is slower)" : "") + "; memory and machines use the long end of the scenario, the short end is shown beside it<small class=\"zhs\">記憶體與台數以情境上限估算，短問題另外列出</small></li>" +
    "<li>Runtime " + RUNTIME + " GB per model, headroom " + HEAD + "%, " + USABLE + "% of each GPU usable<small class=\"zhs\">執行開銷、餘裕、每張可用比例</small></li>" +
    "<li>One model per GPU (no shared bandwidth); users split by the usage share in 1c, even by default<small class=\"zhs\">一張卡一個模型；使用者依 1c 的使用比例分配，預設平均</small></li>" +
    "<li>LiteLLM routes requests across GPUs and machines<small class=\"zhs\">LiteLLM 分流到各卡、各台</small></li>" +
    "<li>Speed is llama.cpp, NP 1–5 only: a low floor. vLLM on the same machine held Llama-3.3-70B at 16 requests over 20 tok/s on 4 GPUs; a vLLM NP-limit test is pending<small class=\"zhs\">目前是 llama.cpp 只測到 NP 5，偏保守；vLLM 可撐更多，待實測</small></li></ul></div></div>";
  function miniStrip(pl) {
    var sl = slots(pl), h = '<div class="cz-mini">';
    for (var mm = 0; mm < pl.setMachines; mm++) {
      h += '<div class="cz-mrow"><span>' + (mm + 1) + "</span>";
      for (var g = 0; g < GPU_PER; g++) { var s = sl[mm * GPU_PER + g]; h += s ? '<i style="background:' + s.r.color + '" title="' + s.r.x.name + '"></i>' : '<i class="free"></i>'; }
      h += "</div>";
    }
    return h + "</div>";
  }
  function drawDash(list, pl) {
    var d = $("#czDash"); if (!d) return;
    var h = NOTES + '<p class="cz-dh">Result<small class="zhs">結果</small></p>';
    if (!np()) { d.innerHTML = h + MSG; return; }
    var s = scn(), sum = list.reduce(function (a, x) { return a + x.total; }, 0);
    var miss = pl.rows.filter(function (r) { return !r.sp || r.sp.est || r.sp.lowEst || r.sp.interp; }).length, q8 = QUANT === "q8";
    h += '<div class="cz-dsel"><b>' + pe.value + " people<small class=\"zhs\">人</small></b><b>NP " + np() + "</b><b>" + s.en + " " + s.k + "K</b><b>" + list.length + " model" + (list.length > 1 ? "s" : "") + '<small class="zhs">模型</small></b></div>';
    h += '<div class="cz-dm"><span>Memory<small class="zhs">記憶體</small></span><b class="cz-tip r" tabindex="0">' + f1(sum, 0) + " GB<i>" + memFormula(list) + "</i></b></div>";
    h += '<div class="cz-dr best"><span>One RTX PRO 6000 8-GPU machine<small class="zhs">一台 8 卡機</small></span>' + miniStrip(pl) +
      '<p class="cz-dlh"><span>Model<small class="zhs">模型</small></span><span>GPUs × at once each<small class="zhs">張 × 每張同時</small></span></p>' +
      pl.rows.map(function (r) { return '<p class="cz-dline" style="--mc:' + r.color + '"' + (r.sp && !r.sp.est && !r.sp.lowEst && !r.sp.interp && !r.sp.q8 ? "" : ' title="' + (r.sp && r.sp.q8 ? "Q8_0 speed not measured yet 待補" : "Not measured yet: estimated 尚未實測，估計值") + '"') + '><i></i>' + short(r.x.name) + "<b>" + r.gpus + " × " + r.cap + (r.sp && r.sp.plus ? "+" : "") + " = " + r.hold + (r.sp && !r.sp.est && !r.sp.lowEst && !r.sp.interp && !r.sp.q8 ? "" : " ⚠") + "</b></p>"; }).join("") +
      '<p class="cz-dcap">Holds <b>' + pl.setConc + "</b> at once ≈ <b>" + pl.setPeople + '</b> people<small class="zhs">同時 ' + pl.setConc + "，約 " + pl.setPeople + " 人</small></p>" +
      '<em><strong>' + pl.machines + "</strong> machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台</small> for ' + pe.value + " people</em>" +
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
      var memOk = PRO.vram * r.k >= memAvg * MARGIN30, sp = r.sp, est = !sp || sp.est || sp.lowEst || sp.interp;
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
     Given: 500 people, 3 models. Not given yet, so assumed and marked "to confirm": 10% at once, Typical 8K, even usage share. */
  var CASE = { people: 500, ids: ["gemma4-26b", "qwen36-35b", "qwen38-27b"] };
  function caseOn() {
    var ids = picked(), sh = shareMap();
    return mode() === "multi" && Number(pe.value) === CASE.people && ids.length === CASE.ids.length && CASE.ids.every(function (id) { return ids.indexOf(id) >= 0; }) && !Object.keys(sh).length;
  }
  function drawCase() {
    var on = caseOn(), est = CASE.ids.filter(function (id) { return !MEAS_ID[id]; }).map(function (id) { var m = MODELS.filter(function (x) { return x.id === id; })[0]; return m ? nameOf(m) : id; });
    var names = CASE.ids.map(function (id) { var m = MODELS.filter(function (x) { return x.id === id; })[0]; return m ? nameOf(m) : id; });
    $("#czCase").innerHTML = '<p class="cz-ql"><b>★</b>Real case<small class="zhs">真實案例</small></p><div class="cz-form">' +
      '<button type="button" class="cz-casebtn' + (on ? " on" : "") + '" data-case="load" aria-pressed="' + on + '">' + (on ? "Loaded ✓" : "Load") + '<small class="zhs">' + (on ? "已載入" : "載入") + '</small> · ' + CASE.people + ' people<small class="zhs">人</small> · ' + CASE.ids.length + ' models<small class="zhs">個模型</small></button>' +
      '<button type="button" class="cz-casebtn" data-case="reset">Reset<small class="zhs">重設</small></button>' +
      '<span class="cz-tip" tabindex="0">Details<small class="zhs">說明</small><i>' + names.join(" · ") + '<small>Given 已知: ' + CASE.people + ' people 人, ' + CASE.ids.length + ' models 個模型.</small><small>Assumed, to confirm 假設待確認: ' + DEF_PEAK + '% at once 同時使用, Typical 8K 一般輸入, even usage share 平均分配.</small>' +
      (est.length ? '<small>Speed 速度: ' + est.join(", ") + ' estimated like the closest tested model, its own test is pending 以最接近的已測模型估算，自己的測試待補.</small>' : "") + '</i></span></div>';
  }
  function loadCase() {
    write(P, CASE.people); write(K, null); write(S, null); write(MM, "multi"); write(M, JSON.stringify(CASE.ids)); write(SH, null);
    pe.value = CASE.people; pk.value = DEF_PEAK; render();
  }
  function resetCase() { write(P, null); write(K, null); write(S, null); write(MM, null); write(M, null); write(SH, null); pe.value = 500; pk.value = DEF_PEAK; render(); }
  $("#czCase").addEventListener("click", function (e) { var b = e.target.closest("[data-case]"); if (!b) return; b.dataset.case === "load" ? loadCase() : resetCase(); });
  try { if (/(^|[?&])case=real500(&|$)/.test(location.search)) loadCase(); } catch (e) {}
  function render() {
    var n = np();
    out.textContent = n ? pe.value + " × " + peak() + "% = NP " + n : "—";
    drawCase(); drawScn(); drawMods();
    var list = n ? budgets() : [], pl = n ? plan(list) : null, sc = scn();
    /* questions are not all the same length: also size for the short end of the scenario; we recommend the long (safe) end */
    if (pl && sc.lo && TESTED_LEN(sc.lo) !== TESTED_LEN(sc.k)) { var ps = plan(list, sc.lo); pl.alt = { k: TESTED_LEN(sc.lo) / 1024, people: ps.setPeople, machines: ps.machines }; }
    drawMem(list); drawChecks(list, pl); drawPlan(pl); drawRec(list); drawDash(list, pl);
  }
  /* load every PRO6000 speed source; redraw as each arrives */
  SRC.forEach(function (src) { fetch(src.file).then(function (r) { return r.json(); }).then(function (d) { src.rows = src.pick(d); render(); }).catch(function () {}); });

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
  function put() { var n = Math.round(Number(pe.value)), p = Number(pk.value); if (n >= 1 && n <= 10000) write(P, n); else if (pe.value === "") write(P, null); if (p > 0 && p <= 100) write(K, p); else if (pk.value === "") write(K, null); render(); }
  /* David 2026-12-01: the scenario starts from 500 people until someone types another number */
  function pull() { pe.value = Number(read(P)) || pe.value || 500; if (Number(read(K))) pk.value = Number(read(K)); render(); }
  pull(); pe.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull);
})();
