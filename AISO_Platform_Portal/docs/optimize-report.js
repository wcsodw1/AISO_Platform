/* Optimize research page (PF_Research / 架構 skill): architecture picture, then three parts. Text in data/optimize-report.json; every number is computed from
   data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json (new input, short protocol), so the page follows the runs. */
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
  /* architecture: same server, plain model vs the stacked setup */
  (function () {
    var rect = function (x, y, w, h, fill, stroke, sw, dash) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (sw || 1.5) + '"' + (dash ? ' stroke-dasharray="6 5"' : "") + "/>"; };
    var txt = function (x, y, t, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" text-anchor="middle" fill="' + (o.c || "#f3efe5") + '" font-size="' + (o.s || 18) + '" font-weight="' + (o.w || 700) + '">' + esc(t) + "</text>"; };
    var line = function (x1, y1, x2, y2, c, dash) { return '<path d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '" stroke="' + c + '" stroke-width="2" fill="none"' + (dash ? ' stroke-dasharray="6 5"' : "") + "/>"; };
    var users = rect(8, 120, 120, 90, "rgba(255,255,255,.06)", "#a89c88") + txt(68, 160, "Users", { s: 18 }) + txt(68, 186, "real chat", { s: 15, w: 500, c: "#cfc7b4" });
    var gpu = rect(170, 40, 250, 250, "rgba(157,184,140,.12)", "#9db88c") + txt(295, 70, "PRO6000 server", { s: 18 }) + rect(190, 90, 210, 66, "rgba(255,255,255,.07)", "rgba(255,255,255,.28)");
    var svgNo = users + line(128, 165, 170, 123, "#a89c88") + gpu + txt(295, 116, "llama.cpp + Gemma", { s: 18 }) + txt(295, 140, "Q4_K_M file", { s: 15, w: 500, c: "#cfc7b4" }) +
      rect(190, 176, 210, 90, "rgba(217,138,102,.14)", "#d98a66", 2, true) + txt(295, 206, "One word per step", { c: "#d98a66", s: 17, w: 800 }) + txt(295, 232, "the big model writes", { c: "#d98a66", s: 15, w: 500 }) + txt(295, 252, "every word itself", { c: "#d98a66", s: 15, w: 500 });
    var svgYes = users + line(128, 165, 170, 123, "#a89c88") + gpu + txt(295, 116, "llama.cpp + Gemma", { s: 18 }) + txt(295, 140, "QAT file · Batch 4096", { s: 15, w: 500, c: "#9fc0ff" }) +
      rect(190, 176, 100, 90, "rgba(122,167,255,.14)", "#7aa7ff", 2) + txt(240, 206, "MTP helper", { c: "#9fc0ff", s: 16, w: 800 }) + txt(240, 230, "guesses the", { c: "#9fc0ff", s: 14, w: 500 }) + txt(240, 248, "next words", { c: "#9fc0ff", s: 14, w: 500 }) +
      line(290, 221, 310, 221, "#5fd0c4") + rect(310, 176, 90, 90, "rgba(95,208,196,.14)", "#5fd0c4", 2) + txt(355, 206, "Big model", { c: "#5fd0c4", s: 16, w: 800 }) + txt(355, 230, "checks them", { c: "#5fd0c4", s: 14, w: 500 }) + txt(355, 248, "in one step", { c: "#5fd0c4", s: 14, w: 500 });
    var svg = function (inner, label) { return '<svg class="lr-svg" viewBox="0 0 560 330" role="img" aria-label="' + label + '">' + inner + "</svg>"; };
    $("opArch").innerHTML = '<div class="lr-vs">' +
      '<div class="lr-side lr-no"><h3>llama.cpp standard settings (baseline)<small class="zhs">llama.cpp 原始設定（基準）</small></h3>' + svg(svgNo, "Plain model: the big model writes one word per step") +
      '<p class="lr-pt">The big model writes <b>one word per step</b>.<small class="zhs">主模型每步生成一個詞</small></p></div>' +
      '<div class="lr-side lr-yes"><h3>With<small class="zhs">最佳化後</small></h3>' + svg(svgYes, "Optimised: a helper guesses the next words and the big model checks them in one step") +
      '<p class="lr-pt">A small helper <b>guesses the next words</b>; the big model <b>checks them in one step</b>.<small class="zhs">草稿模型預測多個詞，主模型單步驗證</small></p></div></div>';
  })();
  var tabs = [["1", $("lrTab1"), $("opPh1")], ["2", $("lrTab2"), $("opPh2")], ["3", $("lrTab3"), $("opPh3")]];
  function show(k) {
    tabs.forEach(function (t) { var on = t[0] === k; t[1].classList.toggle("on", on); t[1].setAttribute("aria-selected", on ? "true" : "false"); t[2].classList.toggle("lr-off", !on); });
    try { history.replaceState(null, "", "#part" + k); } catch (e) { }
  }
  tabs.forEach(function (t) { t[1].onclick = function () { show(t[0]); }; });
  var h = ""; try { h = location.hash; } catch (e) { }
  show(/part3/i.test(h) ? "3" : /part2/i.test(h) ? "2" : "1");

  var SINGLE = ["kv_q8", "kv_q4", "qat", "mtp_q4km", "dflash_g", "eagle3", "ngram_simple", "ngram_map_k", "ngram_mod", "ngram_cache", "fa_off", "nograph", "batch2048", "w_q4", "w_q8"];
  var STACK = [["qat", "QAT (Q4_0)", "QAT（Q4_0）"], ["mtp_q4km", "MTP (Q4_K_M)", "MTP（Q4_K_M）"], ["mtp", "QAT + MTP", "QAT + MTP"], ["mtp_b2048", "QAT + MTP + Batch 2048", "QAT + MTP + Batch 2048"]];
  var TUNE = [["mtp_b2048", "Batch 2048", "批次 2048"], ["mtp_b4096", "Batch 4096", "批次 4096"], ["mtp_b8192", "Batch 8192", "批次 8192"], ["mtp_b2048_n2", "Batch 2048 · helper guesses 2", "批次 2048・猜 2 個"], ["mtp_b2048_n4", "Batch 2048 · guesses 4", "批次 2048・猜 4 個"], ["mtp_b2048_n6", "Batch 2048 · guesses 6", "批次 2048・猜 6 個"],
    ["mtp_b4096_pmin3", "Batch 4096 · sure-ness 0.3", "批次 4096・把握度 0.3"], ["mtp_b4096_pmin2", "Batch 4096 · sure-ness 0.2", "批次 4096・把握度 0.2"], ["mtp_b4096_pmin4", "Batch 4096 · sure-ness 0.4", "批次 4096・把握度 0.4"], ["mtp_b4096_dkv8", "Batch 4096 · helper memory q8_0", "批次 4096・輔助模型記憶體 q8_0"]];
  Promise.all([fetch("data/optimize-report.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
    fetch("data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })]).then(function (rs) {
    var P = rs[0], D = rs[1], T = {};
    D.kv_types.forEach(function (t) { T[t.key] = t; });
    var MS = ["gemma26", "gemma31"], NP = [1, 5], IN = [4096, 16384];
    var row = function (k, m, np, i) { return ((T[k] || {}).rows || []).filter(function (r) { return r.model === m && r.np === np && r.input === i; })[0]; };
    var gain = function (k) { var v = []; MS.forEach(function (m) { NP.forEach(function (np) { IN.forEach(function (i) { var a = row("c_" + k, m, np, i), b = row("c_baseline", m, np, i); if (a && b) v.push((a.aggregate_tps / b.aggregate_tps - 1) * 100); }); }); }); return v.length === 8 && !(T["c_" + k] || {}).running ? v.reduce(function (s, x) { return s + x; }, 0) / 8 : null; };
    var lab = function (k) { return ((T["c_" + k] || {}).label || [k])[0]; };
    var CASES = []; MS.forEach(function (m) { NP.forEach(function (np) { IN.forEach(function (i) { CASES.push([m, np, i]); }); }); });
    var MN = { gemma26: "Gemma 26B", gemma31: "Gemma 31B" };
    var stat = function (k) { var rs = CASES.map(function (c) { return row("c_" + k, c[0], c[1], c[2]); }); if (rs.some(function (r) { return !r; }) || (T["c_" + k] || {}).running) return null; var av = function (f) { return rs.reduce(function (s, r) { return s + r[f]; }, 0) / rs.length; }; return { tps: av("aggregate_tps"), ttft: av("ttft_s"), tpot: av("tpot_ms") }; };
    var fx = function (v, d) { return v == null ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var pc = function (v) { var r = Math.round(v); return r === 0 ? "0%" : (r > 0 ? "+" : "−") + Math.abs(r) + "%"; };
    var fill = function (s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); };
    var G = {}; SINGLE.concat(["mtp", "mtp_b2048"]).concat(TUNE.map(function (x) { return x[0]; })).forEach(function (k) { G[k] = gain(k); });
    var single = SINGLE.filter(function (k) { return G[k] != null; }).sort(function (a, b) { return G[b] - G[a]; });
    var bestS = single[0], worstS = single[single.length - 1], bad = single.filter(function (k) { return G[k] < 0; }).length;
    var tuneDone = TUNE.filter(function (x) { return G[x[0]] != null; });
    var bestT = tuneDone.slice().sort(function (a, b) { return G[b[0]] - G[a[0]]; })[0];
    var best = bestT && G[bestT[0]] != null ? Math.max(G[bestT[0]], G.mtp_b2048 || 0) : G.mtp_b2048;
    var base2048 = G.mtp_b2048, mtp = G.mtp;
    var H = P.headline, o = { best: Math.round(best) };
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + '</p><ol class="rs-hl">' + H.items.map(function (i) { return "<li>" + bi(fill(i[0], o), fill(i[1], o)) + "</li>"; }).join("") + "</ol>";
    var W = P.qwen;
    if (W && $("opQwen")) {
      var wc = function (v) { return v == null ? "—" : '<b style="color:' + (v >= 5 ? "#6fdc9a" : v < 0 ? "#e0a283" : "#d8c779") + '">' + (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%</b>"; };
      $("opQwen").className = "report-section op-qw";
      $("opQwen").innerHTML = '<h2>' + bi(W.en, W.zh) + "</h2><p class=\"lr-big\">" + bi(W.head_en, W.head_zh) + "</p><ul>" + W.points.map(function (p) { return "<li>" + bi(p[0], p[1]) + "</li>"; }).join("") + "</ul>" +
        '<p class="lm-fn">' + bi(W.table_en, W.table_zh) + "</p><table><thead><tr><th>" + bi("Setting", "設定") + "</th>" + W.models.map(function (m) { return "<th>" + esc(m) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        W.rows.map(function (r) { return "<tr><td>" + bi(r[0], r[1]) + "</td>" + r.slice(2).map(function (v) { return "<td>" + wc(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" +
        '<p class="lm-fn">' + bi(W.std_en, W.std_zh) + "</p><table><thead><tr><th>" + bi("Model", "模型") + "</th><th>1·4K</th><th>1·16K</th><th>5·4K</th><th>5·16K</th></tr></thead><tbody>" +
        W.std.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td>" + r.slice(1).map(function (v) { return "<td>" + v.toFixed(1) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" +
        '<p class="lm-fn">' + bi(W.note_en, W.note_zh) + '</p><a class="lm-rep" href="stress-test-pro6000-q4km.html#ot">' + bi("Full test on Benchmark: Qwen Standard and Optimize", "到 Benchmark 看完整測試：Qwen 標準與優化") + ' <span aria-hidden="true">→</span></a>';
    }
    $("opUpd").innerHTML = 'Technology by AISO-Team TPISoftware<small class="zhs">技術提供：AISO-Team TPISoftware</small>' + reportFoot(P.notes, []);
    var gk = function (k) { return k === "qat" || k === "mtp_q4km" ? gain(k) : G[k]; };
    var tuneKeys = tuneDone.map(function (x) { return x[0]; });
    var sums = [
      { big: pc(G[bestS]), o: { name: lab(bestS) }, s: { bad: bad, n: single.length, worst: lab(worstS), worstpct: Math.abs(Math.round(G[worstS])) }, head: bestS,
        rows: single.map(function (k) { return [k, lab(k), lab(k)]; }) },
      { big: pc(base2048), o: {}, s: { mtp: Math.round(mtp), delta: Math.round(base2048 - mtp) }, head: "mtp_b2048",
        rows: STACK.filter(function (x) { return gk(x[0]) != null; }).map(function (x) { return [x[0], x[1], x[2]]; }) },
      { big: bestT ? pc(G[bestT[0]]) : pc(base2048), o: { name: bestT ? bestT[1] : "Batch 2048" }, s: { delta: Math.max(0, Math.round((bestT ? G[bestT[0]] : base2048) - base2048)) }, head: bestT ? bestT[0] : "mtp_b2048",
        rows: tuneDone.map(function (x) { return [x[0], x[1], x[2]]; }) }
    ];
    var B0 = stat("baseline");
    P.parts.forEach(function (s, idx) {
      var u = sums[idx], t = P.statuses[s.status] || [s.status, ""], c = Object.assign({}, u.o, u.s);
      var td = function (v) { return "<td>" + v + "</td>"; };
      var t1 = '<table><thead><tr><th>' + bi("Method", "方法") + "</th><th>" + bi("Words per second", "每秒輸出 tok/s") + "</th><th>" + bi("vs plain", "相較原始設定") + "</th><th>" + bi("First word (s)", "首字延遲 s") + "</th><th>" + bi("Per word (ms)", "每字 ms") + "</th></tr></thead><tbody>" +
        (B0 ? '<tr class="rs-base"><td>' + bi("Plain Q4_K_M", "原始 Q4_K_M") + "</td>" + td(fx(B0.tps, 1)) + td("—") + td(fx(B0.ttft, 2)) + td(fx(B0.tpot, 1)) + "</tr>" : "") +
        u.rows.map(function (r) { var st = stat(r[0]); return "<tr><td>" + bi(r[1], r[2]) + "</td>" + td(st ? fx(st.tps, 1) : "—") + '<td class="rs-gain">' + esc(pc(gk(r[0]))) + "</td>" + td(st ? fx(st.ttft, 2) : "—") + td(st ? fx(st.tpot, 1) : "—") + "</tr>"; }).join("") + "</tbody></table>";
      var hs = stat(u.head), hl = (u.rows.filter(function (r) { return r[0] === u.head; })[0] || [u.head, lab(u.head), lab(u.head)]);
      var cell = function (r) { return r ? fx(r.aggregate_tps, 1) + '<span style="display:block;font-size:16px;color:#98a0ad">' + fx(r.ttft_s, 2) + " s · " + fx(r.tpot_ms, 1) + " ms</span>" : "—"; };
      var t2 = hs && B0 ? '<p class="lm-fn">' + bi("Every case: plain vs " + hl[1] + " (words per second; first word · per word)", "每個情境：原始設定 vs " + hl[2] + "（每秒輸出；首字・每字）") + '</p><table><thead><tr><th>' + bi("Case", "情境") + "</th><th>" + bi("Plain", "原始設定") + "</th><th>" + esc(hl[1]) + "</th></tr></thead><tbody>" +
        CASES.map(function (c) { var a = row("c_baseline", c[0], c[1], c[2]), b = row("c_" + u.head, c[0], c[1], c[2]); return "<tr><td>" + esc(MN[c[0]] + " · " + c[1] + (c[1] === 1 ? " user" : " users") + " · " + Math.round(c[2] / 1024) + "K") + "</td>" + td(cell(a)) + td(cell(b) + (a && b ? ' <b class="rs-gain">' + esc(pc((b.aggregate_tps / a.aggregate_tps - 1) * 100)) + "</b>" : "")) + "</tr>"; }).join("") + "</tbody></table>" : "";
      var mx = '<div class="rs-proof rs-mx"><p class="lm-fn">' + bi(s.data_en + " (average of 8 cases)", s.data_zh + "（8 個情境平均）") + "</p>" + t1 + t2 + "</div>";
      var Q = P.quality, qt = s.n === 3 && Q ? '<div class="rs-mx op-q"><p class="lm-fn">' + bi(Q.en, Q.zh) + "</p><table><thead><tr><th>" + bi("Test", "題型") + "</th><th>26B</th><th>31B</th></tr></thead><tbody>" +
        Q.rows.map(function (r) { return "<tr><td>" + bi(r[0], r[1]) + "</td>" + td(esc(r[2])) + td(esc(r[3])) + "</tr>"; }).join("") + "</tbody></table></div>" : "";
      $("opPh" + s.n).innerHTML = '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
        '<p class="rs-m"><b>Meaning<small class="zhs">意義</small></b>' + bi(s.mean_en, s.mean_zh) + "</p>" +
        '<p class="rs-big t-' + s.tone + '">' + esc(u.big) + "<span>" + bi(fill(s.big_en, c), fill(s.big_zh, c)) + "</span></p>" +
        '<p class="rs-sum"><b>' + bi(s.label_en, s.label_zh) + "</b>" + bi(fill(s.sum_en, c), fill(s.sum_zh, c)) + "</p>" +
        qt + '<em class="p2-st ' + esc(s.status) + '">' + bi(t[0], t[1]) + "</em>" +
        '<div class="lm-fold"><a class="lm-rep" href="stress-test-pro6000-q4km.html#' + (s.n === 1 ? "sum" : "ot-combo") + '">' + bi(s.n === 1 ? "Full test on Benchmark: every method vs plain" : "Full test on Benchmark: the stacked combinations", s.n === 1 ? "到 Benchmark 看完整測試：每個方法對照原始設定" : "到 Benchmark 看完整測試：疊加組合") + ' <span aria-hidden="true">→</span></a></div>' +
        '<button type="button" class="rs-tg">Data<small class="zhs">數據</small></button><div class="rs-data" hidden>' + mx + "</div></section>";
      $("lrTab" + s.n + "n").innerHTML = bi(t[0], t[1]);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
  wrapEn();
})();
