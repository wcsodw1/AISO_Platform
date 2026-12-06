/* Engine-comparison research page (PF_Research layout): architecture picture, then three parts. All text and numbers come from the JSON named in main[data-src]. */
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
    var rect = function (x, y, w, h, fill, stroke) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>'; };
    var txt = function (x, y, t, s, w, c) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" fill="' + c + '" font-size="' + s + '" font-weight="' + w + '">' + esc(t) + "</text>"; };
    var side = function (X, cls, col, fill) {
      var svg = '<svg class="lr-svg" viewBox="0 0 430 250" role="img" aria-label="' + esc(X.title[0]) + '">' + rect(4, 85, 82, 80, "rgba(255,255,255,.06)", "#a89c88") + txt(45, 121, "Users", 17, 700, "#f3efe5") + txt(45, 145, "ask", 16, 500, "#cfc7b4") +
        '<path d="M86 125L150 125" stroke="#a89c88" stroke-width="2.5"/>' + rect(150, 60, 270, 130, fill, col) + txt(285, 98, X.box[0], 20, 700, "#f3efe5") + txt(285, 128, X.box[1], 16, 800, col) + txt(285, 156, X.box[2], 16, 500, "#cfc7b4") + "</svg>";
      return '<div class="lr-side ' + cls + '"><h3>' + bi(X.title[0], X.title[1]) + "</h3>" + svg + '<p class="lr-pt">' + X.cap[0] + '<small class="zhs">' + esc(X.cap[1]) + "</small></p></div>";
    };
    $("opArch").innerHTML = '<div class="lr-vs">' + side(A.without, "lr-no", "#d98a66", "rgba(217,138,102,.14)") + side(A["with"], "lr-yes", "#5fd0c4", "rgba(95,208,196,.14)") + "</div>";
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
  get(document.querySelector("main.lr").getAttribute("data-src")).then(function (P) {
    var H = P.headline;
    drawArch(P.arch);
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + '</p><ol class="rs-hl">' + H.items.map(function (i) { return "<li>" + bi(i[0], i[1]) + "</li>"; }).join("") + "</ol>";
    $("opUpd").innerHTML = "Updated " + esc(P.updated) + '<small class="zhs">更新日期</small>';
    var table = function (t) { return '<p class="lm-fn">' + bi(t.cap[0], t.cap[1]) + "</p><table><thead><tr>" + t.head.map(function (c) { return "<th>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
    var link = function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '"' + (/^https?:/.test(l[0]) ? ' target="_blank" rel="noopener"' : "") + ">" + bi(l[1], l[2]) + ' <span aria-hidden="true">→</span></a>'; };
    P.parts.forEach(function (s) {
      var t = P.statuses[s.status] || [s.status, ""], big = s.big;
      var mx = '<div class="rs-proof rs-mx">' + (s.tables || []).map(table).join("") + (s.plan ? table(s.plan) : "") + "</div>";
      $("opPh" + s.n).innerHTML = '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
        '<p class="rs-m"><b>Meaning<small class="zhs">意義</small></b>' + bi(s.mean_en, s.mean_zh) + "</p>" +
        '<p class="rs-big' + (s.tone ? " t-" + s.tone : "") + '">' + esc(big) + "<span>" + bi(s.big_en, s.big_zh) + "</span></p>" +
        '<p class="rs-sum"><b>' + bi(s.label_en, s.label_zh) + "</b>" + bi(s.sum_en, s.sum_zh) + "</p>" +
        '<em class="p2-st ' + esc(s.status) + '">' + bi(t[0], t[1]) + "</em>" +
        '<button type="button" class="rs-tg">Data<small class="zhs">數據</small></button><div class="rs-data" hidden>' + mx + "</div></section>";
      $("lrTab" + s.n + "n").innerHTML = bi(t[0], t[1]);
    });
    var R = P.result;
    $("opLinks").innerHTML = (R ? '<h2 class="e4-h">' + bi(R.en, R.zh) + '</h2><p class="e4-s">' + bi(R.say_en, R.say_zh) + '</p><div class="rs-proof rs-mx e4-prev">' + table(R.table) + '</div><p class="lm-fn">' + bi(P.note_en, P.note_zh) + "</p>" : "") + P.links.map(link).join(" ");
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
  wrapEn();
})();
