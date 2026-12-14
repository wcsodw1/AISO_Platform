/* David 2026-12-14 「兩邊進來同一個介面 點進去類型可選 report or benchmark result」: Research (by category) and Benchmark Result > B Optimize draw this one list.
   A row opens a choice of research report or measured data. Figures and conclusions come from data/research-examples.json. */
(function () {
  var bi = function (en, zh) { return '<span class="lg-en">' + en + '</span><small class="zhs" data-lg="1">' + zh + "</small>"; };
  var Q = "stress-test-pro6000-q4km.html?data=1#", B = "benchmark-result.html#";
  /* [key in research-examples.json, name en, name zh, has report, measured data page] */
  var CATS = [
    ["Inference engines", "推論引擎", [["sglang", "SGLang", "", 1, Q + "ot-engines-sglang", ["vs SGLang with reuse off", "對照 SGLang 未開重用"], ["Close to vLLM; no Inkling; prefix reuse not measured here", "與 vLLM 相近；不支援 Inkling；前綴重用本輪未量"]], ["maya", "Project Maya", "", 1, B + "maya-inkling", ["vs llama.cpp", "對照 llama.cpp"], ["Faster with no loss of correct answers", "加速且答對題數不降"]], ["tensorfold", "TensorFold", "", 1, Q + "ot-engines-tensorfold", ["vs llama.cpp (Qwen3.6 35B, 12/06)", "對照 llama.cpp（Qwen3.6 35B，12/06）"], ["Sooner first word; less output on short input", "首字快；短輸入總輸出較少"]], ["gufo", "gufo", "", 1, B + "gufo", ["vs llama.cpp (AMD mini PC)", "對照 llama.cpp（AMD 迷你電腦）"]], ["kyojin", "Kyojin", "", 1, B + "kyojin", ["vs llama.cpp", "對照 llama.cpp"], ["Faster, but answers are garbled: unusable", "較快但答案錯亂，不可用"]], ["basalt", "Basalt", "", 1, B + "basalt", ["vs llama.cpp", "對照 llama.cpp"], ["Fastest in every case; precision differs", "各情境最快；精度與基準不同"]], ["magnitude", "Magnitude", "", 1, B + "magnitude", ["vs llama.cpp", "對照 llama.cpp"], ["Faster; Gemma first word slower at 5 × 16K", "加速；Gemma 併發 5、16K 首字較慢"]]]],
    ["Speed-up techniques", "加速技術", [["optimize", "Acceleration combo", "加速組合", 1, "stress-test-pro6000-q4km.html#ot", ["vs standard settings", "對照標準設定"]], ["eagle4", "EAGLE-4", "", 1, B + "eagle4", ["vs no draft model", "對照未使用草稿模型"]], ["lmcache", "LMCache", "", 1, Q + "ot-engines-lmcache", ["vs no cache", "對照無快取"]], ["rocm", "AMD ROCm", "", 1, "", ["vs Vulkan", "對照 Vulkan"]], ["", "Speed-up set · Inkling", "加速組合・Inkling", 0, B + "inkling-opt"], ["", "aiDAPTIV", "", 0, B + "aidaptiv"]]],
    ["Deployment", "部署", [["dynamo", "NVIDIA Dynamo", "", 1, B + "dynamo", ["vs taking turns", "對照輪流分派"]], ["litellm", "LiteLLM", "", 1, "", ["vs one machine", "對照單一機器"]], ["rayserve", "Ray Serve", "", 1, "", ["vs 2 copies always on", "對照固定 2 個副本"]]]],
    ["Memory & MoE", "記憶體與 MoE", [["colibri", "Colibri", "", 1, "", ["vs llama.cpp", "對照 llama.cpp"]]]],
    ["Model validation", "模型驗測", [["glimmer", "Muse Glimmer 30B", "", 1, B + "glimmer", ["First word at 5 × 16K: 13.48 s; Gemma 4 26B 8.8 s", "併發 5、16K 首字 13.48 秒；Gemma 4 26B 8.8 秒"]], ["", "Model comparison", "模型比較", 0, B + "models"], ["", "Machine comparison", "工具與機型比較", 0, B + "tier"]]]];
  var CSS = ".al{margin:18px 0 48px;text-align:left;grid-column:1/-1;width:100%}.al small.zhs{margin:0;font-size:inherit;color:inherit}" +
    ".al-cat{margin:34px 0 8px;font-size:24px;color:var(--gold,#d6b26b)}.al>section:first-child .al-cat{margin-top:0}.al-cat b{margin-left:8px}" +
    ".al-speed{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 20px;margin:0 0 4px;padding:14px 18px;border:1px solid var(--gold,#d6b26b);border-radius:8px!important;color:#f3efe5;text-decoration:none;font-weight:700;font-size:18px}" +
    ".al-r{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.3fr) minmax(0,1.3fr) 1.5em;gap:4px 18px;align-items:center;width:100%;padding:16px 12px;background:none;border:0;border-bottom:1px solid rgba(243,239,229,.12);color:#f3efe5;font:inherit;font-size:16px;text-align:left;cursor:pointer}" +
    ".al-r>b{font-size:19px}.al-r>i{font-style:normal;color:#98a0ad;text-align:right}.al-r:hover,.al-r[aria-expanded=true]{background:rgba(216,199,121,.08)}.al-r[aria-expanded=true]>i{transform:rotate(180deg);text-align:left}" +
    ".al-n{font-size:22px;font-weight:800;color:#6fdc9a;margin-right:8px}.al-n.bad,.al-w{color:#ef8f78}.al-base{display:block;margin-top:2px;color:#a3a9b5;font-size:16px}" +
    ".al-q{margin:10px 0 22px}.al-qt{margin:0 0 12px;font-size:18px;font-weight:700}.al-qg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,500px),1fr));gap:18px}.al-qp{min-width:0;padding:16px;border:1px solid rgba(243,239,229,.18);border-radius:8px!important}.al-qp h3{margin:0 0 8px;font-size:21.33px}.al-qp svg text{fill:#c9ccd3;font-size:16px}" +
    ".al-qp table{width:100%;border-collapse:collapse;font-size:16px}.al-qp th,.al-qp td{padding:7px 4px;text-align:right;border-bottom:1px solid rgba(243,239,229,.1)}.al-qp th:first-child,.al-qp td:first-child{text-align:left}.al-qp th{color:#a3a9b5;font-weight:600}.al-qp td i{display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:50%!important}.al-qm{color:#a3a9b5}.al-x{color:#ef8f78}.al-q details{margin-top:12px;font-size:16px}.al-q summary{cursor:pointer;font-weight:700}" +
    "@media(max-width:700px){.al-qp{padding:12px 8px}.al-qp th:nth-child(4),.al-qp td:nth-child(4){display:none}}" +
    ".al-s{display:block;font-weight:700}.al-v{display:block;margin-top:2px;color:#a3a9b5}.al-bl{margin:0 0 10px;font-size:16px;color:#c9ccd3}.al-bl summary{cursor:pointer}.al-bl p{margin:6px 0 0}" +
    ".al-pick{display:none;flex-wrap:wrap;gap:12px;padding:14px 12px 20px;background:rgba(216,199,121,.08);border-bottom:1px solid rgba(243,239,229,.12)}.al-r[aria-expanded=true]+.al-pick{display:flex}" +
    ".al-pick>*{flex:1 1 240px;max-width:360px;padding:14px 18px;border:1px solid rgba(216,199,121,.7);border-radius:8px!important;color:#f3efe5;text-decoration:none;font-size:18px;font-weight:700}.al-pick>a:hover{background:#d4bb6a;color:#14171c}.al-pick>span{border-style:dashed;opacity:.45}" +
    "@media(max-width:700px){.al-r{grid-template-columns:minmax(0,1fr) 1.5em}.al-r>b{grid-column:1}.al-r>span{grid-column:1/-1}.al-r>i{grid-column:2;grid-row:1}}";
  var box;
  function row(E, it) {
    var k = it[0], x = E[k], c = x && (x.chips || [])[0];
    var gain = x && x.list_gain ? '<span class="al-w">' + bi(x.list_gain[0], x.list_gain[1]) + "</span>" : c ? '<span class="al-n' + (c.good ? "" : " bad") + '">' + c.v + "</span>" + bi(c.en, c.zh) : x ? bi("Testing", "測試中") : "—";
    var con = x ? (x.list_con ? bi(x.list_con[0], x.list_con[1]) : bi(x.points[0][2], x.points[0][3])) : bi("Measured data only", "僅實測數據");
    var pick = function (href, en, zh, none, nz) { return href ? '<a href="' + href + '">' + bi(en + " →", zh + " →") + "</a>" : "<span>" + bi(none, nz) + "</span>"; };
    return '<button type="button" class="al-r" aria-expanded="false"><b>' + (it[2] ? bi(it[1], it[2]) : it[1]) + "</b><span>" + gain + (it[5] ? '<span class="al-base">' + bi(it[5][0], it[5][1]) + "</span>" : "") + "</span><span>" + (it[6] ? '<span class="al-s">' + bi(it[6][0], it[6][1]) + '</span><span class="al-v">' + con + "</span>" : con) + '</span><i aria-hidden="true">▾</i></button><div class="al-pick">' +
      pick(it[3] ? k + "-report.html" : "", "Research report", "研究報告", "No report", "尚無報告") + pick(it[4], "Benchmark data", "實測數據", "No data page yet", "尚無數據頁") + "</div>";
  }

  /* David 2026-12-14 (reader feedback, R&D formula): one panel per model; speed and quality side by side; models are never compared with each other */
  var ENG = [["llama", "llama.cpp", "#c9ccd3", "Q4_K_M"], ["basalt", "Basalt", "#6fdc9a", "NVFP4"], ["vllm", "vLLM", "#6fb7ff", ""], ["maya", "Project Maya", "#f2c14e", "Q4_K_M"], ["magnitude", "Magnitude", "#d99bff", "NVFP4*"], ["tensorfold", "TensorFold", "#ff9f6e", "NVFP4"], ["sglang", "SGLang", "#5fd6d6", "BF16"], ["kyojin", "Kyojin", "#ef8f78", "EXL3"]];
  var QM = [["inkling", "Inkling 2 Mini", { vllm: "NVFP4" }], ["gemma26", "Gemma 4 26B", { vllm: "BF16" }]];
  function qRows(D, m) {
    var rows = D.rows.filter(function (r) { return r.model === m; });
    var base = rows.filter(function (r) { return r.engine === "llama"; })[0];
    var score = D.score[m], need = .85 * score.llama;
    return ENG.map(function (e) {
      var r = rows.filter(function (x) { return x.engine === e[0]; })[0];
      if (!r) return null;
      /* each engine against llama.cpp on the card it ran on */
      var b = r.card === base.card ? base.cells : D.baseline_gpu2[m], keys = Object.keys(base.cells);
      var x = Math.exp(keys.reduce(function (s, k) { return s + Math.log(r.cells[k].total / b[k].total); }, 0) / keys.length);
      var q = score[e[0]] == null ? null : score[e[0]];
      return { key: e[0], name: e[1], color: e[2], prec: (QM.filter(function (z) { return z[0] === m; })[0][2][e[0]]) || e[3], x: x, q: q, bad: q != null && q < need };
    }).filter(Boolean);
  }
  function qPlot(rows, w) {
    var h = 300, l = 46, r = 14, t = 14, bt = 46;
    var pts = rows.filter(function (p) { return p.q != null; });
    var xmax = Math.ceil(Math.max.apply(null, pts.map(function (p) { return p.x; })) + .4), ymin = Math.floor((Math.min.apply(null, pts.map(function (p) { return p.q; })) - 4) / 10) * 10;
    var X = function (v) { return l + v / xmax * (w - l - r); }, Y = function (v) { return t + (100 - v) / (100 - ymin) * (h - t - bt); };
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="speed and correct answers">';
    for (var i = 1; i <= xmax; i++) s += '<line x1="' + X(i) + '" y1="' + t + '" x2="' + X(i) + '" y2="' + (h - bt) + '" stroke="rgba(243,239,229,.1)"/><text x="' + X(i) + '" y="' + (h - bt + 18) + '" text-anchor="middle">' + i + "×</text>";
    for (var v = ymin; v <= 100; v += (100 - ymin > 40 ? 20 : 10)) s += '<line x1="' + l + '" y1="' + Y(v) + '" x2="' + (w - r) + '" y2="' + Y(v) + '" stroke="rgba(243,239,229,.1)"/><text x="' + (l - 8) + '" y="' + (Y(v) + 6) + '" text-anchor="end">' + v + "</text>";
    s += '<text x="' + (l + (w - l - r) / 2) + '" y="' + (h - 6) + '" text-anchor="middle">' + (document.documentElement.getAttribute("data-lang") === "zh" ? "速度倍數（右＝快）・答對 /100（上＝好）" : "speed × (right) · correct /100 (up)") + "</text>";
    pts.forEach(function (p) { s += '<circle cx="' + X(p.x) + '" cy="' + Y(p.q) + '" r="6" fill="' + p.color + '"' + (p.bad ? ' opacity=".5"' : "") + "><title>" + p.name + " · " + p.x.toFixed(2) + "× · " + p.q + "/100</title></circle>"; });
    return s + "</svg>";
  }
  function quality(sec) {
    var host = document.createElement("div"); host.className = "al-q"; sec.insertBefore(host, sec.children[1]);
    fetch("data/AISO_PRO6000_engines_20261214.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (D) {
      var draw = function () {
        host.innerHTML = '<p class="al-qt">' + bi("Speed and quality, one model at a time", "速度與品質並列，一次看一個模型") + '</p><div class="al-qg">' + QM.map(function (m) {
          var rows = qRows(D, m[0]);
          return '<div class="al-qp"><h3>' + m[1] + '</h3><div class="al-qc"></div><table><thead><tr><th>' + bi("Engine", "引擎") + "</th><th>" + bi("Speed", "速度") + "</th><th>" + bi("Correct", "答對") + "</th><th>" + bi("Precision", "精度") + "</th><th>" + bi("Combined", "綜合") + "</th></tr></thead><tbody>" +
            rows.map(function (p) {
              var q = p.q == null ? bi("Retest", "待重測") : p.q;
              var c = p.q == null ? bi("Pending", "待測") : p.bad ? '<b class="al-x">' + bi("Unusable", "不可用") + "</b>" : (p.x * p.q / 100).toFixed(2);
              return "<tr><td><i style=\"background:" + p.color + '"></i>' + p.name + (p.key === "llama" ? " " + bi("(baseline)", "（基準）") : "") + "</td><td>" + p.x.toFixed(2) + "×</td><td>" + q + "</td><td>" + p.prec + '</td><td class="al-qm">' + c + "</td></tr>";
            }).join("") + (m[0] === "inkling" ? "<tr><td>SGLang</td><td colspan=\"4\">" + bi("Not supported", "不支援") + "</td></tr>" : "") + "</tbody></table></div>";
        }).join("") + "</div><details><summary>" + bi("How to read", "計算方式與備註") + "</summary><ul><li>" + bi("Speed: geometric mean of total output over 1 and 5 users × 4K / 8K / 16K, against llama.cpp on the same card.", "速度倍數：1 人、5 人 × 4K／8K／16K 六格總輸出相對同卡 llama.cpp 之幾何平均。") + "</li><li>" + bi("Correct: 100 questions (HumanEval+ 50, MBPP+ 30, bug fixing 12, long text 8).", "答對：100 題（HumanEval+ 50、MBPP+ 30、修錯 12、長文 8）。") + "</li><li>" + bi("Combined = speed × correct ÷ 100. Below 85% of the baseline's correct answers: unusable at any speed.", "綜合值＝速度倍數 × 答對數 ÷ 100。答對低於基準 85% 者，不論速度一律標不可用。") + "</li><li>" + bi("Never compare combined values across the two models. NVFP4* is partial.", "綜合值不跨模型比較。NVFP4* 為部分層使用。") + "</li><li>" + bi("Inkling baseline scored 80: 17 answers were cut off at the 2,048 limit. Differences of 2–3 answers count as level.", "Inkling 基準答對 80 題，其中 17 題於 2048 上限截斷；相差 2～3 題視為同級。") + "</li><li>" + bi("Up to 5 users only; how many people one machine serves: pending.", "僅量至 5 人；一台機器可服務幾人：待測。") + "</li></ul></details>";
        var all = host.querySelectorAll(".al-qc");
        QM.forEach(function (m, i) { all[i].innerHTML = qPlot(qRows(D, m[0]), Math.max(280, all[i].clientWidth || 320)); });
      };
      draw();
      var last = window.innerWidth; window.addEventListener("resize", function () { if (window.innerWidth !== last) { last = window.innerWidth; draw(); } });
      new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    }).catch(function () { host.innerHTML = ""; });
  }
  /* put the list into a host element; the same element is reused when the page redraws itself */
  window.aisoList = function (host) {
    if (!host) return;
    if (box) { host.appendChild(box); return; }
    var style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
    box = document.createElement("div"); box.className = "al"; host.appendChild(box);
    box.addEventListener("click", function (e) { var b = e.target.closest(".al-r"); if (b) b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true"); });
    fetch("data/research-examples.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (E) {
      box.innerHTML = CATS.map(function (c, i) {
        return '<section id="al-' + i + '"><h2 class="al-cat">' + bi(c[0], c[1]) + " <b>" + c[2].length + "</b></h2>" + (i ? "" : '<div class="al-bl"><details><summary>' + bi("Baseline: PRO 6000 · llama.cpp · Inkling 2 Mini / Gemma 4 26B · Q4_K_M ⓘ", "基準：PRO 6000・llama.cpp・Inkling 2 Mini／Gemma 4 26B・Q4_K_M ⓘ") + "</summary><p>" + bi("Baseline = one RTX PRO 6000 (96 GB) · llama.cpp · Inkling 2 Mini and Gemma 4 26B · Q4_K_M (KV f16) · 1 and 5 users × 4K/8K/16K input · 1,024 output · median of 3 · prefix cache off. Every engine in the side-by-side table is compared with this baseline on the same card; each row below names its own.", "基準＝RTX PRO 6000 單卡（96 GB）・llama.cpp・Inkling 2 Mini 與 Gemma 4 26B・Q4_K_M（KV f16）・1 人／5 人 × 輸入 4K／8K／16K・輸出 1024・3 次取中位數・前綴快取關閉。總表各引擎皆與同一張卡上的此基準比較；下列各項另標自己的對照。") + "</p><p>" + bi("llama.cpp (baseline): still competitive for one user with short input. vLLM: clearly faster with long input and more users, slower for one user at 4K; BF16 for Gemma, about 3× the video memory.", "llama.cpp（基準）：1 人、短輸入仍具競爭力。vLLM：長輸入、多人時明顯較快，1 人 4K 較慢；Gemma 用 BF16，顯存約 3 倍。") + "</p></details><p>" + bi("Best for high concurrency: pending (10+ users not measured).", "適合高併發：待測（10 人以上尚未量測）。") + "</p></div>" + "") + (i ? "" : host.classList.contains("br-list") ? '<a class="al-speed" href="' + B + 'engines">' + bi("Inference engines, side by side", "推論引擎比較") + "<span>" + bi("Speed, first word and answers →", "速度、首字與能力 →") + "</span></a>" : '<a class="al-speed" href="' + B + 'engines">' + bi("Inference engines, side by side", "推論引擎比較") + "<span>" + bi("Speed, first word and answers →", "速度、首字與能力 →") + "</span></a>" + '<a class="al-speed" href="engine-speed.html">' + bi("Engine speed, side by side", "推論引擎速度比較") + "<span>" + bi("Same card, same model, same prompts →", "同卡、同模型、同提示 →") + "</span></a>") + c[2].map(function (it) { return row(E, it); }).join("") + "</section>";
      }).join("");
      quality(box.querySelector("#al-4"));
    }).catch(function () { box.innerHTML = "<p>" + bi("Could not load the list", "清單載入失敗") + "</p>"; });
  };
})();
