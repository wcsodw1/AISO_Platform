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
    ".bh-gc{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin:10px 0 0}.bh-gc .c{border:1px solid rgba(159,216,255,.35);padding:8px 10px}.bh-gc p{margin:0;font-size:16px}.bh-gc .h{display:flex;justify-content:space-between;gap:6px;color:#9fd8ff}.bh-gc .t{margin:4px 0 6px;color:#f3ead8;line-height:1.35}.bh-gc .bar{display:block;height:8px;background:rgba(255,255,255,.1)}.bh-gc .bar i{display:block;height:100%;background:#6fdc9a}.bh-gc .u{color:#9a9a9a;margin-top:4px}",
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
    ".bh-top{display:grid;grid-template-columns:minmax(300px,.7fr) 2.3fr;gap:16px;align-items:start;margin:0 0 28px}.bh-top .bh-live{margin:0;min-width:0}",
    "@media(max-width:1100px){.bh-top{grid-template-columns:1fr}}@media(max-width:600px){.bh-plan .t{white-space:normal}}",
    ".bh-next{border:1px solid rgba(232,217,138,.3);border-radius:8px;padding:12px 14px;font-size:16px}.bh-next h2{font-size:24px;margin:0 0 10px;color:#e8d98a}",
    ".bh-next label{display:block;margin:0 0 4px;color:#c9bfa9}.bh-next .f{margin:0 0 12px}.bh-next select{font-size:16px;padding:4px 8px;background:#14161c;color:#f3ead8;border:1px solid rgba(255,255,255,.2);border-radius:6px;max-width:100%}",
    ".bh-next .ck{display:flex;flex-wrap:wrap;gap:6px}.bh-next .ck label{display:inline-flex;gap:4px;align-items:center;margin:0;padding:3px 8px;border:1px solid rgba(255,255,255,.18);border-radius:6px;color:#f3ead8;cursor:pointer}",
    ".bh-next .sum{padding:8px 10px;background:rgba(111,220,154,.08);border-radius:6px;margin:0 0 10px}.bh-next .sum b{color:#6fdc9a;font-size:20px}",
    ".bh-next button{font-size:16px;background:#e8d98a;color:#14161c;border:0;border-radius:6px;padding:6px 14px;cursor:pointer}.bh-next pre{white-space:pre-wrap;font-size:16px;background:rgba(255,255,255,.04);padding:8px;border-radius:6px;margin:8px 0 0}",
    ".bh-gl{margin:10px 0 0}.bh-design>summary{cursor:pointer;font-size:16px;color:#e8d98a;margin:8px 0}.bh-gl>summary{cursor:pointer;font-size:16px;color:#9fd8ff}.bh-next ul{margin:0 0 10px;padding-left:20px}.bh-next li{margin:0 0 4px}.bh-next .cfg select{margin:0 4px}.bh-notes summary{cursor:pointer;color:#c9bfa9;margin:10px 0 0}.bh-plan .st.next{color:#9fd8ff}",
    ".bh-grid{width:100%;border-collapse:collapse;font-size:16px}.bh-grid th,.bh-grid td{border-bottom:1px solid rgba(255,255,255,.1);padding:4px 6px;text-align:left}",
    ".bh-h4{font-size:21px;color:#9fd8ff;margin:14px 0 6px}.bh-sumc b{font-size:26px}\n.bh-ch{margin:6px 0 12px}\n.bh-ch small{display:block;color:#c9bfa9;margin-bottom:4px}\n.bh-plan{list-style:none;margin:0 0 10px;padding:0}.bh-plan li{position:relative;display:grid;grid-template-columns:30px 1fr;gap:2px 8px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,.08);cursor:help;outline:none}",
    ".bh-plan li:hover,.bh-plan li:focus{background:rgba(159,216,255,.08)}.bh-plan .n{grid-row:span 1;width:26px;height:26px;border-radius:50%;background:#e8d98a;color:#14161c;font-weight:700;display:flex;align-items:center;justify-content:center}",
    ".bh-plan .t{color:#f3ead8}.bh-plan .w,.bh-plan .s,.bh-plan .d{grid-column:2;color:#c9bfa9}.bh-plan .s{color:#e8c46a}.bh-plan .d{color:#ef8f78}.bh-plan .w,.bh-plan .s{display:inline}",
    ".bh-plan .bh-pp,.bh-rule .bh-pp{float:none;width:auto;display:none;grid-column:1/-1;margin-top:4px;padding:6px 8px;border-left:3px solid #9fd8ff;background:rgba(159,216,255,.1);color:#9fd8ff}",
    ".bh-plan li:hover .bh-pp,.bh-plan li:focus .bh-pp{display:block}.bh-rule{margin:0 0 12px;color:#9fd8ff;cursor:help;text-decoration:underline dotted;outline:none}.bh-rule:hover .bh-pp,.bh-rule:focus .bh-pp{display:block;text-decoration:none}",
    ".bh-mbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px;font-size:16px}.bh-mbar .l{color:#c9bfa9}",
    ".bh-mbar button{position:relative;font-size:16px;padding:6px 14px;border-radius:6px;border:1px solid rgba(232,217,138,.4);background:none;color:#f3ead8;cursor:pointer}.bh-mbar button.on{background:#e8d98a;color:#14161c;font-weight:700}",
    ".bh-mbar .bh-pp{display:none;position:absolute;left:0;top:100%;z-index:20;width:min(420px,80vw);margin-top:6px;padding:8px 10px;border-left:3px solid #9fd8ff;background:#12202b;color:#9fd8ff;font-weight:400;text-align:left;white-space:normal}",
    ".bh-mbar button:hover .bh-pp,.bh-mbar button:focus .bh-pp{display:block}.bh-mh{margin:0 0 4px;font-size:20px;color:#9fd8ff;font-weight:700}",
    ".bh-plan li{grid-template-columns:30px 1fr auto}.bh-plan .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".bh-plan .st{white-space:normal;overflow-wrap:anywhere;color:#e8c46a}.bh-plan .st.run{color:#9fd8ff}.bh-plan .st.done{color:#6fdc9a}.bh-sub{margin:10px 0 2px;color:#e8d98a;font-weight:700}",
    ".bh-xt{overflow-x:auto;margin:6px 0}.bh-xt table{border-collapse:collapse;font-size:16px;min-width:520px}.bh-xt th,.bh-xt td{border-bottom:1px solid rgba(159,216,255,.25);padding:4px 6px;text-align:left;color:#f3ead8;vertical-align:top}.bh-xt th{color:#9fd8ff}",
    ".bh-pp .g{color:#6fdc9a}.bh-pp .o{color:#e8c46a}.bh-pp .r{color:#ef8f78}.bh-pp ul{margin:6px 0;padding-left:18px;color:#f3ead8}.bh-pp small{display:block;font-size:16px;color:#c9bfa9}.bh-x .n{background:#9fd8ff}.bh-plan .bh-pp li{display:list-item;padding:2px 0;border:0;background:none;cursor:auto}",
    ".bh-gpus{list-style:none;margin:0 0 10px;padding:0;font-size:16px}.bh-gpus li{padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08);color:#c9bfa9}.bh-gpus li.run{color:#f3ead8}.bh-gpus li.ok .s{color:#6fdc9a}.bh-gpus li.bad .s{color:#ef8f78}.bh-gpus b{color:#9fd8ff;margin-right:6px}",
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

  /* David 12/29「測試的機器也要有 PRO6000-HPE-2」「這樣才能區分不同機器」: one machine per view; its own progress, never mixed */
  var M = { hpe2: { label: "PRO6000-HPE-2", dir: B + "hpe2/", plan: true, last: ["Two scenarios · typical, 4 models", "兩種情境・一般情境 4 個模型"], prepNote: null,
      tip: ["8 × RTX PRO 6000 Blackwell Server Edition 96 GB; driver 580.196.11; CUDA 13.3.1; llama.cpp b12887 (rebuilt with CUDA 13.3.1)", "8 × RTX PRO 6000 Blackwell Server Edition 96 GB；驅動 580.196.11；CUDA 13.3.1；llama.cpp b12887（用 CUDA 13.3.1 重編）"] },
    pro6000: { label: "PRO6000", dir: null, plan: false, tip: ["The first PRO6000 machine; earlier tests.", "PRO6000 第一台；之前的測試。"] } };
  var cur = "hpe2";
  try { if (M[localStorage.getItem("bhMachine")]) cur = localStorage.getItem("bhMachine"); } catch (e) {}
  var mbar = document.createElement("div"); mbar.className = "bh-mbar";
  var drawBar = function () { mbar.innerHTML = '<span class="l">' + bi("Machine", "機器") + "</span>" + Object.keys(M).map(function (k) {
    return '<button type="button" data-m="' + k + '" class="' + (k === cur ? "on" : "") + '">' + M[k].label + '<span class="bh-pp">' + bi(M[k].tip[0], M[k].tip[1]) + "</span></button>"; }).join(""); };
  drawBar(); panel.insertBefore(mbar, top);
  mbar.addEventListener("click", function (e) { var b = e.target.closest("button[data-m]"); if (!b || b.dataset.m === cur) return;
    cur = b.dataset.m; try { localStorage.setItem("bhMachine", cur); } catch (x) {} lastKey = ""; drawBar(); drawNext(); drawLive(); });
  var NAMES = {}, MODEL = {};
  var med = function (a) { a = a.filter(function (v) { return v != null && !isNaN(v); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
  /* speed grades (David 12/28, same as data/hpe2-plan.json grades): tok/s per user >=20 good, 12-20 acceptable, <12 fail;
     first token <=5 s green, >5 s amber (no red until David decides whether to relax it) */
  var gS = function (v) { return v >= 20 ? "g" : v >= 12 ? "o" : "r"; }, gT = function (v) { return v <= 5 ? "g" : "o"; };
  /* 測試部 12/30 (David 「這個tps是八卡平均還是？這邊不清楚」「然後還有即時進行的圖表」): totals for this cell and round first (only answers ≥100 tokens count, same rule as the report), then the latest single request, then a per-minute chart */
  var pct = function (a, q) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.max(0, Math.ceil(q * b.length) - 1))]; };
  function metrics(r, rows, stage, bad) {
    var card = function (k, en, zh, v) { return '<div class="' + k + '"><small>' + bi(en, zh) + "</small><b>" + v + "</b></div>"; };
    var tps = r.tok_s, tpot = tps ? (1000 / tps).toFixed(1) : null, f1 = function (x) { return x == null ? "—" : (Math.round(x * 10) / 10).toFixed(1); };
    var rnd = r.rnd, cur = (rows || []).filter(function (x) { return x.rnd === rnd; }), long = cur.filter(function (x) { return (x.out_tokens || 0) >= 100 && x.tok_s != null; });
    var ts = long.map(function (x) { return x.tok_s; }), tf = cur.map(function (x) { return x.ttft_s; }).filter(function (x) { return x != null; });
    var mt = med(ts), mn = ts.length ? Math.min.apply(null, ts) : null, g20 = ts.length ? Math.round(ts.filter(function (x) { return x >= 20; }).length / ts.length * 100) : null, f50 = pct(tf, 0.5), f95 = pct(tf, 0.95);
    var sum = '<h4 class="bh-h4" style="font-size:24px">' + (function () { var u = String(stage || "").match(/-(\d+)users-(\d+)gpu/), en = u ? (u[2] === "1" ? "1 GPU, " + u[1] + " users" : u[2] + " GPUs, " + u[1] + " users") : "8 GPUs", zh = u ? (u[2] === "1" ? "1 卡、每卡 " + u[1] + " 人" : u[2] + " 卡、" + u[1] + " 人") : "8 卡"; return bi("This cell so far (" + en + ", round " + esc(rnd || "—") + ")", "本格累計（" + zh + "、第 " + esc(rnd || "—") + " 輪）"); })() + '</h4><div class="bh-m bh-sumc">' +
      card(mt == null ? "" : gS(mt), "tok/s per user: median / slowest", "每人 tok/s：中位數／最慢", f1(mt) + " / " + f1(mn)) +
      card(g20 == null ? "" : g20 >= 90 ? "g" : g20 >= 50 ? "o" : "r", "Share at ≥20 tok/s", "≥20 tok/s 的比例", g20 == null ? "—" : g20 + "%") +
      card(f95 == null ? "" : gT(f95), "First token p50 / p95", "首字 p50／p95", f1(f50) + " / " + f1(f95) + " s") +
      card("", "Done / failed", "完成／失敗", num(cur.length) + " / " + num(bad || 0)) + "</div>" +
      '<p class="bh-fine">' + bi("tok/s counts only answers of 100 tokens or more (" + num(long.length) + " of " + num(cur.length) + "); very short answers read too high.", "tok/s 只算輸出 ≥100 token 的請求（" + num(long.length) + "／" + num(cur.length) + " 筆）；很短的回答速度會偏高。") + "</p>";
    /* 測試部 12/30 (David 「為什麼在ui上面的看起來都還ok」): the newest request is from the end of a round when few users are left, so it reads fast; show a representative one instead (first 80% of the round, tok/s closest to the median) */
    var tt = cur.filter(function (x) { return x.t_send != null && x.t_end != null; }), rep = null;
    if (tt.length) { var a0 = Math.min.apply(null, tt.map(function (x) { return x.t_send; })), a1 = Math.max.apply(null, tt.map(function (x) { return x.t_end; })), cut = a0 + (a1 - a0) * 0.8;
      var pool = tt.filter(function (x) { return x.t_end <= cut && (x.out_tokens || 0) >= 100 && x.tok_s != null; }), pm = med(pool.map(function (x) { return x.tok_s; }));
      pool.forEach(function (x) { if (!rep || Math.abs(x.tok_s - pm) < Math.abs(rep.tok_s - pm)) rep = x; }); }
    if (rep) { r = rep; tps = r.tok_s; tpot = tps ? (1000 / tps).toFixed(1) : null; }
    var one = '<h4 class="bh-h4">' + (rep ? bi("Representative request (full-load period, near the median; GPU " + esc(r.gpu) + ")", "代表一筆（滿載時段、接近中位數；第 " + esc(r.gpu) + " 張卡）") : bi("Latest single request (GPU " + esc(r.gpu == null ? "—" : r.gpu) + "; end of round, fewer users, reads fast)", "最新一筆（第 " + esc(r.gpu == null ? "—" : r.gpu) + " 張卡；輪尾同時人數已減少，速度偏快）")) + '</h4><div class="bh-m">' + card("wide", "Model", "模型", esc(r.model || MODEL[stage] || "—")) +
      card("", "Input tokens", "輸入 tokens", num(r.in_tokens) || "—") + card("", "Output tokens", "輸出 tokens", num(r.out_tokens) || "—") +
      (r.ttft_s != null ? card(gT(r.ttft_s), "TTFT (first token)", "TTFT（首字）", r.ttft_s + " s") : "") +
      (tpot ? card(gS(tps), "TPOT (per token)", "TPOT（每 token）", tpot + " ms") : "") +
      (tps ? card(gS(tps), "tok/s per user", "每人 tok/s", tps) : "") +
      (r.total_s != null ? card("", "Total time", "總時間", r.total_s + " s") : "") + "</div>";
    return sum + chart(rows || []) + one;
  }
  /* per-minute lines from t_end (epoch s): median tok/s (≥100 tokens) and first-token p95; one colour per round; hover a point for its numbers */
  function chart(rows) {
    var tr = rows.filter(function (x) { return x.t_end != null; });
    if (!tr.length) return '<p class="bh-fine">' + bi("Live chart starts once requests carry their send and end times.", "請求帶上送出與完成時間後，即時圖表就會出現。") + "</p>";
    var T0 = {}; tr.forEach(function (x) { var k = String(x.rnd || "1"), v = x.t_send != null ? x.t_send : x.t_end; if (T0[k] == null || v < T0[k]) T0[k] = v; }); var span = Math.max.apply(null, tr.map(function (x) { return x.t_end - T0[String(x.rnd || "1")]; })), SZ = span < 300 ? 10 : 60; var B = {}, RC = ["#9fd8ff", "#e8d98a", "#c9a0ff", "#6fdc9a"];
    tr.forEach(function (x) { var m = Math.floor((x.t_end - T0[String(x.rnd || "1")]) / SZ), k = (x.rnd || "1") + "|" + m; (B[k] = B[k] || { rnd: String(x.rnd || "1"), m: m, ts: [], tf: [] }); if ((x.out_tokens || 0) >= 100 && x.tok_s != null) B[k].ts.push(x.tok_s); if (x.ttft_s != null) B[k].tf.push(x.ttft_s); });
    var pts = Object.keys(B).map(function (k) { var b = B[k]; return { rnd: b.rnd, m: b.m, n: b.ts.length + "/" + b.tf.length, v1: med(b.ts), v2: pct(b.tf, 0.95) }; }), rnds = []; pts.forEach(function (q) { if (rnds.indexOf(q.rnd) < 0) rnds.push(q.rnd); }); rnds.sort();
    var maxM = Math.max(1, Math.max.apply(null, pts.map(function (q) { return q.m; })));
    var svg = function (key, en, zh, unit, lines) {
      var vs = pts.map(function (q) { return q[key]; }).filter(function (v) { return v != null; }), top = Math.max.apply(null, lines.concat(vs)) * 1.15 || 1, W = 640, Hh = 180, L = 44, R0 = 10, T = 10, Bm = 28;
      var X = function (m) { return L + (W - L - R0) * m / maxM; }, Y = function (v) { return T + (Hh - T - Bm) * (1 - v / top); };
      var g = lines.map(function (v) { return '<line x1="' + L + '" x2="' + (W - R0) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e8c46a" stroke-dasharray="4 4" opacity=".6"/><text x="' + (W - R0) + '" y="' + (Y(v) - 4) + '" fill="#e8c46a" font-size="13" text-anchor="end">' + v + unit + "</text>"; }).join("");
      var ax = '<text x="' + L + '" y="' + (Hh - 8) + '" fill="#c9bfa9" font-size="13">0</text><text x="' + (W - R0) + '" y="' + (Hh - 8) + '" fill="#c9bfa9" font-size="13" text-anchor="end">' + (SZ === 60 ? maxM + " min" : maxM * SZ + " s") + "</text>" +
        '<text x="4" y="' + (T + 12) + '" fill="#c9bfa9" font-size="13">' + (Math.round(top * 10) / 10) + "</text>";
      var ln = rnds.map(function (rd, i) { var q = pts.filter(function (x) { return x.rnd === rd && x[key] != null; }).sort(function (a, b) { return a.m - b.m; }), c = RC[i % RC.length];
        return '<polyline fill="none" stroke="' + c + '" stroke-width="2" points="' + q.map(function (x) { return X(x.m) + "," + Y(x[key]); }).join(" ") + '"/>' + q.map(function (x) { return '<circle cx="' + X(x.m) + '" cy="' + Y(x[key]) + '" r="4" fill="' + c + '"><title>round ' + esc(rd) + " · " + (x.m * SZ) + " s · " + (Math.round(x[key] * 10) / 10) + unit + "</title></circle>"; }).join(""); }).join("");
      return '<div class="bh-ch"><small>' + bi(en, zh) + '</small><svg viewBox="0 0 ' + W + " " + Hh + '" style="width:100%;height:auto;display:block" role="img"><line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (Hh - Bm) + '" stroke="#555"/><line x1="' + L + '" x2="' + (W - R0) + '" y1="' + (Hh - Bm) + '" y2="' + (Hh - Bm) + '" stroke="#555"/>' + g + ax + ln + "</svg></div>";
    };
    var leg = rnds.map(function (rd, i) { return '<span style="color:' + RC[i % RC.length] + '">● ' + bi("round " + esc(rd), "第 " + esc(rd) + " 輪") + "</span>"; }).join("　");
    return '<h4 class="bh-h4">' + bi("Live chart (from each round start, every " + (SZ === 60 ? "minute" : SZ + " s") + ")", "即時圖表（每輪從開始起算，每 " + (SZ === 60 ? "分鐘" : SZ + " 秒") + "）") + '</h4><p class="bh-fine">' + leg + "</p>" +
      svg("v1", "tok/s per user, median (answers ≥100 tokens); dashed = 20 / 10 grade lines", "每人 tok/s 中位數（輸出 ≥100 token）；虛線＝20／10 分級線", "", [20, 10]) +
      svg("v2", "First token p95 (s); dashed = 5 s", "首字 p95（秒）；虛線＝5 秒", " s", [5]);
  }
  /* HPE-2 stage ids are hpe2-<code>[-direct|-litellm|-redis]-np<N>[_off]; the page never shows the code, only ①-⑨ + name (David 12/29) */
  var HCODE = { "A0": ["① Long documents · single 4K", "① 長文本・單次 4K"], "A1": ["② Long documents · follow-ups", "② 長文本・追問"], "A2-16K": ["③ Long documents · worst 16K", "③ 長文本・最壞 16K"],
    "B0": ["④ General chat · single 4K", "④ 一般對話・單次 4K"], "B1": ["⑤ General chat · task step by step", "⑤ 一般對話・任務逐步做"], "B2-32K": ["⑥ General chat · worst 32K", "⑥ 一般對話・最壞 32K"],
    "B3-64K": ["⑥ General chat · worst 64K", "⑥ 一般對話・最壞 64K"], "C-100": ["⑦ Peak 100 users", "⑦ 100 人巔峰"], "R-staggered": ["⑧ Everyday use", "⑧ 日常使用"], "W-aligned": ["⑨ Worst case", "⑨ 最壞情況"] };
  var HVIA = { direct: ["direct", "直連"], litellm: ["LiteLLM", "LiteLLM"], redis: ["LiteLLM + Redis", "LiteLLM＋Redis"] };
  var hpeName = function (stage) {
    /* two scenarios (12/30): <model>-typical-100users-8gpu-chat4k-long4k / <model>-extreme-100users-8gpu-chat64k-long16k */
    var ts = /^(gemma26b|qwen36-35b|qwen38-27b|inkling)-(typical|extreme)-/.exec(stage || ""); var la = /-longans$/.test(stage || "");
    if (ts) { var tm = { gemma26b: "Gemma 4 26B", "qwen36-35b": "Qwen3.6 35B", "qwen38-27b": "Qwen3.8 27B", inkling: "Inkling 2 Mini" }[ts[1]], ex = ts[2] === "extreme";
      return ["Two scenarios · " + tm + " · " + (ex ? "extreme (chat 64K, long 16K)" : "typical (chat 4K, long 4K)") + (la ? " · long answers" : ""), "兩種情境・" + tm + "・" + (ex ? "極端（對話 64K、長文本 16K）" : "一般") + (la ? "・長回答版" : ex ? "" : "（對話 4K、長文本 4K）")]; }
    var x = /^hpe2-(driver|cutin)(?:-np(\d+))?$/.exec(String(stage || ""));
    if (x) { var e = x[1] === "driver" ? ["New driver check", "新驅動比對"] : ["Cut-in test", "插隊實驗"]; return [e[0] + (x[2] ? " · " + x[2] + " users" : ""), e[1] + (x[2] ? "・" + x[2] + " 人" : "")]; }
    var m = /^hpe2-(A0|A1|A2-16K|B0|B1|B2-32K|B3-64K|C-100|R-staggered|W-aligned)(?:-(direct|litellm|redis))?(?:-np(\d+))?(_off)?$/.exec(String(stage || ""));
    if (!m) return null; var c = HCODE[m[1]], v = m[2] ? HVIA[m[2]] : null;
    return [c[0] + (v ? " · " + v[0] : "") + (m[3] ? " · " + m[3] + " users" : "") + (m[4] ? " (no reuse)" : ""), c[1] + (v ? "・" + v[1] : "") + (m[3] ? "・" + m[3] + " 人" : "") + (m[4] ? "（不重用）" : "")]; };
  /* "0,1,2,3,4,5,6,7" -> "8 GPUs (0–7)" */
  var gpuL = function (g) { var a = String(g == null ? "" : g).split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    return a.length > 1 ? bi(a.length + " GPUs (" + esc(a[0]) + "–" + esc(a[a.length - 1]) + ")", a.length + " 卡（" + esc(a[0]) + "–" + esc(a[a.length - 1]) + "）") : "GPU " + esc(a[0] || ""); };
  var nameOf = function (stage) { if (!stage || /^(done|idle|finished)$/i.test(stage)) return ["finished", "已完成"]; return NAMES[stage] || hpeName(stage) || [stage, stage]; };
  var ageMin = function (t) { var d = t ? new Date(String(t).replace(" ", "T")) : null; return d && !isNaN(d) ? (Date.now() - d.getTime()) / 60000 : Infinity; };
  var promptOf = function (q) { return q ? json(LB + "tokens/" + q + ".json").then(function (p) { return p || (LB !== B ? json(B + "tokens/" + q + ".json") : null); }) : Promise.resolve(null); };

  /* two stacked boxes: input above, output below; output typed at the measured tok/s */
  var timers = {};
  function io(r, p, replay) {
    var inp = p && p.text ? p.text : (r.input || r.first_line || r.prompt || "");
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
  var lastIO = null;
  function drawLive() {
    var m = M[cur], D = m.dir || LB, me = cur;
    Promise.all([json(D + "progress.json"), json(D + "progress_gpu7.json")]).then(function (ps) {
      if (me !== cur) return;
      ps = ps.filter(Boolean).sort(function (a, b) { return ageMin(a.time) - ageMin(b.time); });
      var p = ps[0], H2 = "<h2>" + bi("Running now · " + m.label, "目前測試・" + m.label) + "</h2>";
      if (!p) { live.innerHTML = H2 + '<div class="bh-st"><span class="dot"></span>' + (m.plan ? bi("Not started yet.", "尚未開始。") : bi("No test data yet.", "尚無測試資料。")) + "</div>"; return; }
      var running = !/done|finish|idle|stop/i.test(p.state || "") && ageMin(p.time) < 20, nm = nameOf(p.stage);
      var st = '<div class="bh-st' + (running ? " run" : "") + '"><span class="dot"></span>' +
        (running ? "<b>" + bi("Running", "測試中") + "</b><span>" + bi(esc(nm[0]), esc(nm[1])) + "</span>" + (MODEL[p.stage] ? "<span>" + esc(MODEL[p.stage]) + "</span>" : "") + "<span>" + gpuL(p.gpu) + "</span>" +
          (p.of ? '<span class="bar"><i style="width:' + Math.min(100, 100 * (p.step || 0) / p.of) + '%"></i></span><span>' + (p.unit === "round" ? bi("round " + esc(p.step) + " / " + esc(p.of), "第 " + esc(p.step) + "／" + esc(p.of) + " 輪") : esc(p.step) + " / " + esc(p.of)) + "</span>" : "") +
          "<span>" + bi("updated ", "更新 ") + esc(String(p.time).slice(11, 16)) + "</span>"
          : "<b>" + bi("No test running", "目前沒有測試在跑") + "</b><span>" + (function () { var ln = /^(done|idle|finished)$/i.test(p.stage || "") && m.last ? m.last : nm, tm = esc(String(p.time).slice(0, 16)); return bi(m.label + " · last: " + esc(ln[0]) + ", finished " + tm, m.label + "・上一次：" + esc(ln[1]) + "，" + tm + " 完成"); })() + "</span>") + "</div>";
      /* David 12/30「結果這邊可以移到history了 秀標題即可」「測完就可以移動過去」: when nothing runs, show only the status line; the finished run is in History */
      if (!running && m.prepNote) { live.innerHTML = H2 + '<div class="bh-st"><span class="dot" style="background:#e8c46a"></span><b>' + bi(m.prepNote[0], m.prepNote[1]) + '</b><span><a href="scenarios-report.html#question-samples">' + bi("Question set progress →", "題庫進度 →") + '</a></span><span><a href="#bhHist" onclick="var h=document.getElementById(\'bhHist\');if(h){h.scrollIntoView();return false}">' + bi("Last run: " + (m.last || ["", ""])[0], "上一次：" + (m.last || ["", ""])[1]) + "</a></span></div>"; return; }
      if (!running) { live.innerHTML = H2 + st.replace("</div>", '<span><a href="#bhHist" onclick="var h=document.getElementById(\'bhHist\');if(h){h.scrollIntoView();return false}">' + bi("Results are in History ↓", "結果在歷史測試 ↓") + "</a></span></div>"); lastKey = ""; return; }
      /* per-GPU state: running / done / stopped (a stopped run is shown as stopped, and void when the test team voids it; never as done) */
      if (p.gpus && p.gpus.length) /* David 12/30 「只需要當下realtime的」: list only the GPUs running now, once each */
      var seenG = {}, gnow = p.gpus.filter(function (g) { var k = g.gpu + "|" + g.stage; if (seenG[k] || !/^running/i.test(String(g.state || ""))) return false; seenG[k] = 1; return true; });
      /* David 12/30 「這樣根本看不到」「我跟你講過很多次」: the GPU list used to be appended again on every 15 s refresh (only .bh-st was
         replaced), pushing the live input / output off screen. Now it is its own folded block under the input / output, and only groups
         updated in the last 20 minutes count as running */
      gnow = (gnow || []).filter(function (g) { return !g.time || ageMin(g.time) < 20; });
      var gl = "";
      /* David 12/30 「重點是要可視化測試的進行」: every group running now is a card with its own round bar, always visible */
      if (gnow.length) gl = '<div class="bh-gc">' + gnow.map(function (g) { var gn = nameOf(g.stage), rd = String(g.state || "").match(/round (\d+)/), cur = rd ? +rd[1] : g.step || 0, of = g.of || 3;
        return '<div class="c"><p class="h"><b>' + gpuL(g.gpu) + "</b><span>" + bi("round " + cur + " / " + of, "第 " + cur + "／" + of + " 輪") + '</span></p><p class="t">' + bi(esc(gn[0]), esc(gn[1])) + (function () { var u = String(g.stage).match(/-(\d+)users-1gpu-3x/); return u ? "<br><b>" + bi(u[1] + " users per GPU (3 slots × NP " + u[1] / 3 + ")", "每卡 " + u[1] + " 人（3 slots × NP " + u[1] / 3 + "）") + "</b>" : ""; })() + '</p><span class="bar"><i style="width:' + Math.min(100, 100 * cur / of) + '%"></i></span><p class="u">' + bi("updated ", "更新 ") + esc(String(g.time || "").slice(11, 16)) + "</p></div>"; }).join("") + "</div>";
      return text(D + p.stage + "/requests.jsonl").then(function (t) {
        /* requests marked ok:false (e.g. no timing data) are not results: leave them out of the speed cards and say how many */
        var all0 = rowsOf(t), rows = all0.filter(function (x) { return x.ok !== false; }), bad = all0.length - rows.length, r = rows[rows.length - 1], key = p.stage + bad + (r ? (r.qid || "") + r.time : "");
        var badN = bad ? '<p class="bh-fine">' + bi(bad.toLocaleString("en-US") + " requests could not be measured and are left out; this round will be rerun.", bad.toLocaleString("en-US") + " 筆量不到速度，不列入；這一輪會重跑。") + "</p>" : "";
        if (key === lastKey && live.querySelector(".bh-st")) { live.querySelector(".bh-st").outerHTML = st; var og = live.querySelector(".bh-gc"); if (og) og.remove(); if (gl) live.insertAdjacentHTML("beforeend", gl); return; }
        lastKey = key;
        if (!r) { /* David 12/30 「一下有一下沒有」: keep the latest finished request on screen until the new group writes one */
          if (lastIO) { var nm2 = nameOf(lastIO.stage), uu2 = String(lastIO.stage).match(/-(\d+)users-/); if (uu2) nm2 = [nm2[0] + " · " + uu2[1] + " users", nm2[1] + "・" + uu2[1] + " 人"]; live.innerHTML = H2 + st + '<p class="bh-fine">' + bi("This group has no finished request yet (multi-turn runs write when a conversation ends). Latest finished request, from " + nm2[0] + ":", "這一組還沒有完成的請求（多輪對話要整段跑完才寫出）。下面是最新完成的一筆，來自" + nm2[1] + "：") + "</p>" + lastIO.html + gl; return; }
          /* nothing shown yet: take the newest finished request from another group running now */
          var alt = [], addA = function (x) { if (x && x !== p.stage && alt.indexOf(x) < 0) alt.push(x); };
          /* other groups now, then the same groups' earlier user counts (finished NP steps already have requests) */
          [p].concat(gnow).forEach(function (g) { addA(g.stage); });
          [p].concat(gnow).forEach(function (g) { var m0 = String(g.stage || "").match(/-(\d+)users-/); if (m0) [15, 12, 9, 3].forEach(function (u) { if (u < +m0[1]) addA(String(g.stage).replace(/-(\d+)users-/, "-" + u + "users-")); }); });
          var tryAlt = function (k) { if (k >= alt.length) { live.innerHTML = H2 + st + (badN || '<p class="bh-fine">' + bi("No finished request yet. Multi-turn runs write their requests only when the whole conversation has finished.", "還沒有可顯示的請求：逐筆輸入與輸出要等對話跑完、同步上來後才會出現。") + "</p>") + gl; return; }
            return text(D + alt[k] + "/requests.jsonl").then(function (t2) { var rw = rowsOf(t2).filter(function (x) { return x.ok !== false; }); if (!rw.length || me !== cur) return tryAlt(k + 1);
              var rr = rw.slice().reverse().find(function (x) { return x.input || x.output; }) || rw[rw.length - 1];
              return promptOf(rr.qid || rr.prompt_id).then(function (pr) { var o = io(rr, pr, true), mh = metrics(rw[rw.length - 1], rw, alt[k], 0), nm3 = nameOf(alt[k]), uu3 = String(alt[k]).match(/-(\d+)users-/); if (uu3) nm3 = [nm3[0] + " · " + uu3[1] + " users", nm3[1] + "・" + uu3[1] + " 人"]; lastIO = { stage: alt[k], html: mh + io(rr, pr, false).html };
                live.innerHTML = H2 + st + '<p class="bh-fine">' + bi("This group has no finished request yet. Latest finished request, from " + nm3[0] + ":", "這一組還沒有完成的請求。下面是最新完成的一筆，來自" + nm3[1] + "：") + "</p>" + mh + o.html + gl; play(live, o, "live"); }); }); };
          return tryAlt(0); }
        /* 測試部 12/30: only the newest ~40 requests carry input/output text; show the newest of those in the live box */
        var rIO = rows.slice().reverse().find(function (x) { return x.input || x.output; }) || r;
        return promptOf(rIO.qid || rIO.prompt_id).then(function (pr) { var o = io(rIO, pr, true), mh = metrics(r, rows, p.stage, bad); lastIO = { stage: p.stage, html: mh + io(rIO, pr, false).html }; live.innerHTML = H2 + st + badN + mh + o.html + gl; play(live, o, "live"); });
      });
    });
  }

  /* 0. Next test (left). R&D 12/30 relaying David 「這邊拉太長了，跟每一次測試沒有直接關係的參數移除」: only model, configuration
     (slots × NP × GPUs), scenario, and one small line for output / rounds; engine and unique inputs are fixed and go in Notes */
  var OPT = { model: ["Qwen3.6 35B", "Gemma 4 26B", "Qwen3.8 27B", "Inkling 2 Mini", "4 models in turn"], slots: ["1", "2", "3"], np: ["1", "3", "4", "5", "13"], gpus: ["1", "8"], scn: ["typ", "ext"] };
  var PRESET = {
    ext: { model: "4 models in turn", scn: "ext", slots: "3", np: "5", gpus: "1" },
    ext3: { model: "4 models in turn", scn: "ext", gpus: "8" }
  };
  function drawNext() {
    var zh = function () { return document.documentElement.getAttribute("data-lang") !== "en"; };
    var LAB = { "4 models in turn": "4 個模型輪流", typ: ["Typical 4K", "一般 4K"], ext: ["Extreme 66K per user (30 / 70)", "極端每人 66K（30／70）"] };
    var olab = function (k, o) { var L = LAB[o]; return k === "scn" ? (zh() ? L[1] : L[0]) : k === "model" && zh() && typeof L === "string" ? L : o; };
    var sel = function (k, v) { return '<select data-k="' + k + '">' + OPT[k].map(function (o) { return '<option value="' + esc(o) + '"' + (String(o) === String(v) ? " selected" : "") + ">" + esc(olab(k, o)) + "</option>"; }).join("") + "</select>"; };
    new MutationObserver(function () { [].forEach.call(next.querySelectorAll("select[data-k]"), function (sl) { [].forEach.call(sl.options, function (x) { x.textContent = olab(sl.getAttribute("data-k"), x.value); }); }); upd(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    next.innerHTML = "<h2>" + bi("Next test", "下一項測試") + '</h2><div class="bh-q"></div>' +
      /* David 12/30 「左側可以小一些 重點是要可視化測試的進行」: the designer folds; the live test on the right gets the space */
      '<details class="bh-design"><summary>' + bi("Design the next test", "設計下一項測試") + '</summary>' +
      '<div class="f"><label>' + bi("1. Model", "1. 模型") + "</label>" + sel("model", OPT.model[0]) + "</div>" +
      '<div class="f"><label>' + bi("2. Configuration: slots per GPU × NP per slot × GPUs", "2. 配置：每卡 slot 數 × 每個 slot 人數 × 卡數") + '</label><span class="cfg">' + sel("slots", "3") + " slots × NP " + sel("np", "5") + '</span><span class="cfx">' + bi("2 slots (chat NP 4 + long text NP 9)", "2 slots（對話 NP 4＋長文本 NP 9）") + "</span> × " + sel("gpus", "1") + " GPU</div>" +
      '<div class="f"><label>' + bi("3. Scenario", "3. 情境") + "</label>" + sel("scn", "typ") + "</div>" +
      '<p class="bh-fine">' + bi("4. Output 512 tokens · 3 rounds", "4. 輸出 512 tokens・3 輪") + "</p>" +
      '<div class="sum"></div><button type="button" class="cp">' + bi("Copy request for the test team", "複製給測試部") + '</button><pre class="spec" hidden></pre>' +
      '<details class="bh-notes"><summary>' + bi("Notes", "備註") + '</summary><p class="bh-fine">' + bi("Engine fixed: llama.cpp b12887. Every input is different (no KV reuse: unique id + random code on the first line, cache_prompt false, cache_n recorded), always on.", "引擎固定：llama.cpp b12887。每筆輸入都不同（防 KV 重用：第一行唯一題號＋隨機碼、cache_prompt false、記錄 cache_n），一律開啟。") + "</p></details></details>";
    var v = function (k) { var e = next.querySelector('select[data-k="' + k + '"]'); return e ? e.value : ""; };
    var upd = function () {
      var m = v("model"), ext = v("scn") === "ext", g = +v("gpus"), K = +v("slots"), P = +v("np");
      next.querySelector(".cfx").style.display = "none";
      var mz = olab("model", m), en, zt;
      /* R&D 12/30 (David 「這兩個除了 input token 不同其他是一樣的」): extreme uses the same slots × NP design, 66,048 per user */
      if (ext) { en = "Extreme 66K (30 / 70): " + g + " GPU" + (g > 1 ? "s" : "") + " × " + K + " slot" + (K > 1 ? "s" : "") + " × NP " + P + " = " + g * K * P + " users, 3 rounds; " + m;
        zt = "極端 66K（30／70）：" + g + " 卡 × " + K + " slots × NP " + P + "＝" + g * K * P + " 人，3 輪；" + mz; }
      else { en = "Typical 4K: " + g + " GPU" + (g > 1 ? "s" : "") + " × " + K + " slot" + (K > 1 ? "s" : "") + " × NP " + P + " = " + g * K * P + " users, 3 rounds; " + m;
        zt = "一般 4K：" + g + " 卡 × " + K + " slots × NP " + P + "＝" + g * K * P + " 人，3 輪；" + mz; }
      next.querySelector(".sum").innerHTML = bi(en, zt);
      next.querySelector(".spec").textContent = "請測試部排測：" + zt + "。輸出上限 512。引擎 llama.cpp b12887；每筆輸入都不同（第一行唯一題號＋隨機碼、cache_prompt false、記錄 sha256 與 cache_n）。照 Benchmark Hub 格式發佈 progress.json 與 requests.jsonl（欄位含 model、ttft_s、tok_s、total_s）。開跑前須核准。";
    };
    next.addEventListener("change", function (e) { if (e.target.closest(".f")) next.removeAttribute("data-p"); upd(); }); upd();
    next.applyPreset = function (k) { var P = PRESET[k]; if (!P) return;
      Object.keys(P).forEach(function (x) { var e = next.querySelector('select[data-k="' + x + '"]'); if (e) e.value = P[x]; });
      next.setAttribute("data-p", k);
      [].forEach.call(next.querySelectorAll(".bh-plan li[data-p]"), function (li) { li.classList.toggle("bh-on", li.getAttribute("data-p") === k); });
      upd(); };
    next.querySelector(".cp").addEventListener("click", function () {
      var pre = next.querySelector(".spec"); pre.hidden = false;
      if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(function () { next.querySelector(".cp").innerHTML = bi("Copied", "已複製"); }, function () {});
    });
    /* David 12/29「一定要能 match 才對」「這樣才能區分不同機器」: the list is the customize.html#plan-cases table itself (①-⑨, same names,
       same order: ①-⑥ on one GPU, then ⑦-⑨ on 8 GPUs); hover shows that row's how-it-is-tested and KV reuse text. One machine per view. */
    var m = M[cur], q = next.querySelector(".bh-q");
    if (!m.plan) { q.innerHTML = '<p class="bh-fine">' + bi(m.label + ": nothing scheduled.", m.label + "：目前沒有排程。") + "</p>"; return; }
    var KV0 = ["None (0 every request)", "不重用（每筆 0）"];
    var CASES = [
      ["①", "Long documents · Single call 4K", "長文本・單次 4K", "Full input about 4K; output ends naturally (cap 512).", "完整輸入約 4K，輸出自然結束（上限 512）。", KV0],
      ["②", "Long documents · Whole task (main)", "長文本・整個流程（主要）", "8 follow-ups on one document, new retrieval every round, only Q&A kept, about 8K.", "同一份文件追問 8 輪，每輪重新檢索，只留問答，約 8K。", ["Own earlier turns only; no-reuse run as well", "只重用自己前面的對話；另測不重用"]],
      ["③", "Long documents · Whole task 16K", "長文本・整個流程 16K", "Keep earlier rounds' passages until close to 16K; a stress-test step.", "保留前幾輪相關檢索段落，長到接近 16K；壓力測試級距。", KV0],
      ["④", "General chat · Single call 4K", "一般對話・單次 4K", "Tool definitions + the task, about 4K.", "工具定義＋交辦，約 4K。", KV0],
      ["⑤", "General chat · Whole task (main)", "一般對話・整個流程（主要）", "Replay of real tool tasks; context grows naturally.", "真實工具任務重播，context 自然長。", ["Own earlier steps only; no-reuse run as well", "只重用自己前面的步驟；另測不重用"]],
      ["⑥", "General chat · Whole task 32K / 64K", "一般對話・整個流程 32K／64K", "Accumulate to 32K / 64K; stress-test steps.", "累積到 32K／64K；壓力測試級距。", KV0],
      ["⑦", "70 / 30 mix · Peak 100 users", "70／30 混合・巔峰 100 人", "Whole 8-GPU machine, 8 → 16 → 24 → 48 → 72 → 100 requests at once. One run direct, one through LiteLLM (1 process), one through LiteLLM + Redis (8 processes), in that order; all three use the same documents, every server is restarted before each run, no KV reuse.", "整台 8 卡，同時 8→16→24→48→72→100 個請求。直連一組、LiteLLM（1 個程序）一組、LiteLLM＋Redis（8 個程序）一組，依序跑；三組用同一批文件，每組開跑前 server 全部重開，KV 不重用。", ["Follow-ups: own turns only; single calls: none", "追問只重用自己的；單次不重用"]],
      ["⑧", "Everyday use", "日常使用", "Start times spread out within 120 s, 30–120 s pauses between follow-ups.", "每人在 120 秒內錯開開始，追問之間停 30～120 秒。", ["Own earlier turns only", "只重用自己前面的對話"]],
      ["⑨", "Worst case", "最壞情況", "Everyone at the longest last round at the same time.", "所有人同時在最長的最後一輪。", KV0]
    ];
    /* R&D 12/29: 8-GPU order is ⑦ direct → ⑨ → ⑦ LiteLLM (1 process) → ⑦ LiteLLM + Redis (8 processes) → ⑧; statuses come from
       data/hpe2-plan.json, the same file customize.html 2.2 / 2.3 read, so both pages always show the same state */
    var STL = { todo: ["To be tested", "待測"], run: ["Testing", "測試中"], done: ["Done", "完成"] };
    var stx = function (o) { o = o || { st: "todo" }; var t = STL[o.st] || STL.todo; return bi(t[0] + (o.prog ? " · " + o.prog[0] : ""), t[1] + (o.prog ? "・" + o.prog[1] : "")); };
    /* the line carries only the status word; progress and checked results go in the hover so names are never squeezed */
    var row = function (r, label, o) { o = o || { st: "todo" }; var t = STL[o.st] || STL.todo;
      return '<li tabindex="0"><span class="n">' + r[0] + '</span><span class="t">' + label + '</span><span class="st ' + (o.st || "todo") + '">' + bi(t[0], t[1]) + "</span>" +
        '<span class="bh-pp">' + (o.prog ? bi(esc(o.prog[0]), esc(o.prog[1])) + "<br>" : "") + (o.res ? "<b>" + bi(esc(o.res[0]), esc(o.res[1])) + "</b><br>" : "") +
        bi("How: " + r[3], "怎麼測：" + r[4]) + "<br>" + bi("KV reuse: " + r[5][0], "KV 重用：" + r[5][1]) + (o.note ? "<br><small>" + bi(esc(o.note[0]), esc(o.note[1])) + "</small>" : "") + "</span></li>"; };
    json("data/hpe2-plan.json").then(function (P) {
      if (cur !== "hpe2") return;
      P = P || {}; var C = P.cases || {}, R7 = P.runs7 || [], X = P.extra || {};
      var by = function (n) { return CASES[n - 1]; };
      /* extra items: status on the line; R&D-checked result and its table on hover (numbers only once R&D has checked them) */
      /* colors from P.grades (David 12/28): tok/s >=20 green, 12-20 amber, <12 red; first token <=5 s green, >5 s amber, no red yet */
      var G = { tok: [20, 10], ttft: [5] }; /* David 12/30: ≥20 good, 10–20 usable, <10 not workable */
      var gc = function (kind, txt) { var v = parseFloat(String(txt)); if (isNaN(v) || !kind) return "";
        return kind === "tok" ? (v >= G.tok[0] ? "g" : v >= G.tok[1] ? "o" : "r") : kind === "ttft" ? (v <= G.ttft[0] ? "g" : "o") : ""; };
      var cc = function (c, kind) { return '<span class="' + gc(kind, c[0]) + '">' + esc(c[0]) + "</span>"; };
      var xr = function (nm, o) { o = o || {}; var D = o.detail, h = "";
        if (o.res) h += "<b>" + bi(esc(o.res[0]), esc(o.res[1])) + "</b>";
        if (D) h += (D.say ? "<br>" + bi(esc(D.say[0]), esc(D.say[1])) : "") + (D.cond ? '<br><small>' + bi(esc(D.cond[0]), esc(D.cond[1])) + "</small>" : "") +
          '<div class="bh-xt"><table><thead><tr>' + D.head.map(function (x) { return "<th>" + bi(esc(x[0]), esc(x[1])) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          D.rows.map(function (r) { return "<tr><td>" + esc(r[0][0]) + "</td><td>" + bi(esc(r[1][0]), esc(r[1][1])) + "</td>" + r.slice(2).map(function (cs, k) { var kind = (D.kind || [])[k + 2]; return "<td>" + cs.map(function (c) { return cc(c, kind); }).join("／") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
          (D.bul ? "<ul>" + D.bul.map(function (b) { return "<li>" + bi(esc(b[0]), esc(b[1])) + "</li>"; }).join("") + "</ul>" : "") + (D.note ? "<small>" + bi(esc(D.note[0]), esc(D.note[1])) + "</small>" : "");
        return '<li tabindex="0"><span class="n">+</span><span class="t">' + bi(nm[0] + " (" + nm[2] + ")", nm[1] + "（" + nm[3] + "）") + '</span><span class="st ' + (o.st || "todo") + '">' + bi((STL[o.st] || STL.todo)[0], (STL[o.st] || STL.todo)[1]) + "</span>" +
          '<span class="bh-pp">' + (o.prog ? bi(esc(o.prog[0]), esc(o.prog[1])) + (h ? "<br>" : "") : "") + (h || (o.prog ? "" : bi("To be tested", "待測"))) + "</span></li>"; };
      var xs = function (o, k) { o = o || {}; var t = (STL[o.st] || STL.todo)[k]; return (k ? t : t.toLowerCase()) + (o.prog ? (k ? "・" : " · ") + o.prog[k] : ""); };
      var r7 = function (k) { return R7.filter(function (x) { return x.k === k; })[0] || { en: k, zh: k, st: "todo" }; };
      var c7 = function (k) { var o = r7(k); return row(by(7), o.lbl ? bi(o.lbl[0], o.lbl[1]) : bi("Peak 100 users · " + o.en, "巔峰 100 人・" + o.zh), o); };
      /* David 12/30 「測完的一句話收起來」「同一個類型的放到同一個項目」: finished cases fold into one line; only open ones are listed,
         with the two new scenarios (⑩ typical, ⑪ extreme; data/two-scenarios.json) in the same PRO6000-HPE-2 item */
      var one = [1, 2, 3, 4, 5, 6].map(function (n) { return { h: row(by(n), bi(by(n)[1], by(n)[2]), C[n]), st: (C[n] || {}).st }; });
      var whole = [["direct"], ["litellm"], [9], ["c72"], [8], ["off"], ["redis"]].filter(function (x) { return typeof x[0] === "number" || r7(x[0]).st !== "cancel"; }).map(function (x) { var k = x[0];
        return typeof k === "number" ? { h: row(by(k), bi(by(k)[1], by(k)[2]), C[k]), st: (C[k] || {}).st } : { h: c7(k), st: r7(k).st, k: k === "redis" ? "redis" : "" }; });
      var also = [{ h: xr(["New driver check", "新驅動比對", "before the run", "開跑前"], X.driver), st: (X.driver || {}).st }, { h: xr(["Cut-in test", "插隊實驗", "one GPU, after ⑥", "單卡，⑥ 之後"], X.cutin), st: (X.cutin || {}).st }];
      var done = function (L) { return L.filter(function (x) { return x.st === "done"; }); }, open = function (L) { return L.filter(function (x) { return x.st !== "done"; }); };
      var nd = done(one).length + done(whole).length + done(also).length;
      var KVN = ["Off, every request single-shot (cache_n = 0)", "關閉，每筆單次請求（cache_n＝0）"], PREP = { st: "prep" };
      STL.prep = ["Typical done for all 4 models (16:21–17:27). Extreme: waiting for David's approval to run overnight", "一般情境 4 個模型都完成（16:21–17:27）；極端情境待 David 同意"];
      var scn = row(["+", "", "", "One model at a time on all 8 GPUs, 100 requests at once; Gemma 4 26B, Qwen3.6 35B, Qwen3.8 27B and Inkling 2 Mini take turns, each typical (4K / 4K) then extreme (64K / 16K). Shows each model's own speed with 100 users. Order: Gemma → Qwen3.6 → Qwen3.8, then Gemma round 3 again; Inkling later.", "一次一個模型放滿 8 卡、同時 100 個請求；Gemma 4 26B、Qwen3.6 35B、Qwen3.8 27B、Inkling 2 Mini 輪流，各跑一般（4K／4K）和極端（64K／16K）。看每個模型單獨在 100 人下的速度；順序：Gemma → Qwen3.6 → Qwen3.8，之後補跑 Gemma 第 3 輪；Inkling 稍後。", KVN],
        bi("Two scenarios · one model at a time (4 models × typical / extreme)", "兩種情境・一次一個模型（4 個模型 × 一般／極端）"), PREP).replace('<li tabindex="0">', '<li tabindex="0" data-p="s10">');
      if (!document.getElementById("bhDoneCss")) document.head.insertAdjacentHTML("beforeend", '<style id="bhDoneCss">.bh-done{margin:8px 0 12px;border:1px solid rgba(243,239,229,.16);border-radius:8px;padding:8px 12px}.bh-done>summary{cursor:pointer;font-size:16px;color:#6fdc9a;font-weight:700}.bh-done>summary small{color:#6fdc9a}.bh-plan .st.prep{color:#e8c46a}.bh-pick li[data-p]{cursor:pointer}.bh-pick li.bh-on{outline:1px solid #9fd8ff;border-radius:6px}.bh-prog{margin:4px 0 8px;padding-left:20px}.bh-prog li{font-size:16px;line-height:1.6}</style>');
      /* R&D 12/30 relaying David 「完成的移動到歷史」: the list holds only the running test and the next one; finished tests go to History */
      var li = function (k, st, en, zt, pen, pzh) { return '<li tabindex="0" data-p="' + k + '"><span class="n">' + (st === "run" ? "▶" : "→") + '</span><span class="t">' + bi(en, zt) + '</span><span class="st ' + st + '">' + bi(STL[st][0], STL[st][1]) + '</span><span class="bh-pp">' + bi(pen, pzh) + "</span></li>"; };
      STL.next = ["Next", "下一個"];
      q.innerHTML = '<p class="bh-mh">' + bi(m.label + " (8 GPUs)", m.label + "（8 張卡）") + "</p>" + '<ol class="bh-plan bh-pick">' +
        li("ext", "run", "Extreme · 1 GPU × 3 slots × NP 1 / 3 / 4 / 5 (4 models, from 21:22; Qwen3.8 NP 1 / 3 only)", "極端・1 GPU × 3 slots × NP 1／3／4／5（4 個模型，21:22 開跑；Qwen3.8 只跑 NP 1／3）", "Same as typical except the input: 30 / 70 mix, 66,048 per user; 3 rounds.", "與一般只差輸入：30／70 混合，每人 66,048；3 輪。") +
        '<li tabindex="0"><span class="n">→</span><span class="t">' + bi("Next: to be decided by David", "下一個：待 David 決定") + "</span></li>" + "</ol>";
      /* finished tonight (R&D 12/30); each links to its results page; older unscheduled cases fold under History too */
      var TON = [["Comparison: chat / long text in separate slots (not the main design) · Qwen3.6, Gemma, Qwen3.8 (8 GPUs, 104 users)", "對照：對話／長文本分開 slot（非主設計）・Qwen3.6、Gemma、Qwen3.8（8 卡 104 人）", "scenarios-report.html"], ["1 GPU × 3 slots × NP 1 / 3 / 4 / 5 (4 models)", "1 GPU × 3 slots × NP 1／3／4／5（4 個模型）", "customize.html#plan"],
        ["Typical · 1 slot × NP 13 · per-user KV split (8 GPUs, 4 models)", "一般・1 slot × NP 13・每人 KV 分開（8 卡，4 個模型）", "scenarios-report.html"],
        ["Typical · 1 slot × NP 13 · unified (8 GPUs, 4 models)", "一般・1 slot × NP 13・unified（8 卡，4 個模型）", "benchmark-result.html#membudget-hpe2-two-scenarios"]];
      var pend = open(one).concat(open(whole), open(also));
      var hh = '<details class="bh-hg"><summary><span class="dt">2026-12-30</span><b>' + bi("Finished tonight", "今晚完成") + "</b><span>PRO6000-HPE-2</span><span>" + bi(TON.length + " tests", TON.length + " 項") + "</span></summary>" +
        '<ul class="bh-prog">' + TON.map(function (t) { return '<li><a href="' + t[2] + '">' + bi(t[0], t[1]) + " →</a></li>"; }).join("") + "</ul></details>" +
        (pend.length ? '<details class="bh-hg"><summary><b>' + bi("Not scheduled", "未排定") + "</b><span>" + bi(pend.length + " cases", pend.length + " 項") + '</span></summary><ol class="bh-plan">' + pend.map(function (x) { return x.h; }).join("") + "</ol></details>" : "");
      var h2 = hist.querySelector("h2"); if (h2) h2.insertAdjacentHTML("afterend", hh); else hist.innerHTML = "<h2>" + bi("History", "歷史測試") + "</h2>" + hh;
      [].forEach.call(q.querySelectorAll(".bh-pick li[data-p]"), function (li) { var go = function () { next.applyPreset(li.getAttribute("data-p")); };
        li.addEventListener("click", go); li.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); }); });
      var first = q.querySelector(".bh-pick li[data-p]"); if (first && next.applyPreset) next.applyPreset(first.getAttribute("data-p"));
    });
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
