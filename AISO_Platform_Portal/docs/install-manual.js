/* Install manuals (David 2026-12-24 「setup 需要做成安裝手冊 每個research都要」).
   One fixed 11-section format from R&D; each manual is a de-identified Markdown file in data/install-manuals/<id>.md.
   This renders it with a small Markdown reader (headings, tables, code, lists, quotes). Text ≥16px, no sideways scroll at 375. */
(function () {
  var root = document.getElementById("imMain"); if (!root) return;
  var id = root.dataset.id || (new URLSearchParams(location.search).get("id") || "").replace(/[^a-z0-9-]/g, "");
  var SEC = { "0": ["In one line", "一句話"], "1": ["Environment", "適用環境"], "2": ["Do not", "不要做"], "3": ["Pre-install checks", "安裝前檢查"],
    "4": ["Install steps", "安裝步驟"], "5": ["Start and parameters", "啟動與參數"], "6": ["Sizing", "容量怎麼算"], "7": ["Verify", "驗證"],
    "8": ["Stop", "停止"], "9": ["Roll back", "回退"], "10": ["FAQ", "常見問題"], "11": ["Results", "實測結果在哪"] };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function inl(s) {
    var out = [], parts = s.split("`");
    parts.forEach(function (p, i) {
      if (i % 2) { out.push("<code>" + esc(p) + "</code>"); return; }
      var h = esc(p).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\b([a-z0-9-]+\.html)\b/g, '<a href="$1">$1</a>');
      out.push(h);
    });
    return out.join("");
  }
  function cells(line) { return line.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(function (c) { return c.replace(/\\\|/g, "|").trim(); }); }
  function md(text) {
    var L = text.replace(/\r/g, "").split("\n"), h = "", i = 0, sec = 0, title = "", lead = [];
    var close = function () { if (sec) { h += "</section>"; } };
    while (i < L.length) {
      var l = L[i];
      if (/^# /.test(l)) { title = l.slice(2); i++; continue; }
      if (/^> /.test(l)) { lead.push(inl(l.slice(2))); i++; continue; }
      var m2 = l.match(/^## (\d+)\.\s*(.*)$/);
      if (m2) { close(); sec = 1; var k = m2[1], nm = SEC[k];
        h += '<section class="im-sec im-s' + k + '" id="s' + k + '"><h2><i>' + k + "</i>" + inl(m2[2]) + (nm ? '<small>' + nm[0] + "</small>" : "") + "</h2>"; i++; continue; }
      if (/^### /.test(l)) { h += "<h3>" + inl(l.slice(4)) + "</h3>"; i++; continue; }
      if (/^```/.test(l)) { var c = []; i++; while (i < L.length && !/^```/.test(L[i])) c.push(L[i++]); i++;
        var n = root.querySelectorAll ? Math.random().toString(36).slice(2, 8) : "x";
        h += '<div class="im-code"><pre id="imc' + n + '">' + esc(c.join("\n")) + '</pre><button type="button" class="im-copy" data-c="imc' + n + '">Copy<small class="zhs">複製</small></button></div>'; continue; }
      if (/^\|/.test(l)) { var rows = []; while (i < L.length && /^\|/.test(L[i])) rows.push(L[i++]);
        var hd = cells(rows[0]), body = rows.slice(2).map(cells);
        h += '<div class="im-tw"><table><thead><tr>' + hd.map(function (x) { return "<th>" + inl(x) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          body.map(function (r) { return "<tr>" + r.map(function (x, j) { return "<td" + (j === 0 && /^\d+$/.test(x) ? ' class="im-n"' : "") + ">" + inl(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; continue; }
      if (/^- /.test(l)) { var li = []; while (i < L.length && /^- /.test(L[i])) li.push("<li>" + inl(L[i++].slice(2)) + "</li>"); h += "<ul>" + li.join("") + "</ul>"; continue; }
      if (l.trim()) h += "<p>" + inl(l) + "</p>";
      i++;
    }
    close();
    return { title: title, lead: lead, body: h };
  }
  function nav(text) {
    var ks = []; text.replace(/^## (\d+)\.\s*(.*)$/gm, function (m, k, t) { ks.push([k, t.replace(/（.*$/, "")]); });
    return '<nav class="im-toc" aria-label="Sections">' + ks.map(function (k) { return '<a href="#s' + k[0] + '"><i>' + k[0] + "</i>" + esc(k[1]) + "</a>"; }).join("") + "</nav>";
  }
  if (!id) { root.innerHTML = '<p>No manual selected. <a href="install-manuals.html">All install manuals<small class="zhs">全部安裝手冊</small> →</a></p>'; return; }
  Promise.all([fetch("data/install-manuals/" + id + ".md", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }),
    fetch("data/install-manuals.json", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return { manuals: [] }; })]).then(function (a) {
    var d = md(a[0]), meta = (a[1].manuals || []).filter(function (x) { return x.id === id; })[0] || {};
    document.title = "AISO — Install Manual · " + (meta.title ? meta.title[0] : id);
    root.innerHTML = '<p class="im-crumb"><a href="install-manuals.html">Install Manuals<small class="zhs">安裝手冊</small></a></p>' +
      "<h1>" + inl(d.title) + "</h1>" + (d.lead.length ? '<div class="im-lead">' + d.lead.map(function (x) { return "<p>" + x + "</p>"; }).join("") + "</div>" : "") +
      (meta.report ? '<p class="im-rep"><a class="im-btn" href="' + meta.report + '">Test results<small class="zhs">實測結果報告</small> →</a></p>' : "") +
      nav(a[0]) + d.body;
  }).catch(function () { root.innerHTML = "<p>Manual not found.<small class=\"zhs\">找不到這份手冊。</small></p>"; });
  root.addEventListener("click", function (e) {
    var b = e.target.closest(".im-copy"); if (!b) return;
    var t = document.getElementById(b.dataset.c).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.classList.add("ok"); setTimeout(function () { b.classList.remove("ok"); }, 1200); }, function () {});
  });
})();
