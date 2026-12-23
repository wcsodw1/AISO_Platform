/* Middleware setup steps (David 2026-12-23: 「設置完成的步驟腳本也請製作並丟上平台」).
   Data: data/middleware-setup.json, de-identified by 研發部 and re-checked by 平台部 (no IPs, passwords, account names, download links, people).
   PF_UI: one line per step + a copy block; warnings up top; details folded. EN / 中文 switch, default English. */
(function () {
  var main = document.getElementById("msMain");
  var lang = localStorage.getItem("ms-lang") === "zh" ? "zh" : "en";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function t(v) { return Array.isArray(v) ? (lang === "zh" ? v[1] : v[0]) : (v || ""); }
  function code(cmd, i) {
    return '<div class="ms-code"><pre id="msc' + i + '">' + esc(cmd) + '</pre><button type="button" class="ms-copy" data-c="msc' + i + '">' +
      (lang === "zh" ? "複製" : "Copy") + "</button></div>";
  }
  function draw(d) {
    var n = 0, h = '<div class="ms-lang" role="group" aria-label="Language 語言"><button type="button" data-l="en"' + (lang === "en" ? ' aria-pressed="true"' : "") + ">EN</button>" +
      '<button type="button" data-l="zh"' + (lang === "zh" ? ' aria-pressed="true"' : "") + ">中文</button></div>";
    h += "<h1>" + esc(t(d.title)) + "<small>" + esc(t(d.sub)) + "</small></h1>";
    if (d.result) h += '<p class="ms-res">' + esc(t(d.result)) + "</p>";
    if (d.report) {
      var R = d.report;
      h += '<section class="ms-rep"><h2>' + esc(t(R.title)) + '</h2><p class="ms-lead">' + esc(t(R.lead)) + '</p><table><thead><tr>' +
        R.head.map(function (x) { return "<th>" + esc(t(x)) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        R.rows.map(function (r) { return '<tr class="' + esc(r[3] || "") + '"><td>' + esc(t(r[0])) + "</td><td>" + esc(t(r[1])) + "</td><td>" + (r[3] === "ok" ? "✅ " : r[3] === "wait" ? "⏳ " : "") + esc(t(r[2])) + "</td></tr>"; }).join("") +
        "</tbody></table>" + (R.note ? '<details class="ms-more"><summary>' + (lang === "zh" ? "備註" : "Notes") + "</summary><p>" + esc(t(R.note)) + "</p></details>" : "") + "</section>";
    }
    if (d.dont && d.dont.length) {
      h += '<section class="ms-dont"><h2>' + (lang === "zh" ? "不要做" : "Do not") + "</h2><ul>" +
        d.dont.map(function (x) { return "<li><b>" + esc(t(x.t)) + "</b>" + (x.why ? '<span title="' + esc(t(x.why)) + '" tabindex="0">' + esc(t(x.why)) + "</span>" : "") + "</li>"; }).join("") + "</ul></section>";
    }
    var no = 0;
    (d.groups || []).forEach(function (g, gi) {
      if (g.restart) no = 0;
      h += '<section class="ms-g' + (g.restart ? " ms-rb" : "") + '"><h2><i>' + (gi + 1) + "</i>" + esc(t(g.name)) + '</h2><ol start="' + (no + 1) + '">';
      no += g.steps.length;
      g.steps.forEach(function (s) {
        h += "<li><p>" + (s.done ? '<span class="ms-ok">✅ ' + esc(t(s.done)) + "</span>" : "") + esc(t(s.t)) + (s.warn ? '<em class="ms-w">' + esc(t(s.warn)) + "</em>" : "") + "</p>" + (s.cmd ? code(s.cmd, n++) : "") +
          (s.note ? '<details class="ms-more"><summary>' + (lang === "zh" ? "說明" : "Notes") + "</summary>" + (Array.isArray(t(s.note)) ? "<ul>" + t(s.note).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "<p>" + esc(t(s.note)) + "</p>") + "</details>" : "") + "</li>";
      });
      h += "</ol></section>";
    });
    if (d.detail && d.detail.length) {
      h += '<details class="ms-detail"><summary>' + (lang === "zh" ? "測試條件與來源" : "Conditions and source") + "</summary><ul>" +
        d.detail.map(function (x) { return "<li>" + esc(t(x)) + "</li>"; }).join("") + "</ul></details>";
    }
    if (d.updated) h += '<p class="ms-upd">' + (lang === "zh" ? "更新：" : "Updated: ") + esc(d.updated) + "</p>";
    main.innerHTML = h;
  }
  var data = null;
  main.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.l) { lang = b.dataset.l; localStorage.setItem("ms-lang", lang); draw(data); return; }
    if (b.dataset.c) {
      var txt = document.getElementById(b.dataset.c).textContent, done = function () { b.textContent = lang === "zh" ? "已複製" : "Copied"; setTimeout(function () { b.textContent = lang === "zh" ? "複製" : "Copy"; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {}); else done();
    }
  });
  fetch("data/middleware-setup.json?v=" + Date.now()).then(function (r) { return r.json(); }).then(function (d) { data = d; draw(d); })
    .catch(function () { main.innerHTML = '<p class="ms-load">Steps not published yet.　步驟尚未上線。</p>'; });
})();
