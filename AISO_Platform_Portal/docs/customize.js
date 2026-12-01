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
  /* opened from the Customize menu (customize.html#fit): go to that step and hold it while the frames settle */
  var h0 = (location.hash || "").slice(1);
  if (h0 && document.getElementById(h0)) { frames.forEach(open); target = h0; until = Date.now() + 4000; holdTarget(); }
  /* inputs: the shared head count and peak share */
  var P = "aiso.people", K = "aiso.peak", pe = $("#czPeople"), pk = $("#czPeak"), out = $("#czOut");
  function read(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } }
  function show() { var n = Number(pe.value), p = Number(pk.value); out.textContent = n >= 1 && p > 0 ? n + " × " + p + "% = " + Math.ceil(n * p / 100) + " at once 同時" : "—"; }
  function put() { try { var n = Math.round(Number(pe.value)), p = Number(pk.value); if (n >= 1 && n <= 10000) localStorage.setItem(P, String(n)); else if (pe.value === "") localStorage.removeItem(P); if (p > 0 && p <= 100) localStorage.setItem(K, String(p)); else if (pk.value === "") localStorage.removeItem(K); } catch (e) {} show(); }
  function pull() { if (read(P)) pe.value = read(P); if (read(K)) pk.value = read(K); show(); }
  pull(); pe.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull); window.addEventListener("focus", pull);
})();
