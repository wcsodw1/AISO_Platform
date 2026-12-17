/* EAGLE-4 research page (PF_Research / 架構 skill): architecture picture, then three parts. Text in data/eagle4-report.json; the EAGLE3 comparison numbers are computed from
   data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json (c_eagle3 against c_baseline). */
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
    var line = function (x1, y1, x2, y2, c) { return '<path d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '" stroke="' + c + '" stroke-width="2" fill="none"/>'; };
    var users = rect(8, 120, 120, 90, "rgba(255,255,255,.06)", "#a89c88") + txt(68, 160, "Users", { s: 18 }) + txt(68, 186, "questions", { s: 16, w: 500, c: "#cfc7b4" });
    var gpu = rect(170, 40, 250, 250, "rgba(157,184,140,.12)", "#9db88c") + txt(295, 70, "One GPU server", { s: 18 }) + rect(190, 90, 210, 66, "rgba(255,255,255,.07)", "rgba(255,255,255,.28)") + txt(295, 120, "Same main model", { s: 18 }) + txt(295, 142, "Qwen3.8 27B", { s: 16, w: 500, c: "#cfc7b4" });
    var svgNo = users + line(128, 165, 170, 123, "#a89c88") + gpu + rect(190, 176, 210, 90, "rgba(217,138,102,.14)", "#d98a66", 2, true) + txt(295, 206, "One word per step", { c: "#d98a66", s: 17, w: 800 }) + txt(295, 232, "the big model writes", { c: "#d98a66", s: 16, w: 500 }) + txt(295, 254, "every word itself", { c: "#d98a66", s: 16, w: 500 });
    var svgYes = users + line(128, 165, 170, 123, "#a89c88") + gpu + rect(180, 176, 106, 90, "rgba(122,167,255,.14)", "#7aa7ff", 2) + txt(233, 206, "EAGLE-4", { c: "#9fc0ff", s: 16, w: 800 }) + txt(233, 230, "guesses", { c: "#9fc0ff", s: 16, w: 500 }) + txt(233, 252, "ahead", { c: "#9fc0ff", s: 16, w: 500 }) +
      line(286, 221, 304, 221, "#5fd0c4") + rect(304, 176, 106, 90, "rgba(95,208,196,.14)", "#5fd0c4", 2) + txt(357, 206, "Big model", { c: "#5fd0c4", s: 16, w: 800 }) + txt(357, 230, "checks in", { c: "#5fd0c4", s: 16, w: 500 }) + txt(357, 252, "one step", { c: "#5fd0c4", s: 16, w: 500 });
    var svg = function (inner, label) { return '<svg class="lr-svg" viewBox="0 0 430 330" role="img" aria-label="' + label + '">' + inner + "</svg>"; };
    var cap = function (c) { return '<p class="lr-pt">' + c[0] + '<small class="zhs">' + esc(c[1]) + "</small></p>"; };
    $("opArch").innerHTML = '<div class="lr-vs">' +
      '<div class="lr-side lr-no"><h3>SGLang without a draft model (baseline)<small class="zhs">SGLang 未用草稿模型（基準）</small></h3>' + svg(svgNo, "Without EAGLE-4: the big model writes one word per step") + cap(A.without_cap) + "</div>" +
      '<div class="lr-side lr-yes"><h3>With EAGLE-4<small class="zhs">使用草稿模型</small></h3>' + svg(svgYes, "With EAGLE-4: a draft model guesses ahead and the big model checks in one step") + cap(A.with_cap) + "</div></div>";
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
  Promise.all([get("data/eagle4-report.json"), get("data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json").catch(function () { return null; })]).then(function (rs) {
    var P = rs[0], D = rs[1], T = {};
    ((D || {}).kv_types || []).forEach(function (t) { T[t.key] = t; });
    var row = function (k, m, np, i) { return ((T[k] || {}).rows || []).filter(function (r) { return r.model === m && r.np === np && r.input === i; })[0]; };
    var pair = function (m, np, i) { var a = row("c_baseline", m, np, i), b = row("c_eagle3", m, np, i); return a && b ? { a: a, b: b, g: (b.aggregate_tps / a.aggregate_tps - 1) * 100 } : null; };
    var pc = function (v) { var r = Math.round(v); return r === 0 ? "0%" : (r > 0 ? "+" : "−") + Math.abs(r) + "%"; };
    var MN = { gemma26: "Gemma 26B", gemma31: "Gemma 31B" };
    var H = P.headline;
    drawArch(P.arch);
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + '</p><p class="e4-one">' + bi(H.items[0][0], H.items[0][1]) + "</p>";
    $("opUpd").innerHTML = 'Technology by AISO-Team TPISoftware<small class="zhs">技術提供：AISO-Team TPISoftware</small>';
    var table = function (t) { return '<p class="lm-fn">' + bi(t.cap[0], t.cap[1]) + "</p><table><thead><tr>" + t.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
    var e3 = function (nps) {
      var rows = [];
      ["gemma26", "gemma31"].forEach(function (m) { nps.forEach(function (np) { [4096, 16384].forEach(function (i) { var p = pair(m, np, i); if (p) rows.push("<tr><td>" + esc(MN[m] + " · " + np + (np === 1 ? " user" : " users") + " · " + Math.round(i / 1024) + "K") + "</td><td>" + p.a.aggregate_tps.toFixed(1) + "</td><td>" + p.b.aggregate_tps.toFixed(1) + '</td><td class="' + (p.g >= 0 ? "rs-gain" : "e4-bad") + '">' + bi(pc(p.g) + (p.g >= 0 ? " faster" : " slower"), pc(p.g) + (p.g >= 0 ? " 變快" : " 變慢")) + "</td></tr>"); }); }); });
      return rows.length ? '<p class="lm-fn">' + bi("EAGLE3 on our PRO6000, words per second", "EAGLE3 在我們的 PRO6000，每秒輸出") + "</p><table><thead><tr><th>" + bi("Case", "情境") + "</th><th>" + bi("No draft", "未使用草稿模型") + "</th><th>EAGLE3</th><th>" + bi("Change", "增減") + "</th></tr></thead><tbody>" + rows.join("") + "</tbody></table>" : "";
    };
    P.parts.forEach(function (s) {
      var t = P.statuses[s.status] || [s.status, ""], big = s.big;
      if (s.calc) { var p = pair(s.calc.model, s.calc.np, s.calc.input); big = p ? pc(p.g) : "—"; }
      var mx = '<div class="rs-proof rs-mx">' + (s.tables || []).map(table).join("") + (s.np ? e3(s.np) : "") + (s.plan ? table(s.plan) : "") + "</div>";
      $("opPh" + s.n).innerHTML = '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
        
        '<p class="rs-big' + (s.tone ? " t-" + s.tone : "") + '">' + esc(big) + "<span>" + bi(s.big_en, s.big_zh) + "</span></p>" +
        '<p class="rs-sum">' + bi(s.sum_en, s.sum_zh) + "</p>" +
        '<em class="p2-st ' + esc(s.status) + '">' + bi(t[0], t[1]) + "</em>" +
        "</section>";
      $("lrTab" + s.n + "n").innerHTML = bi(t[0], t[1]);
    });
    var K = P.k8;
    var k8 = K ? '<section class="e4-tune"><h2>' + bi(K.en, K.zh) + "</h2><p>" + bi(K.sum_en, K.sum_zh) + "</p><p>" + bi(K.people_en, K.people_zh) + "</p><table><thead><tr>" + K.head.map(function (c) { return "<th>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      K.rows.map(function (r) { return "<tr><td>" + bi(r[0][0], r[0][1]) + "</td>" + r.slice(1).map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table><p class="lm-fn">' + bi(K.foot_en, K.foot_zh) + "</p></section>" : "";
    var U = P.tune;
    var tune = U ? '<section class="e4-tune"><h2>' + bi(U.en, U.zh) + "</h2><p>" + bi(U.sum_en, U.sum_zh) + "</p><table><thead><tr>" + U.head.map(function (c) { return "<th>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      U.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" + reportFoot([U.foot_zh], []) + "</section>" : "";
    var Y = P.day2, B2 = function (c) { return typeof c === "string" || c[0] === c[1] ? esc(typeof c === "string" ? c : c[0]) : bi(c[0], c[1]); };
    var day2 = Y ? '<section class="e4-tune e4-d2"><h2>' + bi(Y.en, Y.zh) + '</h2><p>' + bi(Y.cond[0], Y.cond[1]) + '</p><table><thead><tr>' + Y.head.map(function (c) { return "<th>" + B2(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      Y.rows.map(function (r) { return "<tr><td>" + B2(r[0]) + "</td><td>" + B2(r[1]) + "</td><td>" + B2(r[2]) + '</td><td class="d2-' + r[4] + '">' + B2(r[3]) + "</td></tr>"; }).join("") + '</tbody></table><p class="d2-cost">' + bi(Y.cost[0], Y.cost[1]) + '</p><ul class="d2-c">' +
      Y.concl.map(function (c) { return "<li>" + bi(c[0][0] + ": " + c[1][0], c[0][1] + "：" + c[1][1]) + "</li>"; }).join("") + "</ul></section>" : "";
    $("opLinks").innerHTML = day2 + k8 + tune + P.links.map(function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '">' + bi(l[1], l[2]) + ' <span aria-hidden="true">→</span></a>'; }).join(" ") +
      '<p class="lm-fn" lang="en">' + esc(P.attribution_short) + '</p><details class="e4-lic"><summary>License<small class="zhs">授權全文</small></summary><p class="lm-fn" lang="en">' + esc(P.attribution) + "</p></details>";
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
})();
