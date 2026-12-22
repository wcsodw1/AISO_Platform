/* PF_UI line 61 (R&D 2026-12-22, David 「請全部看過」): a data string may carry U+2028 between items.
   Each item becomes its own line (a bullet when there are two or more); a hover tip gets one "• item" per line. */
(function () {
  var LS = "\u2028";
  function fix(root) {
    if (!root || !root.querySelectorAll) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeValue.indexOf(LS) > -1 ? 1 : 3; } }), a = [];
    while (w.nextNode()) a.push(w.currentNode);
    a.forEach(function (n) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.nodeName)) return;
      if (p.closest && p.closest("svg")) { n.nodeValue = n.nodeValue.split(LS).join(" "); return; }
      var parts = n.nodeValue.split(LS).map(function (s) { return s.trim(); }).filter(Boolean), f = document.createDocumentFragment();
      parts.forEach(function (s) { var e = document.createElement("span"); e.className = parts.length > 1 ? "pf-ln pf-b" : "pf-ln"; e.textContent = s; f.appendChild(e); });
      p.replaceChild(f, n);
    });
    Array.prototype.forEach.call(root.querySelectorAll("[title]"), function (e) {
      if (e.title.indexOf(LS) > -1) e.title = e.title.split(LS).map(function (s) { return "• " + s.trim(); }).join("\n");
    });
  }
  var css = document.createElement("style");
  css.textContent = ".pf-ln{display:block}.pf-b{padding-left:1em;text-indent:-1em}.pf-b::before{content:\"• \"}";
  document.head.appendChild(css);
  function run() { fix(document.body); var t = 0; new MutationObserver(function () { if (!t) t = setTimeout(function () { t = 0; fix(document.body); }, 60); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
