/* Colibri research page (PF_Research / 架構 skill): architecture picture, then three parts. Text in data/colibri-report.json; the speed numbers are computed from
   data/AISO_PRO6000_colibri_speed.json. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bi(en, zh) { return esc(en) + '<small class="zhs">' + esc(zh) + "</small>"; }
  function wrapEn() {
    try {
      var root = document.querySelector("main.lr"); if (!root) return;
      Array.prototype.forEach.call(root.querySelectorAll("small.zhs,.zh-i"), function (z) {
        var run = [], n = z.previousSibling;
        while (n) {
          if (n.nodeType === 3) { run.unshift(n); }
          else if (n.nodeType === 1) { if (n.classList.contains("en") || n.querySelector("small.zhs,.zh-i") || /^(P|UL|OL|DIV|TABLE|H1|H2|H3|SVG|SECTION)$/i.test(n.tagName)) break; run.unshift(n); } else break;
          n = n.previousSibling;
        }
        if (!run.length || !run.some(function (x) { return (x.textContent || "").trim(); })) return;
        var s = document.createElement("span"); s.className = "en"; z.parentNode.insertBefore(s, run[0]); run.forEach(function (x) { s.appendChild(x); });
      });
    } catch (e) { }
  }
  function drawArch(A) {
    var rect = function (x, y, w, h, fill, stroke, sw, dash) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (sw || 1.5) + '"' + (dash ? ' stroke-dasharray="6 5"' : "") + "/>"; };
    var txt = function (x, y, t, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" text-anchor="middle" fill="' + (o.c || "#f3efe5") + '" font-size="' + (o.s || 18) + '" font-weight="' + (o.w || 700) + '">' + esc(t) + "</text>"; };
    var line = function (x1, y1, x2, y2, c, dash) { return '<path d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '" stroke="' + c + '" stroke-width="2.5" fill="none"' + (dash ? ' stroke-dasharray="6 5"' : "") + "/>"; };
    var users = rect(4, 125, 82, 80, "rgba(255,255,255,.06)", "#a89c88") + txt(45, 161, "Users", { s: 17 }) + txt(45, 185, "ask", { s: 16, w: 500, c: "#cfc7b4" });
    var box = function (y, h, name, a, b, col, fill, dash) { return rect(150, y, 270, h, fill, col, 2, dash) + txt(285, y + 30, name, { s: 18 }) + txt(285, y + 58, a, { s: 16, w: 800, c: col }) + txt(285, y + 84, b, { s: 16, w: 500, c: "#cfc7b4" }); };
    var svgNo = users + line(86, 165, 150, 165, "#a89c88") + box(70, 190, "Graphics card", "whole model", "needs all the space", "#d98a66", "rgba(217,138,102,.14)");
    var svgYes = users + line(86, 165, 150, 120, "#a89c88") + box(40, 108, "Graphics card", "busy parts only", "less memory", "#5fd0c4", "rgba(95,208,196,.14)") + line(285, 148, 285, 182, "#7aa7ff", true) + box(182, 108, "Main memory", "all other parts", "slower to use", "#7aa7ff", "rgba(122,167,255,.14)");
    var svg = function (inner, label) { return '<svg class="lr-svg" viewBox="0 0 430 330" role="img" aria-label="' + label + '">' + inner + "</svg>"; };
    var cap = function (c) { return '<p class="lr-pt">' + c[0] + '<small class="zhs">' + esc(c[1]) + "</small></p>"; };
    $("opArch").innerHTML = '<div class="lr-vs">' +
      '<div class="lr-side lr-no"><h3>Without Colibri<small class="zhs">不用 Colibri</small></h3>' + svg(svgNo, "Without Colibri: the whole model must sit on the graphics card") + cap(A.without_cap) + "</div>" +
      '<div class="lr-side lr-yes"><h3>With Colibri<small class="zhs">使用 Colibri</small></h3>' + svg(svgYes, "With Colibri: busy parts on the graphics card, the rest in main memory") + cap(A.with_cap) + "</div></div>";
  }
  var tabs = [["1", $("lrTab1"), $("opPh1")], ["2", $("lrTab2"), $("opPh2")], ["3", $("lrTab3"), $("opPh3")]];
  function show(k) {
    tabs.forEach(function (t) { var on = t[0] === k; t[1].classList.toggle("on", on); t[1].setAttribute("aria-selected", on ? "true" : "false"); t[2].classList.toggle("lr-off", !on); });
    try { history.replaceState(null, "", "#part" + k); } catch (e) { }
  }
  tabs.forEach(function (t) { t[1].onclick = function () { show(t[0]); }; });
  var h = ""; try { h = location.hash; } catch (e) { }
  show(/part3/i.test(h) ? "3" : /part2/i.test(h) ? "2" : "1");

  var get = function (u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
  Promise.all([get("data/colibri-report.json"), get("data/AISO_PRO6000_colibri_speed.json").catch(function () { return null; })]).then(function (rs) {
    var P = rs[0], D = rs[1];
    var stat = function (b) {
      var r = ((D || {}).runs || []).filter(function (x) { return x.vram_budget_gb === b; }); if (!r.length) return null;
      var avg = function (k) { return r.reduce(function (s, x) { return s + x[k]; }, 0) / r.length; };
      return { tps: avg("tok_s"), first: avg("ttft_s"), mem: avg("gpu_used_mib") / 1024, share: D.experts_on_gpu[String(b)] / D.experts_total * 100 };
    };
    var pc = function (v) { var r = Math.round(v); return r === 0 ? "0%" : (r > 0 ? "+" : "−") + Math.abs(r) + "%"; };
    var change = function (b) { var a = stat(0), c = stat(b); return a && c ? (c.tps / a.tps - 1) * 100 : null; };
    var H = P.headline;
    drawArch(P.arch);
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + '</p><ol class="rs-hl">' + H.items.map(function (i) { return "<li>" + bi(i[0], i[1]) + "</li>"; }).join("") + "</ol>";
    $("opUpd").innerHTML = "Updated " + esc(P.updated) + '<small class="zhs">更新日期</small>';
    var table = function (t) { return '<p class="lm-fn">' + bi(t.cap[0], t.cap[1]) + "</p><table><thead><tr>" + t.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
    var measured = function () {
      var base = stat(0), rows = []; if (!base) return "";
      [[0, "No limit", "不限"], [16, "16 GB limit", "限 16 GB"], [8, "8 GB limit", "限 8 GB"]].forEach(function (x) {
        var a = stat(x[0]); if (!a) return;
        var mem = (a.mem / base.mem - 1) * 100;
        rows.push("<tr><td>" + bi(x[1], x[2]) + '<span class="e4-sub">' + bi(Math.round(a.share) + "% of parts on the card · first word " + a.first.toFixed(2) + " s", Math.round(a.share) + "% 在顯卡・首字 " + a.first.toFixed(2) + " 秒") + "</span></td><td>" + a.mem.toFixed(1) + " GiB</td><td>" + Math.round(a.tps) + "</td><td" + (x[0] ? ' class="e4-bad">' + bi(Math.abs(Math.round(change(x[0]))) + "% slower · " + Math.abs(Math.round(mem)) + "% less memory", "慢 " + Math.abs(Math.round(change(x[0]))) + "%・省顯存 " + Math.abs(Math.round(mem)) + "%") : ">—") + "</td></tr>");
      });
      return '<p class="lm-fn">' + bi("Speed against video memory", "速度與顯存") + "</p><table><thead><tr><th>" + bi("Setting", "設定") + "</th><th>" + bi("Memory", "顯存") + "</th><th>" + bi("Tokens/s", "每秒 tokens") + "</th><th>" + bi("Change", "變化") + "</th></tr></thead><tbody>" + rows.join("") + "</tbody></table>";
    };
    var link = function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '"' + (/^https?:/.test(l[0]) ? ' target="_blank" rel="noopener"' : "") + ">" + bi(l[1], l[2]) + ' <span aria-hidden="true">→</span></a>'; };
    P.parts.forEach(function (s) {
      var t = P.statuses[s.status] || [s.status, ""], big = s.big;
      if (s.calc) { var g = change(s.calc.budget); big = g == null ? "—" : pc(g); }
      var mx = '<div class="rs-proof rs-mx">' + (s.tables || []).map(table).join("") + (s.plan ? table(s.plan) : "") + "</div>";
      $("opPh" + s.n).innerHTML = '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
        '<p class="rs-m"><b>Meaning<small class="zhs">意義</small></b>' + bi(s.mean_en, s.mean_zh) + "</p>" +
        '<p class="rs-big' + (s.tone ? " t-" + s.tone : "") + '">' + esc(big) + "<span>" + bi(s.big_en, s.big_zh) + "</span></p>" +
        '<p class="rs-sum"><b>' + bi(s.label_en, s.label_zh) + "</b>" + bi(s.sum_en, s.sum_zh) + "</p>" +
        '<em class="p2-st ' + esc(s.status) + '">' + bi(t[0], t[1]) + "</em>" +
        '<button type="button" class="rs-tg">Data<small class="zhs">數據</small></button><div class="rs-data" hidden>' + mx + "</div></section>";
      $("lrTab" + s.n + "n").innerHTML = bi(t[0], t[1]);
    });
    var all = measured();
    $("opLinks").innerHTML = (all ? '<h2 class="e4-h">' + bi(P.result.en, P.result.zh) + '</h2><p class="e4-s">' + bi(P.result.say_en, P.result.say_zh) + '</p><div class="rs-proof rs-mx e4-prev">' + all + '</div><p class="lm-fn">' + bi(P.note_en, P.note_zh) + "</p>" : "") + P.links.map(link).join(" ");
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
  wrapEn();
})();
