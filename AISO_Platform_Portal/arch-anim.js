/* David 2026-12-14 「請都用動畫配文字描述」: every Without / With architecture diagram moves, and three numbered lines light up in step.
   Lines 1 and 2 are written here from what the diagram shows; line 3 is the page's own sentence under the diagram (moved, not repeated). */
(function () {
  var page = location.pathname.split("/").pop().replace(/^_t_/, "").replace(/-report\.html$/, "");
  var U = "Users send the <b>same long file</b>", UZ = "使用者送出<b>同一份長文件</b>";
  var ask = ["Users <b>ask</b>", "使用者<b>提出請求</b>", ["Users"], [0]];
  function box(en, zh, name) { return [en, zh, [name], []]; }
  /* each step: [english, chinese, texts inside the boxes to light, connector indexes (negative = run backwards)] ; third entry of a side = [boxes, connectors] for the page's sentence */
  var S = {
    dynamo: [[[U, UZ, ["Users"], [0]], ["Dynamo does <b>not look at memory</b>", "Dynamo <b>未考量快取</b>，依序輪流分派", ["Dynamo"], [1, 2]], [["GPU B"], [2]]],
             [[U, UZ, ["Users"], [0]], ["Dynamo first <b>looks at memory</b>", "Dynamo 先<b>查詢快取位置</b>", ["Dynamo"], []], [["GPU A"], [1]]]],
    reuse: [[["Users send the <b>same opening text</b>", "使用者送出<b>相同的開頭文字</b>", ["Users"], [0]], box("Same engine, reuse <b>off</b>", "同一引擎、<b>重用關</b>", "reuse switched off"), [["Reads it again"], [0]]],
             [["Users send the <b>same opening text</b>", "使用者送出<b>相同的開頭文字</b>", ["Users"], [0]], box("Reuse <b>on</b>", "<b>重用開</b>", "reuse switched on"), [["Reads it once"], [0]]]],
    sglang: [[["<b>38 users</b> at peak on two cards", "尖峰 <b>38 人</b>同時使用兩張卡", ["Users"], [0]], box("Baseline: <b>llama.cpp Q4_K_M</b>", "基準：<b>llama.cpp Q4_K_M</b>", "Q4_K_M, 2 cards"), [["Peak: 50.6 s"], [0]]],
             [["<b>38 users</b> at peak on two cards", "尖峰 <b>38 人</b>同時使用兩張卡", ["Users"], [0]], box("<b>SGLang BF16</b>, reuse off", "<b>SGLang BF16</b>，關閉重用", "BF16, 2 cards"), [["Peak: 21.1 s"], [0]]]],
    lmcache: [[["The <b>same prompt</b> arrives", "<b>同一段提示</b>輸入", ["Users"], [0]], box("The KV cache is kept in <b>GPU memory only</b>", "KV 快取<b>只放在 GPU 記憶體</b>", "KV cache: GPU memory only"), [["Cache thrown away"], []]],
              [["The <b>same prompt</b> arrives", "<b>同一段提示</b>輸入", ["Users"], [0]], ["The KV cache is <b>saved</b> to CPU / SSD", "KV 快取<b>存到 CPU／SSD</b>", ["LMCache", "CPU / SSD"], [1]], [["CPU / SSD"], [-1]]]],
    eagle4: [[["Users send a request", "使用者送出請求", ["Users"], [0]], box("The big model writes <b>every word itself</b>", "大模型<b>每個詞皆自行生成</b>", "One word per step"), [["One word per step"], []]],
             [["Users send a request", "使用者送出請求", ["Users"], [0]], ["EAGLE-4 <b>guesses ahead</b>", "EAGLE-4 <b>先預測後續詞彙</b>", ["EAGLE-4"], [1]], [["Big model"], [1]]]],
    optimize: [[["Users send a request", "使用者送出請求", ["Users"], [0]], box("The big model writes <b>every word itself</b>", "大模型<b>每個字皆自行生成</b>", "One word per step"), [["One word per step"], []]],
               [["Users send a request", "使用者送出請求", ["Users"], [0]], ["The MTP helper <b>guesses the next words</b>", "MTP 輔助模型<b>先預測後續字詞</b>", ["MTP helper"], [1]], [["Big model"], [1]]]],
    colibri: [[["Users send a request", "使用者送出請求", ["Users"], [0]], box("The <b>whole model</b> sits on the graphics card", "<b>整個模型</b>放在顯示卡上", "Graphics card"), [["Graphics card"], []]],
              [["Users send a request", "使用者送出請求", ["Users"], [0]], ["The card keeps only the <b>busy parts</b>", "顯示卡只放<b>常用部分</b>", ["Graphics card"], [0]], [["Main memory"], [1]]]],
    litellm: [[["Three applications send requests", "三個應用程式送出請求", ["Office AI"], []], ["Each one connects to <b>every machine</b>", "每個應用程式皆須<b>分別連接各機器</b>", [], [0, 1, 2, 3, 4, 5]], [[], [0, 1, 2, 3, 4, 5]]],
              [["Three applications send requests", "三個應用程式送出請求", ["Office AI"], [0, 1, 2]], ["All of them reach <b>one gateway</b>", "全部連接至<b>同一個閘道</b>", ["LiteLLM"], [0, 1, 2]], [["LiteLLM"], [3, 4]]]],
    basalt: [[ask, box("<b>llama.cpp</b> loads a GGUF model file", "<b>llama.cpp</b> 載入 GGUF 模型檔", "llama.cpp")], [ask, box("<b>Basalt</b> loads its own .basalt file, made for Blackwell", "<b>Basalt</b> 載入專用的 .basalt 檔（為 Blackwell 設計）", "Basalt")]],
    gufo: [[ask, box("<b>llama.cpp</b> runs a GGUF file on Vulkan", "<b>llama.cpp</b> 以 Vulkan 執行 GGUF 模型檔", "llama.cpp")], [ask, box("<b>gufo</b> runs the same file with its own GPU code", "<b>gufo</b> 以自有 GPU 程式執行相同模型檔", "gufo")]],
    kyojin: [[ask, box("<b>llama.cpp</b> loads the <b>GGUF Q4_K_M</b> file", "<b>llama.cpp</b> 載入 <b>GGUF Q4_K_M</b> 模型檔", "llama.cpp")], [ask, box("<b>Kyojin</b> loads the same model as <b>EXL3 4.1 bit</b>", "<b>Kyojin</b> 載入同一模型之 <b>EXL3 4.1 bit</b> 檔", "Kyojin (ExLlamaV3)")]],
    magnitude: [[ask, box("<b>llama.cpp</b> loads the Q4_K_M model file", "<b>llama.cpp</b> 載入 Q4_K_M 模型檔", "llama.cpp")], [ask, box("<b>Magnitude</b> loads the same file and <b>converts the expert layers to NVFP4</b>", "<b>Magnitude</b> 載入相同模型檔，並<b>將專家層轉為 NVFP4</b>", "Magnitude")]],
    glimmer: [[ask, box("<b>llama.cpp</b> loads a reference model", "<b>llama.cpp</b> 載入對照模型", "llama.cpp")], [ask, box("<b>llama.cpp</b> loads Muse Glimmer 30B", "<b>llama.cpp</b> 載入 Muse Glimmer 30B", "llama.cpp")]],
    maya: [[ask, box("<b>llama.cpp</b>, our usual engine, loads the model", "<b>llama.cpp</b>（常用引擎）載入模型", "llama.cpp")], [ask, box("<b>Maya</b> loads the same model file", "<b>Maya</b> 載入同一個模型檔", "Maya")]],
    rocm: [[ask, box("<b>llama.cpp</b> runs the model", "<b>llama.cpp</b> 執行模型", "llama.cpp")], [ask, box("<b>llama.cpp</b> runs the same model", "<b>llama.cpp</b> 執行同一個模型", "llama.cpp")]],
    tensorfold: [[ask, box("<b>llama.cpp</b> loads a GGUF model file", "<b>llama.cpp</b> 載入 GGUF 模型檔", "llama.cpp")], [ask, box("<b>TensorFold</b> loads its own model file", "<b>TensorFold</b> 載入自有格式模型檔", "TensorFold")]]
  }[page];
  var RAY = page === "rayserve";
  if (!S && !RAY) return;
  var NS = "http://www.w3.org/2000/svg", still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = document.createElement("style");
  css.textContent = "main.lr :is(p,li,td,.pa-s) small.zhs,main.lr li span.zhs{white-space:normal!important;overflow-wrap:anywhere}main.lr .lr-vs .lr-side{min-width:0}@media(min-width:901px){main.lr .lr-vs{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}" +
    ".aa-steps{list-style:none;margin:14px 0 0;padding:0;counter-reset:aa;display:grid;gap:6px}" +
    ".aa-steps li{counter-increment:aa;display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start;padding:8px 10px;border:1px solid transparent;border-radius:8px!important;font-size:17px;line-height:1.5;color:#cfc7b4;transition:background .25s,border-color .25s,color .25s}" +
    ".aa-steps li:before{content:counter(aa);display:flex;align-items:center;justify-content:center;width:26px;height:26px;border:1px solid rgba(214,178,107,.6);border-radius:6px;color:var(--gold,#d6b26b);font-weight:800;font-size:15px}" +
    ".aa-steps li b{color:var(--gold,#d6b26b);font-weight:800}.aa-steps li small.zhs{font-size:17px;color:inherit;white-space:normal}" +
    ".aa-steps li.on{background:rgba(214,178,107,.13);border-color:var(--gold,#d6b26b);color:#f3efe5}.aa-steps li.on:before{background:var(--gold,#d6b26b);color:#1b1712}" +
    "main.lr .lr-svg rect.aa-on{stroke:var(--gold,#d6b26b);stroke-width:5;stroke-dasharray:none}";
  document.head.appendChild(css);
  /* Ray Serve has its own 12 s drawing: the same numbered lines, lit by the drawing's clock instead of the caption inside the picture */
  if (RAY) {
    var R = [[[0, 3, "Few users: GPU 7 is idle but <b>still held</b>", "低負載：GPU 7 閒置，仍<b>持續占用</b>"], [3, 9, "Busy: 2 <b>fixed</b> copies; a 3rd needs a person", "高負載：<b>固定</b> 2 個副本，增加副本須人工處理"], [9, 12, "Quiet again: both copies <b>keep running</b>", "低負載：2 個副本<b>仍持續啟用</b>"]],
             [[0, 3, "Few users: <b>1 copy</b>", "低負載：<b>僅啟用 1 個副本</b>"], [3, 5, "Busy: copy 2 is <b>added by itself</b>", "高負載：<b>自動增加</b>第 2 副本"], [5, 9, "2 copies <b>share the work</b>", "2 個副本<b>共同處理</b>"], [9, 12, "Quiet again: copy 2 is <b>removed by itself</b> (76 s)", "低負載：<b>自動回收</b>第 2 副本（實測 76 秒）"]]];
    css.textContent += "main.lr .lab-en,main.lr .lab-zh{display:none!important}";
    var rays = [], add = function () {
      [].forEach.call(document.querySelectorAll("main .lr-vs > .lr-side"), function (side) {
        var svg = side.querySelector("svg.lr-svg"), i = side.classList.contains("lr-no") ? 0 : 1; if (side.dataset.aa || !svg) return; side.dataset.aa = "1";
        var ol = document.createElement("ol"); ol.className = "aa-steps"; ol.innerHTML = R[i].map(function (s) { return "<li><span>" + s[2] + '<small class="zhs">' + s[3] + "</small></span></li>"; }).join("");
        svg.after(ol); rays.push({ svg: svg, ol: ol, steps: R[i] });
      });
    };
    new MutationObserver(add).observe(document.querySelector("main"), { childList: true, subtree: true }); add();
    if (!still) setInterval(function () { rays.forEach(function (r) { var t = r.svg.getCurrentTime() % 12; r.steps.forEach(function (s, i) { r.ol.children[i].classList.toggle("on", t >= s[0] && t < s[1]); }); }); }, 250);
    return;
  }
  var done = [], step = 0;
  /* the smallest box that holds the label: that is the box the label belongs to */
  function boxOf(svg, label) {
    var t = [].filter.call(svg.querySelectorAll("text"), function (e) { return e.textContent === label; })[0]; if (!t) return null;
    var x = +t.getAttribute("x"), y = +t.getAttribute("y");
    return [].filter.call(svg.querySelectorAll("rect"), function (r) { var a = +r.getAttribute("x"), b = +r.getAttribute("y"); return x >= a && x <= a + +r.getAttribute("width") && y >= b && y <= b + +r.getAttribute("height"); })
      .sort(function (p, q) { return p.getAttribute("width") * p.getAttribute("height") - q.getAttribute("width") * q.getAttribute("height"); })[0] || null;
  }
  function dot(svg, d, back, colour) {
    var c = document.createElementNS(NS, "circle"); c.setAttribute("r", "6"); c.setAttribute("fill", colour);
    var m = document.createElementNS(NS, "animateMotion"); m.setAttribute("dur", "1.3s"); m.setAttribute("repeatCount", "indefinite"); m.setAttribute("path", d);
    if (back) { m.setAttribute("keyPoints", "1;0"); m.setAttribute("keyTimes", "0;1"); m.setAttribute("calcMode", "linear"); }
    c.appendChild(m); svg.appendChild(c); return c;
  }
  function build(side, spec) {
    var svg = side.querySelector("svg.lr-svg"), own = side.querySelector("p.lr-pt"); if (!svg || !own) return;
    var paths = svg.querySelectorAll("path"), colour = side.classList.contains("lr-no") ? "#e8a98c" : "#8fe0d4";
    var last = spec[2] || [spec[1][2], [0]];
    /* where the page's sentence already says what the middle line would, there are two lines only */
    var two = /^(colibri|optimize|eagle4|lmcache|litellm|maya|rocm)$/.test(page), mids = two ? [spec[0]] : [spec[0], spec[1]];
    if (two) last = [spec[1][2].concat(last[0]), spec[1][3].concat(last[1])];
    var texts = mids.map(function (s) { return s[0] + '<small class="zhs">' + s[1] + "</small>"; }).concat([own.innerHTML]);
    var marks = mids.map(function (s) { return [s[2], s[3]]; }).concat([last]).map(function (m) {
      return {
        boxes: m[0].map(function (n) { return boxOf(svg, n); }).filter(Boolean),
        dots: still ? [] : m[1].map(function (i) { var p = paths[Math.abs(i)]; if (!p) return null; var c = dot(svg, p.getAttribute("d"), i < 0, colour); c.style.display = "none"; return c; }).filter(Boolean)
      };
    });
    var ol = document.createElement("ol"); ol.className = "aa-steps"; ol.innerHTML = texts.map(function (t) { return "<li><span>" + t + "</span></li>"; }).join("");
    own.replaceWith(ol);
    done.push({ ol: ol, marks: marks });
    paint();
  }
  function paint() {
    if (still) return;
    done.forEach(function (d) {
      var at = step % d.marks.length;
      d.marks.forEach(function (m, i) { m.boxes.forEach(function (r) { r.classList.remove("aa-on"); }); m.dots.forEach(function (c) { c.style.display = "none"; }); d.ol.children[i].classList.toggle("on", i === at); });
      d.marks[at].boxes.forEach(function (r) { r.classList.add("aa-on"); }); d.marks[at].dots.forEach(function (c) { c.style.display = ""; });
    });
  }
  function scan() {
    [].forEach.call(document.querySelectorAll("main .lr-vs"), function (v) {
      [].forEach.call(v.querySelectorAll(":scope > .lr-side"), function (side, i) { if (S[i] && !side.dataset.aa && side.querySelector("svg.lr-svg") && side.querySelector("p.lr-pt")) { side.dataset.aa = "1"; build(side, S[i]); } });
    });
  }
  new MutationObserver(scan).observe(document.querySelector("main"), { childList: true, subtree: true });
  scan();
  if (!still) setInterval(function () { step = (step + 1) % 6; paint(); }, 2800);
})();
