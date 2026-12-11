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
    if (!$("archcss")) { var ac = document.createElement("style"); ac.id = "archcss"; ac.textContent = "#opArch small.zhs{white-space:normal}#opArch .kvstep{border:1px solid rgba(255,255,255,.16);padding:12px 14px;margin:10px 0}#opArch .kvh{display:flex;justify-content:space-between;gap:10px;margin:0 0 6px;font-size:18px}#opArch .kvh i{font-style:normal;font-size:14px;color:#98a0ad}#opArch .kvn{margin:10px 0 4px;font-size:15px;color:#cfc7b4}#opArch .kvrow{display:flex;align-items:center;gap:10px;margin:4px 0}#opArch .kvrow em{font-style:normal;font-size:14px;color:#98a0ad;width:130px;flex:none}#opArch .kvbar{flex:1;display:flex;height:22px;border:1px solid #6b665c;overflow:hidden}#opArch .kvbar span{display:block;height:100%;box-sizing:border-box;border-right:1px solid #14161a;font:800 12px/22px sans-serif;color:#14161a;text-align:center;overflow:hidden}#opArch .kvslots{flex:1;display:flex;gap:4px}#opArch .kvslots span{flex:0 0 calc(12.5% - 4px);height:14px;border:1px solid #6b665c;border-radius:3px}#opArch .lr-how summary{cursor:pointer;color:var(--gold,#d8c779);font-weight:700;padding:6px 0}#opArch .lr-sit{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}#opArch .lr-sit button{cursor:pointer;font:700 16px inherit;padding:9px 14px;background:transparent;color:#cfc7b4;border:1px solid rgba(255,255,255,.2);border-radius:6px}#opArch .lr-sit button[aria-selected=true]{border-color:var(--gold,#d8c779);color:var(--gold,#d8c779);background:rgba(214,178,107,.12)}#opArch .lr-one{max-width:620px;margin:0 auto}#opArch .sy{margin:0 0 22px}#opArch .sy h3{margin:6px 0 10px}#opArch .sy-u{text-align:center;font-size:22px;font-weight:800;margin:0}#opArch .sy-a{text-align:center;color:#8b857a;margin:2px 0}#opArch .sy-gw,#opArch .sy-en{text-align:center;padding:12px 14px;border-radius:8px;border:1px solid rgba(121,184,216,.5);background:rgba(121,184,216,.12)}#opArch .sy-en{border-color:rgba(255,255,255,.18);background:rgba(255,255,255,.05);margin-top:8px}#opArch .sy b{display:block}#opArch .sy .lr-pt b{display:inline-block}@media (max-width:620px){#opArch .sy-g8{grid-template-columns:repeat(2,1fr)}}#opArch .sy-gw span,#opArch .sy-en span{display:block;margin-top:4px}#opArch .sy-gw small,#opArch .sy-en small{display:block;margin-top:6px;color:#a9a394;font-size:14px}#opArch .sy small.zhs{white-space:normal}#opArch .sy-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#opArch .sy-srv{flex:1 1 180px;max-width:300px;border:1px solid #a89c88;border-radius:8px;padding:8px;text-align:center}#opArch .sy-srv.peak{border-style:dashed}#opArch .sy-srv div{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:8px 0 6px}#opArch .sy-srv em{font-style:normal;font-size:13px;padding:5px 0;border-radius:5px;background:rgba(95,179,161,.22);color:#8fd8c8}#opArch .sy-srv u{display:block;text-decoration:none;color:#a9a394;font-size:13px}#opArch .sy-n{text-align:center;margin:8px 0 0;color:#cfc7b4}#opArch .sy-g8{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#opArch .gpu{border:1px solid rgba(255,255,255,.18);border-radius:7px;padding:7px;text-align:center}#opArch .gpu.pick{border-color:#4a7fc4;background:rgba(74,127,196,.14)}#opArch .gpu b{font-size:14px}#opArch .gpu span{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-top:5px}#opArch .gpu i{display:block;height:9px;border-radius:5px;background:#5fb3a1}#opArch .gpu i.big{background:#4a7fc4}#opArch .gpu i.off{background:#4b4e55}#opArch .sy-st>p{margin:10px 0 6px}#opArch .sy-x{color:#cfc7b4}#opArch .sy-act{margin:6px 0}#opArch .sy-tag{font-style:normal;font-size:14px;border:1px solid #d8b66b;color:#d8b66b;border-radius:4px;padding:1px 7px;white-space:nowrap}#opArch .sy-notes{margin:12px 0 0;padding-left:20px;color:#cfc7b4}#opArch .sy-notes li{margin:5px 0}#opArch .sy-lite{border-style:dashed}#opArch .sy-b{display:inline-block;font-style:normal;font-size:13px;border-radius:4px;padding:1px 7px;border:1px solid;white-space:nowrap;margin:1px 0}#opArch .sy-b small.zhs{display:inline}#opArch .b-m{color:#6fcf8f;border-color:#4fa86b}#opArch .b-c{color:#e8a15a;border-color:#d98a3a}#opArch .b-p{color:#d8b66b;border-color:#d8b66b;border-style:dashed}#opArch .sy-s{display:block;font-weight:800;margin-bottom:3px}#opArch .sy-off td:first-child,#opArch .sy-off th:first-child{width:34px;text-align:center}#opArch .sy-off td:last-child,#opArch .sy-off th:last-child{width:130px}#opArch .cv-box{margin:0 0 22px}#opArch .cv-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}@media (max-width:620px){#opArch .cv-g{grid-template-columns:repeat(2,1fr)}}#opArch .cv-s{border-radius:7px;padding:8px 4px;text-align:center;background:rgba(255,255,255,.06);color:#8b857a}#opArch .cv-s.on{background:rgba(95,179,161,.2);color:#8fd8c8}#opArch .cv-s.big{background:rgba(74,127,196,.28);color:#a9ccf5}#opArch .cv-s b,#opArch .cv-s span{display:block;font-size:14px}#opArch .cv-s em{display:block;font-style:normal;font-weight:800;font-size:20px}#opArch .cv-bar{position:relative;display:flex;gap:2px;height:30px;background:rgba(255,255,255,.1);border-radius:6px}#opArch .cv-bar span{display:block;border-radius:4px;text-align:center;font-weight:800;line-height:30px;color:#10141c;overflow:hidden}#opArch .cv-bar span.big{background:#4a7fc4;color:#fff}#opArch .cv-bar span.on{background:#5fb3a1}#opArch .cv-bar u{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed #d8a64a}#opArch .cv-m{text-align:right;margin:4px 0;color:#d8a64a;font-size:13px}#opArch .sy-ol{padding-left:22px;margin:8px 0}#opArch .sy-ol li{margin:7px 0}#opArch .sy-srv.dp-srv{flex:1 1 100%;max-width:none}#opArch .sy-srv.dp-srv>div{gap:8px}#opArch .sy-srv.dp-srv .dp-gpu{display:block;margin:0}#opArch .dp-gpu{border:1px solid rgba(255,255,255,.4);border-radius:6px;padding:5px}#opArch .dp-gpu.peak{border-style:dashed}#opArch .dp-gpu.spare{border-color:rgba(255,255,255,.1)}#opArch .dp-gpu b{font-size:13px;color:#a9a394}#opArch .dp-gpu span{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-top:4px}#opArch .dp-gpu i{display:block;font-style:normal;font-size:12px;line-height:22px;min-height:22px;border-radius:4px;background:rgba(255,255,255,.05);overflow:hidden;white-space:nowrap}#opArch .dp-gpu i small.zhs{display:inline;font-size:12px}#opArch .dp-gpu i.on{background:rgba(95,179,161,.25);color:#a8e0d3}#opArch .dp-gpu i.long{background:#d8c779;color:#14161a;font-weight:800}#opArch .dp-gpu i.long small.zhs{color:#14161a}@media (max-width:620px){#opArch .sy-srv.dp-srv>div{grid-template-columns:repeat(2,1fr)}}#opArch .mp-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#opArch .mp-gpu{border:1px solid rgba(255,255,255,.2);border-radius:7px;padding:6px;text-align:center}#opArch .mp-gpu b{display:block;font-size:14px}#opArch .mp-gpu span{display:grid;gap:3px;margin:5px 0}#opArch .mp-gpu span i{display:block;font-style:normal;font-size:12px;line-height:20px;min-height:20px;border-radius:4px;background:rgba(255,255,255,.07)}#opArch .mp-gpu span i.k64k{background:#d8c779;color:#14161a;font-weight:800}#opArch .mp-gpu span i.k8k{background:#5fb3a1;color:#10141c}#opArch .mp-gpu span i.k4k{background:#a8e0d3;color:#10141c}#opArch .mp-gpu small{display:block;font-size:12px;color:#a9a394}#opArch .mp-gpu small small.zhs{display:inline}#opArch .mp-gpu.down{border-color:#d9705f;background:rgba(217,112,95,.14)}#opArch .mp-gpu.down small{color:#f0a396}#opArch .mp-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}#opArch .mp-two .mp-g{grid-template-columns:repeat(2,1fr)}#opArch .mp-n{text-align:center;font-weight:800;margin:10px 0 6px}#opArch .mp-q{margin-top:10px;border:1px dashed #d8b66b;border-radius:8px;padding:10px;text-align:center}#opArch .mp-q p{margin:0 0 6px}#opArch .mp-q div{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#opArch .mp-q i{font-style:normal;width:34px;line-height:26px;border-radius:5px;background:rgba(216,182,107,.25);color:#e8d9a8}@media (max-width:620px){#opArch .mp-g{grid-template-columns:repeat(2,1fr)}#opArch .mp-two{grid-template-columns:1fr}}#opArch .farm{margin:8px 0 18px}#opArch .farm h3{margin:6px 0 8px}#opArch .fl{display:grid;gap:10px}#opArch .fl.two,#opArch .fl.pair{grid-template-columns:1fr 1fr}#opArch .farm .dp-srv{border:1px solid #6f695c;border-radius:8px;padding:8px;text-align:center;margin:0}#opArch .farm .dp-srv.peak{border-style:dashed}#opArch .farm .dp-srv>b{display:block;font-size:14px;margin-bottom:6px}#opArch .farm .dp-srv>div{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}#opArch .farm .fl.pair .dp-srv>div{grid-template-columns:repeat(2,1fr)}#opArch .farm .dp-gpu{border:1px solid rgba(255,255,255,.22);border-radius:6px;padding:5px;margin:0}#opArch .farm .dp-gpu.peak{border-style:dashed}#opArch .farm .dp-gpu.spare{border-color:rgba(255,255,255,.08)}#opArch .farm .dp-gpu.down{border-color:#6e3f39;background:rgba(130,70,60,.18)}#opArch .farm .dp-gpu.borrowed{border-color:#3d5c7d}#opArch .farm .dp-gpu>small{display:block;font-size:12px;color:#a9a394;margin-top:3px}#opArch .farm .dp-gpu>small small.zhs{display:inline}#opArch .farm .dp-gpu span{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}#opArch .farm .dp-gpu span.n10{grid-template-columns:repeat(5,1fr)}#opArch .farm .dp-gpu span.n2{grid-template-columns:repeat(2,1fr)}#opArch .farm .dp-gpu span small.zhs{display:inline;font-size:12px;color:inherit}#opArch .farm .dp-gpu i{display:block;font-style:normal;font-size:12px;line-height:20px;min-height:20px;border-radius:4px;background:rgba(255,255,255,.05);color:#d8d3c4;overflow:hidden;white-space:nowrap}#opArch .farm .dp-gpu i.on{background:#27403a;color:#9fc4ba}#opArch .farm .dp-gpu i.rd{background:#584e31;color:#ddd0a0}#opArch .farm .dp-gpu i.big{background:#2f4561;color:#b4c9e0;grid-column:span 2}#opArch .farm .dp-gpu i.big.one{grid-column:auto}#opArch .farm .dp-gpu i.pur{background:#453a5a;color:#c8bbdd;grid-column:span 2}#opArch .farm .dp-gpu i.off{background:#34363a}#opArch .farm .mp-q{border-color:#6f6546}#opArch .farm .mp-q i{width:auto;padding:0 10px;background:#27403a;color:#9fc4ba}#opArch .kvbar span{color:#ece7da!important}#opArch .cv-s.on{background:#27403a;color:#9fc4ba}#opArch .cv-s.big{background:#2f4561;color:#b4c9e0}#opArch .cv-bar span.big{background:#2f4561;color:#e6edf6}#opArch .cv-bar span.on{background:#3f6b60}@media (max-width:620px){#opArch .fl.two,#opArch .fl.pair{grid-template-columns:1fr}#opArch .farm .dp-srv>div{grid-template-columns:repeat(2,1fr)}}#opArch .o4-l{padding-left:24px;margin:8px 0 12px;font-size:18px}#opArch .o4-l li{margin:8px 0}#opArch .farm .dp-gpu i.new{background:#6a5a2c;color:#f0e2ae;font-weight:800}#opArch .o4-more{margin:16px 0 0;border:1px solid rgba(255,255,255,.16);border-radius:8px;padding:10px 12px}#opArch .o4-more>summary{cursor:pointer;font-weight:800}@media (max-width:620px){#opArch .farm .dp-gpu span,#opArch .farm .dp-gpu span.n10{grid-template-columns:repeat(2,minmax(0,1fr))}}#opArch .lr-ov th:nth-child(1){width:22%}#opArch .lr-ov th:nth-child(2){width:28%}#opArch .lr-ov th:nth-child(3),#opArch .lr-ov th:nth-child(4){width:15%}#opArch .lr-ov tbody tr{cursor:pointer}#opArch .lr-ov tbody tr:hover{background:rgba(214,178,107,.1)}#opArch .lr-ov tr.muted td{color:#8b857a}#opArch .lr-long{width:100%;table-layout:fixed;border-collapse:collapse}#opArch .lr-long th,#opArch .lr-long td{font-size:16px;text-align:left;vertical-align:top;padding:10px 8px;border:1px solid rgba(255,255,255,.16);white-space:normal;overflow-wrap:anywhere;letter-spacing:0}#opArch .lr-long th{color:var(--gold,#d8c779)}"; document.head.appendChild(ac); }
    var side = function (X, cls, col, fill) {
      var svg = '<svg class="lr-svg" viewBox="0 0 430 250" role="img" aria-label="' + esc(X.title[0]) + '">' + rect(4, 85, 82, 80, "rgba(255,255,255,.06)", "#a89c88") + txt(45, 121, "Users", 17, 700, "#f3efe5") + txt(45, 145, "ask", 16, 500, "#cfc7b4") +
        '<path d="M86 125L150 125" stroke="#a89c88" stroke-width="2.5"/>' + rect(150, 60, 270, 130, fill, col) + txt(285, 98, X.box[0], 20, 700, "#f3efe5") + txt(285, 128, X.box[1], 16, 800, col) + txt(285, 156, X.box[2], 16, 500, "#cfc7b4") + "</svg>";
      return '<div class="lr-side ' + cls + '"><h3>' + bi(X.title[0], X.title[1]) + "</h3>" + svg + '<p class="lr-pt">' + X.cap[0] + '<small class="zhs">' + esc(X.cap[1]) + "</small></p></div>";
    };
    /* David 2026-12-10 "至少要用 pro6000 機器的所有 slot，先用 5000 人抓": draw the whole server (every card, every slot) and the server count for that many people */
    if (A.machine) {
      var M = A.machine, num = function (v) { return v.toLocaleString("en-US"); };
      side = function (X, cls, col, fill) {
        var more = (X.reserve || []).reduce(function (a, r) { return a + r.cards; }, 0);
        var need = M.rates.map(function (p) { var req = M.people * p / 100, cards = Math.max(Math.ceil(req / X.slots), X.longPerCard ? Math.ceil(req * M.longShare / 100 / X.longPerCard) : 0); return { p: p, req: req, cards: cards, servers: Math.ceil((cards + more) / M.cards) }; });
        /* David 2026-12-10 "幾台機器你根本亂畫": draw exactly as many servers as the line says; filled cards are the ones needed.
           David 2026-12-11 介面優化: each number appears once, as the (switchable) heading over its picture. */
        var W = 430, sw = 80, gap = 6, SH = 8 * 12 + 26;
        var rows = need.map(function (n, i) {
          var left = n.cards, body = "", H = Math.ceil(n.servers / 5) * (SH + 6);
          var held = []; (X.reserve || []).forEach(function (r) { for (var q = 0; q < r.cards; q++) held.push(r); });
          for (var v = 0; v < n.servers; v++) {
            var inRow = Math.min(5, n.servers - Math.floor(v / 5) * 5), x = (W - (inRow * sw + (inRow - 1) * gap)) / 2 + (v % 5) * (sw + gap), top = Math.floor(v / 5) * (SH + 6);
            body += rect(x, top + 1, sw, SH - 2, "rgba(255,255,255,.03)", "#a89c88") + txt(x + sw / 2, top + 17, "Server " + (v + 1), 12, 700, "#f3efe5");
            for (var g = 0; g < M.cards; g++, left--) {
              var w = (sw - 12 - (X.slots - 1) * 2) / X.slots, cy = top + 23 + g * 12;
              /* idle cards held for very long requests: one request fills the whole card */
              if (left <= 0 && held.length) { var h = held.shift(); body += '<rect x="' + (x + 6) + '" y="' + cy + '" width="' + (sw - 12) + '" height="9" rx="1.5" fill="' + h.color + '"/><text x="' + (x + sw / 2) + '" y="' + (cy + 8) + '" text-anchor="middle" fill="#14161a" font-size="8.5" font-weight="800">' + h.label + "</text>"; continue; }
              for (var k = 0; k < X.slots; k++) body += '<rect x="' + (x + 6 + k * (w + 2)) + '" y="' + cy + '" width="' + w + '" height="9" rx="1.5" fill="' + (left > 0 ? col : "none") + '" stroke="' + (left > 0 ? col : "#6b665c") + '"/>';
            }
          }
          /* reserved cards count too: they decide how many servers are needed */
          var extra = (X.reserve || []).reduce(function (a, r) { return a + r.cards; }, 0), total = n.cards + extra;
          return '<p class="lr-pt" style="margin:14px 0 4px;font-size:20px;font-weight:800;text-align:center;color:' + col + '">' + bi((i ? "Peak " : "Normal ") + n.p + "% · " + n.servers + " servers (" + n.cards + (extra ? " + " + extra : "") + " cards)", (i ? "巔峰 " : "一般 ") + n.p + "% · " + n.servers + " 台（" + n.cards + (extra ? "＋" + extra : "") + " 張卡）") + "</p>" +
            '<svg class="lr-svg" style="max-width:520px;display:block;margin:0 auto" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + n.servers + ' servers">' + body + "</svg>";
        }).join("");
        var held = X.reserve ? '<p class="lr-pt">' + X.reserve.map(function (r) { return '<b style="color:' + r.color + ';margin-right:12px">■ ' + bi(r.label + " reserved: " + r.cards, r.label + " 預留 " + r.cards + " 張") + "</b>"; }).join("") + "</p>" : "";
        return '<div class="lr-side ' + cls + '"><h3>' + bi(X.title[0], X.title[1]) + "</h3>" + rows + held + '<p class="lr-pt">' + X.cap[0] + '<small class="zhs">' + esc(X.cap[1]) + "</small></p></div>";
      };
    }
    /* David 2026-12-11 「圖二應該要有不同分頁描述不同情境下如何分配」: one tab per situation; the numbers live in arch.tabs */
    var paint = function (X) { return X.style === "no" ? side(X, "lr-no", "#d98a66", "rgba(217,138,102,.14)") : side(X, "lr-yes", "#5fd0c4", "rgba(95,208,196,.14)"); };
    var panes = (A.tabs || []).map(function (T, i) {
      return '<div class="lr-pane" data-pane="' + i + '"' + (i || A.overview ? " hidden" : "") + '><p class="lr-pt" style="font-weight:700">' + bi(T.head[0], T.head[1]) + '</p><p class="lr-pt" style="color:#98a0ad">' + bi(T.tag[0] + ". First-word target not met.", T.tag[1] + "。人多時，開始回答前要等比較久（目標未達）。") + "</p>" +
        
        (T.points || []).map(function (x) { return '<p class="lr-pt">• ' + bi(x[0], x[1]) + "</p>"; }).join("") +
        (T.note ? '<p class="lr-pt" style="color:#98a0ad">' + bi(T.note[0], T.note[1]) + "</p>" : "") + "</div>";
    }).join("");
    /* David 2026-12-11 「第一頁的部分應該是一個總攬的表格」: an overview comes first; its numbers are worked out from the tabs, never typed in */
    var O = A.tabs && A.overview, count = function (X, p) {
      var M = A.machine, req = M.people * p / 100, cards = Math.max(Math.ceil(req / X.slots), X.longPerCard ? Math.ceil(req * M.longShare / 100 / X.longPerCard) : 0);
      return { cards: cards, servers: Math.ceil(cards / M.cards) };
    };
    var over = O ? '<div class="lr-pane" data-pane="ov"><table class="lr-long lr-ov"><thead><tr>' + O.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + O.rows.map(function (r) {
      var X = r.side === undefined ? null : A.tabs[r.go].sides[r.side];
      var cells = A.machine.rates.map(function (p) {
        if (r.cells) { var cc = r.cells[A.machine.rates.indexOf(p)]; return bi(cc[0], cc[1]); }
        if (!X) return "—";
        if (r.extra) { var n = (X.reserve || []).reduce(function (a, x) { return a + x.cards; }, 0); return bi("+" + n + " cards", "＋" + n + " 卡"); }
        var c = count(X, p); return bi(c.cards + " cards / " + c.servers + " servers", c.cards + " 卡／" + c.servers + " 台");
      });
      return '<tr tabindex="0" data-go="' + r.go + '"' + (r.muted ? ' class="muted"' : "") + "><td><b>" + bi(r.name[0], r.name[1]) + "</b></td><td>" + bi(r.use[0], r.use[1]) + "</td><td>" + cells[0] + "</td><td>" + cells[1] + "</td><td>" + bi(r.basis[0], r.basis[1]) + "</td></tr>";
    }).join("") + '</tbody></table><p class="lr-pt" style="color:#98a0ad">' + bi(O.foot[0], O.foot[1]) + "</p></div>" : "";
    var main = A.tabs ? '<div class="lr-sit" role="tablist">' + (O ? '<button type="button" role="tab" data-sit="ov" aria-selected="true">' + bi(O.tab[0], O.tab[1]) + "</button>" : "") + A.tabs.map(function (T, i) { return T.off ? "" : '<button type="button" role="tab" data-sit="' + i + '" aria-selected="' + (!i && !O) + '">' + bi(T.tab[0], T.tab[1]) + "</button>"; }).join("") + "</div>" + over + panes
      : '<div class="lr-vs">' + side(A.without, "lr-no", "#d98a66", "rgba(217,138,102,.14)") + side(A["with"], "lr-yes", "#5fd0c4", "rgba(95,208,196,.14)") + "</div>";
    var legend = (A.machine ? '<p class="lr-pt" style="color:#98a0ad">' + bi("500 people: 75 ask at once normally, 150 at peak. One row is one GPU; filled means needed, outline means idle.", "500 人：一般同時 75 筆、巔峰 150 筆。一列＝一張 GPU；實心為需要，空框為閒置。") + "</p>" : "");
    $("opArch").innerHTML = main + (A.tabs ? "" : legend) + (A.note && !A.tabs ? '<details class="lr-how"><summary>' + bi("How this is estimated", "估算方式與限制") + '</summary><p class="lr-pt" style="color:#98a0ad">' + bi(A.note[0], A.note[1]) + "</p></details>" : "") + (A.long ? '<div class="lr-longbox"><h3 style="margin:22px 0 4px">' + bi(A.long.title[0], A.long.title[1]) + '</h3><table class="lr-long"><thead><tr>' + A.long.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + A.long.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + bi(c[0], c[1]) + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table><p class="lr-pt" style="color:#98a0ad">' + bi(A.long.foot[0], A.long.foot[1]) + "</p></div>" : "");
    /* David 2026-12-11 "完整呈現超長請求時期該如何自動調配 kv 跟 slot": one picture per event, KV pool bar drawn to scale plus the slots */
    Array.prototype.forEach.call($("opArch").querySelectorAll("[data-sit]"), function (b) { b.onclick = function () {
      var k = b.getAttribute("data-sit");
      Array.prototype.forEach.call($("opArch").querySelectorAll("[data-sit]"), function (x) { x.setAttribute("aria-selected", String(x === b)); });
      Array.prototype.forEach.call($("opArch").querySelectorAll("[data-pane]"), function (p) { p.hidden = p.getAttribute("data-pane") !== k; });
    }; });
    Array.prototype.forEach.call($("opArch").querySelectorAll("tr[data-go]"), function (tr) {
      tr.onclick = tr.onkeydown = function (e) { if (e.type === "keydown" && e.key !== "Enter") return; var b = $("opArch").querySelector('[data-sit="' + tr.getAttribute("data-go") + '"]'); b.click(); b.focus(); };
    });
    var F = A.flow; /* David 2026-12-11 (screenshot of the six steps hanging under every tab): the long-request table and the steps live in the tab they belong to */
    var pane = function (i) { return $("opArch").querySelector('[data-pane="' + i + '"]'); };
    var box = $("opArch").querySelector(".lr-longbox");
    /* David 2026-12-11 「圖一框架融入總覽 後面長input加到其他分頁」: the whole-system frame heads the overview; the 8 → 1 → 8 hand-over sits in the very-long tab */
    var hold = function (id) { return '<div class="farm" data-farm="' + id + '"></div>'; };
    var Y = A.system, Br = A.borrow, tx = function (x) { return bi(x[0], x[1]); };
    var gpu = function (name, on, note, cls) { var d = ""; for (var q = 0; q < 8; q++) d += '<i class="' + (on === "long" ? (q ? "off" : "big") : "on") + '"></i>'; return '<div class="gpu' + (cls ? " " + cls : "") + '"><b>' + name + "</b><span>" + d + "</span>" + (note || "") + "</div>"; };
    if (Y && A.overview && pane("ov")) {
      pane("ov").insertAdjacentHTML("afterbegin", '<div class="sy"><h3>' + tx(Y.title) + '</h3><p class="sy-u">' + tx(Y.users) + '</p><p class="sy-a">↓</p>' + (Y.lite ? '<div class="sy-gw sy-lite"><b>' + tx(Y.lite) + '</b></div><p class="sy-a">↓</p>' : "") + '<div class="sy-gw"><b>' + tx(Y.gw) + "</b><span>" + tx(Y.gwsub) + "</span><small>" + tx(Y.gwstate) + '</small></div><p class="sy-a">↓</p>' + hold("ov") + '<div class="sy-en"><b>' + tx(Y.engine) + "</b><span>" + tx(Y.enginesub) + "</span><small>" + tx(Y.enginestate) + "</small></div></div>");
    }
    if (Br && pane(3)) {
      var states = Br.states.map(function (S, i) {
        var cards = ""; for (var c = 0; c < 8; c++) cards += gpu("GPU " + c, S.long === c ? "long" : "on", "", S.long === c ? "pick" : "");
        return '<div class="sy-st"><p><b>' + tx(S.t) + "</b></p><div class=\"sy-g8\">" + cards + '</div><p class="sy-x">' + tx(S.x) + "</p></div>" + (Br.steps[i] ? '<div class="sy-gw sy-act"><b>AISO Gateway</b><span>' + tx(Br.steps[i]) + "</span></div>" : "");
      }).join("");
      var head = pane(3).lastElementChild;
      var html = '<div class="sy"><h3>' + tx(Br.title) + ' <i class="sy-tag">' + tx(Br.tag) + "</i></h3><ol class=\"sy-ol\">" + (Br.list || []).map(function (x) { return "<li>" + tx(x) + "</li>"; }).join("") + "</ol>" + (Br.lines || []).map(function (x) { return "<p class=\"lr-pt\">" + tx(x) + "</p>"; }).join("") + "<p class=\"lr-pt\">" + Br.key.map(function (k) { return '<b style="margin-right:14px"><span style="color:' + k[0] + '">■</span> ' + tx(k[1]) + "</b>"; }).join("") + "</p>" + hold("borrow") + states + '<ul class="sy-notes">' + Br.notes.map(function (n) { return "<li>" + tx(n) + "</li>"; }).join("") + "</ul></div><h3 class=\"sy-alt\">" + tx(Br.other) + "</h3>";
      if (head) head.insertAdjacentHTML("beforebegin", html);
    }
    /* David 2026-12-11 「其他 request 如何 offload 到其他 gpu, slot or 機器(LiteLLM)? 要完整的 scenario」 */
    var badge = function (st) { return st.map(function (k) { return '<i class="sy-b b-' + k + '">' + tx(A.status[k]) + "</i>"; }).join(" "); };
    (A.tabs || []).forEach(function (T, i) {
      if (!T.table || !pane(i)) return;
      var layers = T.layers.map(function (L) { return '<div class="sy-gw"><b>' + tx(L.b) + "</b><span>" + tx(L.x) + "</span><small>" + badge(L.st) + " " + tx(L.n) + "</small></div>"; }).join('<p class="sy-a">↓</p>');
      var rows = T.table.map(function (r, k) { return "<tr><td>" + (k + 1) + "</td><td><span class=\"sy-s\">" + tx(r.s) + "</span>" + tx(r.h) + "</td><td>" + badge(r.st) + "</td></tr>"; }).join("");
      var note = pane(i).lastElementChild;
      note.insertAdjacentHTML("beforebegin", '<div class="sy">' + layers + '</div><table class="lr-long sy-off"><thead><tr><th>#</th><th>' + bi("Situation and what happens", "情境與處理") + "</th><th>" + bi("Status", "狀態") + "</th></tr></thead><tbody>" + rows + "</tbody></table>");
    });
    var V = A.cardviews;
    if (V && pane(3)) {
      var view = function (v, i) {
        var tiles = "", bar = v.long ? '<span class="big" style="width:' + (v.long / 2.56) + '%">' + v.long + "K</span>" : "", used = v.long + v.short * 9, busy = (v.long ? 1 : 0) + v.short;
        for (var q = 0; q < 8; q++) {
          var big = v.long && !q, on = !big && q < busy;
          tiles += '<i class="' + (big ? "big one" : on ? "on" : v.free[0] === "Free" ? "" : "off") + '">' + (big ? v.long + "K" : on ? "8K" : v.free[0] === "Free" ? "" : bi(v.free[0], v.free[1])) + "</i>";
        }
        for (var w = 0; w < v.short; w++) bar += '<span class="on" style="width:' + (9 / 2.56) + '%"></span>';
        return '<div class="cv" data-cv="' + i + '"' + (i ? " hidden" : "") + "><p>" + badge(v.st) + '</p><div class="farm"><div class="dp-gpu"><b>1 × PRO 6000 · 8 slot</b><span>' + tiles + '</span></div></div><p class="kvn">KV 256K</p><div class="cv-bar">' + bar + '<u style="left:75%"></u></div><p class="cv-m">' + tx(V.mark) + '</p><p class="lr-pt">' + bi("Reserved " + used + "K · left " + (256 - used) + "K · requests " + busy + "/8", "預扣 " + used + "K · 剩餘 " + (256 - used) + "K · 請求 " + busy + "/8") + '</p><p class="lr-pt">' + tx(v.x) + "</p></div>";
      };
      var at = pane(3).querySelector(".sy-alt");
      var html = '<div class="cv-box"><h3>' + tx(V.title) + '</h3><div class="lr-sit cv-t">' + V.views.map(function (v, i) { return '<button type="button" data-cvb="' + i + '" aria-selected="' + !i + '">' + tx(v.tab) + "</button>"; }).join("") + "</div>" + V.views.map(view).join("") + "</div>";
      if (at) at.insertAdjacentHTML("beforebegin", html);
      Array.prototype.forEach.call(pane(3).querySelectorAll("[data-cvb]"), function (b) { b.onclick = function () {
        Array.prototype.forEach.call(pane(3).querySelectorAll("[data-cvb]"), function (x) { x.setAttribute("aria-selected", String(x === b)); });
        Array.prototype.forEach.call(pane(3).querySelectorAll("[data-cv]"), function (x) { x.hidden = x.getAttribute("data-cv") !== b.getAttribute("data-cvb"); });
      }; });
    }
    /* David 2026-12-11 「每個類別都要有相對應的gpu slot分配圖」「風格一致」「不要太亮的顏色」: one picture style for every tab,
       Server × GPU × slot with the department in each slot (same department mix as Customize; one slot = one request) */
    var Dp = A.depts, FM = A.farms || {}, hold = function (id) { return '<div class="farm" data-farm="' + id + '"></div>'; };
    [0, 4, 5].forEach(function (i) { var P = pane(i); if (P && P.children[1]) P.children[1].insertAdjacentHTML("afterend", hold(i)); });
    if (pane(3) && pane(3).querySelector(".sy-alt")) pane(3).querySelector(".sy-alt").insertAdjacentHTML("afterend", hold("alt"));
    if (Dp) fetch("data/input-token-public.json").then(function (r) { return r.json(); }).then(function (D) {
      var ws = D.workforceSizingTW, cat = {}; D.categories.forEach(function (c) { cat[c.id] = c; });
      var known = 0, rows = D.departments.map(function (d) { var base = ws.occupations[d.en] || 0; known += base; return { en: d.en, zh: d.zh, base: base, len: (cat[d.cat] || {}).rec || "8K", uses: d.uses.slice(0, 2), top: d.uses.reduce(function (m, u) { return Math.max(m, parseInt(String(u.range).split(/[–-]/)[1], 10) || 0); }, 0) }; });
      rows.push({ en: "Other", zh: "其他", base: Math.max(0, ws.total - known), len: "8K", uses: [], top: 8 });
      var alloc = function (pool, total) {
        var sum = pool.reduce(function (a, r) { return a + r.base; }, 0), got = pool.map(function (r) { var q = total * r.base / sum; return { r: r, q: q, n: Math.floor(q) }; });
        var rest = total - got.reduce(function (a, g) { return a + g.n; }, 0);
        got.slice().sort(function (a, b) { return (b.q - b.n) - (a.q - a.n); }).slice(0, rest).forEach(function (g) { g.n++; });
        return got;
      };
      var name = function (r) { return Dp.short[r.en] || [r.en, r.zh]; };
      /* deal requests onto cards: 64K ones first (one per card), then the rest, largest department first */
      var deal = function (got, n, per, allLong) {
        var held = [], at = 0; for (var i = 0; i < n; i++) held.push([]);
        var put = function (g) { var cls = allLong || g.r.len === "64K" ? "rd" : "on"; for (var i = 0; i < g.n; i++) { for (var t = 0; t < n && held[at % n].length >= per; t++) at++; if (held[at % n].length < per) held[at % n].push({ c: cls, t: name(g.r) }); at++; } };
        /* a shared card takes one 64K only: any more become short requests of the largest department */
        if (!allLong) { var over = 0; got.forEach(function (g) { if (g.r.len === "64K" && g.n > n) { over += g.n - n; g.n = n; } }); if (over) got.filter(function (g) { return g.r.len !== "64K"; }).sort(function (a, b) { return b.n - a.n; })[0].n += over; }
        got.filter(function (g) { return g.r.len === "64K"; }).forEach(function (g) { put(g); at = 0; });
        got.filter(function (g) { return g.r.len !== "64K"; }).sort(function (a, b) { return b.n - a.n; }).forEach(put);
        return held;
      };
      var NC = A.machine.cards, rate = A.machine.rates;
      var gpu = function (g, per) {
        var h = "", wide = (g.slots || []).filter(function (x) { return x.c === "big" || x.c === "pur"; }).length; for (var q = 0; q < per - wide; q++) { var s = (g.slots || [])[q]; h += s ? '<i class="' + s.c + '">' + (s.t ? bi(s.t[0], s.t[1]) : "") + "</i>" : "<i></i>"; }
        return '<div class="dp-gpu ' + (g.kind || "") + '"><b>' + g.name + '</b><span class="n' + per + '">' + h + "</span>" + (g.foot ? "<small>" + bi(g.foot[0], g.foot[1]) + "</small>" : "") + "</div>";
      };
      var server = function (title, cards, per, peak) { return '<div class="dp-srv' + (peak ? " peak" : "") + '"><b>' + bi(title[0], title[1]) + "</b><div>" + cards.map(function (g) { return gpu(g, per); }).join("") + "</div></div>"; };
      /* a fleet: `held` fills the cards in order; the first `normal` are solid, the rest are added at peak, leftover cards are spare */
      var fleet = function (held, normal, per, extra) {
        var total = held.length + (extra || []).length, ns = Math.ceil(total / NC), out = "";
        for (var v = 0; v < ns; v++) {
          var cards = []; for (var c = 0; c < NC; c++) { var k = v * NC + c, g = { name: "G" + c }; if (k < held.length) { g.slots = held[k]; g.kind = k < normal ? "" : "peak"; } else if (extra && k < total) { g = extra[k - held.length]; g.name = "G" + c; } else g.kind = "spare"; cards.push(g); }
          out += server(["Server " + (v + 1) + " · " + NC + " × PRO 6000", "Server " + (v + 1) + " · " + NC + " × PRO 6000"], cards, per, v * NC >= normal && v * NC < held.length);
        }
        return '<div class="fl' + (ns > 3 ? " two" : "") + '">' + out + "</div>";
      };
      var line = function (n, p) { var ns = Math.ceil(n / NC), ps = Math.ceil(p / NC); return '<p class="sy-n">' + bi("Normal 15%: " + ns + " servers (" + n + " cards) · peak 30%: " + ps + " servers (" + p + " cards)", "一般 15%：" + ns + " 台（" + n + " 卡）· 巔峰 30%：" + ps + " 台（" + p + " 卡）") + "</p>"; };
      var peakReq = Math.round(A.machine.people * rate[rate.length - 1] / 100);
      var cardsOf = function (i, s, p) { return count(A.tabs[i].sides[s], p).cards; };
      var gN = cardsOf(0, 1, rate[0]), gP = cardsOf(0, 1, rate[1]), mixed = deal(alloc(rows, peakReq), gP, 8);
      var short = rows.filter(function (r) { return r.len !== "64K"; }), long = rows.filter(function (r) { return r.top >= 64; });
      var body = {};
      body.ov = fleet(mixed, gN, 8) + line(gN, gP);
      body[0] = body.ov;
      var one = mixed.slice(0, NC).map(function (sl, c) { return { name: "G" + c, slots: sl }; });
      var paused = [{ c: "big", t: ["128K", "超長 128K"] }]; for (var q = 2; q < 8; q++) paused.push({ c: "off", t: null });
      one[2] = { name: "G2", slots: paused, kind: "borrowed", foot: ["borrowed", "借用中"] };
      body.borrow = server(["One server while a card is borrowed", "借卡期間的一台"], one, 8);
      var solo = function (c, t, foot) { var sl = [{ c: c, t: t }]; for (var q = 2; q < 8; q++) sl.push({ c: "off", t: null }); return { slots: sl, kind: "borrowed", foot: foot }; };
      body.alt = fleet(mixed, gN, 8, [solo("pur", ["128K", "128K"], ["reserved", "常備"]), solo("big", ["256K", "256K"], ["reserved", "常備"])]);
      var full = deal(alloc(rows, gP * 8), gP, 8), wait = alloc(rows, 9).filter(function (g) { return g.n; }), chips = "";
      wait.sort(function (a, b) { return b.n - a.n; }).forEach(function (g) { var t = name(g.r); for (var i = 0; i < g.n; i++) chips += "<i>" + bi(t[0], t[1]) + "</i>"; });
      body[4] = fleet(full, gN, 8) + '<div class="mp-q"><p>' + bi("Gateway queue (example: 9 waiting, the most seen on one card)", "Gateway 排隊區（例：9 筆，單卡實測最多 9 筆）") + "</p><div>" + chips + '</div></div><p class="mp-n">' + bi("More than this → add cards / send to a second server ↓", "超過就加卡／送第 2 台 ↓") + "</p>";
      var two = deal(alloc(rows, 64), NC, 8), s1 = two.map(function (sl, c) { return c === 5 ? { name: "G5", kind: "down", foot: ["failed · cooling 30 s", "故障冷卻 30 秒"] } : { name: "G" + c, slots: sl }; });
      var s2 = deal(alloc(rows, 8), 1, 8)[0], s2c = []; for (var c = 0; c < NC; c++) s2c.push({ name: "G" + c, slots: c ? [] : s2 });
      body[5] = '<div class="fl pair">' + server(["Server 1 · full", "第 1 台 · 全滿"], s1, 8) + server(["Server 2 · takes new requests", "第 2 台 · 接新請求"], s2c, 8) + "</div>" +
        '<p class="lr-pt"><i class="sy-b b-c">' + bi(A.status.c[0], A.status.c[1]) + "</i> " + bi("G5 fails → its requests move to the other cards of server 1 (Gateway).", "G5 故障 → 它的請求改送第 1 台其他卡（Gateway）。") + '</p><p class="lr-pt"><i class="sy-b b-p">' + bi(A.status.p[0], A.status.p[1]) + "</i> " + bi("Server 1 full → new requests go to server 2 (LiteLLM).", "第 1 台滿 → 新請求送第 2 台（LiteLLM）。") + "</p>";
      Array.prototype.forEach.call($("opArch").querySelectorAll("[data-farm]"), function (el) {
        var id = el.getAttribute("data-farm"), F2 = FM[id] || {};
        el.innerHTML = (F2.title ? "<h3>" + bi(F2.title[0], F2.title[1]) + "</h3>" : "") + (body[id] || "") +
          (F2.note ? '<p class="lr-pt">' + (F2.st ? '<i class="sy-b b-' + F2.st + '">' + bi(A.status[F2.st][0], A.status[F2.st][1]) + "</i> " : "") + bi(F2.note[0], F2.note[1]) + "</p>" : "") + '<p class="sy-x">' + bi("Illustration: a card is not reserved for a department.", "示意，卡不固定給部門。") + "</p>";
        if (id === "ov") {
          var total = alloc(rows, peakReq).filter(function (g) { return g.r.en !== "Other" || g.n; }).sort(function (a, b) { return b.n - a.n; });
          el.insertAdjacentHTML("beforeend", '<p class="sy-x">' + bi(Dp.note[0], Dp.note[1]) + '</p><p class="sy-x">' + bi(Dp.legend[0], Dp.legend[1]) + '</p><table class="lr-long dp-t"><thead><tr>' + Dp.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + total.map(function (g) { var r = g.r; return "<tr><td>" + bi(r.en, r.zh) + "</td><td>" + (r.uses.length ? bi(r.uses.map(function (u) { return u.en; }).join(", "), r.uses.map(function (u) { return u.zh; }).join("、")) : bi("Not mapped to a department", "未對應部門")) + "</td><td>" + r.len + "</td><td>" + (g.n || bi("under 1", "不足 1")) + "</td></tr>"; }).join("") + "</tbody></table>");
        }
      });
      /* David 2026-12-11 「重點就是混搭時如何offload到其他slot或是卡 這邊講清楚即可」: the overview leads with the four steps on one server; everything else folds away */
      var P0 = pane("ov"), O4 = A.offload4;
      if (P0 && O4 && !P0.querySelector(".o4")) {
        var base = mixed.slice(0, NC).map(function (sl, c) { return { name: "G" + c, slots: sl.slice() }; });
        var tag = function (c, n) { base[c].foot = O4.tags[n]; };
        base[0].slots = base[0].slots.slice(0, 7).concat([{ c: "new", t: ["①", "①"] }]); tag(0, 0);
        tag(1, 1); base[3].slots = base[3].slots.slice(0, 7).concat([{ c: "new", t: ["②", "②"] }]); tag(3, 2);
        var held = [{ c: "big", t: ["④128K", "④128K"] }]; for (var q = 2; q < 8; q++) held.push({ c: "off", t: null });
        base[2] = { name: "G2", slots: held, kind: "borrowed", foot: O4.tags[3] };
        var d = document.createElement("div"); d.className = "o4 farm";
        d.innerHTML = "<h3>" + bi(O4.title[0], O4.title[1]) + '</h3><ol class="o4-l">' + O4.steps.map(function (s) { return "<li>" + bi(s.t[0], s.t[1]) + " " + s.st.map(function (k) { return '<i class="sy-b b-' + k + '">' + bi(A.status[k][0], A.status[k][1]) + "</i>"; }).join(" ") + "</li>"; }).join("") + "</ol>" +
          server(O4.server, base, 8) + '<div class="mp-q"><p>' + bi(O4.queue[0], O4.queue[1]) + "</p><div>" + [0, 1, 2].map(function () { return "<i>" + bi("waiting", "等待") + "</i>"; }).join("") + '</div></div><p class="sy-x">' + bi("Illustration: a card is not reserved for a department.", "示意，卡不固定給部門。") + "</p>";
        var det = document.createElement("details"); det.className = "o4-more"; det.innerHTML = "<summary>" + bi(O4.more[0], O4.more[1]) + "</summary>";
        while (P0.firstChild) det.appendChild(P0.firstChild);
        P0.appendChild(d); P0.appendChild(det);
      }
      wrapEn();
    });
    /* David: 「應該要是 總覽有全部」 the overview carries the whole table and all the steps; each tab only its own part. The legend belongs to the server pictures. */
    
    if (box && pane("ov")) pane("ov").appendChild(box.cloneNode(true));
    if (box && pane(3)) pane(3).appendChild(box);
    var every = F && { title: F.title, lead: F.lead, steps: F.steps.map(function (x, i) { return i; }) };
    if (F) (F.groups ? [{ pane: "ov", title: F.title, lead: F.lead, steps: every.steps }].concat(F.groups) : [every]).forEach(function (G) { (pane(G.pane) || $("opArch")).insertAdjacentHTML("beforeend", '<h3 style="margin:26px 0 4px">' + bi(G.title[0], G.title[1]) + '</h3><p class="lr-pt">' + bi(G.lead[0], G.lead[1]) + '</p><p class="lr-pt">' + F.key.map(function (k) { return '<b style="margin-right:14px"><span style="color:' + k[0] + '">■</span> ' + k[1] + "</b>"; }).join("") + "</p>" + G.steps.map(function (k) { return F.steps[k]; }).map(function (st, n) {
      return '<div class="kvstep"><p class="kvh"><b>' + bi((n + 1) + ". " + st.t[0], (n + 1) + ". " + st.t[1]) + "</b><i>" + bi(st.tag[0], st.tag[1]) + "</i></p>" + st.cards.map(function (c) {
        var used = c.use.reduce(function (n, u) { return n + u[0]; }, 0);
        var kv = c.use.map(function (u) { return '<span style="width:' + (u[0] / c.pool * 100) + "%;background:" + u[1] + '">' + (u[0] / c.pool >= .06 ? u[0] + "K" : "") + "</span>"; }).join("");
        var sl = ""; for (var q = 0; q < c.slots; q++) sl += '<span style="' + (c.use[q] ? "background:" + c.use[q][1] + ";border-color:" + c.use[q][1] : "") + '"></span>';
        return '<p class="kvn">' + bi(c.name[0], c.name[1]) + '</p><div class="kvrow"><em>KV ' + used + " / " + c.pool + 'K</em><div class="kvbar">' + kv + '</div></div><div class="kvrow"><em>Slot ' + c.use.length + " / " + c.slots + '</em><div class="kvslots">' + sl + "</div></div>";
      }).join("") + '<p class="lr-pt">' + bi(st.x[0], st.x[1]) + "</p></div>";
    }).join("")); });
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
    /* David 2026-12-10: Part 1 introduce (picture + three lines), Part 2 test data (linked to Benchmark), Part 3 conclude. The top box keeps only the two-term headline. */
    $("opHead").innerHTML = '<p class="lr-big">' + bi(H.en, H.zh) + "</p>";
    $("opUpd").innerHTML = "Updated " + esc(P.updated) + '<small class="zhs">更新日期</small>';
    var table = function (t) { return '<p class="lm-fn">' + bi(t.cap[0], t.cap[1]) + "</p><table><thead><tr>" + t.head.map(function (c) { return "<th>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; };
    /* Result tables (David 2026-12-09 "呈現清楚一點"): numbered blocks, headline comparison first, improvement % coloured like the ladder: >=20 green, 10-20 yellow, <10 orange (negative too) */
    var pctCls = function (t) { var m = /^[+\u2212-]?\s*(\d+(?:\.\d+)?)\s*%$/.exec(t.trim()); if (!m) return ""; var v = parseFloat(m[1]) * (/^[\u2212-]/.test(t.trim()) ? -1 : 1); return v >= 20 ? "rs-g" : v >= 10 ? "rs-y" : "rs-o"; };
    var resTable = function (t, i) {
      /* David 2026-12-09 "請都用圖表，跟 benchmark 一樣；歪來歪去很奇怪": every Result table is a bar chart on one fixed grid (label | bars | change), so all blocks line up. */
      var ci = t.head.length - 1, isPct = /^差異|Change/.test(t.head[ci][0] + t.head[ci][1]);
      var num = function (x) { var m = /-?\d+(?:\.\d+)?/.exec(String(x).replace(/,/g, "")); return m ? parseFloat(m[0]) : null; };
      var last = isPct ? ci : t.head.length;
      /* a change column or a "a / b s" pair in the middle of a table is text, not a bar */
      var diffCol = -1, noteCols = [], ser = [];
      for (var c = 1; c < last; c++) {
        if (/^差異|Change|Difference/.test(t.head[c][1]) || /^差異|Change|Difference/.test(t.head[c][0])) { diffCol = c; continue; }
        if (t.rows.some(function (r) { return /\//.test(r[c][0]); })) { noteCols.push(c); continue; }
        if (t.rows.every(function (r) { return num(r[c][0]) !== null; })) ser.push(c);
      }
      var BASE = /llama\.cpp|Before|ROCm|^Off$|^不開$/;
      /* David 2026-12-10 "請用顏色區分 紅橘綠，跟 benchmark 一樣的 tps，之後都套用": per-user speed bars are graded like the Benchmark page: green >=20, orange 10-20, red <10 tok/s */
      /* David 2026-12-10 "怎麼還有這種顏色的tps": EVERY words-per-second chart and every first-word wait chart is graded, whatever its title or number of series.
         Speed: green >=20, orange 10-20, red <10 tok/s (the Benchmark page's grades). Wait: green <=15 s, orange 15-30 s, red >30 s. */
      var capAll = t.cap[0] + " " + t.cap[1];
      var wait = /first word|首字等待/i.test(capAll) && /second|秒/i.test(t.cap[0] + t.cap[1].replace(/每秒/g, ""));
      /* the unit may sit on the row labels ("短問題（每秒輸出）") instead of the title */
      var speed = !wait && /tok\/s|tokens\/s|words per second|words\/s|每秒輸出/i.test(capAll + " " + t.rows.map(function (r) { return r[0][0] + " " + r[0][1]; }).join(" "));
      if (wait) speed = false;
      var graded = (speed || wait) && !isPct || ((speed || wait) && isPct);
      var grade = wait ? function (v) { return v <= 15 ? "g" : v <= 30 ? "o" : "r"; } : function (v) { return v >= 20 ? "g" : v >= 10 ? "o" : "r"; };
      var max = 0; t.rows.forEach(function (r) { ser.forEach(function (c) { max = Math.max(max, num(r[c][0])); }); });
      var legend = ser.map(function (c, k) { var base = BASE.test(t.head[c][0]); return '<span class="rs-lg ' + (base ? "b" : "n") + '">' + bi(t.head[c][0], t.head[c][1]) + "</span>"; }).join("");
      if (graded) legend = (ser.length > 1 ? '<span class="rs-note">' + bi("Faded bar: comparison baseline", "淡色：對照組") + "</span>" : "") + (wait ? [["g", "15 s or less", "15 秒以內"], ["o", "15–30 s", "15–30 秒"], ["r", "Over 30 s", "超過 30 秒"]] : [["g", "20+ tok/s", "20 以上"], ["o", "10–20", "10–20"], ["r", "Below 10", "10 以下"]]).map(function (k) { return '<span class="rs-lg ' + k[0] + '">' + bi(k[1], k[2]) + "</span>"; }).join("");
      var rows = t.rows.map(function (r) {
        var bars = ser.map(function (c) { var v = num(r[c][0]), base = BASE.test(t.head[c][0]); return '<span class="rs-bar"><i class="' + (graded ? grade(v) + (base && ser.length > 1 ? " dim" : "") : base ? "b" : "n") + '" style="width:' + (max ? Math.max(2, v / max * 100) : 0) + '%"></i><em>' + (graded && ser.length > 1 ? (t.head[c][0] === t.head[c][1] ? esc(t.head[c][0]) : bi(t.head[c][0], t.head[c][1])) + " · " : "") + esc(r[c][0]) + "</em></span>"; }).join("");
        var pi = isPct ? ci : diffCol; var pc = pi > 0 ? '<b class="rs-pc ' + pctCls(r[pi][0]) + '">' + esc(r[pi][0]) + "</b>" : "<b></b>";
        var extra = noteCols.map(function (c) { return '<span class="rs-sub">' + bi(t.head[c][0], t.head[c][1]) + " " + esc(r[c][0]) + "</span>"; }).join("");
        return '<div class="rs-row"><span class="rs-lab">' + (r[0][0] === r[0][1] ? esc(r[0][0]) : bi(r[0][0], r[0][1])) + extra + '</span><span class="rs-bars">' + bars + "</span>" + pc + "</div>";
      }).join("");
      return '<section class="rs-blk"><h3 class="rs-th"><i>' + (i + 1) + "</i>" + bi(t.cap[0], t.cap[1]) + "</h3>" + (t.say ? '<p class="rs-say">' + bi(t.say[0], t.say[1]) + "</p>" : "") + '<p class="rs-lgs">' + legend + "</p>" + rows + "</section>"; };
    var rcss = document.createElement("style"); rcss.textContent = ".rs-blk{margin:26px 0}.rs-th{display:flex;align-items:center;gap:12px;margin:0 0 6px;font-size:20px;color:#8f9bff}.rs-th i{flex:0 0 auto;width:32px;height:32px;display:grid;place-items:center;background:#d4bb6a;color:#14171c;font-style:normal;font-weight:800}.rs-say{margin:0 0 10px;font-size:16px;color:#98a0ad}.rs-lgs{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 10px;font-size:16px}.rs-lg{display:inline-flex;align-items:center;gap:8px}.rs-lg::before{content:'';width:16px;height:16px;flex:0 0 auto}.rs-lg.n::before,.rs-bar i.n{background:#4fd1b0}.rs-lg.b::before,.rs-bar i.b{background:#6b7280}.rs-bar i.g,.rs-lg.g::before{background:#1f9d5b}.rs-bar i.o,.rs-lg.o::before{background:#c97a12}.rs-bar i.r,.rs-lg.r::before{background:#c43d33}.rs-bar i.dim{opacity:.45}.rs-note{color:#98a0ad}.rs-sub{display:block;font-size:14px;color:#98a0ad}.rs-row{display:grid;grid-template-columns:minmax(120px,200px) 1fr 84px;gap:14px;align-items:center;padding:8px 0;border-top:1px solid rgba(244,239,228,.12)}.rs-lab{font-size:16px}.rs-bars{display:grid;gap:5px;min-width:0}.rs-bar{position:relative;display:block;height:24px;background:rgba(244,239,228,.05)}.rs-bar i{position:absolute;left:0;top:0;bottom:0;display:block}.rs-bar em{position:relative;z-index:1;display:block;padding:0 8px;line-height:24px;font-style:normal;font-size:16px;font-weight:700;color:#f4efe4}.rs-pc{text-align:right;font-size:18px;font-weight:800}.rs-g{color:#4fd1b0}.rs-y{color:#e8c95a}.rs-o{color:#e8924a}@media(max-width:600px){.rs-row{grid-template-columns:1fr 70px}.rs-lab{grid-column:1/-1}}"; document.head.appendChild(rcss);
    var link = function (l) { return '<a class="lm-rep" href="' + esc(l[0]) + '"' + (/^https?:/.test(l[0]) ? ' target="_blank" rel="noopener"' : "") + ">" + bi(l[1], l[2]) + ' <span aria-hidden="true">→</span></a>'; };
    var it = H.items, strip = function (t) { return String(t).replace(/^(The problem|The idea|Conclusion|Status|What we saw|Tuning|Next|問題|做法|結論|現況|看到的|調校|下一步)\s*[:：]\s*/, ""); };
    var line = function (en, zh, i) { return i ? "<li><b>" + bi(en, zh) + "</b> " + bi(strip(i[0]), strip(i[1])) + "</li>" : ""; };
    var R = P.result, bench = (P.links || []).filter(function (l) { return !/^(data\/|https?:)/.test(l[0]); }), rest = (P.links || []).filter(function (l) { return /^(data\/|https?:)/.test(l[0]); });
    if (!$("p3css")) { var pc = document.createElement("style"); pc.id = "p3css"; pc.textContent = ".p3-more{margin:18px 0;border:1px solid rgba(255,255,255,.16)}.p3-more>summary{cursor:pointer;padding:12px 14px;font-size:17px;font-weight:700;color:var(--gold,#d8c779)}.p3-more[open]>summary{border-bottom:1px solid rgba(255,255,255,.16)}.p3-more>div{padding:6px 10px;overflow-wrap:anywhere}" + ".p3-t small.zhs,.lr-big small.zhs,.p3-live small.zhs,.p3-cap small.zhs{white-space:normal}.p3-live{border:1px solid var(--gold,#d8c779);padding:12px 14px;margin:0 0 18px}.p3-live h3{margin:0 0 6px;font-size:20px}.p3-cap{font-size:15px;color:#cfc7b4;margin:6px 0}.p3-t{width:100%;table-layout:fixed;border-collapse:collapse;margin:8px 0 16px}.p3-t th,.p3-t td{font-size:16px;padding:10px 8px;border:1px solid rgba(255,255,255,.16);vertical-align:top;text-align:left;white-space:normal;overflow-wrap:anywhere;letter-spacing:0}.p3-t th{color:var(--gold,#d8c779)}.p3-t th:nth-child(1){width:22%}.p3-t th:nth-child(3){width:30%}.p3-go,.p3-miss{display:block;margin-top:8px;font-size:16px}.p3-go{color:var(--gold,#d8c779);font-weight:700}.p3-miss{color:#e0a283}"; document.head.appendChild(pc); }
    var V = P.verdict || {}, row = function (en, zh, v) { return v ? "<li><b>" + bi(en, zh) + "</b> " + bi(v[0], v[1]) + "</li>" : ""; };
    /* when the overview already shows the four steps, the three-line intro would only repeat two of them */
    $("opIntro").innerHTML = P.arch && P.arch.offload4 ? "" : '<ol class="rs-hl p3-three">' + line("What it is", "這是什麼", it[1]) + line("The problem", "解決什麼", it[0]) + line("The benefit", "效益", (function () { var m = P.parts.filter(function (x) { return /%/.test(x.big); })[0]; return m && !/\d/.test(H.en) ? [H.en + " — " + m.big + " " + m.big_en, H.zh + " — " + m.big + " " + m.big_zh] : [H.en, H.zh]; })()) + "</ol>";
    /* the main chart is the real-documents one: it is the number the report leads with */
    var all = R ? [R.table].concat(R.more || []) : [], real = all.filter(function (t) { return /real documents/i.test(t.cap[0]); })[0];
    if (real) all = [real].concat(all.filter(function (t) { return t !== real; }));
    /* David 2026-12-11: a part that is still running is the live news, so it sits open above the fold, not inside "More charts" */
    var liveParts = P.parts.filter(function (s) { return s.status === "progress"; }), restParts = P.parts.filter(function (s) { return s.status !== "progress"; });
    var live = liveParts.map(function (s) { return '<section class="p3-live"><h3>' + bi(s.en + " · " + s.label_en, s.zh + "・" + s.label_zh) + "</h3>" + (s.tables || []).map(function (t) { return '<p class="p3-cap">' + bi(t.cap[0], t.cap[1]) + '</p><table class="p3-t"><thead><tr>' + t.head.map(function (c) { return "<th>" + bi(c[0], c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (c[0] === c[1] ? esc(c[0]) : bi(c[0], c[1])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; }).join("") + '<p class="p3-cap">' + bi(s.sum_en, s.sum_zh) + "</p></section>"; }).join("");
    var raw = restParts.map(function (s) { return (s.tables || []).map(table).join("") + (s.plan ? table(s.plan) : ""); }).join("");
    $("opData").innerHTML = live + '<table class="p3-t"><thead><tr><th>' + bi("a. What", "a. 測什麼") + "</th><th>" + bi("b. How", "b. 怎麼測") + "</th><th>" + bi("c. Result", "c. 結果") + "</th></tr></thead><tbody>" + (V.rows || []).map(function (r) { var L = r[3] || ["", 0], go = L[0] ? '<a class="p3-go" href="' + L[0] + '">Benchmark \u2192</a>' : "", miss = L[1] ? "" : '<span class="p3-miss">' + bi("These numbers are not on Benchmark yet", "這組數字尚未在 Benchmark") + "</span>"; return "<tr>" + r.slice(0, 3).map(function (c, i) { return "<td>" + bi(c[0], c[1]) + (i === 0 ? go + miss : "") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" + bench.map(link).join("") +
      (R ? '<p class="e4-s">' + bi(R.say_en, R.say_zh) + '</p><div class="rs-proof rs-mx e4-prev">' + resTable(all[0], 0) + "</div>" : '<p class="lr-big">' + bi("Not tested yet: no data.", "尚未測試，無數據。") + "</p>") +
      (R || raw ? '<details class="p3-more"><summary>' + bi("More charts, numbers and test notes", "更多圖表、數字與測試紀錄") + "</summary><div>" +
        (R ? '<div class="rs-proof rs-mx e4-prev">' + all.slice(1).map(function (t, i) { return resTable(t, i + 1); }).join("") + "</div>" : "") +
        restParts.map(function (s) { return '<section class="rs-step s' + s.n + '"><h2><i>' + s.n + "</i><span>" + bi(s.en, s.zh) + "</span></h2>" +
          '<p class="rs-sum"><b>' + bi(s.label_en, s.label_zh) + "</b>" + bi(s.sum_en, s.sum_zh) + "</p></section>"; }).join("") +
        (raw ? '<div class="rs-proof rs-mx">' + raw + "</div>" : "") + "</div></details>" : "") +
      rest.map(link).join("");
    $("opConcl").innerHTML = '<ol class="rs-hl p3-three">' + row("Result", "結果", V.res) + row("R&D suggestion", "研發部建議", V.rec) + row("Next", "下一步", V.next) + "</ol>";
    $("opLinks").innerHTML = reportFoot(P.notes, []);
    Array.prototype.forEach.call(document.querySelectorAll(".rs-tg"), function (b) { b.onclick = function () { var d = b.nextElementSibling; d.hidden = !d.hidden; }; });
    wrapEn();
  }).catch(function () { $("opPh1").innerHTML = '<p class="lr-resnote">The page data is not available.<small class="zhs">頁面資料暫時無法顯示</small></p>'; });
  wrapEn();
})();
