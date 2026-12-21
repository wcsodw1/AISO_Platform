/* Three-part layout for the engine reports that have their own renderer (David 2026-12-10): Part 1 introduce (picture + three lines),
   Part 2 test data (what / how / link to Benchmark + the test steps), Part 3 conclude (result / R&D suggestion / next). Text: data/report3.json. */
(function () {
  "use strict";
  var me = document.currentScript, key = me.getAttribute("data-key"), pre = me.getAttribute("data-pre");
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bi(v) { return '<span class="en">' + esc(v[0]) + '</span><small class="zhs">' + esc(v[1]) + "</small>"; }
  function row(en, zh, v) { return "<li><b>" + bi([en, zh]) + "</b> " + bi(v) + "</li>"; }
  /* a chart with its numbers under the table, one for each thing the table claims (David 2026-12-14) */
  function fig(c) {
    var max = 0; c.groups.forEach(function (g) { g.v.forEach(function (x) { max = Math.max(max, x); }); });
    var num = function (x) { return x.toLocaleString("en-US", { maximumFractionDigits: c.digits }); };
    return '<figure class="p3-fig"><figcaption>' + bi(c.t) + "<em>" + bi(c.note) + "</em></figcaption>" +
      (c.series.length > 1 ? '<p class="p3-key">' + c.series.map(function (s, i) { return '<span><i class="s' + i + '"></i>' + bi(s) + "</span>"; }).join("") + "</p>" : "") +
      c.groups.map(function (g) {
        return '<div class="p3-g"><b>' + bi(g.l) + '</b><div class="p3-bars">' + g.v.map(function (x, i) { return '<div class="p3-bar"><i class="s' + (g.v.length > 1 ? i : 1) + '" style="width:' + (x / max * 100 * 0.72).toFixed(1) + '%"></i><span>' + num(x) + " " + esc(c.unit) + (g.dv && g.dv[i] ? '<b class="p3-dv ' + (g.dg[i] ? "up" : "down") + '">' + esc(g.dv[i]) + "</b>" : "") + "</span></div>"; }).join("") +
          '</div><strong class="' + (g.good ? "up" : "down") + '">' + esc(g.d || "") + "</strong></div>";
      }).join("") + (c.foot ? '<p class="p3-foot">' + bi(c.foot) + "</p>" : "") + (c.footL ? '<ul class="p3-foot p3-footl">' + c.footL.map(function (f) { return "<li>" + bi(f) + "</li>"; }).join("") + "</ul>" : "") + "</figure>";
  }
  fetch("data/report3.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (all) {
    var d = all[key], tries = 0;
    var wait = setInterval(function () {
      var p = [1, 2, 3].map(function (n) { return $(pre + "Ph" + n); });
      if (!p.every(function (x) { return x && x.children.length; })) { if (++tries > 100) clearInterval(wait); return; }
      clearInterval(wait);
      var steps = p.map(function (x) { var f = document.createElement("div"); while (x.firstChild) f.appendChild(x.firstChild); return f; });
      var head = $(pre + "Head") || $("lmHead"), arch = $(pre + "Arch"), step = document.querySelector("main.lr > p.lr-stp");
      var best = ((head && head.textContent.match(/(\d+)% (?:more words|更多)|每秒[^0-9%]{0,12}(\d+)%/)) || []).filter(Boolean)[1] || "";
      if (head) Array.prototype.forEach.call(head.querySelectorAll("ol"), function (o) { o.remove(); });
      if (step) step.remove();
      if (arch) p[0].appendChild(arch);
      p[0].insertAdjacentHTML("beforeend", '<ol class="rs-hl p3-three">' + row("What it is", "這是什麼", d.intro[0]) + row("The problem", "解決什麼", d.intro[1]) + row("The benefit", "效益", d.intro[2].map(function (t) { return t.replace("{best}", best); })) + "</ol>");
      if (d.limit) p[0].insertAdjacentHTML("beforeend", '<div class="p3-lim"><p class="p3-lim-t">' + bi(d.limit.t) +
        ' <span class="p3-why" tabindex="0">' + bi(["Notes", "Notes"]) + '<span class="p3-tip" role="tooltip">' + d.limit.why.map(function (w) { return "<span>" + bi(w) + "</span>"; }).join("") + "</span></span></p>" +
        '<table class="p3-lt"><thead><tr>' + d.limit.head.map(function (h) { return "<th>" + bi(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        d.limit.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + bi(r[1]) + '</td><td class="p3-no">❌</td></tr>'; }).join("") + "</tbody></table></div>");
      p[1].insertAdjacentHTML("beforeend", '<table class="p3-t"><thead><tr><th>' + bi(["a. What", "a. 測試類型"]) + "</th><th>" + bi(["b. How", "b. 測試方法"]) + "</th><th>" + bi(["c. Result", "c. 結果"]) + "</th></tr></thead><tbody>" + d.rows.map(function (r) { var L = r[3] || ["", 0], go = L[0] ? '<a class="p3-go" href="' + L[0] + '">Benchmark \u2192</a>' : "", miss = L[1] ? "" : '<span class="p3-miss">' + bi(["These numbers are not on Benchmark yet", "這組數字尚未在 Benchmark"]) + "</span>"; return "<tr>" + r.slice(0, 3).map(function (c, i) { return "<td>" + bi(c) + (i === 0 ? go + miss : "") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" +
        d.links.map(function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '">' + bi([l[1], l[2]]) + ' <span aria-hidden="true">→</span></a> '; }).join(""));
      if (d.charts) p[1].querySelector(".p3-t").insertAdjacentHTML("afterend", '<div class="p3-figs">' + d.charts.map(fig).join("") + "</div>");
      /* the chart behind the headline figure, lifted to the top by research-examples.js (R&D 2026-12-21, LMCache) */
      if (d.headChart) p[1].querySelector(".p3-t").insertAdjacentHTML("afterend", '<div class="p3-figs p3-head">' + fig(d.headChart) + "</div>");
      var more = document.createElement("details"); more.className = "p3-more";
      more.innerHTML = "<summary>" + bi(["More charts, numbers and test notes", "更多圖表、數字與測試紀錄"]) + "</summary>";
      var box = document.createElement("div"); steps.forEach(function (s) { box.appendChild(s); }); more.appendChild(box); p[1].appendChild(more);
      var qw = $("opQwen"); if (qw) box.appendChild(qw);
      p[2].insertAdjacentHTML("beforeend", '<ol class="rs-hl p3-three">' + row("Result", "結果", d.res) + row("R&D suggestion", "研發部建議", d.rec) + row("Next", "下一步", d.next) + "</ol>");
      [["Introduction", "介紹", "Overview & benefits", "技術概述與效益"], ["Test data", "測試資料", "Measured results", "實測結果"], ["Conclusion", "結論", "Adoption assessment", "導入評估"]].forEach(function (t, i) {
        var b = $("lrTab" + (i + 1)); if (!b) return;
        var em = b.querySelector("em"), de = b.querySelector(".lr-pdesc");
        if (em) em.innerHTML = bi([t[0], t[1]]);
        if (de) de.innerHTML = bi([t[2], t[3]]);
      });
    }, 100);
  });
  var css = document.createElement("style"); css.textContent = ".p3-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:14px;margin:4px 0 18px}.p3-fig{margin:0;padding:14px 16px;border:1px solid rgba(255,255,255,.16);min-width:0}.p3-fig figcaption{font-size:19px;font-weight:700}.p3-fig figcaption em{display:block;margin-top:2px;font-style:normal;font-weight:400;font-size:16px;color:#98a0ad}.p3-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin:8px 0;font-size:16px}.p3-key i{display:inline-block;width:12px;height:12px;margin-right:6px}.p3-g{display:grid;grid-template-columns:minmax(0,8em) minmax(0,1fr) 4.2em;gap:8px;align-items:center;margin-top:10px;font-size:16px}.p3-bar{display:flex;align-items:center;gap:8px;margin:2px 0}.p3-bar i{height:14px;min-width:2px}.p3-bar span{font-size:16px;white-space:nowrap}.p3-figs .s0{background:#77809a}.p3-figs .s1{background:#d4bb6a}.p3-figs .s2{background:#5fd0c4}.p3-dv{margin-left:8px;font-size:16px}.p3-dv.up{color:#7fd39a}.p3-dv.down{color:#ef8f78}.p3-foot{margin:12px 0 0;font-size:16px;color:#98a0ad;overflow-wrap:anywhere}.p3-footl{padding-left:1.2em}.p3-footl li{margin:4px 0;line-height:1.6}.p3-footl li small.zhs{white-space:normal!important}.p3-g strong{font-size:18px;text-align:right}.p3-g strong.up{color:#7fd39a}.p3-g strong.down{color:#ef8f78}" + ".p3-more{margin:18px 0;border:1px solid rgba(255,255,255,.16)}.p3-more>summary{cursor:pointer;padding:12px 14px;font-size:17px;font-weight:700;color:var(--gold,#d8c779)}.p3-more[open]>summary{border-bottom:1px solid rgba(255,255,255,.16)}.p3-more>div{padding:6px 10px;overflow-wrap:anywhere}" + ".p3-t{width:100%;table-layout:fixed;border-collapse:collapse;margin:8px 0 16px}.p3-t th,.p3-t td{font-size:16px;padding:10px 8px;border:1px solid rgba(255,255,255,.16);vertical-align:top;text-align:left;white-space:normal;overflow-wrap:anywhere;letter-spacing:0}.p3-t th{color:var(--gold,#d8c779)}.p3-t th:nth-child(1){width:22%}.p3-t th:nth-child(3){width:30%}.p3-go,.p3-miss{display:block;margin-top:8px;font-size:16px}.p3-go{color:var(--gold,#d8c779);font-weight:700}.p3-miss{color:#e0a283}" + ".p3-lim{margin:6px 0 18px;padding:12px 14px;border:1px solid #ef8f78;background:rgba(239,143,120,.07)}.p3-lim-t{margin:0 0 10px;font-size:18px;font-weight:700;color:#f3efe5}.p3-why{position:relative;display:inline-block;margin-left:6px;padding:0 8px;border:1px solid rgba(255,255,255,.3);font-size:16px;font-weight:400;color:#e8d98a;cursor:help}.p3-tip{display:none;position:absolute;right:0;left:auto;top:calc(100% + 6px);z-index:30;width:max-content;max-width:min(520px,80vw);padding:10px 12px;background:#1b1f27;border:1px solid rgba(255,255,255,.25);color:#e9e2d2;font-size:16px;font-weight:400;white-space:normal}.p3-tip>span{display:block;margin:4px 0}.p3-why:hover .p3-tip,.p3-why:focus .p3-tip{display:block}.p3-lt{width:100%;max-width:640px;border-collapse:collapse}.p3-lt th,.p3-lt td{font-size:16px;padding:6px 8px;border:1px solid rgba(255,255,255,.16);text-align:left;overflow-wrap:anywhere}.p3-lt th{color:var(--gold,#d8c779)}.p3-lt .p3-no{text-align:center}" + ".p3-three{font-size:18px}.p3-three li{margin:12px 0}.p3-three li>b{color:var(--gold,#d8c779);margin-right:6px}"; document.head.appendChild(css);
})();
