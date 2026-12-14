/* A chart with its numbers next to what the page says (David 2026-12-14). Data: data/report-figs.json[data-key]; each entry is drawn after the
   data-target element with the same index, and redrawn if the page renderer replaces it. */
(function () {
  "use strict";
  var me = document.currentScript, key = me.getAttribute("data-key"), target = me.getAttribute("data-target");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bi(v) { return '<span class="en">' + esc(v[0]) + '</span><small class="zhs">' + esc(v[1]) + "</small>"; }
  function fig(c) {
    var max = 0; c.groups.forEach(function (g) { g.v.forEach(function (x) { max = Math.max(max, x); }); });
    var num = function (x) { return x.toLocaleString("en-US", { maximumFractionDigits: c.digits }); };
    return '<figure class="p3-fig"><figcaption>' + bi(c.t) + "<em>" + bi(c.note) + "</em></figcaption>" +
      '<p class="p3-key">' + c.series.map(function (s, i) { return '<span><i class="s' + i + '"></i>' + bi(s) + "</span>"; }).join("") + "</p>" +
      c.groups.map(function (g) {
        return '<div class="p3-g"><b>' + bi(g.l) + '</b><div>' + g.v.map(function (x, i) { return '<div class="p3-bar"><i class="s' + i + '" style="width:' + (x / max * 72).toFixed(1) + '%"></i><span>' + num(x) + " " + esc(c.unit) + "</span></div>"; }).join("") +
          '</div><strong class="' + (g.good ? "up" : "down") + '">' + esc(g.d || "") + "</strong></div>";
      }).join("") + "</figure>";
  }
  var css = document.createElement("style");
  css.textContent = ".p3-fig{margin:12px 0;padding:14px 16px;border:1px solid rgba(255,255,255,.16);min-width:0;max-width:720px;grid-column:1/-1;text-align:left}.p3-fig figcaption{font-size:19px;font-weight:700}.p3-fig figcaption em{display:block;margin-top:2px;font-style:normal;font-weight:400;font-size:16px;color:#98a0ad}.p3-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin:8px 0;font-size:16px}.p3-key i{display:inline-block;width:12px;height:12px;margin-right:6px}.p3-g{display:grid;grid-template-columns:minmax(0,7em) minmax(0,1fr) 4.2em;gap:8px;align-items:center;margin-top:10px;font-size:16px}.p3-bar{display:flex;align-items:center;gap:8px;margin:2px 0}.p3-bar i{height:14px;min-width:2px}.p3-bar span{font-size:16px;white-space:nowrap}.p3-fig .s0{background:#77809a}.p3-fig .s1{background:#d4bb6a}.p3-fig .s2{background:#5fd0c4}.p3-g strong{font-size:18px;text-align:right}.p3-g strong.up{color:#7fd39a}.p3-g strong.down{color:#ef8f78}";
  document.head.appendChild(css);
  fetch("data/report-figs.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (all) {
    var list = all[key] || [];
    var draw = function () {
      if (document.querySelector("#rsExample .p3-fig")) return;   /* the template moved them to the top block */
      var at = document.querySelectorAll(target);
      var put = function (t, html) { if (!t || (t.nextElementSibling && t.nextElementSibling.classList.contains("p3-fig"))) return; t.insertAdjacentHTML("afterend", html); };
      /* one anchor for several charts: draw them all there */
      if (at.length === 1) return put(at[0], list.map(fig).join(""));
      list.forEach(function (c, i) { put(at[i], fig(c)); });
    };
    draw();
    new MutationObserver(draw).observe(document.querySelector("main"), { childList: true, subtree: true });
  });
})();
