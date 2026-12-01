/* Customize one-pager: sticky table of contents, tools loaded as you scroll, frames sized to their content. */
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
  /* opened from the Customize menu (customize.html#memory): go to that step and hold it while the frames settle; old step names still work */
  var OLD = { inputs: "users", fit: "memory", speed: "machines", prove: "machines" };
  var h0 = (location.hash || "").slice(1); h0 = OLD[h0] || h0;
  if (h0 && document.getElementById(h0)) { frames.forEach(open); target = h0; until = Date.now() + 4000; history.replaceState(null, "", "#" + h0); holdTarget(); }
  /* A. users -> NP, B. scenario; both are pushed into C (Memory budget) and D (Machine fit) */
  var P = "aiso.people", K = "aiso.peak", S = "aiso.scenario", pe = $("#czPeople"), pk = $("#czPeak"), out = $("#czOut");
  var SCN = [
    { id: "chat", en: "Chat", zh: "對話", rng: "1–4K", k: 4 },
    { id: "cs", en: "Support", zh: "客服", rng: "2–4K", k: 4 },
    { id: "typ", en: "Typical", zh: "一般請求", rng: "4–8K", k: 8 },
    { id: "doc", en: "Document", zh: "文件", rng: "3–16K", k: 16 },
    { id: "agent", en: "Agent", zh: "Agent", rng: "7–35K", k: 16, beyond: true },
    { id: "code", en: "Coding", zh: "程式", rng: "20K+", k: 16, beyond: true }
  ];
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} }
  function np() { var n = Number(pe.value), p = Number(pk.value); return n >= 1 && p > 0 ? Math.max(1, Math.ceil(n * p / 100)) : 0; }
  function scn() { var id = read(S); for (var i = 0; i < SCN.length; i++) if (SCN[i].id === id) return SCN[i]; return null; }
  var box = $("#czScn");
  function drawScn() {
    var cur = scn();
    box.innerHTML = SCN.map(function (x) {
      var on = !!(cur && cur.id === x.id);
      return '<button type="button" role="radio" aria-checked="' + on + '" class="cz-sc' + (on ? " on" : "") + '" data-id="' + x.id + '"' + (x.beyond ? ' title="Longer in practice; benchmarked at 16K only 實際更長，只測到 16K"' : "") + '><b>' + x.en + '<small class="zhs">' + x.zh + '</small></b><span>' + x.rng + ' → tested ' + x.k + 'K' + (x.beyond ? ' ⚠' : '') + '</span></button>';
    }).join("");
  }
  box.addEventListener("click", function (e) { var b = e.target.closest(".cz-sc"); if (!b) return; write(S, b.dataset.id); drawScn(); feed(); });
  function setIn(d, id, v) { var el = d.getElementById(id); if (!el || String(el.value) === String(v)) return; el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
  function frameDoc(sel) { var f = $(sel); try { return f && f.src && f.contentDocument && f.contentDocument.body ? f.contentDocument : null; } catch (e) { return null; } }
  function fed() {
    var n = np(), s = scn(), sc = s ? s.en + " " + s.k + "K" : "Scenario —";
    $("#czFedC").innerHTML = 'From A, B<small class="zhs">已帶入</small><b>' + (n ? "NP " + n : "NP —") + "</b><b>" + sc + "</b>";
    $("#czFedD").innerHTML = 'From A, B<small class="zhs">已帶入</small><b>' + (pe.value ? pe.value + " people 人" : "People —") + "</b><b>" + sc + "</b>";
  }
  function feed() {
    var n = np(), s = scn(), c = frameDoc('iframe[data-src^="sizing"]'), d = frameDoc('iframe[data-src^="build-system"]');
    if (c) { if (pe.value) setIn(c, "szUsers", pe.value); if (n) setIn(c, "szConc", n); if (s) setIn(c, "szContext", s.k * 1024); }
    if (d) {
      if (pe.value) setIn(d, "bsPpl", pe.value);
      if (s) { var row = d.querySelector('[data-use="' + s.id + '"]'); if (row && !row.classList.contains("on")) row.click(); }
    }
    fed();
  }
  frames.forEach(function (f) { f.addEventListener("load", function () { setTimeout(feed, 300); setTimeout(feed, 1500); }); });
  function show() { var n = np(); out.textContent = n ? pe.value + " × " + pk.value + "% = NP " + n : "—"; }
  function put() { var n = Math.round(Number(pe.value)), p = Number(pk.value); if (n >= 1 && n <= 10000) write(P, n); else if (pe.value === "") write(P, null); if (p > 0 && p <= 100) write(K, p); else if (pk.value === "") write(K, null); show(); feed(); }
  function pull() { if (Number(read(P))) pe.value = Number(read(P)); if (Number(read(K))) pk.value = Number(read(K)); show(); drawScn(); feed(); }
  pull(); pe.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull); window.addEventListener("focus", pull);
})();
