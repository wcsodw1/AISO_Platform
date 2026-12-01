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
  var DEF_PEAK = 10, RUNTIME = 5, HEAD = 15, USABLE = 90, QUANT = "q4km";
  /* scenario -> context per request (upper end of the typical input range) */
  var SCN = [
    { id: "chat", en: "Chat", zh: "對話", rng: "1–4K", k: 4 },
    { id: "cs", en: "Support", zh: "客服", rng: "2–4K", k: 4 },
    { id: "typ", en: "Typical", zh: "一般請求", rng: "4–8K", k: 8 },
    { id: "doc", en: "Document", zh: "文件", rng: "3–16K", k: 16 },
    { id: "agent", en: "Agent", zh: "Agent", rng: "7–35K", k: 35 },
    { id: "code", en: "Coding", zh: "程式", rng: "20K+", k: 40 }
  ];
  /* models: platform-tested first (real Q4_K_M file sizes), then the public presets (Q4_K_M estimated from parameters) */
  /* Gemma 4 26B A4B: google/gemma-4-26B-A4B-it config.json (30 layers: 25 sliding window 1024 with 8 KV heads x 256, 5 global with 2 KV heads x 512,
     K and V counted separately = conservative); Q4_K_M / Q8_0 = bartowski GGUF file sizes on Hugging Face, read 2026-12-01 */
  var GEMMA26 = { id: "gemma4-26b", name: "Gemma 4 26B A4B（MoE）", params: 26.54, quants: ["q8", "q4km"],
    files: { q4km: { bytes: 17035039872, repo: "bartowski/google_gemma-4-26B-A4B-it-GGUF", file: "google_gemma-4-26B-A4B-it-Q4_K_M" }, q8: { bytes: 26859861120, repo: "bartowski/google_gemma-4-26B-A4B-it-GGUF", file: "google_gemma-4-26B-A4B-it-Q8_0" } },
    groups: [{ layers: 25, kvHeads: 8, headDim: 256, window: 1024 }, { layers: 5, kvHeads: 2, headDim: 512 }], stateMB: 0 };
  var ORDER = ["gemma4-26b", "gemma4-31b", "qwen36-35b", "qwen38-27b", "gptoss-20b", "gptoss-120b", "qwen3-32b", "llama33-70b", "qwen3-235b", "qwen3-coder-480b", "llama31-405b"];
  var ALL = [GEMMA26].concat(C.VIS_MODELS, C.MODELS.filter(function (m) { return m.id !== "custom"; }));
  /* measured speed: RTX PRO 6000, ONE GPU, llama.cpp, Q4_K_M baseline (KV f16), NP 1/2/4/5, input 4K/8K/16K, output 1K, median of 3 */
  var MEAS_FILE = "data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json", MEAS_ID = { "gemma4-26b": "gemma26", "gemma4-31b": "gemma31" };
  var MIN_TPS = 15, MARGIN = 1.07, meas = null, GPU_PER = 8;
  var COLORS = ["#d9cb8f", "#4fd1b0", "#8ab4ff", "#e79a9a", "#b79ae7", "#9ad6e7", "#e7c19a", "#a7e79a"];
  var MODELS = ORDER.map(function (id) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i]; return null; }).filter(Boolean);
  var nameOf = function (m) { return m.name.replace(/（.*?）/g, ""); };
  var moe = function (m) { return /MoE|A\d+B/.test(m.name); };

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} }
  function f1(n, d) { d = d == null ? 1 : d; return Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function peak() { var p = Number(pk.value); return p > 0 && p <= 100 ? p : DEF_PEAK; }
  function np() { var n = Number(pe.value); return n >= 1 ? Math.max(1, Math.ceil(n * peak() / 100)) : 0; }
  function scn() { var id = read(S) || "typ"; for (var i = 0; i < SCN.length; i++) if (SCN[i].id === id) return SCN[i]; return SCN[2]; }
  function mode() { return read(MM) === "multi" ? "multi" : "single"; }
  function picked() {
    var ids; try { ids = JSON.parse(read(M) || "null"); } catch (e) { ids = null; }
    if (!Array.isArray(ids) || !ids.length) ids = ["gemma4-26b"];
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
    var card = function (m) {
      var on = ids.indexOf(m.id) >= 0, real = !!(m.files && m.files[QUANT]);
      return '<button type="button" role="' + (multi ? "checkbox" : "radio") + '" aria-checked="' + on + '" class="cz-mod' + (on ? " on" : "") + '" data-id="' + m.id + '" title="' + (real ? "Q4_K_M real file size 實際檔案大小" : "Q4_K_M estimated from parameters 依參數估算") + '"><i aria-hidden="true">' + (on ? (multi ? "✓" : "●") : "") + "</i><b>" + nameOf(m) + "</b><span>" + f1(m.params, 0) + "B" + (moe(m) ? " · MoE" : "") + "</span>" + (MEAS_ID[m.id] ? '<span class="cz-meas">Speed measured<small class="zhs">有實測速度</small></span>' : "") + "</button>";
    };
    var head = MODELS.slice(0, 5), rest = MODELS.slice(5);
    var restOn = rest.some(function (m) { return ids.indexOf(m.id) >= 0; });
    $("#czMods").innerHTML = '<div class="cz-mgrid">' + head.map(card).join("") + "</div>" +
      (rest.length ? '<div class="cz-mrest' + (restOn ? " open" : "") + '" tabindex="0"><p class="cz-more">+' + rest.length + ' More<small class="zhs">更多</small></p><div class="cz-mgrid">' + rest.map(card).join("") + "</div></div>" : "");
  }

  /* B. memory budget per model: (weights + KV + runtime) x (1 + headroom) */
  function budgets() {
    var n = np(), s = scn(), ids = picked();
    var shares = C.splitConcurrency(n, ids.map(function () { return 1; }));
    return ids.map(function (id, i) {
      var m = MODELS.filter(function (x) { return x.id === id; })[0], c = Math.max(1, shares[i]);
      var b = C.modelBudget(m, { quant: QUANT, context: s.k * 1024, concurrent: c, kvBits: 16, runtimeGB: RUNTIME, headroomPct: HEAD });
      return { m: m, np: c, b: b, name: nameOf(m), total: b.total };
    });
  }
  function drawMem(list) {
    if (!np()) { $("#czMem").innerHTML = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>'; return; }
    var sum = list.reduce(function (a, x) { return a + x.total; }, 0);
    $("#czMem").innerHTML = '<p class="cz-total"><span>Total<small class="zhs">總計</small></span><b>' + f1(sum, 0) + " GB</b><em>NP " + np() + " · " + scn().k + "K · Q4_K_M</em></p>" +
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
  /* ---------- 3. RTX PRO 6000 8-GPU plan: each model gets its own GPUs; GPUs per model = the larger of memory and measured speed ---------- */
  var PRO = C.GPUS.filter(function (g) { return g.id === "rtxpro6000"; })[0], CAP = PRO.vram * USABLE / 100;
  var TESTED_LEN = function (k) { return k <= 4 ? 4096 : k <= 8 ? 8192 : 16384; };
  /* highest NP on one GPU that keeps >= 15 tok/s per request (+7% margin) at the scenario's tested input; plus = still fast at the highest NP tested (5) */
  function speedOf(id, k) {
    var key = MEAS_ID[id]; if (!key || !meas) return null;
    var len = TESTED_LEN(k), rows = meas.filter(function (r) { return r.model === key && r.input === len; });
    if (!rows.length) return null;
    var top = Math.max.apply(null, rows.map(function (r) { return r.np; })), pass = rows.filter(function (r) { return r.normalized_tps >= MIN_TPS * MARGIN; });
    if (!pass.length) return { np: 1, plus: false, tps: Math.max.apply(null, rows.map(function (r) { return r.normalized_tps; })), len: len, slow: true };
    var best = pass.reduce(function (a, r) { return r.np > a.np ? r : a; });
    return { np: best.np, plus: best.np === top, tps: best.normalized_tps, len: len, slow: false };
  }
  function plan(list) {
    var ctx = scn().k * 1024;
    var rows = list.map(function (x, i) {
      var bud = function (c) { return C.modelBudget(x.m, { quant: QUANT, context: ctx, concurrent: c, kvBits: 16, runtimeGB: RUNTIME, headroomPct: HEAD }).total; };
      var k = 1; while (bud(1) > k * CAP && k < 64) k *= 2;                        /* GPUs one copy needs (tensor parallel) */
      var byMem = 1; while (bud(Math.ceil(x.np / byMem)) > k * CAP && byMem < x.np) byMem++;  /* copies so every copy's KV fits */
      var sp = speedOf(x.m.id, scn().k), bySpeed = sp ? Math.ceil(x.np / (sp.np * k)) : 0;    /* copies so every GPU keeps 15 tok/s */
      var copies = Math.max(byMem, bySpeed, 1);
      return { x: x, i: i, k: k, memGpus: byMem * k, speedGpus: bySpeed * k, gpus: copies * k, perCopy: Math.ceil(x.np / copies), sp: sp, color: COLORS[i % COLORS.length] };
    });
    var total = rows.reduce(function (a, r) { return a + r.gpus; }, 0);
    return { rows: rows, gpus: total, machines: Math.max(1, Math.ceil(total / GPU_PER)) };
  }
  var MSG = '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>';
  /* the machines drawn as 8 slots each: one square per GPU, coloured by model, with its share of NP */
  function drawPlan(pl) {
    var el = $("#czPlan"); if (!el) return;
    if (!pl) { el.innerHTML = MSG; $("#czWhy").innerHTML = ""; return; }
    var slots = [];
    pl.rows.forEach(function (r) { var left = r.x.np; for (var g = 0; g < r.gpus; g++) { var share = g % r.k === 0 ? Math.min(r.perCopy, left) : null; if (share != null) left -= share; slots.push({ r: r, share: share, shard: r.k > 1 }); } });
    var html = '<p class="cz-conc"><strong>' + pl.gpus + '</strong> GPU' + (pl.gpus > 1 ? "s" : "") + '<small class="zhs">張</small> → <strong>' + pl.machines + "</strong> × RTX PRO 6000 8-GPU machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台 8 卡機</small></p><div class="cz-boxes">';
    for (var m = 0; m < pl.machines; m++) {
      html += '<div class="cz-box"><p class="cz-boxh">Machine ' + (m + 1) + '<small class="zhs">第 ' + (m + 1) + " 台</small></p><div class=\"cz-slots\">";
      for (var g = 0; g < GPU_PER; g++) {
        var sl = slots[m * GPU_PER + g];
        html += sl ? '<div class="cz-slot" style="--mc:' + sl.r.color + '" title="' + sl.r.x.name + (sl.share != null ? ": " + sl.share + " requests at once" : ": tensor-parallel part") + '"><b>GPU ' + (g + 1) + "</b><span>" + sl.r.x.name.replace(/ A\dB$/, "").replace(/-A\dB$/, "") + "</span><em>" + (sl.share != null ? "NP " + sl.share : "TP") + "</em></div>"
          : '<div class="cz-slot free"><b>GPU ' + (g + 1) + '</b><span>Free<small class="zhs">空</small></span></div>';
      }
      html += "</div></div>";
    }
    el.innerHTML = html + "</div>";
    /* why: memory vs measured speed per model, the larger one decides */
    var mx = Math.max.apply(null, pl.rows.map(function (r) { return Math.max(r.memGpus, r.speedGpus, 1); }));
    var bar = function (v, on) { return '<i class="cz-bar' + (on ? " on" : "") + '" style="width:' + Math.max(4, v / mx * 100) + '%"></i>'; };
    $("#czWhy").innerHTML = '<p class="cz-sub">Why this many<small class="zhs">為什麼要這麼多張</small></p>' + pl.rows.map(function (r) {
      var memOn = r.memGpus >= r.speedGpus, sp = r.sp;
      var spText = sp ? (sp.slow ? "below 15 tok/s even with one request" : sp.np + (sp.plus ? "+" : "") + " requests per GPU at " + sp.len / 1024 + "K, " + f1(sp.tps) + " tok/s each") : null;
      return '<div class="cz-why" style="--mc:' + r.color + '"><p class="cz-wn"><i></i>' + r.x.name + "<span>NP " + r.x.np + "</span></p>" +
        '<div class="cz-wr"><span>Memory<small class="zhs">記憶體</small></span><div class="cz-wb">' + bar(r.memGpus, memOn) + "</div><b>" + r.memGpus + ' GPU</b><em>' + f1(r.x.total) + " GB" + (r.k > 1 ? " · one copy needs " + r.k + " GPUs" : "") + "</em></div>" +
        '<div class="cz-wr"><span>Speed<small class="zhs">速度</small></span>' + (sp ? '<div class="cz-wb">' + bar(r.speedGpus, !memOn) + "</div><b>" + r.speedGpus + " GPU</b><em>" + spText + "</em>" : '<div class="cz-wb"></div><b class="warn">⚠</b><em>Not measured yet: sized by memory only<small class="zhs">尚未實測，只依記憶體</small></em>') + "</div></div>";
    }).join("") + '<p class="cz-fine">Speed: RTX PRO 6000, one GPU, llama.cpp, Q4_K_M, tested up to NP 5 (so "5+" may hold more).<small class="zhs">速度：PRO6000 單卡實測，最多測到 NP 5。</small></p>';
  }

  /* the result panel beside the choices: conclusion first, assumptions in Notes */
  var NOTES = '<div class="cz-notes" tabindex="0"><span class="cz-nb">Notes<small class="zhs">備註</small></span><div class="cz-nf"><ul>' +
    "<li>At once: " + DEF_PEAK + "% when not given<small class=\"zhs\">未填時同時比例 " + DEF_PEAK + "%</small></li>" +
    "<li>Weights: Q4_K_M<small class=\"zhs\">權重量化</small></li>" +
    "<li>Context: upper end of the scenario<small class=\"zhs\">取情境上限</small></li>" +
    "<li>Runtime " + RUNTIME + " GB per model, headroom " + HEAD + "%<small class=\"zhs\">執行開銷與餘裕</small></li>" +
    "<li>Usable " + USABLE + "% of each GPU<small class=\"zhs\">每張可用比例</small></li>" +
    "<li>Multiple models: NP split equally, each model on its own GPUs<small class=\"zhs\">多模型平分 NP，各用各的 GPU</small></li>" +
    "<li>Speed: measured on one RTX PRO 6000 GPU; models without a measurement are sized by memory<small class=\"zhs\">速度依 PRO6000 單卡實測；未實測只看記憶體</small></li></ul></div></div>";
  /* one row of 8 small squares per machine, so the number of machines is visible at a glance */
  function miniStrip(pl) {
    var cells = []; pl.rows.forEach(function (r) { for (var g = 0; g < r.gpus; g++) cells.push(r); });
    var h = '<div class="cz-mini">';
    for (var m = 0; m < pl.machines; m++) {
      h += '<div class="cz-mrow" title="Machine ' + (m + 1) + '"><span>' + (m + 1) + "</span>";
      for (var g = 0; g < GPU_PER; g++) { var r = cells[m * GPU_PER + g]; h += r ? '<i style="background:' + r.color + '" title="' + r.x.name + '"></i>' : '<i class="free"></i>'; }
      h += "</div>";
    }
    return h + "</div>";
  }
  function drawDash(list, pl) {
    var d = $("#czDash"); if (!d) return;
    var h = NOTES + '<p class="cz-dh">Result<small class="zhs">結果</small></p>';
    if (!np()) { d.innerHTML = h + MSG; return; }
    var s = scn(), sum = list.reduce(function (a, x) { return a + x.total; }, 0);
    var miss = pl.rows.filter(function (r) { return !r.sp; }).length;
    h += '<div class="cz-dsel"><b>' + pe.value + " people<small class=\"zhs\">人</small></b><b>NP " + np() + "</b><b>" + s.en + " " + s.k + "K</b><b>" + list.length + " model" + (list.length > 1 ? "s" : "") + '<small class="zhs">模型</small></b></div>';
    h += '<div class="cz-dm"><span>Memory<small class="zhs">記憶體</small></span><b>' + f1(sum, 0) + " GB</b></div>";
    /* why the GPU count: memory alone vs memory + measured speed; the model that adds the most GPUs is named */
    var memG = pl.rows.reduce(function (a, r) { return a + r.memGpus; }, 0), top = pl.rows.slice().sort(function (a, b) { return (b.gpus - b.memGpus) - (a.gpus - a.memGpus); })[0];
    var mxG = Math.max(memG, pl.gpus), gb = function (v) { return '<i style="width:' + Math.max(4, v / mxG * 100) + '%"></i>'; };
    h += '<div class="cz-dwhy"><div class="cz-dwr"><span>By memory<small class="zhs">只看記憶體</small></span><div class="cz-dwb">' + gb(memG) + "</div><b>" + memG + "</b></div>" +
      '<div class="cz-dwr on"><span>+ measured speed<small class="zhs">加上實測速度</small></span><div class="cz-dwb">' + gb(pl.gpus) + "</div><b>" + pl.gpus + "</b></div>" +
      (top && top.gpus > top.memGpus && top.sp ? '<p class="cz-dwn">' + top.x.name + ": " + top.sp.np + " requests per GPU at " + top.sp.len / 1024 + "K keep 15 tok/s → " + top.x.np + " ÷ " + top.sp.np + " = " + top.gpus + ' GPUs<small class="zhs">每張卡只撐 ' + top.sp.np + " 個請求，所以要 " + top.gpus + " 張</small></p>" : "") +
      '<p class="cz-dwn">One machine = 8 × 96 GB = 768 GB, 90% usable, one model per GPU<small class="zhs">一台 768 GB，可用 90%，一張卡一個模型</small></p></div>';
    h += '<div class="cz-dr best"><span>RTX PRO 6000 · 8-GPU<small class="zhs">8 卡機</small></span><em><strong>' + pl.gpus + "</strong> GPU" + (pl.gpus > 1 ? "s" : "") + '<small class="zhs">張</small> · ' + pl.machines + " machine" + (pl.machines > 1 ? "s" : "") + '<small class="zhs">台</small></em>' + miniStrip(pl) +
      (miss ? '<p class="cz-warn">⚠ ' + miss + " model" + (miss > 1 ? "s" : "") + ' by memory only<small class="zhs">個模型只依記憶體</small></p>' : "") + "</div>";
    /* every other machine type, memory only: GPUs and machines (台), five shown, the rest on hover */
    var VORD = { NVIDIA: 0, AMD: 1, Intel: 2 }, others = machineOpts(list).filter(function (o) { return o.g.id !== "rtxpro6000"; }).sort(function (a, b) { return (VORD[a.g.vendor] - VORD[b.g.vendor]) || (a.gpus - b.gpus) || (a.servers - b.servers); });
    var orow = function (o) { return '<div class="cz-orow" title="' + o.g.vram + ' GB per GPU, ' + o.g.perServer + ' GPUs per machine' + (o.g.assumed ? '. Spec assumed 規格為假設' : '') + '"><b>' + o.g.model + "</b><span>" + o.gpus + ' GPU' + (o.gpus > 1 ? "s" : "") + '<small class="zhs">張</small></span><strong>' + o.servers + '<small class="zhs">台</small></strong></div>'; };
    h += '<div class="cz-dr cz-others"><span>Other machines, memory only<small class="zhs">其他機型（只看記憶體）</small></span>' + others.slice(0, 5).map(orow).join("") +
      (others.length > 5 ? '<div class="cz-mrest" tabindex="0"><p class="cz-more">+' + (others.length - 5) + ' AMD · Intel<small class="zhs">更多</small></p><div class="cz-olist">' + others.slice(5).map(orow).join("") + "</div></div>" : "") + "</div>";
    h += '<a class="cz-dl" href="#machines">See the layout<small class="zhs">看配置</small> ↓</a>';
    d.innerHTML = h;
  }
  function render() {
    var n = np();
    out.textContent = n ? pe.value + " × " + peak() + "% = NP " + n : "—";
    drawScn(); drawMods();
    var list = n ? budgets() : [], pl = n ? plan(list) : null;
    drawMem(list); drawPlan(pl); drawRec(list); drawDash(list, pl);
  }
  fetch(MEAS_FILE).then(function (r) { return r.json(); }).then(function (d) {
    var b = (d.kv_types || []).filter(function (t) { return t.key === "baseline"; })[0];
    meas = b ? b.rows.filter(function (r) { return r.status === "PASS"; }) : [];
    render();
  }).catch(function () {});

  $("#czScn").addEventListener("click", function (e) { var b = e.target.closest(".cz-sc"); if (!b) return; write(S, b.dataset.id); render(); });
  $("#czMode").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; write(MM, b.dataset.m); write(M, JSON.stringify(picked())); render(); });
  $("#czMods").addEventListener("click", function (e) {
    var b = e.target.closest(".cz-mod"); if (!b) return;
    var ids = picked(), id = b.dataset.id;
    if (mode() === "single") ids = [id];
    else if (ids.indexOf(id) >= 0) { if (ids.length > 1) ids = ids.filter(function (x) { return x !== id; }); }
    else ids = ids.concat(id);
    write(M, JSON.stringify(ids)); render();
  });
  function put() { var n = Math.round(Number(pe.value)), p = Number(pk.value); if (n >= 1 && n <= 10000) write(P, n); else if (pe.value === "") write(P, null); if (p > 0 && p <= 100) write(K, p); else if (pk.value === "") write(K, null); render(); }
  function pull() { if (Number(read(P))) pe.value = Number(read(P)); if (Number(read(K))) pk.value = Number(read(K)); render(); }
  pull(); pe.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull);
})();
