/* Slot report, architecture part. David 2026-12-11: three tabs only (overview / general mix / heavy traffic), say clearly how mixed
   requests move to other slots and cards, less like a form, and every department square opens the use-case table in Customize.
   Text lives in data/slot-report.json `arch`; department mix and scenario categories come from data/input-token-public.json. */
window.SlotArch = function (A, host, done) {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var bi = function (en, zh) { return esc(en) + '<small class="zhs">' + esc(zh) + "</small>"; };
  var tx = function (x) { return bi(x[0], x[1]); };
  var badge = function (st) { return st.map(function (k) { return '<i class="sa-st st-' + k + '">' + tx(A.status[k]) + "</i>"; }).join(" "); };
  var para = function (x, cls) { return '<p class="' + (cls || "sa-p") + '">' + tx(x) + "</p>"; };
  var more = function (title, body) { return '<details class="sa-more"><summary>' + tx(title) + "</summary>" + body + "</details>"; };
  var lead = function (x) { return '<h3 class="sa-lead">' + tx(x) + "</h3>"; };
  var part = function (n, x) { return '<h4 class="sa-part"><b>' + n + "</b><span>" + tx(x) + "</span></h4>"; };
  var steps = function (list, from) { return '<ol class="sa-flow' + (from === undefined ? "" : ' two" style="counter-reset:s ' + from) + '">' + list.map(function (s) { return "<li><p>" + tx(s.t) + "</p>" + (s.st ? badge(s.st) : "") + "</li>"; }).join("") + "</ol>"; };
  var table = function (head, rows) { return '<div class="sa-scroll"><table class="sa-t"><thead><tr>' + head.map(function (c) { return "<th>" + tx(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; };
  var slug = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var KIND = ["writing", "info", "longdoc", "ops", "coding"];

  var css = document.createElement("style");
  css.textContent = [
    "#opArch small.zhs{white-space:normal}",
    "#opArch .sa-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}#opArch .sa-tabs button{cursor:pointer;font:700 17px inherit;padding:10px 22px;border:0;border-radius:999px;background:rgba(255,255,255,.05);color:#cfc7b4}#opArch .sa-tabs button[aria-selected=true]{background:#d8c779;color:#17150f}#opArch .sa-tabs small.zhs{display:inline;color:inherit}",
    "#opArch .sa-lead{font-size:26px;line-height:1.45;margin:0 0 26px;max-width:34em;color:#f3efe5}#opArch .sa-lead small.zhs{font-size:inherit;color:inherit}",
    "#opArch .sa-by{margin:-14px 0 28px;font-size:19px;line-height:1.9;color:#cfc7b4;max-width:46em}#opArch .sa-by small.zhs{display:inline;font-size:inherit;color:inherit}#opArch .sa-by a{color:inherit;text-decoration:underline;text-underline-offset:3px}#opArch .sa-by a.sa-go{color:#d8c779;font-weight:700;white-space:nowrap}#opArch .sa-by .c-long{color:#8fb4e0;font-weight:700}#opArch .sa-by .c-std{color:#8cc3a2;font-weight:700}",
    "#opArch .sa-who{margin:-10px 0 30px;max-width:46em}#opArch .sa-who .sa-h{font-weight:700;color:#f3efe5}#opArch .sa-who .sa-st{margin-right:14px}",
    "#opArch .sa-part{display:flex;align-items:center;gap:14px;font-size:21px;margin:56px 0 18px}#opArch .sa-part b{display:grid;place-items:center;width:38px;height:38px;border-radius:50%!important;background:rgba(216,199,121,.18);color:#d8c779;flex:none}",
    "#opArch .sa-p{margin:12px 0;font-size:17px;line-height:1.7;color:#e4dfd2}#opArch .sa-note{margin:12px 0;font-size:14px;line-height:1.6;color:#9a9485}",
    "#opArch .sa-flow{list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(4,1fr);gap:28px;padding:0;margin:0 0 36px}#opArch .sa-flow li{counter-increment:s;position:relative;margin:0;font-size:16px;line-height:1.6}#opArch .sa-flow li::before{content:counter(s);display:grid;place-items:center;width:46px;height:46px;margin-bottom:12px;border-radius:50%!important;background:#d8c779;color:#17150f;font-weight:800;font-size:21px}#opArch .sa-flow li:not(:last-child)::after{content:'\\2192';position:absolute;top:8px;right:-22px;color:#8d8676;font-size:22px}#opArch .sa-flow p{margin:0 0 8px}",
    "#opArch .sa-st{display:inline-block;font-style:normal;font-size:13px;white-space:nowrap;color:#9a9485}#opArch .sa-st small.zhs{display:inline;color:inherit}#opArch .sa-st::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:#6b665c}#opArch .st-m::before{background:#5f9b76}#opArch .st-c::before{background:#b9884f}#opArch .st-p::before{background:transparent;box-shadow:0 0 0 1px #b9a46a inset}",
    "#opArch .sa-pic{margin:34px 0 14px;font-size:24px;line-height:1.35;color:#f3efe5}#opArch .sa-pic small.zhs{display:inline;font-size:inherit;color:inherit}",
    "#opArch .sa-srv{margin:0 0 22px;border:1px solid rgba(255,255,255,.2);padding:16px 18px 18px}#opArch .sa-sh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 14px;font-size:22px;font-weight:800;color:#f3efe5}#opArch .sa-sh small.zhs{display:inline;font-size:inherit;color:inherit}#opArch .sa-sh em{font-style:normal;font-size:19px;color:#cfc7b4;white-space:nowrap}#opArch .sa-srv>div:last-child{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}",
    "#opArch .sa-gpu{background:rgba(160,190,225,.07);border:1px solid transparent;padding:14px 12px 12px;text-align:center;transition:background .15s}#opArch .sa-gpu:hover{background:rgba(160,190,225,.12)}#opArch .sa-gpu>b{display:block;font-size:17px;color:#f3efe5}#opArch .sa-gpu>.sa-model{display:block;margin:2px 0 10px;font-size:14px;font-weight:700;color:#7fae8f}#opArch .sa-gpu>span.sa-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px}#opArch .sa-gpu>small{display:block;margin-top:8px;font-size:14px;line-height:1.5;color:#a9a394}#opArch .sa-gpu>small small.zhs{display:inline;color:inherit}#opArch .sa-gpu>small.sa-foot{margin-top:2px;color:#d8c779}",
    "#opArch .sa-gpu.added{border:1px dashed rgba(255,255,255,.28)}#opArch .sa-gpu.spare{background:rgba(255,255,255,.025)}#opArch .sa-gpu.spare>b,#opArch .sa-gpu.spare>small{color:#6f6b62}#opArch .sa-gpu.borrowed{border-color:#6f8fb5}#opArch .sa-gpu.down{border-color:#8a5249;background:rgba(140,80,70,.12)}",
    "#opArch .sa-s{display:block;height:30px;background:rgba(255,255,255,.07);font:800 13px/30px sans-serif;text-align:center;white-space:nowrap;overflow:hidden;color:#e4dfd2;text-decoration:none}#opArch .sa-s small.zhs{display:inline;font-size:inherit;color:inherit}#opArch a.sa-s:hover,#opArch a.sa-s:focus-visible,#opArch a.sa-s.hi{filter:brightness(1.7)}",
    "#opArch .k-std{background:#3d6a50}#opArch .k-long{background:#3f5f8a}#opArch .sa-s.off{background:rgba(255,255,255,.04)}#opArch .sa-s.wide{grid-column:span 8}#opArch .sa-s.new{background:#d8c779;color:#17150f}#opArch .sa-empty{display:block;height:30px;line-height:30px;font-size:14px;color:#6f6b62}#opArch .sa-empty small.zhs{display:inline;color:inherit}",
    "#opArch .sa-legend{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 8px;font-size:15px;color:#cfc7b4}#opArch .sa-legend span{display:inline-flex;align-items:center;gap:8px}#opArch .sa-legend i{width:15px;height:15px}#opArch .sa-legend small.zhs{display:inline;color:inherit}",
    "#opArch .sa-queue{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:14px 18px;border-radius:14px;background:rgba(216,199,121,.07);font-size:15px}#opArch .sa-queue p{margin:0 12px 0 0}#opArch .sa-queue .sa-s{width:30px}",
    "#opArch .sa-nums{display:flex;flex-wrap:wrap;gap:18px 56px;margin:30px 0 6px}#opArch .sa-nums div{font-size:15px;color:#9a9485}#opArch .sa-nums .sa-big{display:block;font-size:38px;font-weight:800;line-height:1.3;color:#d8c779}#opArch .sa-nums small.zhs{display:inline;color:inherit}#opArch .sa-nums .sa-big *{font-size:inherit;color:inherit}",
    "#opArch .sa-more{margin:28px 0 0}#opArch .sa-more>summary{cursor:pointer;font-weight:700;color:#cfc7b4;padding:10px 0}#opArch .sa-more[open]>summary{color:#d8c779}",
    "#opArch .sa-pair{display:grid;grid-template-columns:1fr 1fr;gap:28px}#opArch .sa-pair .sa-srv>div:last-child{grid-template-columns:repeat(2,1fr)}",
    "#opArch .sa-layers{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin:0 0 30px}#opArch .sa-layers>div{position:relative;font-size:15px;line-height:1.6;color:#cfc7b4}#opArch .sa-layers .sa-h{display:block;font-weight:700;font-size:17px;color:#f3efe5;margin-bottom:6px}#opArch .sa-layers>div:not(:last-child)::after{content:'\\2192';position:absolute;top:0;right:-22px;color:#8d8676;font-size:22px}",
    "#opArch .sa-ol{counter-reset:o;list-style:none;padding:0;margin:0 0 24px}#opArch .sa-ol li{counter-increment:o;position:relative;padding:0 0 0 38px;margin:12px 0;line-height:1.7}#opArch .sa-ol li::before{content:counter(o);position:absolute;left:0;top:2px;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:rgba(216,199,121,.18);color:#d8c779;font-size:13px;font-weight:800}",
    "#opArch .sa-t .sa-h{font-weight:700}#opArch .sa-scroll{overflow-x:auto}#opArch .sa-t{width:100%;border-collapse:collapse;font-size:15px;line-height:1.6}#opArch .sa-t th{text-align:left;color:#9a9485;font-weight:600}#opArch .sa-t th,#opArch .sa-t td{padding:10px 12px 10px 0;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:top}#opArch .sa-t small.zhs{white-space:normal}",
    "#opArch .sa-cv{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#opArch .sa-cv button{cursor:pointer;font:700 15px inherit;padding:7px 14px;border:0;border-radius:999px;background:rgba(255,255,255,.05);color:#cfc7b4}#opArch .sa-cv button[aria-selected=true]{background:rgba(216,199,121,.22);color:#d8c779}",
    "#opArch .sa-kv{display:flex;gap:2px;height:22px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,.06);margin:4px 0}#opArch .sa-kv span{display:block;font:700 12px/22px sans-serif;text-align:center;color:#ece7da;overflow:hidden}#opArch .sa-kvn{margin:14px 0 4px;font-size:14px;color:#9a9485}#opArch .sa-slots{display:flex;gap:5px}#opArch .sa-slots span{flex:1;height:12px;border-radius:4px;background:rgba(255,255,255,.07)}",
    "@media (max-width:760px){#opArch .sa-flow,#opArch .sa-layers,#opArch .sa-pair{grid-template-columns:1fr}#opArch .sa-flow{gap:20px}#opArch .sa-flow li{padding-left:60px;min-height:46px}#opArch .sa-flow li::before{position:absolute;left:0;top:0}#opArch .sa-flow li::after,#opArch .sa-layers>div::after{display:none}#opArch .sa-lead{font-size:21px}}",
    "@media (max-width:620px){#opArch .sa-srv{padding:12px 10px}#opArch .sa-srv>div:last-child{grid-template-columns:repeat(2,1fr);gap:8px}#opArch .sa-gpu{padding:10px 6px}#opArch .sa-gpu>span.sa-row{gap:2px}#opArch .sa-sh{font-size:18px}#opArch .sa-pic{font-size:19px}}",
    "#opArch .sa-arch{margin:0 0 44px}#opArch .sa-arch small.zhs{display:inline;font-size:inherit;color:inherit}#opArch .sa-box,#opArch .sa-node{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;border:1px solid rgba(255,255,255,.2);padding:18px 14px}#opArch .sa-box.lite{background:rgba(63,95,138,.28);border-color:#4b6f9d}#opArch .sa-bt{font-size:22px;font-weight:800;color:#f3efe5}#opArch .sa-bs{font-size:16px;color:#b9b3a4;line-height:1.6}#opArch .sa-bg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px}#opArch .sa-down{text-align:center;font-size:22px;color:#8d8676;margin:8px 0}",
    "#opArch .sa-fork.one{height:22px}#opArch .sa-sit{margin:26px 0 0;border-top:2px solid rgba(216,199,121,.35);padding-top:18px}#opArch .sa-sithead{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;margin:0 0 14px}#opArch .sa-count{font-size:30px;font-weight:800;color:#d8c779}#opArch .sa-sithead button{margin-left:auto;cursor:pointer;font:700 15px inherit;background:none;border:0;color:#d8c779;text-decoration:underline;text-underline-offset:3px}#opArch .sa-flow.two{grid-template-columns:1fr 1fr;margin:18px 0 8px}#opArch .sa-tiles i.idle,#opArch .sa-legend i.d-idle{background:rgba(255,255,255,.05);color:#6f6b62}#opArch .sa-fork{position:relative;height:44px}#opArch .sa-fork::before{content:'';position:absolute;left:50%;top:0;height:100%;border-left:2px solid #6f695c}#opArch .sa-fork i{position:absolute;top:50%;bottom:0;left:16.6%;right:16.6%;border:2px solid #6f695c;border-bottom:0}#opArch .sa-nodes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 0 14px}#opArch .sa-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:100%;margin:6px 0}#opArch .sa-tiles i,#opArch .sa-legend i.d-ok,#opArch .sa-legend i.d-long,#opArch .sa-legend i.d-next{font-style:normal;background:#2c473b;color:#a8d3bd}#opArch .sa-tiles i{line-height:34px;font-size:15px}#opArch .sa-tiles i.long,#opArch .sa-legend i.d-long{background:#3f5f8a;color:#dbe8fa}#opArch .sa-tiles i.next,#opArch .sa-legend i.d-next{background:#6a5a2c;color:#f0e2ae}",
    "@media (max-width:760px){#opArch .sa-nodes{grid-template-columns:1fr!important}#opArch .sa-flow.two{grid-template-columns:1fr}#opArch .sa-fork{height:22px}#opArch .sa-fork i{display:none}#opArch .sa-bt{font-size:18px}}"
  ].join("");
  document.head.appendChild(css);

  fetch("data/input-token-public.json").then(function (r) { return r.json(); }).then(function (D) {
    var M = A.machine, NC = M.cards, T = A.tabs, mix = T[0].sides[1], ws = D.workforceSizingTW, cat = {};
    D.categories.forEach(function (c) { cat[c.id] = c; });
    var known = 0, depts = D.departments.map(function (d) {
      var base = ws.occupations[d.en] || 0; known += base;
      return { en: d.en, zh: d.zh, base: base, kind: d.cat, len: (cat[d.cat] || {}).rec || "8K", uses: d.uses.slice(0, 2) };
    });
    depts.push({ en: "Other", zh: "其他", base: Math.max(0, ws.total - known), kind: "", len: "8K", uses: [] });
    var short = function (d) { return A.depts.short[d.en] || [d.en, d.zh]; };

    /* split `total` requests over departments by head count (largest remainder) */
    var alloc = function (total) {
      var sum = depts.reduce(function (a, d) { return a + d.base; }, 0), got = depts.map(function (d) { var q = total * d.base / sum; return { d: d, q: q, n: Math.floor(q) }; });
      var rest = total - got.reduce(function (a, g) { return a + g.n; }, 0);
      got.slice().sort(function (a, b) { return (b.q - b.n) - (a.q - a.n); }).slice(0, rest).forEach(function (g) { g.n++; });
      return got;
    };
    /* deal requests onto `n` cards of 8 slots: 64K first, one per card; any further 64K become short requests of the largest department */
    var deal = function (got, n) {
      var held = [], at = 0, over = 0; for (var i = 0; i < n; i++) held.push([]);
      got.forEach(function (g) { if (g.d.len === "64K" && g.n > n) { over += g.n - n; g.n = n; } });
      var rest = got.filter(function (g) { return g.d.len !== "64K"; }).sort(function (a, b) { return b.n - a.n; });
      rest[0].n += over;
      var put = function (g) { for (var i = 0; i < g.n; i++) { for (var t = 0; t < n && held[at % n].length >= 8; t++) at++; if (held[at % n].length < 8) held[at % n].push({ d: g.d }); at++; } };
      got.filter(function (g) { return g.d.len === "64K"; }).forEach(function (g) { put(g); at = 0; });
      rest.forEach(put);
      return held;
    };

    /* one cell = one request: blue for a long one, green for a normal one; department and use case on hover, click opens them in Customize */
    var slot = function (s) {
      if (!s) return '<i class="sa-s"></i>';
      if (!s.d) return '<i class="sa-s ' + s.c + '">' + (s.t ? tx(s.t) : "") + "</i>";
      var d = s.d, k = cat[d.kind], len = d.len === "64K" ? "64K" : "8K";
      var hint = d.zh + "｜" + (k ? k.zh : "未分類") + "｜" + len + "\n" + d.en + " · " + (k ? k.en : "no category") + " · " + len;
      return '<a class="sa-s ' + (len === "64K" ? "k-long" : "k-std") + '" data-d="' + slug(d.en) + '" title="' + esc(hint) + '" aria-label="' + esc(hint) + '" href="customize.html#' + "plan-dept-" + slug(d.en) + '"></a>';
    };
    var usable = function (g) { return g.kind === "spare" || g.kind === "down" ? 0 : g.kind === "borrowed" ? 1 : 8; };
    var gpu = function (g) {
      var head = '<div class="sa-gpu ' + (g.kind || "") + '"><b>' + g.name.replace(/^G(?=\d)/, "GPU ") + "</b>";
      if (g.kind === "spare") return head + '<span class="sa-model">&nbsp;</span><i class="sa-empty">' + bi("Spare", "備用") + "</i><small>" + bi("Not assigned", "未配置") + "</small></div>";
      var slots = g.slots || [], wide = slots.some(function (s) { return /wide/.test(s.c || ""); }), h = "";
      for (var q = 0; q < (wide ? 1 : 8); q++) h += slot(slots[q]);
      var foot = g.foot ? tx(g.foot) : g.kind === "added" ? bi("added at peak", "巔峰加開") : "";
      return head + '<span class="sa-model">Gemma 4</span><span class="sa-row">' + h + "</span><small>" + usable(g) + (usable(g) === 1 ? " Slot" : " Slots") + "</small>" + (foot ? '<small class="sa-foot">' + foot + "</small>" : "") + "</div>";
    };
    var server = function (title, cards) { return '<div class="sa-srv"><div class="sa-sh"><span>' + tx(title) + "</span><em>" + cards.reduce(function (a, g) { return a + usable(g); }, 0) + " Slots</em></div><div>" + cards.map(gpu).join("") + "</div></div>"; };
    var pictureTitle = function (x) { return '<h4 class="sa-pic">' + tx(x) + "</h4>"; };
    /* the first `normal` cards run all day, the rest are added at peak, the others stay spare */
    var fleet = function (held, normal) {
      var ns = Math.ceil(held.length / NC), out = "";
      for (var v = 0; v < ns; v++) {
        var cards = []; for (var c = 0; c < NC; c++) { var k = v * NC + c; cards.push(k < held.length ? { name: "G" + c, slots: held[k], kind: k < normal ? "" : "added" } : { name: "G" + c, kind: "spare" }); }
        out += server(["Server " + (v + 1), "Server " + (v + 1)], cards);
      }
      return out;
    };
    var legend = function () {
      var used = {}; depts.forEach(function (d) { if (d.kind) used[d.kind] = 1; });
      var shown = KIND.filter(function (k) { return used[k]; }), none = KIND.filter(function (k) { return !used[k]; });
      return '<div class="sa-legend"><span><i class="k-long"></i><span>' + bi("Long request (64K)", "長請求（64K）") + '</span></span><span><i class="k-std"></i><span>' + bi("Normal request (8K or less)", "一般請求（8K 以內）") + "</span></span></div>" +
        '<p class="sa-note">' + bi("One cell is one request. Point at it to see the department and use case, click to open them in Customize. " + shown.length + " of " + KIND.length + " use cases appear: " + shown.map(function (k) { return cat[k].en; }).join(", ") + (none.length ? " (no department is filed under " + none.map(function (k) { return cat[k].en; }).join(", ") + ")" : "") + ". A card is not reserved for a department.",
          "一格是 1 筆請求；滑過看部門與使用情境，點了到 Customize。本圖含 " + shown.length + " 種使用情境（共 " + KIND.length + " 種）：" + shown.map(function (k) { return cat[k].zh; }).join("、") + (none.length ? "；沒有部門歸在「" + none.map(function (k) { return cat[k].zh; }).join("、") + "」" : "") + "。示意，卡不固定給部門。") + "</p>";
    };

    var cards = function (per, pct) { var req = M.people * pct / 100; return Math.max(Math.ceil(req / per.slots), per.longPerCard ? Math.ceil(req * M.longShare / 100 / per.longPerCard) : 0); };
    var rate = M.rates, gN = cards(mix, rate[0]), gP = cards(mix, rate[1]), peak = Math.round(M.people * rate[1] / 100);
    var sN = Math.ceil(gN / NC), sP = Math.ceil(gP / NC);
    var held = deal(alloc(peak), gP), one = held.slice(0, NC).map(function (s, c) { return { name: "G" + c, slots: s.slice() }; });
    var nums = '<div class="sa-nums"><div>' + bi("Normal: " + rate[0] + "% ask at once", "一般：" + rate[0] + "% 同時提問") + '<span class="sa-big">' + bi(sN + " servers", sN + " 台") + "</span>" + bi(gN + " cards", gN + " 卡") + "</div><div>" + bi("Peak: " + rate[1] + "%", "巔峰：" + rate[1] + "%") + '<span class="sa-big">' + bi(sP + " servers", sP + " 台") + "</span>" + bi(gP + " cards", gP + " 卡") + "</div></div>" +
      '<p class="sa-note">' + bi(M.people + " people. Server counts are estimates from single-card tests.", M.people + " 人。台數由單卡實測試算，多卡未實測。") + "</p>";

    /* ---- overview: David's own sketch (12/11): users → LiteLLM → scheduler → three servers; then the four steps ---- */
    var O = A.offload4;
    var box = function (cls, title, sub, tags) { return '<div class="sa-box ' + cls + '"><span class="sa-bt">' + tx(title) + '</span><span class="sa-bs">' + tx(sub) + "</span>" + (tags ? '<span class="sa-bg">' + tags + "</span>" : "") + "</div>"; };
    var down = '<p class="sa-down" aria-hidden="true">↓</p>';
    var tag = function (k, x) { return '<i class="sa-st st-' + k + '">' + tx(x) + "</i>"; };
    var node = function (n, used, hot, role) {
      var tiles = ""; for (var c = 0; c < NC; c++) tiles += '<i class="' + (c < used ? hot[c] || "" : "idle") + '">G' + c + "</i>";
      return '<div class="sa-node"><span class="sa-bt">Server ' + n + '</span><span class="sa-tiles">' + tiles + '</span><span class="sa-bs">' + tx(role) + '</span><span class="sa-bs">' + NC + " × PRO 6000</span></div>";
    };
    var sit = function (tab, name, pct, cardsUsed, hot, from, to, start) {
      var ns = Math.ceil(cardsUsed / NC), req = Math.round(M.people * pct / 100), nodes = "";
      for (var v = 0; v < ns; v++) {
        var used = Math.min(NC, cardsUsed - v * NC);
        var role = used === NC ? (hot[v] && hot[v][2] === "long" ? ["G2 runs one very long request", "G2 超長獨占"] : ["All 8 cards working", "8 張卡都在處理"]) : [used + " cards working, " + (NC - used) + " spare", used + " 張卡處理、" + (NC - used) + " 張備用"];
        nodes += node(v + 1, used, hot[v] || {}, role);
      }
      return '<section class="sa-sit"><div class="sa-sithead"><span class="sa-bt">' + tx(name) + '</span><span class="sa-bs">' + bi(req + " requests at once (" + pct + "%)", req + " 筆同時請求（" + pct + "%）") + '</span><span class="sa-count">' + bi(ns + " servers · " + cardsUsed + " cards", ns + " 台 · " + cardsUsed + " 卡") + '</span><button type="button" data-goto="' + tab + '">' + bi("Details →", "看細節 →") + "</button></div>" +
        '<div class="sa-nodes" style="grid-template-columns:repeat(' + ns + ',1fr)">' + nodes + "</div>" + steps(O.steps.slice(from, to), start) + "</section>";
    };
    var sketch = '<div class="sa-arch">' +
      box("", [M.people + " Users", M.people + " Users"], ["Normal short requests + very long agent requests", "一般短請求＋Agent 超長請求"]) + down +
      box("lite", ["LiteLLM | one API entrance", "LiteLLM｜統一 API 入口"], ["Model names, API keys, routing to back-end services", "模型辨識、API 管理、後端服務路由"], tag("p", ["Planned: not tested with the scheduler", "規劃：與分流程式串接未測"])) + down +
      box("", ["AISO Scheduler (Gateway) | decides which card", "AISO Scheduler（Gateway）｜動態資源調配"], ["Looks at: request length, free slot, KV budget", "目前依：Context 長度、可用 Slot、KV 預算"],
        tag("m", ["One card: measured", "單卡：實測"]) + " " + tag("c", ["Several cards: coded, not tested", "多卡：程式有、未實測"]) + " " + tag("p", ["GPU load, first-reply wait: planned", "GPU 負載、TTFT：規劃"])) +
      '<div class="sa-fork one" aria-hidden="true"></div>' +
      '<div class="sa-legend"><span><i class="d-long"></i><span>' + bi("Very long request", "超長請求") + '</span></span><span><i class="d-next"></i><span>' + bi("Takes new requests", "接手新請求") + '</span></span><span><i class="d-ok"></i><span>' + bi("Running normally", "正常運作") + '</span></span><span><i class="d-idle"></i><span>' + bi("Spare", "備用") + "</span></span></div>" +
      /* David 2026-12-11 「基本上總覽就是描述兩個情境 一般跟大流量」: one block each, with its servers and its steps */
      sit(1, ["Normal use", "一般"], rate[0], gN, [{}, {}], 0, 2, 0) +
      sit(2, ["Heavy traffic", "大流量"], rate[1], gP, [{ 2: "long", 3: "next" }, { 0: "next" }, {}], 2, 4, 2) +
      '<p class="sa-p">' + bi("Offload means sending a request that has not started yet to another service that can run it. A request already running on G2 is not moved.", "Offload 是把「還沒開始推論」的請求轉給另一個相容的推論服務，不是把已經在 G2 執行中的請求搬走。") + "</p>" +
      '<p class="sa-note">' + bi("The scheduler decides, not the inference engine: an engine only looks after its own card. Server counts are estimates from single-card tests; sending to another server is planned.", "決定送哪張卡的是分流程式，不是推論引擎（引擎只管自己那張卡）。台數由單卡實測試算；跨伺服器分流為規劃。") + "</p></div>";
    var borrowed = function (label) { var s = [{ c: "wide k-long", t: label }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return s; };
    var queue = function (label, list) { return '<div class="sa-queue"><p>' + tx(label) + "</p>" + list.map(slot).join("") + "</div>"; };
    var deptRows = alloc(peak).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).map(function (g) {
      return [tx([g.d.en, g.d.zh]), "<b>" + g.n + "</b>", g.d.len, g.d.uses.map(function (u) { return "<span>" + bi(u.en, u.zh) + "</span>"; }).join("<br>")];
    });
    var fixed = T[0].sides[0], fN = cards(fixed, rate[0]), fP = cards(fixed, rate[1]);
    var overview = lead(["Two situations: normal use and heavy traffic", "兩個情境：一般與大流量"]) + sketch +
      more(O.more, '<p class="sa-note">' + tx(A.depts.note) + "</p>" + table(A.depts.head, deptRows) +
        para(["For comparison, a fixed 4 slots per card (not recommended): " + fN + " cards normally, " + fP + " at peak.", "對照：每卡固定 4 slot（不建議），一般 " + fN + " 卡、巔峰 " + fP + " 卡。"]) + para(A.note, "sa-note"));

    /* ---- general mix ---- */
    var step = function (n) {
      var st = A.flow.steps[n];
      return '<p class="sa-p"><span class="sa-h">' + tx(st.t) + '</span> <i class="sa-st">' + tx(st.tag) + "</i></p>" + st.cards.map(function (c) {
        var used = c.use.reduce(function (a, u) { return a + u[0]; }, 0), sl = "";
        for (var q = 0; q < c.slots; q++) sl += '<span style="' + (c.use[q] ? "background:" + c.use[q][1] : "") + '"></span>';
        return '<p class="sa-kvn">' + tx(c.name) + " · KV " + used + " / " + c.pool + "K · Slot " + c.use.length + " / " + c.slots + '</p><div class="sa-kv">' + c.use.map(function (u) { return '<span style="width:' + (u[0] / c.pool * 100) + "%;background:" + u[1] + '">' + (u[0] / c.pool >= .06 ? u[0] + "K" : "") + "</span>"; }).join("") + '</div><div class="sa-slots">' + sl + "</div>";
      }).join("") + para(st.x);
    };
    var kvKey = '<div class="sa-legend">' + A.flow.key.map(function (k) { return '<span><i style="background:' + k[0] + '"></i><span>' + esc(k[1]) + "</span></span>"; }).join("") + "</div>";
    var kv = function (pane) { var G = A.flow.groups.filter(function (g) { return g.pane === pane; })[0]; return G ? '<h4 class="sa-p">' + tx(G.title) + "</h4>" + para(G.lead, "sa-note") + kvKey + G.steps.map(step).join("") : ""; };
    var F0 = A.farms["0"];
    /* David 2026-12-11 「使用情境」: say which use cases the server count comes from, with their request length, and link each to Customize */
    var basis = function () {
      var by = {}; depts.forEach(function (d) { if (d.kind) (by[d.kind] = by[d.kind] || []).push(d); });
      var kinds = ["longdoc", "coding", "ops", "writing", "info"].filter(function (k) { return by[k]; });
      var items = kinds.map(function (k) {
        var names = by[k].slice().sort(function (a, b) { return b.base - a.base; }).map(function (d) { return '<a href="customize.html#plan-dept-' + slug(d.en) + '"><span>' + tx(short(d)) + "</span></a>"; }).join("<span> · </span>");
        return '<span><span class="' + (cat[k].rec === "64K" ? "c-long" : "c-std") + '">' + bi(cat[k].en.replace(" (agent)", " agent"), cat[k].zh.replace("（Agent）", " Agent").replace(/（.*）/, "")) + "</span><span>" + bi(" (", "（") + "</span>" + names + "<span>" + bi(") " + cat[k].rec, "）" + cat[k].rec) + "</span></span>";
      });
      return '<p class="sa-by"><span>' + bi("Based on " + kinds.length + " use cases: ", "依 " + kinds.length + " 類使用情境：") + "</span>" + items.join("<span>" + bi("; ", "、") + "</span>") +
        ' <a class="sa-go" href="customize.html#plan-s1"><span>' + bi("→ Use-case table", "→ 使用情境表") + "</span></a></p>";
    };
    var general = lead(["8 requests per card, at most one 64K: " + M.people + " people need " + sN + " servers, " + sP + " at peak.", "每張卡 8 筆、64K 最多 1 筆：" + M.people + " 人一般 " + sN + " 台、巔峰 " + sP + " 台。"]) + basis() +
      pictureTitle(["Peak | " + peak + " requests at once", "巔峰時段｜" + peak + " 筆同時請求"]) + legend() + fleet(held, gN) + '<p class="sa-note">' + bi("Dashed cards are added at peak; normally " + Math.round(M.people * rate[0] / 100) + " requests.", "虛線的卡是巔峰才加開；一般時段 " + Math.round(M.people * rate[0] / 100) + " 筆。") + "</p>" + badge([F0.st]) + para(F0.note) +
      more(["Details: why one 64K per card, and how memory is shared", "細節：為什麼每卡 64K 只放 1 筆、記憶體怎麼共用"], para(T[0].note) + kv(0));

    /* ---- heavy traffic: routing, one very long request, peak ---- */
    var R = T[5], B = A.borrow, X = T[3], P = T[4];
    var layers = '<div class="sa-layers">' + R.layers.map(function (L) { return '<div><span class="sa-h">' + tx(L.b) + "</span><span>" + tx(L.x) + "</span><br>" + badge(L.st) + '<p class="sa-note">' + tx(L.n) + "</p></div>"; }).join("") + "</div>";
    var two = deal(alloc(64), NC), s1 = two.map(function (s, c) { return c === 5 ? { name: "G5", kind: "down", foot: ["Example: this card fails. No requests for 30 s; they go to the other cards.", "舉例：這張卡壞了。30 秒內不派給它，請求改送其他卡。"] } : { name: "G" + c, slots: s }; });
    var s2 = deal(alloc(8), 1)[0], s2c = []; for (var c = 0; c < NC; c++) s2c.push({ name: "G" + c, slots: c ? [] : s2 });
    var routing = pictureTitle(["Server 1 is full | new requests go to server 2", "第 1 台滿了｜新請求送第 2 台"]) + '<div class="sa-pair">' + server(["Server 1 · full", "Server 1 · 全滿"], s1) + server(["Server 2", "Server 2"], s2c) + "</div>" +
      "<p class=\"sa-p\">" + badge(["c"]) + " " + bi("G5 fails → its requests move to the other cards of server 1.", "G5 故障 → 它的請求改送第 1 台其他卡。") + "<br>" + badge(["p"]) + " " + bi("Server 1 full → new requests go to server 2.", "第 1 台滿 → 新請求送第 2 台。") + "</p>" +
      more(["Who does what, and all " + R.table.length + " situations", "分工與全部 " + R.table.length + " 種情況"], layers + table([["Situation", "情境"], ["What happens", "處理"], ["Status", "狀態"]], R.table.map(function (r) { return ['<span class="sa-h">' + tx(r.s) + "</span>", tx(r.h), badge(r.st)]; })) + para(R.note, "sa-note"));
    var away = one.map(function (g) { return { name: g.name, slots: g.slots }; });
    away[2] = { name: "G2", slots: borrowed(["Long 128K", "超長 128K"]), kind: "borrowed", foot: ["borrowed", "借用中"] };
    var V = A.cardviews;
    var view = function (v, i) {
      var sl = v.long ? [{ c: "wide k-long", t: [v.long + "K", v.long + "K"] }] : [], busy = v.short + (v.long ? 1 : 0), kvbar = v.long ? '<span class="k-long" style="width:' + (v.long / 2.56) + '%">' + v.long + "K</span>" : "";
      for (var q = sl.length; q < 8; q++) sl.push(q < busy ? { c: "k-std", t: null } : v.free[0] === "Free" ? { c: "", t: null } : { c: "off", t: v.free });
      for (var w = 0; w < v.short; w++) kvbar += '<span class="k-std" style="width:' + (9 / 2.56) + '%"></span>';
      return '<div data-cv="' + i + '"' + (i ? " hidden" : "") + ">" + badge(v.st) + '<div class="sa-srv"><div>' + gpu({ name: "G0", slots: sl }) + '</div></div><p class="sa-kvn">KV 256K</p><div class="sa-kv">' + kvbar + '</div><p class="sa-note">' + tx(V.mark) + "</p>" + para(v.x) + "</div>";
    };
    var solo = function (c, t) { var s = [{ c: "wide " + c, t: t }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return { slots: s, kind: "borrowed", foot: ["reserved", "常備"] }; };
    var kept = one.concat([solo("k-long", ["128K", "128K"]), solo("k-long", ["256K", "256K"])]).map(function (g, i) { g = { name: g.name || "G" + (i % NC), slots: g.slots, kind: g.kind, foot: g.foot }; return g; });
    var long = steps(B.list.map(function (t) { return { t: t }; })) + pictureTitle(["A very long document | one card is borrowed", "突然超長｜借 1 張卡"]) + server(["Server 1", "Server 1"], away) + badge(["c"]) + para(A.farms.borrow.note) +
      more(["Details: cost and gain, single-card results, dedicated cards", "細節：代價與好處、單卡實測、常備專用卡"],
        B.lines.concat(B.notes).map(function (x) { return para(x); }).join("") + table(A.long.head, A.long.rows.map(function (r) { return r.map(tx); })) + para(A.long.foot, "sa-note") +
        '<h4 class="sa-p">' + tx(V.title) + '</h4><div class="sa-cv">' + V.views.map(function (v, i) { return '<button type="button" data-cvb="' + i + '" aria-selected="' + !i + '">' + tx(v.tab) + "</button>"; }).join("") + "</div>" + V.views.map(view).join("") +
        '<h4 class="sa-p">' + tx(B.other) + "</h4>" + server(["Server 1", "Server 1"], kept.slice(0, NC)) + server(["Dedicated cards", "專用卡"], kept.slice(NC).map(function (g, i) { g.name = "G" + i; return g; })) + badge(["p"]) + para(A.farms.alt.note) + kv(3));
    var full = deal(alloc(gP * 8), gP), line = [];
    alloc(9).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (g) { for (var i = 0; i < g.n; i++) line.push({ d: g.d }); });
    var peakPart = pictureTitle(["Over the limit | " + gP * 8 + " running, 9 waiting", "超過上限｜" + gP * 8 + " 筆處理中、9 筆排隊"]) + legend() + fleet(full, gN) + queue(["Waiting in the Gateway (9, the most seen on one card)", "Gateway 排隊（9 筆，單卡實測最多）"], line) + badge(["m"]) + para(A.farms["4"].note) + P.points.map(function (x) { return para(x); }).join("") +
      more(["Details: memory and slots while queueing", "細節：排隊時記憶體與 slot 怎麼變"], kv(4));
    var heavy = lead(["More traffic or a very long request: move to another card, queue when all are full, borrow one card for very long documents.", "請求變多或突然變長：先換卡，全滿就排隊，超長文件借一張卡。"]) +
      part(1, ["How requests are routed", "如何分流"]) + routing + part(2, X.tab) + long + part(3, ["Peak use", "巔峰使用"]) + peakPart;

    var tabs = [[["Overview", "總覽"], overview], [["General (mixed)", "一般（混合）"], general], [["Heavy traffic", "大流量"], heavy]];
    host.innerHTML = '<div class="sa-tabs" role="tablist">' + tabs.map(function (t, i) { return '<button type="button" role="tab" data-sa="' + i + '" aria-selected="' + !i + '">' + tx(t[0]) + "</button>"; }).join("") + "</div>" +
      tabs.map(function (t, i) { return '<div data-pane="' + i + '"' + (i ? " hidden" : "") + ">" + t[1] + "</div>"; }).join("");
    var all = function (q) { return Array.prototype.slice.call(host.querySelectorAll(q)); };
    var pick = function (attr, panel) {
      all("[" + attr + "]").forEach(function (b) { b.onclick = function () {
        all("[" + attr + "]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        all("[" + panel + "]").forEach(function (p) { p.hidden = p.getAttribute(panel) !== b.getAttribute(attr); });
      }; });
    };
    pick("data-sa", "data-pane"); pick("data-cvb", "data-cv");
    all("[data-goto]").forEach(function (b) { b.onclick = function () { var t = host.querySelector('[data-sa="' + b.getAttribute("data-goto") + '"]'); t.click(); t.scrollIntoView({ block: "start" }); }; });
    /* hovering a square lights up the same department in that picture */
    var light = function (e, on) { var a = e.target.closest("a[data-d]"); if (a) all('[data-pane]:not([hidden]) a[data-d="' + a.getAttribute("data-d") + '"]').forEach(function (x) { x.classList.toggle("hi", on); }); };
    host.addEventListener("mouseover", function (e) { light(e, true); });
    host.addEventListener("mouseout", function (e) { light(e, false); });
    if (done) done();
  });
};
