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
  var ORDER = ["gemma4-31b", "qwen36-35b", "qwen38-27b", "gptoss-20b", "gptoss-120b", "qwen3-32b", "llama33-70b", "qwen3-235b", "qwen3-coder-480b", "llama31-405b"];
  var ALL = C.VIS_MODELS.concat(C.MODELS.filter(function (m) { return m.id !== "custom"; }));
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
    if (!Array.isArray(ids) || !ids.length) ids = ["gemma4-31b"];
    ids = ids.filter(function (id) { return MODELS.some(function (m) { return m.id === id; }); });
    if (mode() === "single") ids = ids.slice(0, 1);
    return ids.length ? ids : ["gemma4-31b"];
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
      return '<button type="button" role="' + (multi ? "checkbox" : "radio") + '" aria-checked="' + on + '" class="cz-mod' + (on ? " on" : "") + '" data-id="' + m.id + '" title="' + (real ? "Q4_K_M real file size 實際檔案大小" : "Q4_K_M estimated from parameters 依參數估算") + '"><i aria-hidden="true">' + (on ? (multi ? "✓" : "●") : "") + "</i><b>" + nameOf(m) + "</b><span>" + f1(m.params, 0) + "B" + (moe(m) ? " · MoE" : "") + "</span></button>";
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
  /* 3. machines: every GPU type; models share a GPU when they fit (sizing-core place, pack); fewest GPUs first */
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
    return C.GPUS.map(function (g) { var r = C.place(items, g, USABLE, true); return { g: g, gpus: r.gpus, servers: r.servers }; })
      .sort(function (a, b) { return (a.gpus - b.gpus) || (a.servers - b.servers) || (b.g.vram - a.g.vram); });
  }
  /* the result panel beside the choices: conclusion first (memory, fewest GPUs, our RTX PRO 6000), assumptions in Notes */
  var NOTES = '<div class="cz-notes" tabindex="0"><span class="cz-nb">Notes<small class="zhs">備註</small></span><div class="cz-nf"><ul>' +
    "<li>At once: " + DEF_PEAK + "% when not given<small class=\"zhs\">未填時同時比例 " + DEF_PEAK + "%</small></li>" +
    "<li>Weights: Q4_K_M<small class=\"zhs\">權重量化</small></li>" +
    "<li>Context: upper end of the scenario<small class=\"zhs\">取情境上限</small></li>" +
    "<li>Runtime " + RUNTIME + " GB per model, headroom " + HEAD + "%<small class=\"zhs\">執行開銷與餘裕</small></li>" +
    "<li>Usable " + USABLE + "% of each GPU<small class=\"zhs\">每張可用比例</small></li>" +
    "<li>Multiple models: NP split equally, models share a GPU when they fit<small class=\"zhs\">多模型平分 NP，放得下就共用</small></li>" +
    "<li>Memory only, not speed<small class=\"zhs\">只算記憶體，速度看實測</small></li></ul></div></div>";
  function line(o, label) {
    return '<div class="cz-dr' + (label ? "" : " best") + '"><span>' + (label || 'Fewest GPUs<small class="zhs">張數最少</small>') + "</span><b>" + o.g.model + "</b><em><strong>" + o.gpus + "</strong> GPU" + (o.gpus > 1 ? "s" : "") + '<small class="zhs">張</small> · ' + o.servers + " machine" + (o.servers > 1 ? "s" : "") + '<small class="zhs">台</small></em></div>';
  }
  function drawDash(list) {
    var d = $("#czDash"); if (!d) return;
    var h = NOTES + '<p class="cz-dh">Result<small class="zhs">結果</small></p>';
    if (!np()) { d.innerHTML = h + '<p class="cz-wait">Enter the number of people in 1a<small class="zhs">請先在 1a 輸入人數</small></p>'; return; }
    var s = scn(), sum = list.reduce(function (a, x) { return a + x.total; }, 0), opts = machineOpts(list);
    var ref = opts.filter(function (o) { return o.g.id === "rtxpro6000"; })[0];
    h += '<div class="cz-dsel"><b>' + pe.value + " people<small class=\"zhs\">人</small></b><b>NP " + np() + "</b><b>" + s.en + " " + s.k + "K</b><b>" + list.length + " model" + (list.length > 1 ? "s" : "") + '<small class="zhs">模型</small></b></div>';
    h += '<div class="cz-dm"><span>Memory<small class="zhs">記憶體</small></span><b>' + f1(sum, 0) + " GB</b></div>";
    h += line(opts[0]);
    if (ref && ref !== opts[0]) h += line(ref, 'Our tested machine<small class="zhs">平台實測機</small>');
    h += '<a class="cz-dl" href="#memory">Details<small class="zhs">明細</small> ↓</a>';
    d.innerHTML = h;
  }
  function render() {
    var n = np();
    out.textContent = n ? pe.value + " × " + peak() + "% = NP " + n : "—";
    drawScn(); drawMods();
    var list = n ? budgets() : [];
    drawMem(list); drawRec(list); drawDash(list);
  }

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
