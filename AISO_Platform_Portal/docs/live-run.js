/* Benchmark hub, top of Benchmarking (David 2026-12-29: simpler layout; two stacked boxes, realtime input above and realtime output below;
   earlier tests grouped by name, details only on click; every test, Research included, shown the same way).
   1. Running now: one status line, then the input box (prompt sent) and the output box (answer).
   2. History: name -> stages -> requests -> input / output.
   Any test appears here when it publishes data/live-run/progress.json and data/live-run/<stage>/requests.jsonl
   (locally the unpublished _internal-muse-out/ copy is read first). Output is the finished request replayed at its measured tok/s. */
(function () {
  var panel = document.getElementById("tabBenchmarking");
  if (!panel) return;
  var B = "data/live-run/", LB = B;
  var get = function (u) { return fetch(u + (u.indexOf("?") < 0 ? "?" : "&") + "nc=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r : null; }, function () { return null; }); };
  var json = function (u) { return get(u).then(function (r) { return r ? r.json().catch(function () { return null; }) : null; }); };
  var text = function (u) { return get(u).then(function (r) { return r ? r.text() : ""; }); };
  var rowsOf = function (t) { return t.split("\n").filter(Boolean).map(function (l) { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var SW = !!document.querySelector('script[src*="lang-switch"]');   /* no language switch on the page -> one language (Chinese), not both side by side */
  var bi = function (en, zh) { return SW ? '<span class="lg-en">' + en + '</span><small class="zhs">' + zh + "</small>" : zh; };
  var num = function (n) { return n == null || n === "" ? "" : Number(n).toLocaleString("en-US"); };

  var css = document.createElement("style");
  css.textContent = [
    ".bh-live,.bh-hist{margin:0 0 28px;scroll-margin-top:130px}",
    ".bh-live h2,.bh-hist h2{font-size:24px;margin:0 0 10px;color:#e8d98a}",
    ".bh-st{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:10px 14px;border:1px solid rgba(232,217,138,.3);border-radius:8px;font-size:16px;margin:0 0 10px}",
    ".bh-st .dot{width:10px;height:10px;border-radius:50%;background:#8a8a8a;flex:none}.bh-st.run .dot{background:#6fdc9a;box-shadow:0 0 8px #6fdc9a}",
    ".bh-st b{color:#f3ead8}.bh-st span{color:#c9bfa9}.bh-st .bar{flex:1 1 140px;height:8px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden}.bh-st .bar i{display:block;height:100%;background:#6fdc9a}",
    ".bh-io{border:1px solid rgba(138,180,255,.4);border-radius:8px;margin:0 0 10px;background:rgba(255,255,255,.02)}",
    ".bh-io.out{border-color:rgba(111,220,154,.45)}",
    ".bh-io header{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.08);font-size:16px}",
    ".bh-io header b{font-size:18px;color:#8ab4ff}.bh-io.out header b{color:#6fdc9a}.bh-io header span{color:#c9bfa9}",
    ".bh-io pre{margin:0;padding:10px 14px;height:220px;overflow:auto;white-space:pre-wrap;word-break:break-word;font:16px/1.6 ui-monospace,Menlo,'PingFang TC',monospace;color:#efe6d6}",
    ".bh-io .cur{display:inline-block;width:8px;height:1em;background:#6fdc9a;vertical-align:text-bottom;animation:bhBl 1s steps(2) infinite}@keyframes bhBl{50%{opacity:0}}",
    ".bh-fine{font-size:16px;color:#c9bfa9;margin:4px 0 10px}",
    ".bh-hist details{border:1px solid rgba(232,217,138,.25);border-radius:8px;margin:0 0 8px;padding:0 12px}",
    ".bh-hist details details{border-color:rgba(255,255,255,.12)}",
    ".bh-hist summary{cursor:pointer;padding:10px 0;font-size:16px}",
    ".bh-hist summary b{font-size:18px;color:#f3ead8;margin-right:10px}.bh-hist summary span{color:#c9bfa9;margin-right:12px;white-space:nowrap}",
    ".bh-hist .wrap{overflow-x:auto}.bh-hist table{width:100%;border-collapse:collapse;font-size:16px;margin:0 0 10px}",
    ".bh-hist th,.bh-hist td{border-bottom:1px solid rgba(255,255,255,.08);padding:6px 8px;text-align:left;white-space:nowrap}",
    ".bh-hist tbody tr{cursor:pointer}.bh-hist tbody tr:hover{background:rgba(138,180,255,.08)}.bh-hist tr.on{background:rgba(232,217,138,.14)}",
    ".bh-hist .more{margin:0 0 10px;font-size:16px;background:none;border:1px solid #e8d98a;color:#e8d98a;border-radius:6px;padding:4px 12px;cursor:pointer}",
    ".bh-hist a{color:#8ab4ff}"
  ].join("");
  document.head.appendChild(css);

  var live = document.createElement("section"); live.id = "bhLive"; live.className = "bh-live";
  var hist = document.createElement("section"); hist.id = "bhHist"; hist.className = "bh-hist";
  panel.insertBefore(hist, panel.firstChild); panel.insertBefore(live, hist);

  var NAMES = {};
  var nameOf = function (stage) { return NAMES[stage] || [stage, stage]; };
  var ageMin = function (t) { var d = t ? new Date(String(t).replace(" ", "T")) : null; return d && !isNaN(d) ? (Date.now() - d.getTime()) / 60000 : Infinity; };
  var promptOf = function (q) { return q ? json(LB + "tokens/" + q + ".json").then(function (p) { return p || (LB !== B ? json(B + "tokens/" + q + ".json") : null); }) : Promise.resolve(null); };

  /* two stacked boxes: input above, output below; output typed at the measured tok/s */
  var timers = {};
  function io(r, p, replay) {
    var inp = p && p.text ? p.text : (r.first_line || r.prompt || "");
    var out = r.output || r.output_text || "", think = !out && r.reasoning;
    var h1 = "<header><b>" + bi("Input", "輸入") + "</b><span>" + esc(r.qid || r.prompt_id || "") + "</span>" + (r.ctx ? "<span>" + esc(r.ctx) + "</span>" : "") +
      (r.in_tokens ? "<span>" + num(r.in_tokens) + " tokens</span>" : "") + (p && p.doc ? "<span>" + esc(p.doc) + "</span>" : "") + (r.np ? "<span>NP " + esc(r.np) + "</span>" : "") + "</header>";
    var h2 = "<header><b>" + bi("Output", "輸出") + "</b>" + (think ? "<span>" + bi("thinking (answer not started)", "思考中（尚未寫答案）") + "</span>" : "") +
      (r.ttft_s != null ? "<span>" + bi("first token " + r.ttft_s + " s", "首字 " + r.ttft_s + " 秒") + "</span>" : "") +
      (r.tok_s ? "<span>" + r.tok_s + " tok/s</span>" : "") + (r.out_tokens ? "<span>" + num(r.out_tokens) + " tokens</span>" : "") + "</header>";
    return { html: '<div class="bh-io in">' + h1 + "<pre>" + esc(inp || "—") + '</pre></div><div class="bh-io out">' + h2 + '<pre class="bh-out"></pre></div>' +
      (replay ? '<p class="bh-fine">' + bi("Output: the latest finished request, replayed at its measured speed.", "輸出：最新完成的一筆請求，依實測速度重播。") + "</p>" : ""),
      text: out || r.reasoning || "", rate: r.tok_s || 20 };
  }
  function play(box, o, id) {
    var pre = box.querySelector(".bh-out"); if (!pre) return;
    clearInterval(timers[id]);
    if (!o.text) { pre.textContent = "—"; return; }
    var i = 0, step = Math.max(1, Math.round(o.rate * 1.6 / 10));   /* about 1.6 characters per token, 10 ticks a second */
    timers[id] = setInterval(function () {
      i = Math.min(o.text.length, i + step);
      pre.innerHTML = esc(o.text.slice(0, i)) + (i < o.text.length ? '<span class="cur"></span>' : "");
      pre.scrollTop = pre.scrollHeight;
      if (i >= o.text.length) clearInterval(timers[id]);
    }, 100);
  }

  /* 1. Running now */
  var lastKey = "";
  function drawLive() {
    Promise.all([json(LB + "progress.json"), json(LB + "progress_gpu7.json")]).then(function (ps) {
      ps = ps.filter(Boolean).sort(function (a, b) { return ageMin(a.time) - ageMin(b.time); });
      var p = ps[0], H2 = "<h2>" + bi("Running now", "目前測試") + "</h2>";
      if (!p) { live.innerHTML = H2 + '<div class="bh-st"><span class="dot"></span>' + bi("No test data yet.", "尚無測試資料。") + "</div>"; return; }
      var running = !/done|finish|idle|stop/i.test(p.state || "") && ageMin(p.time) < 20, nm = nameOf(p.stage);
      var st = '<div class="bh-st' + (running ? " run" : "") + '"><span class="dot"></span>' +
        (running ? "<b>" + bi("Running", "測試中") + "</b><span>" + bi(esc(nm[0]), esc(nm[1])) + "</span><span>GPU " + esc(p.gpu) + "</span>" +
          (p.of ? '<span class="bar"><i style="width:' + Math.min(100, 100 * (p.step || 0) / p.of) + '%"></i></span><span>' + esc(p.step) + " / " + esc(p.of) + "</span>" : "") +
          "<span>" + bi("updated ", "更新 ") + esc(String(p.time).slice(11, 16)) + "</span>"
          : "<b>" + bi("No test running", "目前沒有測試在跑") + "</b><span>" + bi("Last: " + esc(nm[0]) + ", finished " + esc(p.time), "上一次：" + esc(nm[1]) + "，" + esc(p.time) + " 完成") + "</span>") + "</div>";
      return text(LB + p.stage + "/requests.jsonl").then(function (t) {
        var rows = rowsOf(t), r = rows[rows.length - 1], key = p.stage + (r ? (r.qid || "") + r.time : "");
        if (key === lastKey && live.querySelector(".bh-st")) { live.querySelector(".bh-st").outerHTML = st; return; }
        lastKey = key;
        if (!r) { live.innerHTML = H2 + st + '<p class="bh-fine">' + bi("Warming up: the first request has not finished yet.", "暖機中：第一筆請求還沒完成。") + "</p>"; return; }
        return promptOf(r.qid || r.prompt_id).then(function (pr) { var o = io(r, pr, true); live.innerHTML = H2 + st + o.html; play(live, o, "live"); });
      });
    });
  }

  /* 2. History: name -> stages -> requests -> input / output */
  function stageHtml(s) {
    return '<details class="bh-stg" data-stage="' + esc(s.id) + '"><summary><b>' + bi(esc(s.name[0]), esc(s.name[1])) + "</b><span>" + esc(s.date) + "</span><span>" +
      bi(s.n + " requests", s.n + " 筆") + "</span><span>NP " + (s.np || []).join(" / ") + "</span><span>" + (s.ctx || []).join(" / ") + "</span></summary>" +
      '<p class="bh-fine">' + bi("Modes: " + (s.modes || []).map(function (m) { return m[0]; }).join(", "), "模式：" + (s.modes || []).map(function (m) { return m[1]; }).join("、")) +
      (s.tok_s ? "<br>" + bi("Per-user tok/s: slowest " + s.tok_s[0] + ", median " + s.tok_s[1], "每人 tok/s：最慢 " + s.tok_s[0] + "，中位數 " + s.tok_s[1]) : "") +
      (s.ttft_s ? "<br>" + bi("First token: median " + s.ttft_s[0] + " s, slowest " + s.ttft_s[1] + " s", "首字：中位數 " + s.ttft_s[0] + " 秒，最慢 " + s.ttft_s[1] + " 秒") : "") +
      '</p><div class="bh-req"></div></details>';
  }
  function drawHist(h) {
    var gs = (h && h.groups) || [];
    if (!gs.length) { hist.innerHTML = ""; return; }
    hist.innerHTML = "<h2>" + bi("History", "歷史測試") + "</h2>" + gs.map(function (g) {
      return '<details class="bh-hg"><summary><b>' + bi(esc(g.name[0]), esc(g.name[1])) + "</b><span>" + esc(g.machine || "") + "</span><span>" + esc(g.dates || "") + "</span>" +
        (g.stages ? "<span>" + bi(g.stages.length + " stages", g.stages.length + " 個階段") + "</span>" : "") + "</summary>" +
        (g.note ? '<p class="bh-fine">' + bi(esc(g.note[0]), esc(g.note[1])) + "</p>" : "") +
        (g.link ? '<p class="bh-fine"><a href="' + esc(g.link) + '">' + bi("Results →", "結果 →") + "</a></p>" : "") +
        (g.stages || []).map(stageHtml).join("") + "</details>";
    }).join("");
  }
  hist.addEventListener("toggle", function (e) {
    var d = e.target; if (!d.classList || !d.classList.contains("bh-stg") || !d.open || d.dataset.done) return;
    d.dataset.done = "1";
    var box = d.querySelector(".bh-req"), id = d.dataset.stage;
    box.innerHTML = '<p class="bh-fine">' + bi("Loading…", "載入中…") + "</p>";
    text(B + id + "/requests.jsonl").then(function (t) {
      var rows = rowsOf(t), shown = 20;
      var draw = function () {
        box.innerHTML = '<p class="bh-fine">' + bi("Click a request to see its input and output.", "點一筆請求看輸入與輸出。") + '</p><div class="wrap"><table><thead><tr><th>' + bi("Question", "題號") + "</th><th>" + bi("Input", "輸入") +
          "</th><th>NP</th><th>" + bi("Mode", "模式") + "</th><th>" + bi("First token", "首字") + "</th><th>tok/s</th></tr></thead><tbody>" +
          rows.slice(0, shown).map(function (r, i) { return '<tr data-i="' + i + '"><td>' + esc(r.qid || r.prompt_id) + "</td><td>" + esc(r.ctx) + "</td><td>" + esc(r.np) + "</td><td>" + esc(r.mode) + "</td><td>" + (r.ttft_s != null ? r.ttft_s + " s" : "—") + "</td><td>" + (r.tok_s || "—") + "</td></tr>"; }).join("") +
          "</tbody></table></div>" + (shown < rows.length ? '<button type="button" class="more">' + bi("Show 20 more (" + (rows.length - shown) + " left)", "再顯示 20 筆（剩 " + (rows.length - shown) + " 筆）") + "</button>" : "") + '<div class="bh-one"></div>';
      };
      draw();
      box.addEventListener("click", function (ev) {
        if (ev.target.closest(".more")) { shown += 20; draw(); return; }
        var tr = ev.target.closest("tr[data-i]"); if (!tr) return;
        box.querySelectorAll("tr.on").forEach(function (x) { x.classList.remove("on"); }); tr.classList.add("on");
        var r = rows[+tr.dataset.i], one = box.querySelector(".bh-one");
        promptOf(r.qid || r.prompt_id).then(function (pr) { var o = io(r, pr, false); one.innerHTML = o.html; play(one, o, id); one.scrollIntoView({ block: "nearest" }); });
      });
    });
  }, true);

  Promise.all([json(B + "history.json"), get("_internal-muse-out/progress.json")]).then(function (a) {
    var h = a[0];
    if (a[1]) LB = "_internal-muse-out/";
    if (h && h.groups) h.groups.forEach(function (g) { (g.stages || []).forEach(function (s) { NAMES[s.id] = [g.name[0] + " · " + s.name[0], g.name[1] + "・" + s.name[1]]; }); });
    drawHist(h); drawLive(); setInterval(drawLive, 15000);
    if (!location.hash || location.hash === "#benchmarking" || location.hash === "#live") setTimeout(function () { live.scrollIntoView({ block: "start" }); }, 300);
  });
})();
