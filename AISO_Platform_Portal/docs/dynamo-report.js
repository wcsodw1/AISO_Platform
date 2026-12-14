/* NVIDIA Dynamo research page (PF_Research / 架構 skill): architecture picture, then three parts. Text in data/dynamo-report.json; the two-card numbers are computed from
   data/AISO_PRO6000_dynamo_routing.json (written by the Benchmark side). */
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
    var users = rect(4, 125, 82, 80, "rgba(255,255,255,.06)", "#a89c88") + txt(45, 161, "Users", { s: 17 }) + txt(45, 185, "same file", { s: 16, w: 500, c: "#cfc7b4" });
    var card = function (y, name, a, b, col, fill, dash) { return rect(250, y, 174, 108, fill, col, 2, dash) + txt(337, y + 30, name, { s: 18 }) + txt(337, y + 60, a, { s: 16, w: 800, c: col }) + txt(337, y + 86, b, { s: 16, w: 500, c: "#cfc7b4" }); };
    var router = function (a, b, col, fill) { return rect(106, 115, 110, 100, fill, col, 2) + txt(161, 145, "Dynamo", { s: 18 }) + txt(161, 173, a, { s: 16, w: 600, c: col }) + txt(161, 197, b, { s: 16, w: 600, c: col }); };
    var svgNo = users + line(86, 165, 106, 165, "#a89c88") + router("takes", "turns", "#d98a66", "rgba(217,138,102,.12)") + line(216, 145, 250, 94, "#d98a66") + line(216, 185, 250, 236, "#d98a66") +
      card(40, "GPU A", "has the file", "in memory", "#9db88c", "rgba(157,184,140,.12)") + card(182, "GPU B", "reads it all", "again", "#d98a66", "rgba(217,138,102,.14)", true);
    var svgYes = users + line(86, 165, 106, 165, "#a89c88") + router("looks at", "memory", "#7aa7ff", "rgba(122,167,255,.14)") + line(216, 145, 250, 94, "#5fd0c4") + line(216, 185, 250, 236, "#6b6f78", true) +
      card(40, "GPU A", "reuses the file", "starts sooner", "#5fd0c4", "rgba(95,208,196,.14)") + card(182, "GPU B", "free for", "other files", "#a89c88", "rgba(255,255,255,.05)");
    var svg = function (inner, label) { return '<svg class="lr-svg" viewBox="0 0 430 330" role="img" aria-label="' + label + '">' + inner + "</svg>"; };
    var cap = function (c) { return '<p class="lr-pt">' + c[0] + '<small class="zhs">' + esc(c[1]) + "</small></p>"; };
    $("opArch").innerHTML = '<div class="lr-vs">' +
      '<div class="lr-side lr-no"><h3>Without cache-aware routing<small class="zhs">輪流分派</small></h3>' + svg(svgNo, "Without cache-aware routing: the two cards take turns and one rereads the file") + cap(A.without_cap) + "</div>" +
      '<div class="lr-side lr-yes"><h3>With cache-aware routing<small class="zhs">看快取分派</small></h3>' + svg(svgYes, "With cache-aware routing: the request goes to the card that already holds the file") + cap(A.with_cap) + "</div></div>";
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
  Promise.all([get("data/dynamo-report.json"), get("data/AISO_PRO6000_dynamo_routing.json").catch(function () { return null; })]).then(function (rs) {
    var P = rs[0], D = rs[1];
    var stat = function (mode, c) {
      var r = ((D || {}).runs || []).filter(function (x) { return x.mode === mode && x.concurrency === c; }); if (!r.length) return null;
      var sum = function (k) { return r.reduce(function (s, x) { return s + x[k]; }, 0); };
      return { first: sum("ttft_mean_s") / r.length * 1000, mid: sum("ttft_median_s") / r.length * 1000, wall: sum("wall_s") / r.length, reuse: sum("cached_tokens") / sum("prompt_tokens") * 100 };
    };
    var pc = function (v) { var r = Math.round(v); return r === 0 ? "0%" : (r > 0 ? "+" : "−") + Math.abs(r) + "%"; };
    var change = function (c) { var a = stat("round-robin", c), b = stat("kv", c); return a && b ? (b.first / a.first - 1) * 100 : null; };
    var H = P.headline;
    drawArch(P.arch);
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + '</p><div class="dy-figs" id="dyFigs"></div>';
    $("opUpd").innerHTML = "Updated " + esc(P.updated) + '<small class="zhs">更新日期</small>';
    var table = function (t) { return '<p class="lm-fn">' + bi(t.cap[0], t.cap[1]) + "</p><table><thead><tr>" + t.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
    var measured = function () {
      var rows = [];
      var cell = function (m) { return "<td>" + Math.round(m.first) + ' ms<span class="e4-sub">' + bi("reused " + Math.round(m.reuse) + "% · all 48 in " + m.wall.toFixed(1) + " s", "重用 " + Math.round(m.reuse) + "%・48 個 " + m.wall.toFixed(1) + " 秒") + "</span></td>"; };
      [1, 4].forEach(function (c) {
        var a = stat("round-robin", c), b = stat("kv", c); if (!a || !b) return;
        var g = change(c), small = Math.abs(g) < 5, n = Math.abs(Math.round(g));
        rows.push("<tr><td>" + bi(c + " at once", "同時 " + c + " 個") + "</td>" + cell(a) + cell(b) + "<td" + (small ? ">" + bi("No difference", "看不出差別") : ' class="' + (g < 0 ? "rs-gain" : "e4-bad") + '">' + bi(n + "% " + (g < 0 ? "sooner" : "later"), n + "% " + (g < 0 ? "更早" : "更晚"))) + "</td></tr>");
      });
      return rows.length ? '<p class="lm-fn">' + bi("Average wait for the first word", "平均首字等待") + "</p><table><thead><tr><th>" + bi("Requests", "請求") + "</th><th>" + bi("Take turns", "輪流分派") + "</th><th>" + bi("Cache-aware", "看快取分派") + "</th><th>" + bi("Change", "變化") + "</th></tr></thead><tbody>" + rows.join("") + "</tbody></table>" : "";
    };
    var link = function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '"' + (/^https?:/.test(l[0]) ? ' target="_blank" rel="noopener"' : "") + ">" + bi(l[1], l[2]) + ' <span aria-hidden="true">→</span></a>'; };
    P.parts.forEach(function (s) {
      var t = P.statuses[s.status] || [s.status, ""], big = s.big;
      if (s.calc) { var g = change(s.calc.conc); big = g == null ? "—" : pc(g); }
      var mx = '<div class="rs-proof rs-mx">' + (s.tables || []).map(table).join("") + (s.plan ? table(s.plan) : "") + "</div>";
      $("opPh" + s.n).innerHTML = '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
        '<p class="rs-m"><b>Meaning<small class="zhs">意義</small></b>' + bi(s.mean_en, s.mean_zh) + "</p>" +
        '<p class="rs-big' + (s.tone ? " t-" + s.tone : "") + '">' + esc(big) + "<span>" + bi(s.big_en, s.big_zh) + "</span></p>" +
        '<p class="rs-sum"><b>' + bi(s.label_en, s.label_zh) + "</b>" + bi(s.sum_en, s.sum_zh) + "</p>" +
        '<em class="p2-st ' + esc(s.status) + '">' + bi(t[0], t[1]) + "</em>" +
        (s.n === 1 ? '<button type="button" class="rs-tg">Data<small class="zhs">數據</small></button><div class="rs-data" hidden>' + mx + "</div>" : '<div id="dy' + (s.n === 2 ? "Route" : "Heavy") + '"></div>') + "</section>";
      $("lrTab" + s.n + "n").innerHTML = bi(t[0], t[1]);
    });
    /* conclusion (RD, 2026-12-11): recommended setup / benefit / to confirm before use, at the end of Part 3 */
    var V = P.verdict;
    if (V && V.res) {
      var list = function (v, cls) { return '<ul class="dy-l ' + cls + '">' + String(v).split(cls === "zhs" ? /[；。]/ : /(?:;|\.)\s+/).map(function (x) { return x.trim().replace(/[.。；;]$/, ""); }).filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; };
      var col = function (en, zh, v) { return v ? '<div><h3>' + bi(en, zh) + "</h3>" + list(v[0], "lg-en") + list(v[1], "zhs") + "</div>" : ""; };
      $("opConcl").innerHTML = '<h2>' + bi("Conclusion", "結論") + '</h2><div class="dy-c">' + col("Recommendation", "建議", V.res) + col("To confirm before use", "導入前待確認", V.next) + "</div>";
    }
    var fig = function (cls, num, en, zh, sub) { return '<div class="dy-f ' + cls + '"><b>' + num + "</b><span>" + bi(en, zh) + "</span>" + (sub ? "<em>" + sub + "</em>" : "") + "</div>"; };
    get("data/AISO_PRO6000_dynamo_heavy.json").then(function (h) {
      var m = function (mode, key) { var r = h.runs.filter(function (x) { return x.mode === mode && x.concurrency === 16; }); return r.reduce(function (t, x) { return t + x[key]; }, 0) / r.length; };
      var one = m("single", "ttft_mean_s"), kv = m("kv", "ttft_mean_s"), rr = m("round-robin", "ttft_mean_s"), out = m("single", "agg_out_tok_s"), a1 = stat("round-robin", 1), b1 = stat("kv", 1), ms = function (x, y) { return Math.round(x * 1000) + " → " + Math.round(y * 1000) + " ms"; };
      $("dyFigs").innerHTML = (a1 && b1 ? fig("good", pc(change(1)), "first word, one request at a time", "首字等待，逐一請求", Math.round(a1.first) + " → " + Math.round(b1.first) + " ms") : "") +
        fig("good", pc((kv / one - 1) * 100), "first word at 16, second card added", "16 個請求時首字（加第二張卡）", ms(one, kv)) +
        fig("good", "+" + Math.round((m("round-robin", "agg_out_tok_s") / out - 1) * 100) + "～" + Math.round((m("kv", "agg_out_tok_s") / out - 1) * 100) + "%", "total output, second card added", "總輸出（加第二張卡）", "") +
        fig("cost", "+100%", "hardware: two cards instead of one", "代價：硬體（一張變兩張）", "") +
        fig("cost", pc((kv / rr - 1) * 100), "all that cache-aware adds over taking turns", "「送到對的卡」只比輪流多快", ms(rr, kv));
      wrapEn();
    }).catch(function () {});
    $("opLinks").innerHTML = reportFoot(P.notes, P.links);
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
  wrapEn();
})();
