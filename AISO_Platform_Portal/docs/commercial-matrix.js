/* David 2026-12-21: Research 融入商轉 — one table: models on the left, vendor techniques, then our machines with the gain vs the original benchmark (percent only, colored). */
(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bi = function (en, zh) { return en && en !== zh ? esc(en) + '<small class="zhs">' + esc(zh) + "</small>" : esc(zh || en); };
  var css = '<style>.cm{grid-column:1/-1;min-width:0;max-width:100%}.cm p{font-size:18px;line-height:1.6;color:#c9ccd3}.cm-w{overflow-x:auto;max-width:100%}.cm table{width:100%;min-width:720px;border-collapse:collapse;table-layout:fixed}.cm th,.cm td{padding:10px 8px;border:1px solid rgba(243,239,229,.12);vertical-align:top;text-align:left;font-size:16px;line-height:1.45}.cm thead th{color:#a3a9b5;font-weight:600}.cm thead tr:first-child th{color:#f2b441;font-size:17px;font-weight:700}.cm-sw{display:flex;gap:8px;margin:0 0 12px}.cm-sw button{padding:8px 22px;border:1px solid rgba(243,239,229,.25);border-radius:8px;background:none;color:#f3efe5;font:inherit;font-size:18px;font-weight:700;cursor:pointer}.cm-sw button[aria-selected=true]{background:#d6b26b;border-color:#d6b26b;color:#141821}.cm td .cm-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px}@media(max-width:700px){.cm td .cm-g{grid-template-columns:1fr}}.cm tr.cm-v th{background:rgba(242,180,65,.12);color:#f2b441;font-size:20px;font-weight:800;padding:12px 10px}.cm tr.cm-h th{color:#a3a9b5;font-weight:600;font-size:16px}.cm tr.cm-h th:first-child{width:14%}.cm tr.cm-h th:nth-child(2){width:28%}.cm tbody th{font-size:18px;color:#f3efe5}.cm tbody th.g{color:#e3c38f}.cm tbody th.i{color:#a9c4e6}.cm ul{margin:0;padding-left:16px}.cm li{font-size:16px;margin:2px 0;color:#c9ccd3}.cm li a{color:#d4bb6a}.cm-c{display:block;margin:0 0 6px;padding:4px 6px;border-radius:6px;text-decoration:none;cursor:pointer}.cm-c:hover{background:rgba(243,239,229,.07)}.cm-c:hover span{color:#f3efe5;text-decoration:underline}.cm-c b{display:block;font-size:24px;line-height:1.15;font-weight:800}.cm-c b.up{color:#6fdc9a}.cm-c b.dn{color:#ef8f78}.cm-c span{display:block;font-size:16px;color:#a3a9b5}.cm-na{color:#a3a9b5;font-size:16px}.cm-pre{display:inline-block;margin-left:6px;padding:0 6px;border:1px solid #f2b441;color:#f2b441;font-size:16px;font-weight:700;vertical-align:middle}.cm .zhs,.cm .lg-en{white-space:normal!important}.cm-f{font-size:16px!important;color:#a3a9b5!important}</style>';
  window.bizMatrix = function (el) {
    fetch("data/commercial-matrix.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (D) {
      var V = D.vendors, M = D.machines;
      var cell = function (list) {
        return (list || []).map(function (c) {
          if (c.na) return '<span class="cm-na">' + bi(c.en, c.zh) + "</span>";
          return '<a class="cm-c" href="' + esc(c.href || "#") + '" title="' + esc((c.tip_zh || "") + " / " + (c.tip || "")) + '"><b class="' + (c.good ? "up" : "dn") + '">' + esc(c.v) + (c.pre ? '<i class="cm-pre">' + bi("Prelim.", "初步") + "</i>" : "") + "</b><span>" + bi(c.en, c.zh) + "</span></a>";
        }).join("");
      };
      var grid = function (list) { return '<div class="cm-g">' + cell(list) + "</div>"; };
      /* David 2026-12-21 「vendor 要上下切開」: one block per vendor, stacked — vendor title row, then model | techniques | that vendor's machines */
      var n = Math.max.apply(null, V.map(function (v) { return M.filter(function (m) { return m.vendor === v.id; }).length; }));
      var body = V.map(function (v) {
        var ms = M.filter(function (m) { return m.vendor === v.id; }), pad = n - ms.length;
                var hh = '<tr class="cm-h"><th>' + bi("Model", "模型") + "</th><th>" + bi("Techniques that apply", "適用技術") + "</th>" + ms.map(function (m) { return "<th>" + bi(m.en + ": vs original benchmark", m.zh + "：相對原本 Benchmark") + "</th>"; }).join("") + (pad ? '<th colspan="' + pad + '"></th>' : "") + "</tr>";
        return '<tbody class="cm-b" data-v="' + v.id + '"' + (v === V[0] ? "" : " hidden") + ">" + hh + D.rows.map(function (r) {
          var t = r.tech[v.id] || [];
          return '<tr><th class="' + r.cls + '">' + esc(r.model) + "</th><td>" + (t.length ? "<ul>" + t.map(function (x) { return '<li><a href="' + esc(x[2]) + '">' + bi(x[0], x[1]) + "</a></li>"; }).join("") + "</ul>" : '<span class="cm-na">' + bi("None yet", "尚無適用技術") + "</span>") + "</td>" +
            ms.map(function (m) { return "<td>" + grid(r.cells[m.id]) + "</td>"; }).join("") + (pad ? '<td colspan="' + pad + '"></td>' : "") + "</tr>";
        }).join("") + "</tbody>";
      }).join("");
      var sw = '<div class="cm-sw" role="tablist">' + V.map(function (v, k) { return '<button type="button" role="tab" data-v="' + v.id + '" aria-selected="' + (k ? "false" : "true") + '">' + esc(v.en) + "</button>"; }).join("") + "</div>";
      el.innerHTML = css + '<section class="cm"><h2 class="al-cat" style="color:#f2b441">' + bi("Commercial overview", "商轉總表") + "</h2><p>" + bi(D.intro[0], D.intro[1]) + '</p>' + sw + '<div class="cm-w"><table>' + body + '</table></div><p class="cm-f">' + bi(D.foot[0], D.foot[1]) + " " + bi("As of " + D.as_of, "資料日期 " + D.as_of) + "</p></section>";
      /* David 2026-12-21 「不要拉長 上面兩個 Button 可切換 Vendor」 */
      el.querySelectorAll(".cm-sw button").forEach(function (b) { b.onclick = function () { el.querySelectorAll(".cm-sw button").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); }); el.querySelectorAll(".cm-b").forEach(function (t) { t.hidden = t.dataset.v !== b.dataset.v; }); }; });
    }).catch(function () {});
  };
})();
