/* David 2026-12-21: Research 融入商轉 — one table: models on the left, vendor techniques, then our machines with the gain vs the original benchmark (percent only, colored). */
(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bi = function (en, zh) { return en && en !== zh ? esc(en) + '<small class="zhs">' + esc(zh) + "</small>" : esc(zh || en); };
  var css = '<style>.cm{grid-column:1/-1;min-width:0;max-width:100%}.cm p{font-size:18px;line-height:1.6;color:#c9ccd3}.cm-w{overflow-x:auto;max-width:100%}.cm table{width:100%;min-width:880px;border-collapse:collapse;table-layout:fixed}.cm th,.cm td{padding:10px 8px;border:1px solid rgba(243,239,229,.12);vertical-align:top;text-align:left;font-size:16px;line-height:1.45}.cm thead th{color:#a3a9b5;font-weight:600}.cm thead tr:first-child th{color:#f2b441;font-size:17px;font-weight:700}.cm .cm-m{width:11%}.cm .cm-t{width:16%}.cm tbody th{font-size:18px;color:#f3efe5}.cm tbody th.g{color:#e3c38f}.cm tbody th.i{color:#a9c4e6}.cm ul{margin:0;padding-left:16px}.cm li{font-size:16px;margin:2px 0;color:#c9ccd3}.cm li a{color:#d4bb6a}.cm-c{display:block;margin:0 0 8px;cursor:help}.cm-c b{display:block;font-size:24px;line-height:1.15;font-weight:800}.cm-c b.up{color:#6fdc9a}.cm-c b.dn{color:#ef8f78}.cm-c span{display:block;font-size:16px;color:#a3a9b5}.cm-na{color:#a3a9b5;font-size:16px}.cm-pre{display:inline-block;margin-left:6px;padding:0 6px;border:1px solid #f2b441;color:#f2b441;font-size:16px;font-weight:700;vertical-align:middle}.cm .zhs,.cm .lg-en{white-space:normal!important}.cm-f{font-size:16px!important;color:#a3a9b5!important}</style>';
  window.bizMatrix = function (el) {
    fetch("data/commercial-matrix.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (D) {
      var V = D.vendors, M = D.machines;
      var head1 = '<tr><th class="cm-m" rowspan="2">' + bi("Model", "模型") + "</th>" + V.map(function (v) { return '<th class="cm-t" rowspan="2">' + bi(v.en + " techniques", v.zh + " 適用技術") + "</th>"; }).join("") +
        V.map(function (v) { var n = M.filter(function (m) { return m.vendor === v.id; }).length; return '<th colspan="' + n + '">' + bi(v.en + " machines: gain vs original benchmark", v.zh + " 機器：相對原本 Benchmark") + "</th>"; }).join("") + "</tr>";
      var head2 = "<tr>" + V.map(function (v) { return M.filter(function (m) { return m.vendor === v.id; }).map(function (m) { return "<th>" + bi(m.en, m.zh) + "</th>"; }).join(""); }).join("") + "</tr>";
      var cell = function (list) {
        return (list || []).map(function (c) {
          if (c.na) return '<span class="cm-na">' + bi(c.en, c.zh) + "</span>";
          return '<span class="cm-c" title="' + esc((c.tip_zh || "") + " / " + (c.tip || "")) + '"><b class="' + (c.good ? "up" : "dn") + '">' + esc(c.v) + (c.pre ? '<i class="cm-pre">' + bi("Prelim.", "初步") + "</i>" : "") + "</b><span>" + bi(c.en, c.zh) + "</span></span>";
        }).join("");
      };
      var body = D.rows.map(function (r) {
        return '<tr><th class="' + r.cls + '">' + esc(r.model) + "</th>" +
          V.map(function (v) { var t = r.tech[v.id] || []; return "<td>" + (t.length ? "<ul>" + t.map(function (x) { return '<li><a href="' + esc(x[2]) + '">' + bi(x[0], x[1]) + "</a></li>"; }).join("") + "</ul>" : '<span class="cm-na">' + bi("Not tested yet", "尚未測試") + "</span>") + "</td>"; }).join("") +
          V.map(function (v) { return M.filter(function (m) { return m.vendor === v.id; }).map(function (m) { return "<td>" + cell(r.cells[m.id]) + "</td>"; }).join(""); }).join("") + "</tr>";
      }).join("");
      el.innerHTML = css + '<section class="cm"><h2 class="al-cat" style="color:#f2b441">' + bi("Commercial overview", "商轉總表") + "</h2><p>" + bi(D.intro[0], D.intro[1]) + '</p><div class="cm-w"><table><thead>' + head1 + head2 + "</thead><tbody>" + body + '</tbody></table></div><p class="cm-f">' + bi(D.foot[0], D.foot[1]) + " " + bi("As of " + D.as_of, "資料日期 " + D.as_of) + "</p></section>";
    }).catch(function () {});
  };
})();
