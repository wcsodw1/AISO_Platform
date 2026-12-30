"use strict";
/* Language switch (David 2026-12-09): top-right EN / 中文. Every English line is followed by a small.zhs Chinese line; the switch shows one language only,
   English by default (David 2026-12-10). The choice is remembered. Works on pages that load this file. */
(function () {
  var REP = !!document.querySelector("main.lr"), KEY = REP ? "aiso.lang.rep" : "aiso.lang", root = document.documentElement;
  var cur = "en"; try { cur = localStorage.getItem(KEY) || cur; } catch (e) { }
  if (cur !== "zh") cur = "en";
  function set(v) { cur = v; root.setAttribute("data-lang", v); try { localStorage.setItem(KEY, v); } catch (e) { } paint(); }
  var box;
  function paint() { if (!box) return; [].forEach.call(box.querySelectorAll("button"), function (b) { var on = b.dataset.l === cur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }
  /* wrap the English that sits in front of each Chinese small, so Chinese-only mode can hide it (text nodes and plain <b>/<span> only; dots, cites and tips stay) */
  function wrap(scope) {
    [].forEach.call((scope || document).querySelectorAll("small.zhs, main.st h2 > span.zh, main .v2-sub > span.zh-i"), function (z) {
      var p = z.parentNode; if (!p || z.dataset.lg) return; z.dataset.lg = "1";
      var n = z.previousSibling, grp = [];
      while (n && !(n.nodeType === 1 && (n.classList.contains("zhs") || n.classList.contains("zh")))) { var prev = n.previousSibling; if (n.nodeType === 3 ? n.textContent.trim() : (n.nodeType === 1 && /^(B|STRONG|SPAN|EM|I)$/.test(n.tagName) && (!n.className || n.className === "en"))) grp.unshift(n); n = prev; }
      if (!grp.length) return;
      /* David 2026-12-10 "為什麼model name不顯示出來": a Chinese line that is not a translation (no Chinese in it, or it drops a machine / model name or a percentage) must not hide the line in front of it */
      var en = grp.map(function (g) { return g.textContent; }).join(" "), zh = z.textContent;
      if (!zh.trim()) return;
      if (!/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(zh)) {   /* "Gemma 4 25、Qwen3.6 25" is Chinese too: it has 、 */ if (en.trim() !== zh.trim()) z.classList.remove("zhs", "zh"); if (en.trim() !== zh.trim()) return; }
      grp = grp.filter(function (g) { return !/^\s*[+\u2212-]?[\d.,]+\s*[%×x]?\s*$/.test(g.textContent); });
      if (!grp.length || (en.match(/PRO6000|GB10|AISO1|B60|B70|AMD|Intel|NVIDIA|Gemma|Qwen|Inkling|GPT-OSS|llama\.cpp|\d+(?:\.\d+)?%/g) || []).some(function (k) { return zh.indexOf(k) < 0 && !/^[+\u2212-]?[\d.]+%$/.test(k); })) return;
      var s = document.createElement("span"); s.className = "lg-en"; p.insertBefore(s, grp[0]); grp.forEach(function (g) { s.appendChild(g); });
    });
  }
  /* Benchmark pages (main.st) also write Chinese inside plain text and plain small: hide that part in English mode (David 2026-12-10: 中英文對照) */
  var CJK = /[一-鿿]/;
  function span(cls, text) { var s = document.createElement("span"); s.className = cls; s.textContent = text; return s; }
  function bench() {
    var main = document.querySelector("main.st"); if (!main) return;
    var w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) if (CJK.test(n.nodeValue) && !n.parentElement.closest(".zhs,.zh,.lg-en,.ts-raw,pre,code,textarea,option,style,script")) nodes.push(n);
    nodes.forEach(function (n) {
      var t = n.nodeValue, back = t.match(/^\s*返回\s+(.+?)\s*$/), m = t.match(/^([^一-鿿「（]*[A-Za-z]{2}[^一-鿿「（]*?[\s·.:：]+)([一-鿿「（][\s\S]*)$/);
      if (back) { n.replaceWith(span("lg-en", "Back to " + back[1]), span("zhs", t.trim())); return; }
      if (m) { n.replaceWith(document.createTextNode(m[1]), span("zhs", m[2])); return; }
      var p = n.parentElement;
      if (p.tagName === "SMALL" && !p.className && p.firstChild === n && p.childNodes.length === 1) { p.className = "zhs"; return; }
      if (n.previousSibling) n.replaceWith(span("zhs", t));
    });
  }
  var css = document.createElement("style");
  css.textContent = 'html[data-lang="zh"] main.lr small.zhs,html[data-lang="both"] main.lr small.zhs{display:inline!important}html[data-lang="zh"] main.lr .zh-i,html[data-lang="both"] main.lr .zh-i{display:inline!important}' + 'html[data-lang="en"] .zhs,html[data-lang="en"] .zh{display:none!important}html[data-lang="en"] body main .zhs,html[data-lang="en"] body main .zh{display:none!important}html[data-lang="zh"] .lg-en{display:none!important}html[data-lang="zh"] main.st span.zhs{margin:0!important}html[data-lang="zh"] small.zhs,html[data-lang="zh"] .zh{display:inline;font-size:inherit!important;color:inherit!important;margin:0!important}' +
    '.lang-sw{position:fixed;top:86px;right:14px;z-index:60;display:flex;border:1px solid rgba(244,239,228,.4);background:#14171c}.lang-sw button{padding:6px 14px;border:0;background:transparent;color:#f4efe4;font:inherit;font-size:16px;font-weight:700;cursor:pointer}.lang-sw button+button{border-left:1px solid rgba(244,239,228,.4)}.lang-sw button.on{background:#d4bb6a;color:#14171c}.lang-sw.slot{position:static;width:max-content}.lang-sw.top{position:static;width:max-content;margin:10px 0 10px auto;grid-column:1/-1}.cz-ctabs{position:relative}.lang-sw.in{position:absolute;top:50%;right:14px;transform:translateY(-50%);z-index:5}@media(max-width:760px){.lang-sw.in{position:static;transform:none;margin:8px 14px;align-self:flex-start;width:max-content}}';
  document.head.appendChild(css);
  function init() {
    root.setAttribute("data-lang", cur);
    box = document.createElement("div"); box.className = "lang-sw"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Language 語言");
    box.innerHTML = '<button type="button" data-l="en">EN</button><button type="button" data-l="zh">中文</button>';
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; set(b.dataset.l); });
    var host = document.getElementById("czCust"), slot = document.querySelector("[data-lang-host]"); if (host) { box.classList.add("in"); host.appendChild(box); } else if (slot) { box.classList.add("slot"); slot.appendChild(box); } else { var mn = document.querySelector("main"); if (mn) { box.classList.add("top"); mn.insertBefore(box, mn.firstChild); } else document.body.appendChild(box); } paint(); bench(); wrap(document);
    /* throttle, not debounce: the replay and timers change the page all the time, so "wait until it is quiet" never came and new text stayed bilingual (David 2026-12-14) */
    var t = 0; new MutationObserver(function () { if (!t) t = setTimeout(function () { t = 0; bench(); wrap(document); }, 150); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
