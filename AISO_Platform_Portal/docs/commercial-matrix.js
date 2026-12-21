/* David 2026-12-21: Research 融入商轉 — vendor switch (NVIDIA / AMD), models on the left, one row per technique with its gain on each of our machines,
   then the best tested combination. 「什麼技術加多少」「有沒有最佳組合的資料」「不要拉長」「只列有改善的」 */
(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bi = function (en, zh) { return en && en !== zh ? esc(en) + '<small class="zhs">' + esc(zh) + "</small>" : esc(zh || en); };
  var css = '<style>.cm{grid-column:1/-1;min-width:0;max-width:100%}.cm p{font-size:18px;line-height:1.6;color:#c9ccd3}.cm-w{overflow-x:auto;max-width:100%}.cm table{width:100%;min-width:700px;border-collapse:collapse;table-layout:fixed}.cm th,.cm td{padding:9px 10px;border:1px solid rgba(243,239,229,.12);vertical-align:middle;text-align:left;font-size:16px;line-height:1.45}.cm thead th{color:#a3a9b5;font-weight:600}.cm thead th:nth-child(1){width:13%}.cm thead th:nth-child(2){width:22%}.cm thead th:last-child{width:22%}.cm td.cm-pm{vertical-align:top;color:#c9ccd3}.cm tbody th{font-size:18px;color:#f3efe5;vertical-align:top}.cm tbody th.g{color:#e3c38f}.cm tbody th.i{color:#a9c4e6}.cm td.cm-tn{color:#f3efe5;font-weight:700}.cm tr.cm-cb td{background:rgba(242,180,65,.07)}.cm tr.cm-cb td.cm-tn{color:#f2b441}.cm-cn{display:block;font-weight:400;font-size:16px;color:#a3a9b5}.cm-c{display:inline-flex;align-items:baseline;gap:8px;margin:0 14px 0 0;text-decoration:none;cursor:pointer}.cm-c b{white-space:nowrap;font-size:22px;line-height:1.2;font-weight:800}.cm-c b.up{color:#6fdc9a}.cm-c b.dn{color:#ef8f78}.cm-c span{font-size:16px;color:#a3a9b5}.cm-c:hover span{color:#f3efe5;text-decoration:underline}.cm-na{color:#6f7686;font-size:16px}.cm-pre{display:inline-block;margin-left:6px;padding:0 6px;border:1px solid #f2b441;color:#f2b441;font-size:16px;font-style:normal;font-weight:700;vertical-align:middle}.cm-sw{display:flex;gap:8px;margin:0 0 12px}.cm-sw button{padding:8px 22px;border:1px solid rgba(243,239,229,.25);border-radius:8px;background:none;color:#f3efe5;font:inherit;font-size:18px;font-weight:700;cursor:pointer}.cm-sw button[aria-selected=true]{background:#d6b26b;border-color:#d6b26b;color:#141821}.cm .zhs,.cm .lg-en{white-space:normal!important}.cm-now{display:inline-block;margin-left:8px;padding:0 6px;border-radius:4px;background:#d6b26b;color:#141821;font-size:16px;font-style:normal;font-weight:700}.cm-mc{display:block;margin-top:10px;font-size:16px;font-weight:400;color:#a3a9b5}.cm-mc .cm-c{display:flex;flex-wrap:wrap;margin:4px 0 0}.cm-mc .cm-c b{font-size:20px}.cm-f{font-size:16px!important;color:#a3a9b5!important}</style>';
  window.bizMatrix = function (el) {
    fetch("data/commercial-matrix.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (D) {
      var V = D.vendors, M = D.machines;
      var gain = function (c) {
        if (c.na) return '<span class="cm-na">' + bi(c.en, c.zh) + "</span>";
        return '<a class="cm-c" href="' + esc(c.href || "#") + '" title="' + esc((c.tip_zh || "") + " / " + (c.tip || "")) + '"><b class="' + (c.good ? "up" : "dn") + '">' + esc(c.v) + (c.pre ? '<i class="cm-pre">' + bi("Prelim.", "初步") + "</i>" : "") + "</b><span>" + bi(c.en, c.zh) + "</span></a>";
      };
      var none = function (m) { var x = D.none[m.id]; return '<span class="cm-na">' + (x ? bi(x[0], x[1]) : "—") + "</span>"; };
      var block = function (v, k) {
        /* David 2026-12-21 「GB10 沒有資料先隱藏」: a machine shows only when some row has a number for it */
        var has = function (m) { return D.rows.some(function (r) { return (r.tech[v.id] || []).some(function (t) { return (t.cells[m.id] || []).length; }) || (((r.combo || {})[v.id] || {}).cells || {})[m.id]; }); };
        var ms = M.filter(function (m) { return m.vendor === v.id && has(m); });
        var head = "<thead><tr><th>" + bi("Model", "模型") + "</th><th>" + bi("Technique", "技術") + "</th>" + ms.map(function (m) { return "<th>" + bi(m.en + ": vs original benchmark", m.zh + "：相對原本 Benchmark") + "</th>"; }).join("") + "<th>" + bi(D.pm_head[0], D.pm_head[1]) + "</th></tr></thead>";
        var body = D.rows.map(function (r) {
          var T = r.tech[v.id] || [], cb = (r.combo || {})[v.id], rows = [];
          T.forEach(function (t) {
            rows.push('<td class="cm-tn">' + bi(t.en, t.zh) + (t.now ? '<i class="cm-now">' + bi("In use", "現在採用") + "</i>" : "") + "</td>" + ms.map(function (m) { var c = t.cells[m.id]; return "<td>" + (c && c.length ? c.map(gain).join("") : none(m)) + "</td>"; }).join(""));
          });
          if (!T.length) rows.push('<td class="cm-tn"><span class="cm-na">' + bi("No technique with a gain yet", "尚無有改善的技術") + "</span></td>" + ms.map(function (m) { return "<td>" + none(m) + "</td>"; }).join(""));
          if (cb) rows.push('<td class="cm-tn">' + bi("Best combination", "最佳組合") + '<span class="cm-cn" title="' + esc(cb.zh + " / " + cb.en) + '">' + (cb.s ? bi(cb.s[0], cb.s[1]) : bi(cb.en, cb.zh)) + "</span></td>" + ms.map(function (m) { var c = (cb.cells || {})[m.id]; return "<td>" + (c && c.length ? c.map(gain).join("") : '<span class="cm-na">—</span>') + "</td>"; }).join(""));
          return rows.map(function (x, i) { return "<tr" + (cb && i === rows.length - 1 ? ' class="cm-cb"' : "") + ">" + (i ? "" : '<th class="' + r.cls + '" rowspan="' + rows.length + '">' + esc(r.model) + (r.cmp ? '<span class="cm-mc">' + (r.cmp.vs[1] ? bi(r.cmp.vs[0], r.cmp.vs[1]) : "") + r.cmp.items.map(function (c) { return '<a class="cm-c" href="#" title="' + esc((c.tip_zh || "") + " / " + (c.tip || "")) + '"><span>' + bi(c.en, c.zh) + '</span><b class="' + (c.good ? "up" : "dn") + '">' + esc(c.v) + "</b></a>"; }).join("") + "</span>" : "") + "</th>") + x + (i ? "" : '<td class="cm-pm" rowspan="' + rows.length + '">' + (r.pm ? bi(r.pm[0], r.pm[1]) : "") + "</td>") + "</tr>"; }).join("");
        }).join("");
        return '<table class="cm-b" data-v="' + v.id + '"' + (k ? " hidden" : "") + ">" + head + "<tbody>" + body + "</tbody></table>";
      };
      var sw = '<div class="cm-sw" role="tablist">' + V.map(function (v, k) { return '<button type="button" role="tab" data-v="' + v.id + '" aria-selected="' + (k ? "false" : "true") + '">' + esc(v.en) + "</button>"; }).join("") + "</div>";
      el.innerHTML = css + '<section class="cm"><h2 class="al-cat" style="color:#f2b441">' + bi("Commercial overview", "商轉總表") + "</h2><p>" + bi(D.intro[0], D.intro[1]) + "</p>" + sw + '<div class="cm-w">' + V.map(block).join("") + '</div><p class="cm-f">' + bi(D.foot[0], D.foot[1]) + " " + bi("As of " + D.as_of, "資料日期 " + D.as_of) + "</p></section>";
      el.querySelectorAll(".cm-sw button").forEach(function (b) { b.onclick = function () { el.querySelectorAll(".cm-sw button").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); }); el.querySelectorAll(".cm-b").forEach(function (t) { t.hidden = t.dataset.v !== b.dataset.v; }); }; });
    }).catch(function () {});
  };
})();
