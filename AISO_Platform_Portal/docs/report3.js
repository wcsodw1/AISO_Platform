/* Three-part layout for the engine reports that have their own renderer (David 2026-12-10): Part 1 introduce (picture + three lines),
   Part 2 test data (what / how / link to Benchmark + the test steps), Part 3 conclude (result / R&D suggestion / next). Text: data/report3.json. */
(function () {
  "use strict";
  var me = document.currentScript, key = me.getAttribute("data-key"), pre = me.getAttribute("data-pre");
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bi(v) { return '<span class="en">' + esc(v[0]) + '</span><small class="zhs">' + esc(v[1]) + "</small>"; }
  function row(en, zh, v) { return "<li><b>" + bi([en, zh]) + "</b> " + bi(v) + "</li>"; }
  fetch("data/report3.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (all) {
    var d = all[key], tries = 0;
    var wait = setInterval(function () {
      var p = [1, 2, 3].map(function (n) { return $(pre + "Ph" + n); });
      if (!p.every(function (x) { return x && x.children.length; })) { if (++tries > 100) clearInterval(wait); return; }
      clearInterval(wait);
      var steps = p.map(function (x) { var f = document.createElement("div"); while (x.firstChild) f.appendChild(x.firstChild); return f; });
      var head = $(pre + "Head") || $("lmHead"), arch = $(pre + "Arch"), step = document.querySelector("main.lr > p.lr-stp");
      if (head) Array.prototype.forEach.call(head.querySelectorAll("ol"), function (o) { o.remove(); });
      if (step) step.remove();
      if (arch) p[0].appendChild(arch);
      p[0].insertAdjacentHTML("beforeend", '<ol class="rs-hl p3-three">' + row("What it is", "這是什麼", d.intro[0]) + row("The problem", "解決什麼", d.intro[1]) + row("The benefit", "效益", d.intro[2]) + "</ol>");
      p[1].insertAdjacentHTML("beforeend", '<ol class="rs-hl p3-three">' + row("What we test", "測什麼", d.a) + row("How", "怎麼測", d.b) + "</ol>" +
        d.links.map(function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '">' + bi([l[1], l[2]]) + ' <span aria-hidden="true">→</span></a> '; }).join(""));
      steps.forEach(function (s) { p[1].appendChild(s); });
      p[2].insertAdjacentHTML("beforeend", '<ol class="rs-hl p3-three">' + row("Result", "結果", d.res) + row("R&D suggestion", "研發部建議", d.rec) + row("Next", "下一步", d.next) + "</ol>");
      [["Introduction", "介紹", "What is it and why?", "這是什麼、有什麼好處"], ["Test data", "測試資料", "What we measured", "我們測到什麼"], ["Conclusion", "結論", "Do we use it?", "要不要用"]].forEach(function (t, i) {
        var b = $("lrTab" + (i + 1)); if (!b) return;
        var em = b.querySelector("em"), de = b.querySelector(".lr-pdesc");
        if (em) em.innerHTML = bi([t[0], t[1]]);
        if (de) de.innerHTML = bi([t[2], t[3]]);
      });
    }, 100);
  });
  var css = document.createElement("style"); css.textContent = ".p3-three{font-size:18px}.p3-three li{margin:12px 0}.p3-three li>b{color:var(--gold,#d8c779);margin-right:6px}"; document.head.appendChild(css);
})();
