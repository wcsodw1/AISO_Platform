/* Customize one-pager: sticky table of contents, tools loaded as you scroll, frames sized to their content. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* frames: load when near the viewport, then follow the content height */
  function fit(f) {
    try {
      var d = f.contentDocument; if (!d || !d.body) return;
      var h = Math.max(d.documentElement.scrollHeight, d.body.scrollHeight); if (h > 100) f.style.height = h + 4 + "px";
      if (!f._ro && window.ResizeObserver) { f._ro = new ResizeObserver(function () { fit(f); }); f._ro.observe(d.body); }
    } catch (e) {}
  }
  function open(f) { if (f.dataset.src && !f.src) { f.addEventListener("load", function () { fit(f); setTimeout(function () { fit(f); }, 800); }); f.src = f.dataset.src; } }
  var frames = $$(".cz-frame");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { open(e.target); io.unobserve(e.target); } }); }, { rootMargin: "700px 0px" });
    frames.forEach(function (f) { io.observe(f); });
  } else frames.forEach(open);
  /* table of contents: click scrolls, scrolling highlights */
  var links = $$("#czToc a"), secs = $$(".cz-sec");
  links.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var s = document.getElementById(a.dataset.t); if (s) { var f = $(".cz-frame", s); if (f) open(f); s.scrollIntoView({ behavior: "smooth", block: "start" }); history.replaceState(null, "", "#" + a.dataset.t); } }); });
  function mark() {
    var cur = secs[0], y = window.innerHeight * 0.35;
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s; });
    links.forEach(function (a) { a.classList.toggle("on", a.dataset.t === cur.dataset.s); });
  }
  window.addEventListener("scroll", mark, { passive: true }); mark();
  /* inputs: the shared head count and peak share */
  var P = "aiso.people", K = "aiso.peak", pe = $("#czPeople"), pk = $("#czPeak"), out = $("#czOut");
  function read(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } }
  function show() { var n = Number(pe.value), p = Number(pk.value); out.textContent = n >= 1 && p > 0 ? n + " × " + p + "% = " + Math.ceil(n * p / 100) + " at once 同時" : "—"; }
  function put() { try { var n = Math.round(Number(pe.value)), p = Number(pk.value); if (n >= 1 && n <= 10000) localStorage.setItem(P, String(n)); else if (pe.value === "") localStorage.removeItem(P); if (p > 0 && p <= 100) localStorage.setItem(K, String(p)); else if (pk.value === "") localStorage.removeItem(K); } catch (e) {} show(); }
  function pull() { if (read(P)) pe.value = read(P); if (read(K)) pk.value = read(K); show(); }
  pull(); pe.addEventListener("input", put); pk.addEventListener("input", put);
  window.addEventListener("storage", pull); window.addEventListener("focus", pull);
})();
