"use strict";
/* Language switch (David 2026-12-09): top-right EN / 中文. Every English line is followed by a small.zhs Chinese line; the switch shows one language only.
   Click the active button again to see both. The choice is remembered. Works on pages that load this file. */
(function () {
  var REP = !!document.querySelector("main.lr"), KEY = REP ? "aiso.lang.rep" : "aiso.lang", root = document.documentElement;
  /* research report pages (main.lr) ship English-only; there the switch adds Chinese (中文 or both) */
  var cur = REP ? "en" : "both"; try { cur = localStorage.getItem(KEY) || cur; } catch (e) { }
  if (["en", "zh", "both"].indexOf(cur) < 0) cur = "both";
  function set(v) { cur = v; root.setAttribute("data-lang", v); try { localStorage.setItem(KEY, v); } catch (e) { } paint(); }
  var box;
  function paint() { if (!box) return; [].forEach.call(box.querySelectorAll("button"), function (b) { var on = b.dataset.l === cur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }
  /* wrap the English that sits in front of each Chinese small, so Chinese-only mode can hide it (text nodes and plain <b>/<span> only; dots, cites and tips stay) */
  function wrap(scope) {
    [].forEach.call((scope || document).querySelectorAll("small.zhs"), function (z) {
      var p = z.parentNode; if (!p || z.dataset.lg) return; z.dataset.lg = "1";
      var n = z.previousSibling, grp = [];
      while (n && !(n.nodeType === 1 && n.classList.contains("zhs"))) { var prev = n.previousSibling; if (n.nodeType === 3 ? n.textContent.trim() : (n.nodeType === 1 && /^(B|STRONG|SPAN|EM|I)$/.test(n.tagName) && (!n.className || n.className === "en"))) grp.unshift(n); n = prev; }
      if (!grp.length) return;
      var s = document.createElement("span"); s.className = "lg-en"; p.insertBefore(s, grp[0]); grp.forEach(function (g) { s.appendChild(g); });
    });
  }
  var css = document.createElement("style");
  css.textContent = 'html[data-lang="zh"] main.lr small.zhs,html[data-lang="both"] main.lr small.zhs{display:inline!important}html[data-lang="zh"] main.lr .zh-i,html[data-lang="both"] main.lr .zh-i{display:inline!important}' + 'html[data-lang="en"] .zhs,html[data-lang="en"] .zh{display:none!important}html[data-lang="zh"] .lg-en{display:none!important}html[data-lang="zh"] small.zhs,html[data-lang="zh"] .zh{display:inline;font-size:inherit!important;color:inherit!important;margin:0!important}' +
    '.lang-sw{position:fixed;top:86px;right:14px;z-index:60;display:flex;border:1px solid rgba(244,239,228,.4);background:#14171c}.lang-sw button{padding:6px 14px;border:0;background:transparent;color:#f4efe4;font:inherit;font-size:16px;font-weight:700;cursor:pointer}.lang-sw button+button{border-left:1px solid rgba(244,239,228,.4)}.lang-sw button.on{background:#d4bb6a;color:#14171c}.lang-sw.top{position:static;width:max-content;margin:10px 0 10px auto;grid-column:1/-1}.cz-ctabs{position:relative}.lang-sw.in{position:absolute;top:50%;right:14px;transform:translateY(-50%);z-index:5}@media(max-width:760px){.lang-sw.in{position:static;transform:none;margin:8px 14px;align-self:flex-start;width:max-content}}';
  document.head.appendChild(css);
  function init() {
    root.setAttribute("data-lang", cur);
    box = document.createElement("div"); box.className = "lang-sw"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Language 語言");
    box.innerHTML = '<button type="button" data-l="en">EN</button><button type="button" data-l="zh">中文</button>';
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; set(b.dataset.l === cur ? "both" : b.dataset.l); });
    var host = document.getElementById("czCust"); if (host) { box.classList.add("in"); host.appendChild(box); } else { var mn = document.querySelector("main"); if (mn) { box.classList.add("top"); mn.insertBefore(box, mn.firstChild); } else document.body.appendChild(box); } paint(); wrap(document);
    var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { wrap(document); }, 150); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
