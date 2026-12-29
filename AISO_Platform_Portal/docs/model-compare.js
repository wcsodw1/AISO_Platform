/* David 2026-12-22 「圖應該放上面然後用像這樣一張圖描述 三個model 模型跟能力 一個是綜合 一個是逐項」:
   top of the Muse page, two tabs. Combined = speed × capability scatter + table (same look as the engine charts in shared-list.js);
   Per set = every test set for the three models, the highest green. Data: data/glimmer-compare.json (R&D verified). */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bi = function (en, zh) { return '<span class="lg-en">' + esc(en) + '</span><small class="zhs" data-lg="1">' + esc(zh) + "</small>"; };
  var zh = function () { return document.documentElement.getAttribute("data-lang") === "zh"; };
  var css = ".mx{margin:18px 0 28px;padding:20px;border:1px solid rgba(216,199,121,.45);border-radius:10px;background:rgba(20,23,28,.6)}.mx h2{margin:0 0 12px;font-size:26px;color:var(--gold,#d6b26b)}.mx .zhs,.mx .lg-en{white-space:normal!important}" +
    ".mx-tabs{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}.mx-tabs button{font:inherit;font-size:19px;font-weight:800;padding:10px 20px;min-height:46px;border:2px solid rgba(216,199,121,.6);border-radius:10px;background:transparent;color:#f3efe5;cursor:pointer}.mx-tabs button[aria-selected=true]{background:var(--gold,#d6b26b);border-color:var(--gold,#d6b26b);color:#14171c}.mx-tabs button[aria-selected=true] *{color:#14171c!important}.mx-pn[hidden]{display:none!important}" +
    ".mx svg text{fill:#c9ccd3;font-size:16px}.mx-c{max-width:760px;margin:0 auto 14px}" +
    ".mx table{width:100%;border-collapse:collapse;font-size:17px}.mx th,.mx td{padding:8px 6px;text-align:right;border-bottom:1px solid rgba(243,239,229,.1);color:#f3efe5}.mx th:first-child,.mx td:first-child{text-align:left}.mx th{color:#a3a9b5;font-weight:600;font-size:16px}.mx td>i{display:inline-block;width:11px;height:11px;margin-right:7px;border-radius:50%}" +
    ".mx-tag{font-style:normal;font-weight:700;margin-left:8px;padding:0 6px;border:1px solid currentColor;white-space:nowrap;display:inline-block;font-size:16px;line-height:1.4}.mx-best td{background:rgba(111,220,154,.14);font-weight:800}.mx-best .mx-tag{color:#6fdc9a}.mx-strong td{background:rgba(242,180,65,.14)}.mx-strong .mx-tag{color:#f2b441}" +
    ".mx-gap{display:block;font-size:16px;font-weight:600;line-height:1.2;opacity:.95}.mx-up{color:#6fdc9a!important}.mx-dn{color:#ef8f78!important}.mx-m u{display:inline-block;width:80px;height:8px;margin-right:8px;background:rgba(243,239,229,.1);vertical-align:middle;text-decoration:none}.mx-m u i{display:block;height:100%;background:#86ad8a}.mx-best .mx-m u i{background:#6fdc9a}" +
    ".mx-cond{margin:10px 0 0;font-size:16px;color:rgba(243,239,229,.72)}.mx-hd{border-bottom:1px dotted currentColor;cursor:help}.mx-tw{overflow-x:auto}.mx-tw table{min-width:600px}.mx-pn+.mx-pn .mx-tw table,.mx-ps table{min-width:0}.mx-hi{color:#6fdc9a!important;font-weight:800}.mx-int td:first-child{color:#a3a9b5}.mx-pd td{color:#a3a9b5}.mx details{margin-top:14px;font-size:16px}.mx summary{cursor:pointer;font-weight:700;color:#c8b875}.mx details li{color:#c9ccd3;line-height:1.6;margin:4px 0}" +
    "@media(max-width:700px){.mx{padding:12px 8px}.mx-m u{display:none}.mx table{font-size:16px}.mx h2{font-size:22px}}";
  var plot = function (D, w) {
    var M = D.models, h = 300, l = 46, r = 16, t = 16, bt = 48, xmax = 1.2, ymin = 70, ymax = 90;
    var X = function (v) { return l + v / xmax * (w - l - r); }, Y = function (v) { return t + (ymax - v) / (ymax - ymin) * (h - t - bt); };
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="speed and capability">';
    for (var i = 2; i <= 12; i += 2) { var v = i / 10; s += '<line x1="' + X(v) + '" y1="' + t + '" x2="' + X(v) + '" y2="' + (h - bt) + '" stroke="rgba(243,239,229,.1)"/><text x="' + X(v) + '" y="' + (h - bt + 18) + '" text-anchor="middle">' + v.toFixed(1) + "×</text>"; }
    for (var y = ymin; y <= ymax; y += 5) s += '<line x1="' + l + '" y1="' + Y(y) + '" x2="' + (w - r) + '" y2="' + Y(y) + '" stroke="rgba(243,239,229,.1)"/><text x="' + (l - 8) + '" y="' + (Y(y) + 6) + '" text-anchor="end">' + y + "</text>";
    s += '<text x="' + (l + (w - l - r) / 2) + '" y="' + (h - 6) + '" text-anchor="middle">' + (zh() ? (w < 420 ? "速度（右快）・平均答對（上好）" : "速度倍數（右＝快）・8 套平均答對（上＝好）") : "speed × (right) · average correct, 8 sets (up)") + "</text>";
    var best = M.slice().sort(function (a, b) { return b.x * b.q - a.x * a.q; })[0], strong = M.slice().sort(function (a, b) { return b.q - a.q; })[0];
    s += '<circle cx="' + X(best.x) + '" cy="' + Y(best.q) + '" r="20" fill="#6fdc9a" opacity=".25"/>';
    s += '<circle cx="' + X(strong.x) + '" cy="' + Y(strong.q) + '" r="16" fill="none" stroke="#f2b441" stroke-width="3"/>';
    M.forEach(function (p) {
      var px = X(p.x), py = Y(p.q), right = px < w * 0.62, nw = w < 480, lab = (nw ? p.name.split(" ").slice(0, /^Muse /.test(p.name) ? 2 : 1).join(" ") : p.name.replace(" Glimmer 1.5 30B", " Glimmer").replace(" 4 26B", " 4")) + (zh() ? (nw ? "・" : "・達標 ") + p.users + " 人" : " · " + p.users + (nw ? "" : " users OK"));
      s += '<circle cx="' + px + '" cy="' + py + '" r="' + (p === best ? 10 : 7) + '" fill="' + p.color + '"' + (p === best ? ' stroke="#fff" stroke-width="2.5"' : "") + "><title>" + esc(p.name + " · " + p.x.toFixed(2) + "× · " + p.q) + "</title></circle>";
      s += '<text x="' + (right ? px + 22 : px - 22) + '" y="' + (py + 6) + '" text-anchor="' + (right ? "start" : "end") + '" style="fill:' + p.color + ';font-size:16px;font-weight:700">' + esc(lab) + "</text>";
    });
    return s + "</svg>";
  };
  var combined = function (D) {
    var M = D.models.slice().sort(function (a, b) { return b.x * b.q - a.x * a.q; }), base = D.models.filter(function (p) { return p.base; })[0], bv = base.x * base.q / 100;
    var top = M[0], qtop = Math.max.apply(null, M.map(function (p) { return p.q; }));
    var cmp = function (v, b) { return v > b ? "mx-up" : v < b ? "mx-dn" : ""; };
    return '<div class="mx-c"></div><div class="mx-tw"><table><thead><tr><th>' + bi("Model", "模型") + "</th><th>" + bi("Speed", "速度") + "</th><th>" + bi("Average correct (8 sets)", "平均答對（8 套）") + "</th><th>" + '<span class="mx-hd" tabindex="0" title="First word p95 ≤5 s, slowest user ≥20 tok/s, 0 failures｜首字 p95 ≤5 秒、最慢的人 ≥20 tok/s、0 失敗">' + bi("Users OK", "達標人數") + "</span>" + "</th><th>" + bi("Precision", "精度") + "</th><th>" + bi("Combined (speed × capability, higher is better)", "綜合（速度×能力，越高越好）") + "</th></tr></thead><tbody>" +
      M.map(function (p) {
        var v = p.x * p.q / 100, isB = p === top, isS = p.q === qtop;
        var tag = (isB ? '<em class="mx-tag">' + bi("Best (combined)", "最佳（綜合）") + "</em>" : "") + (isS ? '<em class="mx-tag" style="color:#f2b441">' + bi("Most capable", "能力最強") + "</em>" : "");
        return '<tr class="' + (isB ? "mx-best" : isS ? "mx-strong" : "") + '"><td><i style="background:' + p.color + '"></i>' + esc(p.name) + (p.base ? " " + bi("(baseline)", "（基準）") : "") + tag + '</td><td class="' + (p.base ? "" : cmp(p.x, 1)) + '">' + p.x.toFixed(2) + '×</td><td class="' + (p.base ? "" : cmp(p.q, base.q)) + '">' + p.q.toFixed(1) + '</td><td class="' + (p.base ? "" : cmp(p.users, base.users)) + '">' + p.users + "</td><td>" + p.prec + '</td><td class="mx-m ' + (p.base ? "" : cmp(+v.toFixed(2), +bv.toFixed(2))) + '"><u><i style="width:' + Math.round(v / (top.x * top.q / 100) * 100) + '%"></i></u><b>' + v.toFixed(2) + "</b></td></tr>";
      }).join("") + "</tbody></table></div>" +
      /* 測試部 2026-12-22: Users OK is a result, not a setting */
      '<p class="mx-cond">' + bi("Same conditions for all three: one RTX PRO 6000, llama.cpp b12887, Q4_K_M, KV f16, NP 10, each tested at 1 / 2 / 4 / 6 / 8 / 10 users × 4K / 8K. Users OK is the result, not a setting.", "三個模型條件相同：同一張 RTX PRO 6000、llama.cpp b12887、Q4_K_M、KV f16、NP 10，都測 1／2／4／6／8／10 人 × 4K／8K。達標人數是結果，不是設定。") + "</p>";
  };
  var perSet = function (D) {
    var M = D.models;
    return '<div class="mx-tw"><table><thead><tr><th>' + bi("Test set (correct %; small = points behind the best)", "測試集（答對率 %；小字＝落後最高分幾分）") + "</th>" + M.map(function (p) { return '<th><i style="display:inline-block;width:11px;height:11px;margin-right:6px;border-radius:50%;background:' + p.color + '"></i>' + esc(p.name.replace(" Glimmer 1.5 30B", " Glimmer").replace(" 4 26B", " 4")) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      D.sets.map(function (r) { var hi = Math.max.apply(null, r[2]), lead = M[r[2].indexOf(hi)]; return '<tr class="' + (r[3] ? "mx-int" : "") + '"><td>' + bi(r[0], r[1]) + "</td>" + r[2].map(function (v) { var gap = Math.round((hi - v) * 10) / 10; return '<td class="' + (v === hi ? "mx-hi" : "") + '">' + v + (v === hi ? "" : '<small class="mx-gap" style="color:' + lead.color + '" title="' + esc("vs best " + lead.name) + '">−' + gap + "</small>") + "</td>"; }).join("") + "</tr>"; }).join("") +
      (D.pending || []).map(function (r) { return '<tr class="mx-pd"><td>' + bi(r[0], r[1]) + '</td><td colspan="' + M.length + '">' + bi(r[2][0], r[2][1]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  };
  var mount = function (D) {
    if (document.getElementById("mxBox")) return true;
    var sib = document.querySelector(".rs-sib"), add = document.getElementById("trAddon"), ex = document.getElementById("rsExample");
    var anchor = sib || null; if (!anchor && !ex) return false;
    var box = document.createElement("section"); box.className = "mx"; box.id = "mxBox";
    var st = document.createElement("style"); st.textContent = css; box.appendChild(st);
    var body = document.createElement("div"); box.appendChild(body);
    if (anchor) anchor.after(box); else ex.before(box);
    var tab = 0;
    var draw = function () {
      body.innerHTML = "<h2>" + bi(D.title[0], D.title[1]) + '</h2><div class="mx-tabs" role="tablist"><button type="button" role="tab" data-t="0" aria-selected="' + (tab === 0) + '">' + bi("Combined", "綜合") + '</button><button type="button" role="tab" data-t="1" aria-selected="' + (tab === 1) + '">' + bi("Per test set", "逐項") + "</button></div>" +
        '<div class="mx-pn"' + (tab === 0 ? "" : " hidden") + ">" + combined(D) + '</div><div class="mx-pn"' + (tab === 1 ? "" : " hidden") + ">" + perSet(D) + "</div>" +
        "<details><summary>Notes</summary><ul>" + D.notes.map(function (n) { return "<li>" + bi(n[0], n[1]) + "</li>"; }).join("") + "</ul></details>";
      var c = body.querySelector(".mx-c"); if (c) c.innerHTML = plot(D, Math.max(300, Math.min(760, c.clientWidth || 600)));
      if (window.AISOLang && AISOLang.apply) AISOLang.apply(body);
    };
    body.addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (!b) return; tab = +b.dataset.t; draw(); });
    draw();
    var last = body.clientWidth; new ResizeObserver(function () { var w = body.clientWidth; if (w && w !== last) { last = w; draw(); } }).observe(body);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    if (add && add.parentNode) box.after(add);
    return true;
  };
  fetch("data/glimmer-compare.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (D) {
    if (mount(D)) return;
    var mo = new MutationObserver(function () { if (mount(D)) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(function () { mo.disconnect(); }, 15000);
  }).catch(function () {});
})();
