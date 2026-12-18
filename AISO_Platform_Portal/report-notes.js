/* Research page footer: measuring conditions and source links live in a Notes corner (PF_UI); only the buttons into our own Benchmark pages stay visible. */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var css = document.createElement("style");
  css.textContent = ".rn-wrap{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.rn{position:relative;margin-left:auto}.rn-b{display:inline-block;padding:8px 14px;border:1px solid rgba(243,239,229,.3);color:var(--gold,#c8b875);font-size:1rem;font-weight:700;cursor:default}.rn-b small{margin-left:6px;font-size:16px}.rn-p{position:absolute;right:0;top:100%;z-index:6;width:min(560px,calc(100vw - 40px));box-sizing:border-box;padding:14px 18px;background:#14161a;border:1px solid var(--gold,#c8b875);visibility:hidden;clip-path:inset(0 0 100% 100%);transition:clip-path .3s ease,visibility 0s .3s;text-align:left}.rn:hover .rn-p,.rn:focus-within .rn-p{visibility:visible;clip-path:inset(0);transition:clip-path .3s ease}.rn-p ul{margin:0;padding-left:20px;color:var(--ivory,#f3efe5);font-size:1rem;line-height:1.7}.rn-p a{display:block;margin-top:10px;color:var(--gold,#c8b875);font-size:1rem;font-weight:700}";
  document.head.appendChild(css);
  window.reportFoot = function (notes, links) {
    var ext = function (l) { return /^https?:/.test(l[0]) || /\.(json|csv)$/.test(l[0]); };
    var label = function (l) { return esc(l[1]) + '<small class="zhs">' + esc(l[2]) + '</small> <span aria-hidden="true">→</span>'; };
    var main = (links || []).filter(function (l) { return !ext(l); }).map(function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '">' + label(l) + "</a>"; }).join(" ");
    var more = (links || []).filter(ext).map(function (l) { return '<a href="' + esc(l[0]) + '"' + (/^https?:/.test(l[0]) ? ' target="_blank" rel="noopener"' : "") + ">" + label(l) + "</a>"; }).join("");
    var list = (notes || []).map(function (n) { return "<li>" + (Array.isArray(n) ? '<span class="lg-en">' + esc(n[0]) + '</span><small class="zhs" data-lg="1">' + esc(n[1]) + "</small>" : esc(n)) + "</li>"; }).join("");
    if (!list && !more) return main;
    return '<div class="rn-wrap"><div>' + main + '</div><div class="rn" tabindex="0"><span class="rn-b">Notes<small>備註</small></span><div class="rn-p">' + (list ? "<ul>" + list + "</ul>" : "") + more + "</div></div></div>";
  };
})();
