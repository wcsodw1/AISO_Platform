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
    ".bh-hist a{color:#8ab4ff}.bh-hist summary .dt{color:#e8d98a;margin-right:12px;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".bh-top{display:grid;grid-template-columns:minmax(260px,1fr) 2.2fr;gap:16px;align-items:start;margin:0 0 28px}.bh-top .bh-live{margin:0;min-width:0}",
    "@media(max-width:900px){.bh-top{grid-template-columns:1fr}}",
    ".bh-next{border:1px solid rgba(232,217,138,.3);border-radius:8px;padding:12px 14px;font-size:16px}.bh-next h2{font-size:24px;margin:0 0 10px;color:#e8d98a}",
    ".bh-next label{display:block;margin:0 0 4px;color:#c9bfa9}.bh-next .f{margin:0 0 12px}.bh-next select{font-size:16px;padding:4px 8px;background:#14161c;color:#f3ead8;border:1px solid rgba(255,255,255,.2);border-radius:6px;max-width:100%}",
    ".bh-next .ck{display:flex;flex-wrap:wrap;gap:6px}.bh-next .ck label{display:inline-flex;gap:4px;align-items:center;margin:0;padding:3px 8px;border:1px solid rgba(255,255,255,.18);border-radius:6px;color:#f3ead8;cursor:pointer}",
    ".bh-next .sum{padding:8px 10px;background:rgba(111,220,154,.08);border-radius:6px;margin:0 0 10px}.bh-next .sum b{color:#6fdc9a;font-size:20px}",
    ".bh-next button{font-size:16px;background:#e8d98a;color:#14161c;border:0;border-radius:6px;padding:6px 14px;cursor:pointer}.bh-next pre{white-space:pre-wrap;font-size:16px;background:rgba(255,255,255,.04);padding:8px;border-radius:6px;margin:8px 0 0}",
    ".bh-next ul{margin:0 0 10px;padding-left:20px}.bh-next li{margin:0 0 4px}",
    ".bh-plan{list-style:none;margin:0 0 10px;padding:0}.bh-plan li{position:relative;display:grid;grid-template-columns:30px 1fr;gap:2px 8px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,.08);cursor:help;outline:none}",
    ".bh-plan li:hover,.bh-plan li:focus{background:rgba(159,216,255,.08)}.bh-plan .n{grid-row:span 2;width:26px;height:26px;border-radius:50%;background:#e8d98a;color:#14161c;font-weight:700;display:flex;align-items:center;justify-content:center}",
    ".bh-plan .t{color:#f3ead8}.bh-plan .w,.bh-plan .s,.bh-plan .d{grid-column:2;color:#c9bfa9}.bh-plan .s{color:#e8c46a}.bh-plan .d{color:#ef8f78}.bh-plan .w,.bh-plan .s{display:inline}",
    ".bh-plan .bh-pp,.bh-rule .bh-pp{float:none;width:auto;display:none;grid-column:1/-1;margin-top:4px;padding:6px 8px;border-left:3px solid #9fd8ff;background:rgba(159,216,255,.1);color:#9fd8ff}",
    ".bh-plan li:hover .bh-pp,.bh-plan li:focus .bh-pp{display:block}.bh-rule{margin:0 0 12px;color:#9fd8ff;cursor:help;text-decoration:underline dotted;outline:none}.bh-rule:hover .bh-pp,.bh-rule:focus .bh-pp{display:block;text-decoration:none}",
    ".bh-m{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0 0 10px}",
    ".bh-m div{border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:8px 10px}.bh-m small{display:block;font-size:16px;color:#c9bfa9}.bh-m b{font-size:22px;color:#f3ead8}",
    ".bh-m .g b{color:#6fdc9a}.bh-m .o b{color:#e8c46a}.bh-m .r b{color:#ef8f78}.bh-m .wide{grid-column:1/-1}.bh-m .wide b{font-size:18px}"
  ].join("");
  document.head.appendChild(css);

  var live = document.createElement("section"); live.id = "bhLive"; live.className = "bh-live";
  var hist = document.createElement("section"); hist.id = "bhHist"; hist.className = "bh-hist";
  var top = document.createElement("div"); top.className = "bh-top";
  var next = document.createElement("section"); next.id = "bhNext"; next.className = "bh-next";
  top.appendChild(next); top.appendChild(live);
  panel.insertBefore(hist, panel.firstChild); panel.insertBefore(top, hist);

  var NAMES = {}, MODEL = {};
  var med = function (a) { a = a.filter(function (v) { return v != null && !isNaN(v); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
  /* speed grades: tok/s per user >=20 good, 10-20 acceptable, <10 poor; first token <=15 s good, 15-30, >30 */
  var gS = function (v) { return v >= 20 ? "g" : v >= 10 ? "o" : "r"; }, gT = function (v) { return v <= 15 ? "g" : v <= 30 ? "o" : "r"; };
  function metrics(r, rows, stage) {
    var card = function (k, en, zh, v) { return '<div class="' + k + '"><small>' + bi(en, zh) + "</small><b>" + v + "</b></div>"; };
    var tps = r.tok_s, tpot = tps ? (1000 / tps).toFixed(1) : null;
    var all = rows || [], mt = med(all.map(function (x) { return x.tok_s; })), mf = med(all.map(function (x) { return x.ttft_s; }));
    var mx = all.reduce(function (m, x) { return x.ttft_s != null && x.ttft_s > m ? x.ttft_s : m; }, 0);
    return '<div class="bh-m">' + card("wide", "Model", "模型", esc(r.model || MODEL[stage] || "—")) +
      card("", "Users at once (NP)", "同時人數（NP）", esc(r.np || "—")) +
      card("", "Input tokens", "輸入 tokens", num(r.in_tokens) || "—") + card("", "Output tokens", "輸出 tokens", num(r.out_tokens) || "—") +
      (r.ttft_s != null ? card(gT(r.ttft_s), "TTFT (first token)", "TTFT（首字）", r.ttft_s + " s") : "") +
      (tpot ? card(gS(tps), "TPOT (per token)", "TPOT（每 token）", tpot + " ms") : "") +
      (tps ? card(gS(tps), "tok/s per user", "每人 tok/s", tps) : "") +
      (r.total_s != null ? card("", "Total time", "總時間", r.total_s + " s") : "") +
      (all.length ? card("wide", "This stage so far", "本階段累計", bi(all.length + " done · median " + (mt == null ? "—" : mt) + " tok/s · TTFT median " + (mf == null ? "—" : mf) + " s, slowest " + mx + " s",
        "已完成 " + all.length + " 筆・每人 tok/s 中位數 " + (mt == null ? "—" : mt) + "・TTFT 中位數 " + (mf == null ? "—" : mf) + " 秒、最慢 " + mx + " 秒")) : "") + "</div>";
  }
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
        (running ? "<b>" + bi("Running", "測試中") + "</b><span>" + bi(esc(nm[0]), esc(nm[1])) + "</span>" + (MODEL[p.stage] ? "<span>" + esc(MODEL[p.stage]) + "</span>" : "") + "<span>GPU " + esc(p.gpu) + "</span>" +
          (p.of ? '<span class="bar"><i style="width:' + Math.min(100, 100 * (p.step || 0) / p.of) + '%"></i></span><span>' + esc(p.step) + " / " + esc(p.of) + "</span>" : "") +
          "<span>" + bi("updated ", "更新 ") + esc(String(p.time).slice(11, 16)) + "</span>"
          : "<b>" + bi("No test running", "目前沒有測試在跑") + "</b><span>" + bi("Last: " + esc(nm[0]) + ", finished " + esc(p.time), "上一次：" + esc(nm[1]) + "，" + esc(p.time) + " 完成") + "</span>") + "</div>";
      return text(LB + p.stage + "/requests.jsonl").then(function (t) {
        var rows = rowsOf(t), r = rows[rows.length - 1], key = p.stage + (r ? (r.qid || "") + r.time : "");
        if (key === lastKey && live.querySelector(".bh-st")) { live.querySelector(".bh-st").outerHTML = st; return; }
        lastKey = key;
        if (!r) { live.innerHTML = H2 + st + '<p class="bh-fine">' + bi("Warming up: the first request has not finished yet.", "暖機中：第一筆請求還沒完成。") + "</p>"; return; }
        return promptOf(r.qid || r.prompt_id).then(function (pr) { var o = io(r, pr, true); live.innerHTML = H2 + st + metrics(r, rows, p.stage) + o.html; play(live, o, "live"); });
      });
    });
  }

  /* 0. Next test (left): queued items from Live Tests, then a small designer that writes the request for 測試部 */
  var OPT = { model: ["Gemma 4 26B + Qwen3.6 35B + Qwen3.8 27B (one GPU)", "Gemma 4 26B", "Qwen3.6 35B", "Qwen3.8 27B", "Muse Glimmer 1.5 30B"],
    engine: ["llama.cpp b12887", "vLLM"], inp: ["4K", "8K", "16K", "32K", "64K"], np: [1, 3, 5, 10, 15], out: [256, 1024], rounds: [1, 3] };
  function drawNext() {
    var sel = function (k, v) { return '<select data-k="' + k + '">' + OPT[k].map(function (o) { return "<option" + (String(o) === String(v) ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>"; };
    var ck = function (k, on) { return '<div class="ck">' + OPT[k].map(function (o) { return '<label><input type="checkbox" data-k="' + k + '" value="' + esc(o) + '"' + (on.indexOf(o) >= 0 ? " checked" : "") + ">" + esc(o) + "</label>"; }).join("") + "</div>"; };
    next.innerHTML = "<h2>" + bi("Next test", "下一項測試") + '</h2><div class="bh-q"></div>' +
      '<div class="f"><label>' + bi("Model", "模型") + "</label>" + sel("model", OPT.model[0]) + "</div>" +
      '<div class="f"><label>' + bi("Engine", "引擎") + "</label>" + sel("engine", OPT.engine[0]) + "</div>" +
      '<div class="f"><label>' + bi("Input length", "輸入長度") + "</label>" + ck("inp", ["4K", "8K", "16K"]) + "</div>" +
      '<div class="f"><label>' + bi("Users per model (NP)", "每模型同時人數（NP）") + "</label>" + ck("np", [1, 3, 5]) + "</div>" +
      '<div class="f"><label>' + bi("Output tokens", "輸出 tokens") + "</label>" + sel("out", 1024) + "</div>" +
      '<div class="f"><label>' + bi("Rounds per cell", "每格輪數") + "</label>" + sel("rounds", 3) + "</div>" +
      '<div class="f ck"><label><input type="checkbox" data-k="uniq" checked>' + bi("Every input different (no KV reuse)", "每筆輸入都不同（防 KV 重用）") + "</label></div>" +
      '<div class="sum"></div><button type="button" class="cp">' + bi("Copy request for the test team", "複製給測試部") + '</button><pre class="spec" hidden></pre>';
    var upd = function () {
      var v = function (k) { var e = next.querySelector('select[data-k="' + k + '"]'); return e ? e.value : ""; };
      var on = function (k) { return [].map.call(next.querySelectorAll('input[data-k="' + k + '"]:checked'), function (e) { return e.value; }); };
      var m = v("model"), three = /one GPU/.test(m), ins = on("inp"), nps = on("np"), rd = +v("rounds"), uq = next.querySelector('input[data-k="uniq"]').checked;
      var cells = ins.length * nps.length, reqs = nps.reduce(function (a, n) { return a + (+n); }, 0) * ins.length * rd * (three ? 3 : 1);
      next.querySelector(".sum").innerHTML = bi("Cells ", "格數 ") + "<b>" + cells + "</b>" + bi(" · requests ", "・請求 ") + "<b>" + reqs + "</b>";
      next.querySelector(".spec").textContent = "請測試部排測：" + m + "，" + v("engine") + "；輸入 " + (ins.join("／") || "—") + " × 每模型 NP " + (nps.join("／") || "—") +
        "，輸出 " + v("out") + "，每格 " + rd + " 輪，共 " + cells + " 格、" + reqs + " 筆請求。" + (uq ? "每筆輸入都不同（第一行唯一題號＋隨機碼、cache_prompt false、不開 --cache-reuse、記錄 sha256 與 cache_n）。" : "") +
        "照 Benchmark Hub 格式發佈 progress.json 與 requests.jsonl（欄位含 model、ttft_s、tok_s、total_s）。";
    };
    next.addEventListener("change", upd); upd();
    next.querySelector(".cp").addEventListener("click", function () {
      var pre = next.querySelector(".spec"); pre.hidden = false;
      if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(function () { next.querySelector(".cp").innerHTML = bi("Copied", "已複製"); }, function () {});
    });
    /* David 12/29「測試的排列可以清楚些嗎 1-N 跟滑動過去可以看到目的」: R&D plan for PRO6000-HPE2, numbered 1-N, purpose on hover / tap */
    var PLAN = [
      ["New driver check (4K)", "新驅動比對（4K）", "GPU 1", "GPU 1", "After the new driver and CUDA, speed and answers must match the old ones, so later numbers can be trusted.", "換成新驅動和新 CUDA 後，速度和回答要跟換之前一樣，後面的數字才能信。"],
      ["① Long documents · single 4K, ④ General chat · single 4K (1→5 users per model)", "① 長文本・單次 4K、④ 一般對話・單次 4K（每模型 1→5 人）", "One GPU", "單卡", "Three models on one GPU: how many users per model still keep ≥20 tok/s.", "看一張卡、三個模型同時放，每模型最多幾個人還維持 ≥20 tok/s。"],
      ["② Long documents · follow-ups, ⑤ General chat · full task (cache on and all off)", "② 長文本・連續追問、⑤ 一般對話・完整任務（cache 開＋全關各一組）", "One GPU", "單卡", "Real continuous use: when the same user asks again, using only their own cache, how much faster it gets.", "真實的連續使用：同一個人接著問時，只用自己的 cache，看能快多少。"],
      ["③ Long documents 16K, ⑥ General chat 32K / 64K (stress)", "③ 長文本 16K、⑥ 一般對話 32K／64K（壓力）", "One GPU", "單卡", "With long inputs, whether one GPU's memory and speed hold up.", "長輸入時，一張卡的記憶體和速度撐不撐得住。"],
      ["Cut-in test: 14 users busy, one 64K / 32K request joins", "插隊實驗：14 人在用，插進 1 個 64K／32K", "One GPU", "單卡", "Whether a long request drags the whole GPU down or only slows it briefly.", "長請求會不會拖垮整張卡，還是只是短暫變慢。"],
      ["⑦ Peak 100 users: 8→16→24→48→72→100 (direct)", "⑦ 巔峰 100 人：8→16→24→48→72→100（直連）", "8 GPUs", "8 卡", "Answers whether one machine handles 100 requests at once.", "回答「一台夠不夠 100 個同時請求」。"],
      ["⑨ Worst case: everyone at the longest last round at once", "⑨ 最壞情況：所有人同時在最長的最後一輪", "8 GPUs", "8 卡", "How slow it gets at the worst moment.", "最壞的時候會慢到多少。"],
      ["⑦ Peak 100 users (through LiteLLM)", "⑦ 巔峰 100 人（經過 LiteLLM 分流）", "8 GPUs", "8 卡", "The real production setup: how much LiteLLM delays the first token and how evenly it spreads load.", "實際上線的架構：看 LiteLLM 讓第一個字慢多少、分流平不平均。", ["2 things awaiting David", "待 David 決定 2 件事"]],
      ["⑧ Everyday use (staggered starts, pauses)", "⑧ 日常使用（錯開開始、有停頓）", "One or 8 GPUs", "單卡或 8 卡", "What normal use feels like; not used to count machines.", "平常使用的體驗，不用來算台數。"]
    ];
    next.querySelector(".bh-q").innerHTML = '<p class="bh-fine">' + bi("Machine: PRO6000-HPE2 (8 GPUs) · run by the test team · hover or tap a test to see its purpose", "機器：PRO6000-HPE2（8 張卡）・執行：測試部・滑過或點一下看目的") + "</p>" +
      '<ol class="bh-plan">' + PLAN.map(function (r, k) {
        return '<li tabindex="0"><span class="n">' + (k + 1) + '</span><span class="t">' + bi(r[0], r[1]) + '</span><span class="w">' + bi(r[2], r[3]) + ' · <span class="s">' + bi("To be tested", "待測") + "</span></span>" +
          (r[6] ? '<span class="d">' + bi(r[6][0], r[6][1]) + "</span>" : "") + '<span class="bh-pp">' + bi("Purpose: " + r[4], "目的：" + r[5]) + "</span></li>"; }).join("") + "</ol>" +
      '<p class="bh-rule" tabindex="0">' + bi("Pass criteria and rules", "合格標準與規則") + '<span class="bh-pp">' +
      bi("Pass: first token p95 ≤ 5 s, every request ≥ 20 tok/s, 0 failures; results are listed as measured (David has not decided whether to relax this). Rules: each document is used once; a request may only reuse the KV cache of its own conversation.",
         "合格：首字 p95 ≤ 5 秒、每請求 ≥ 20 tok/s、0 失敗；結果照實列（David 還沒決定要不要放寬）。規則：文件每份只用一次；KV cache 只能用自己這段對話的。") + "</span></p>";
  }

  /* 2. History: name -> stages -> requests -> input / output */
  function stageHtml(s) {
    return '<details class="bh-stg" data-stage="' + esc(s.id) + '"><summary><span class="dt">' + esc(s.date) + (s.time && s.time[0] ? " " + esc(String(s.time[0]).slice(0, 5)) : "") + "</span><b>" + bi(esc(s.name[0]), esc(s.name[1])) + "</b><span>" +
      bi(s.n + " requests", s.n + " 筆") + "</span><span>NP " + (s.np || []).join(" / ") + "</span><span>" + (s.ctx || []).join(" / ") + "</span></summary>" +
      '<p class="bh-fine">' + bi("Modes: " + (s.modes || []).map(function (m) { return m[0]; }).join(", "), "模式：" + (s.modes || []).map(function (m) { return m[1]; }).join("、")) +
      (s.tok_s ? "<br>" + bi("Per-user tok/s: slowest " + s.tok_s[0] + ", median " + s.tok_s[1], "每人 tok/s：最慢 " + s.tok_s[0] + "，中位數 " + s.tok_s[1]) : "") +
      (s.ttft_s ? "<br>" + bi("First token: median " + s.ttft_s[0] + " s, slowest " + s.ttft_s[1] + " s", "首字：中位數 " + s.ttft_s[0] + " 秒，最慢 " + s.ttft_s[1] + " 秒") : "") +
      '</p><div class="bh-req"></div></details>';
  }
  function drawHist(h) {
    /* newest first, time first (David 2026-12-29) */
    var key = function (x) { return String(x.date || x.dates || "").slice(0, 10) + " " + (x.time && x.time[0] ? x.time[0] : ""); };
    var gs = ((h && h.groups) || []).slice().sort(function (a, b) { return String(b.dates || "").slice(0, 10) < String(a.dates || "").slice(0, 10) ? -1 : 1; });
    gs.forEach(function (g) { if (g.stages) g.stages = g.stages.slice().sort(function (a, b) { return key(b) < key(a) ? -1 : key(b) > key(a) ? 1 : 0; }); });
    if (!gs.length) { hist.innerHTML = ""; return; }
    hist.innerHTML = "<h2>" + bi("History", "歷史測試") + "</h2>" + gs.map(function (g) {
      return '<details class="bh-hg"><summary><span class="dt">' + esc(g.dates || "") + "</span><b>" + bi(esc(g.name[0]), esc(g.name[1])) + "</b><span>" + esc(g.machine || "") + "</span>" +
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
        promptOf(r.qid || r.prompt_id).then(function (pr) { var o = io(r, pr, false); one.innerHTML = metrics(r, null, id) + o.html; play(one, o, id); one.scrollIntoView({ block: "nearest" }); });
      });
    });
  }, true);

  Promise.all([json(B + "history.json"), get("_internal-muse-out/progress.json")]).then(function (a) {
    var h = a[0];
    if (a[1]) LB = "_internal-muse-out/";
    if (h && h.groups) h.groups.forEach(function (g) { (g.stages || []).forEach(function (s) { NAMES[s.id] = [g.name[0] + " · " + s.name[0], g.name[1] + "・" + s.name[1]]; if (g.model) MODEL[s.id] = g.model; }); });
    drawHist(h); drawNext(); drawLive(); setInterval(drawLive, 15000);
    if (!location.hash || location.hash === "#benchmarking" || location.hash === "#live") setTimeout(function () { live.scrollIntoView({ block: "start" }); }, 300);
  });
})();
