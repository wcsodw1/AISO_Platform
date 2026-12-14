/* David 2026-12-14 「兩邊進來同一個介面 點進去類型可選 report or benchmark result」: Research (by category) and Benchmark Result > B Optimize draw this one list.
   A row opens a choice of research report or measured data. Figures and conclusions come from data/research-examples.json. */
(function () {
  var bi = function (en, zh) { return '<span class="lg-en">' + en + '</span><small class="zhs" data-lg="1">' + zh + "</small>"; };
  var Q = "stress-test-pro6000-q4km.html?data=1#", B = "benchmark-result.html#";
  /* [key in research-examples.json, name en, name zh, has report, measured data page] */
  var CATS = [
    ["Inference engines", "推論引擎", [["sglang", "SGLang", "", 1, Q + "ot-engines-sglang", ["vs SGLang with reuse off", "對照 SGLang 未開重用"]], ["maya", "Project Maya", "", 1, B + "maya-inkling", ["vs llama.cpp", "對照 llama.cpp"]], ["tensorfold", "TensorFold", "", 1, Q + "ot-engines-tensorfold", ["vs llama.cpp", "對照 llama.cpp"]], ["gufo", "gufo", "", 1, B + "gufo", ["vs llama.cpp (AMD mini PC)", "對照 llama.cpp（AMD 迷你電腦）"]], ["kyojin", "Kyojin", "", 1, B + "kyojin", ["vs llama.cpp", "對照 llama.cpp"]], ["basalt", "Basalt", "", 1, B + "basalt", ["vs llama.cpp", "對照 llama.cpp"]], ["magnitude", "Magnitude", "", 1, B + "magnitude", ["vs llama.cpp", "對照 llama.cpp"]]]],
    ["Speed-up techniques", "加速技術", [["optimize", "Acceleration combo", "加速組合", 1, "stress-test-pro6000-q4km.html#ot", ["vs standard settings", "對照標準設定"]], ["eagle4", "EAGLE-4", "", 1, B + "eagle4", ["vs no draft model", "對照未使用草稿模型"]], ["lmcache", "LMCache", "", 1, Q + "ot-engines-lmcache", ["vs no cache", "對照無快取"]], ["rocm", "AMD ROCm", "", 1, "", ["vs Vulkan", "對照 Vulkan"]], ["", "Speed-up set · Inkling", "加速組合・Inkling", 0, B + "inkling-opt"], ["", "aiDAPTIV", "", 0, B + "aidaptiv"]]],
    ["Deployment", "部署", [["dynamo", "NVIDIA Dynamo", "", 1, B + "dynamo", ["vs taking turns", "對照輪流分派"]], ["litellm", "LiteLLM", "", 1, "", ["vs one machine", "對照單一機器"]], ["rayserve", "Ray Serve", "", 1, "", ["vs 2 copies always on", "對照固定 2 個副本"]]]],
    ["Memory & MoE", "記憶體與 MoE", [["colibri", "Colibri", "", 1, "", ["vs llama.cpp", "對照 llama.cpp"]]]],
    ["Model validation", "模型驗測", [["glimmer", "Muse Glimmer 30B", "", 1, B + "glimmer", ["vs Gemma 4 26B", "對照 Gemma 4 26B"]], ["", "Model comparison", "模型比較", 0, B + "models"], ["", "Machine comparison", "工具與機型比較", 0, B + "tier"]]]];
  var CSS = ".al{margin:18px 0 48px;text-align:left;grid-column:1/-1;width:100%}.al small.zhs{margin:0;font-size:inherit;color:inherit}" +
    ".al-cat{margin:34px 0 8px;font-size:24px;color:var(--gold,#d6b26b)}.al>section:first-child .al-cat{margin-top:0}.al-cat b{margin-left:8px}" +
    ".al-speed{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 20px;margin:0 0 4px;padding:14px 18px;border:1px solid var(--gold,#d6b26b);border-radius:8px!important;color:#f3efe5;text-decoration:none;font-weight:700;font-size:18px}" +
    ".al-r{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.3fr) minmax(0,1.3fr) 1.5em;gap:4px 18px;align-items:center;width:100%;padding:16px 12px;background:none;border:0;border-bottom:1px solid rgba(243,239,229,.12);color:#f3efe5;font:inherit;font-size:16px;text-align:left;cursor:pointer}" +
    ".al-r>b{font-size:19px}.al-r>i{font-style:normal;color:#98a0ad;text-align:right}.al-r:hover,.al-r[aria-expanded=true]{background:rgba(216,199,121,.08)}.al-r[aria-expanded=true]>i{transform:rotate(180deg);text-align:left}" +
    ".al-n{font-size:22px;font-weight:800;color:#6fdc9a;margin-right:8px}.al-n.bad,.al-w{color:#ef8f78}.al-base{display:block;margin-top:2px;color:#a3a9b5;font-size:16px}" +
    ".al-pick{display:none;flex-wrap:wrap;gap:12px;padding:14px 12px 20px;background:rgba(216,199,121,.08);border-bottom:1px solid rgba(243,239,229,.12)}.al-r[aria-expanded=true]+.al-pick{display:flex}" +
    ".al-pick>*{flex:1 1 240px;max-width:360px;padding:14px 18px;border:1px solid rgba(216,199,121,.7);border-radius:8px!important;color:#f3efe5;text-decoration:none;font-size:18px;font-weight:700}.al-pick>a:hover{background:#d4bb6a;color:#14171c}.al-pick>span{border-style:dashed;opacity:.45}" +
    "@media(max-width:700px){.al-r{grid-template-columns:minmax(0,1fr) 1.5em}.al-r>b{grid-column:1}.al-r>span{grid-column:1/-1}.al-r>i{grid-column:2;grid-row:1}}";
  var box;
  function row(E, it) {
    var k = it[0], x = E[k], c = x && (x.chips || [])[0];
    var gain = x && x.list_gain ? '<span class="al-w">' + bi(x.list_gain[0], x.list_gain[1]) + "</span>" : c ? '<span class="al-n' + (c.good ? "" : " bad") + '">' + c.v + "</span>" + bi(c.en, c.zh) : x ? bi("Testing", "測試中") : "—";
    var con = x ? (x.list_con ? bi(x.list_con[0], x.list_con[1]) : bi(x.points[0][2], x.points[0][3])) : bi("Measured data only", "僅實測數據");
    var pick = function (href, en, zh, none, nz) { return href ? '<a href="' + href + '">' + bi(en + " →", zh + " →") + "</a>" : "<span>" + bi(none, nz) + "</span>"; };
    return '<button type="button" class="al-r" aria-expanded="false"><b>' + (it[2] ? bi(it[1], it[2]) : it[1]) + "</b><span>" + gain + (it[5] ? '<span class="al-base">' + bi(it[5][0], it[5][1]) + "</span>" : "") + "</span><span>" + con + '</span><i aria-hidden="true">▾</i></button><div class="al-pick">' +
      pick(it[3] ? k + "-report.html" : "", "Research report", "研究報告", "No report", "尚無報告") + pick(it[4], "Benchmark data", "實測數據", "No data page yet", "尚無數據頁") + "</div>";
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
        return '<section id="al-' + i + '"><h2 class="al-cat">' + bi(c[0], c[1]) + " <b>" + c[2].length + "</b></h2>" + (i ? "" : host.classList.contains("br-list") ? '<a class="al-speed" href="' + B + 'engines">' + bi("Inference engines, side by side", "推論引擎比較") + "<span>" + bi("Speed, first word and answers →", "速度、首字與能力 →") + "</span></a>" : '<a class="al-speed" href="' + B + 'engines">' + bi("Inference engines, side by side", "推論引擎比較") + "<span>" + bi("Speed, first word and answers →", "速度、首字與能力 →") + "</span></a>" + '<a class="al-speed" href="engine-speed.html">' + bi("Engine speed, side by side", "推論引擎速度比較") + "<span>" + bi("Same card, same model, same prompts →", "同卡、同模型、同提示 →") + "</span></a>") + c[2].map(function (it) { return row(E, it); }).join("") + "</section>";
      }).join("");
    }).catch(function () { box.innerHTML = "<p>" + bi("Could not load the list", "清單載入失敗") + "</p>"; });
  };
})();
