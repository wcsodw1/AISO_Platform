/* PRO6000 live GPU board (David 2026-12-21 「Aiso平台上面要有及時的測試裝態dashboard」「要看得到GPU使用狀況」「很好呈現清楚目前使用狀況dashboard以及table」).
   Data: data/live-status.json, written every 5 minutes by tools/gpu_live_status.py (read-only SSH). Cards on top, the same data as a table below.
   Public data only: GPU index, use %, memory, state, our test name (aiso_ containers) and progress; other people's services show as "In use by others". */
(function () {
  "use strict";
  var host = document.querySelector("main .v2-hero");
  if (!host) return;
  var ST = {
    test: ["Testing", "測試中", "#f2b441"],
    idle: ["Idle", "閒置", "#7fd39a"],
    ours_busy: ["Ours · in use", "本部門使用中", "#5fd0c4"],
    other: ["In use by others", "其他人使用", "#8f97a8"],
    down: ["Unavailable", "不可用", "#ef8f78"]
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bi(en, zh) { return '<span class="lg-en">' + esc(en) + '</span><small class="zhs" data-lg="1">' + esc(zh) + "</small>"; }
  var css = document.createElement("style");
  css.textContent = ".lg-sec{margin:16px 0 22px;padding:16px 18px;border:1px solid rgba(216,199,121,.4);border-left:4px solid #d8c779}" +
    ".lg-sec h2{margin:0;font-size:22px}.lg-sec h2 .zhs{font-size:18px;margin-left:8px}" +
    ".lg-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;margin-bottom:12px}.lg-upd{font-size:16px;color:#98a0ad}.lg-upd.late{color:#ff6b5a;font-weight:700}" +
    ".lg-sum{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:16px;margin:0 0 12px}.lg-sum i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px}" +
    ".lg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media(max-width:900px){.lg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}" +
    ".lg-c{padding:12px;border:1px solid rgba(255,255,255,.16);border-top:4px solid var(--c);min-width:0;font-size:16px}.lg-c.other{opacity:.72}" +
    ".lg-c header{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap}.lg-c header b{font-size:20px}.lg-c header span{color:var(--c);font-weight:700}" +
    ".lg-m{margin-top:8px}.lg-m p{display:flex;flex-wrap:wrap;gap:0 8px;justify-content:space-between;margin:0;font-size:16px;color:#c9c4b8}.lg-bar{height:8px;background:rgba(255,255,255,.1);margin:3px 0 6px}.lg-bar i{display:block;height:100%;background:var(--c)}" +
    ".lg-t{margin-top:6px;font-size:16px;overflow-wrap:anywhere}.lg-t b{color:#f2b441}.lg-n{margin-top:6px;font-size:16px;color:#98a0ad}" +
    ".lg-tw{overflow-x:auto;margin-top:14px}.lg-tab{width:100%;min-width:620px;border-collapse:collapse}.lg-tab th,.lg-tab td{font-size:16px;padding:8px;border:1px solid rgba(255,255,255,.16);text-align:left;vertical-align:top}" +
    ".lg-dl{margin-top:16px}.lg-dl h3{margin:0 0 8px;font-size:20px;color:#9fd8ff}.lg-dr{border:1px solid rgba(255,255,255,.16);border-left:4px solid var(--c);margin:6px 0;padding:0 10px}" +
    ".lg-dr summary{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr) 4.5em minmax(0,11em);gap:10px;align-items:center;padding:8px 0;cursor:pointer;font-size:16px;list-style:none}.lg-dr summary::-webkit-details-marker{display:none}" +
    ".lg-dr .lg-bar{margin:0}.lg-dr .lg-pc{text-align:right}.lg-dr .lg-ds{color:var(--c);font-weight:700}.lg-dr p{margin:0 0 6px}" +
    "@media(max-width:600px){.lg-dr summary{grid-template-columns:minmax(0,1fr) 4.5em}.lg-dr .lg-bar{grid-column:1/-1;order:3}}" +
    ".lg-tab td:nth-child(-n+4),.lg-tab th:nth-child(-n+4){white-space:nowrap}.lg-tab th{color:#d8c779}.lg-tab td.st{color:var(--c);font-weight:700}.lg-fine{font-size:16px;color:#98a0ad;margin:10px 0 0}";
  document.head.appendChild(css);
  var sec = document.createElement("section");
  sec.className = "lg-sec"; sec.id = "live-gpu";
  host.insertAdjacentElement("afterend", sec);
  function prog(g) {
    var p = g.progress; if (!p) return "";
    if (p.of) return p.seg + "/" + p.of + (p.pct != null ? " · " + p.pct + "%" : "");
    return p.pct === 100 ? "100%" : p.seg;
  }
  function draw(d, sec, nm) {
    nm = nm || ["PRO6000", "PRO6000"];
    var now = new Date(), t = new Date(d.checked_at.replace(" ", "T") + ":00+08:00"), age = Math.round((now - t) / 60000), late = !d.ok || age > (d.stale_min || 15);
    var cnt = {}; d.gpus.forEach(function (g) { cnt[g.state] = (cnt[g.state] || 0) + 1; });
    var h = '<div class="lg-top"><h2>' + bi("Live GPU status · " + nm[0], "即時 GPU 使用狀況・" + nm[1]) + "</h2>" +
      '<span class="lg-upd' + (late ? " late" : "") + '">' + bi("Updated " + d.checked_at.slice(11) + (late ? (d.ok ? " · over " + (d.stale_min || 15) + " min ago" : " · machine not answering") : ""),
        "最後更新 " + d.checked_at.slice(11) + (late ? (d.ok ? "・已超過 " + (d.stale_min || 15) + " 分鐘未更新" : "・機器未回應") : "")) + "</span></div>";
    h += '<p class="lg-sum">' + ["test", "idle", "ours_busy", "other", "down"].filter(function (k) { return cnt[k]; }).map(function (k) {
      return '<span><i style="background:' + ST[k][2] + '"></i>' + bi(ST[k][0] + " " + cnt[k], ST[k][1] + " " + cnt[k]) + "</span>"; }).join("") + "</p>";
    h += '<div class="lg-grid">' + d.gpus.map(function (g) {
      var s = ST[g.state] || ST.down, c = '<article class="lg-c ' + g.state + '" style="--c:' + s[2] + '"><header><b>GPU ' + g.index + "</b><span>" + bi(s[0], s[1]) + "</span></header>";
      if (g.state !== "down") {
        var mp = Math.round(g.mem_gb / g.mem_total_gb * 100);
        c += '<div class="lg-m"><p>' + bi("Use", "使用率") + "<span>" + g.util + ' %</span></p><div class="lg-bar"><i style="width:' + g.util + '%"></i></div>' +
          "<p>" + bi("Memory", "記憶體") + "<span>" + g.mem_gb + " / " + Math.round(g.mem_total_gb) + ' GB</span></p><div class="lg-bar"><i style="width:' + mp + '%"></i></div></div>';
      }
      if (g.state === "test") c += '<div class="lg-t"><b>' + esc(g.test) + "</b> · " + bi("segment " + prog(g), "第 " + prog(g) + " 段") + (g.eta ? " · " + bi("done about " + g.eta, "預計 " + g.eta + " 完成") : "") +
        (g.progress && g.progress.pct != null ? '<div class="lg-bar"><i style="width:' + g.progress.pct + '%"></i></div>' : "") + (g.segment ? '<div class="lg-n">' + esc(g.segment) + "</div>" : "") + "</div>";
      if (g.note) c += '<div class="lg-n">' + bi(g.note[0], g.note[1]) + "</div>";
      return c + "</article>";
    }).join("") + "</div>";
    h += '<div class="lg-tw"><table class="lg-tab"><thead><tr><th>GPU</th><th>' + bi("State", "狀態") + "</th><th>" + bi("Use", "使用率") + "</th><th>" + bi("Memory", "記憶體") + "</th><th>" +
      bi("Test · progress", "測試・進度") + "</th><th>" + bi("Done about", "預計完成") + "</th><th>" + bi("Note", "備註") + "</th></tr></thead><tbody>" +
      d.gpus.map(function (g) {
        var s = ST[g.state] || ST.down, up = g.state !== "down";
        return "<tr><td><b>GPU " + g.index + '</b></td><td class="st" style="--c:' + s[2] + '">' + bi(s[0], s[1]) + "</td><td>" + (up ? g.util + " %" : "—") + "</td><td>" + (up ? g.mem_gb + " / " + Math.round(g.mem_total_gb) + " GB" : "—") +
          "</td><td>" + (g.state === "test" ? esc(g.test) + " · " + bi("segment " + prog(g), "第 " + prog(g) + " 段") : "—") + "</td><td>" + (g.eta || "—") + "</td><td>" + (g.note ? bi(g.note[0], g.note[1]) : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    h += '<p class="lg-fine">' + bi("Checked every 5 minutes from the machine (read-only). Testing = our test containers; progress from the test log, one line per segment.",
      "每 5 分鐘自機器唯讀查詢一次。「測試中」＝本部門測試容器；進度取自測試 log（一行一段）。") + "</p>";
    if (d.downloads && d.downloads.items) h += dlHtml(d.downloads);
    sec.innerHTML = h;
  }
  /* David 12/29「下載狀況也在UI上面分享」: model downloads on PRO6000 #2, one row per model, click a row for file and size */
  var DST = { dl: ["Downloading", "下載中", "#f2b441"], ok: ["Done · sha256 matches", "已完成・sha256 相符", "#7fd39a"], bad: ["sha256 mismatch", "sha256 不符", "#ef8f78"] };
  function dlHtml(x) {
    return '<div class="lg-dl"><h3>' + bi("Model downloads " + x.done + " / " + x.of, "模型下載 " + x.done + "／" + x.of) + (x.updated ? ' <span class="lg-upd">' + bi("file updated " + x.updated, "檔案更新 " + x.updated) + "</span>" : "") + "</h3>" +
      x.items.map(function (it) {
        var s = DST[it.state] || DST.dl, pc = it.pct == null ? 0 : it.pct;
        return '<details class="lg-dr" style="--c:' + s[2] + '"><summary><b>' + esc(it.model) + '</b><span class="lg-bar"><i style="width:' + pc + '%"></i></span><span class="lg-pc">' + pc + ' %</span><span class="lg-ds">' + bi(s[0], s[1]) + "</span></summary>" +
          '<p class="lg-n">' + esc(it.file) + " · " + it.gb + " / " + it.total_gb + " GB" + (it.state === "dl" && it.mbs ? " · " + it.mbs + " MB/s" : "") + "</p>" +
          '<p class="lg-n">' + (it.state === "ok" ? bi("Same file as on PRO6000 (sha256 identical).", "檔案和 PRO6000 上的是同一份（sha256 相同）。") : it.state === "bad" ? bi("sha256 differs from PRO6000; to be downloaded again.", "sha256 與 PRO6000 不同，需重新下載。") : bi("sha256 is checked against PRO6000 when the download finishes.", "下載完成後與 PRO6000 比對 sha256。")) + "</p></details>";
      }).join("") + "</div>";
  }
  /* extra machines (PRO6000-HPE-2, later PRO6000-HPE-1 ...): listed in data/live-machines.json, one section each */
  var extra = {}, after = sec;
  function loadExtra() {
    fetch("data/live-machines.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (L) {
      L.machines.forEach(function (m) {
        var s2 = extra[m.slug];
        if (!s2) { s2 = extra[m.slug] = document.createElement("section"); s2.className = "lg-sec"; s2.id = "live-gpu-" + m.slug; after.insertAdjacentElement("afterend", s2); after = s2; }
        fetch("data/live-status-" + m.slug + ".json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) { draw(d, s2, [m.label, m.label]); }).catch(function () { s2.innerHTML = "<h2>" + bi("Live GPU status · " + m.label, "即時 GPU 使用狀況・" + m.label) + '</h2><p class="lg-upd late">' + bi("Status file not available", "狀態檔讀取失敗") + "</p>"; });
      });
    }).catch(function () {});
  }
  function load() {
    loadExtra();
    fetch("data/live-status.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { draw(d, sec); }).catch(function () {
      sec.innerHTML = "<h2>" + bi("Live GPU status · PRO6000", "即時 GPU 使用狀況・PRO6000") + '</h2><p class="lg-upd late">' + bi("Status file not available", "狀態檔讀取失敗") + "</p>";
    });
  }
  load();
  setInterval(load, 60000);
})();
