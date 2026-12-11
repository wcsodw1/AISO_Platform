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
  var steps = function (list) { return '<ol class="sa-flow">' + list.map(function (s) { return "<li><p>" + tx(s.t) + "</p>" + (s.st ? badge(s.st) : "") + "</li>"; }).join("") + "</ol>"; };
  var table = function (head, rows) { return '<div class="sa-scroll"><table class="sa-t"><thead><tr>' + head.map(function (c) { return "<th>" + tx(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; };
  var slug = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var KIND = ["writing", "info", "longdoc", "ops", "coding"];

  var css = document.createElement("style");
  css.textContent = [
    "#opArch small.zhs{white-space:normal}",
    "#opArch .sa-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 28px}#opArch .sa-tabs button{cursor:pointer;font:700 17px inherit;padding:10px 22px;border:0;border-radius:999px;background:rgba(255,255,255,.05);color:#cfc7b4}#opArch .sa-tabs button[aria-selected=true]{background:#d8c779;color:#17150f}#opArch .sa-tabs small.zhs{display:inline;color:inherit}",
    "#opArch .sa-lead{font-size:26px;line-height:1.45;margin:0 0 26px;max-width:34em;color:#f3efe5}#opArch .sa-lead small.zhs{font-size:inherit;color:inherit}",
    "#opArch .sa-part{display:flex;align-items:center;gap:14px;font-size:21px;margin:56px 0 18px}#opArch .sa-part b{display:grid;place-items:center;width:38px;height:38px;border-radius:50%!important;background:rgba(216,199,121,.18);color:#d8c779;flex:none}",
    "#opArch .sa-p{margin:12px 0;font-size:17px;line-height:1.7;color:#e4dfd2}#opArch .sa-note{margin:12px 0;font-size:14px;line-height:1.6;color:#9a9485}",
    "#opArch .sa-flow{list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(4,1fr);gap:28px;padding:0;margin:0 0 36px}#opArch .sa-flow li{counter-increment:s;position:relative;margin:0;font-size:16px;line-height:1.6}#opArch .sa-flow li::before{content:counter(s);display:grid;place-items:center;width:46px;height:46px;margin-bottom:12px;border-radius:50%!important;background:#d8c779;color:#17150f;font-weight:800;font-size:21px}#opArch .sa-flow li:not(:last-child)::after{content:'\\2192';position:absolute;top:8px;right:-22px;color:#8d8676;font-size:22px}#opArch .sa-flow p{margin:0 0 8px}",
    "#opArch .sa-st{display:inline-block;font-style:normal;font-size:13px;white-space:nowrap;color:#9a9485}#opArch .sa-st small.zhs{display:inline;color:inherit}#opArch .sa-st::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:#6b665c}#opArch .st-m::before{background:#5f9b76}#opArch .st-c::before{background:#b9884f}#opArch .st-p::before{background:transparent;box-shadow:0 0 0 1px #b9a46a inset}",
    "#opArch .sa-srv{margin:0 0 26px}#opArch .sa-srv>.sa-t0{display:block;font-size:14px;color:#9a9485;margin:0 0 10px}#opArch .sa-srv>div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}",
    "#opArch .sa-gpu{background:rgba(255,255,255,.035);border-radius:14px;padding:12px;transition:background .15s}#opArch .sa-gpu:hover{background:rgba(255,255,255,.065)}#opArch .sa-gpu>b{display:block;font-size:13px;color:#9a9485;margin-bottom:8px}#opArch .sa-gpu>span{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}#opArch .sa-gpu>small{display:block;margin-top:8px;font-size:13px;color:#d8c779}#opArch .sa-gpu>small small.zhs{display:inline;color:inherit}",
    "#opArch .sa-gpu.added{opacity:.55}#opArch .sa-gpu.added:hover{opacity:1}#opArch .sa-gpu.spare{opacity:.35}#opArch .sa-gpu.borrowed{box-shadow:0 0 0 1px #6f8fb5 inset}#opArch .sa-gpu.down{box-shadow:0 0 0 1px #8a5249 inset}",
    "#opArch .sa-s{display:block;min-height:26px;line-height:26px;border-radius:7px;background:rgba(255,255,255,.05);font-size:12px;text-align:center;white-space:nowrap;overflow:hidden;color:#e4dfd2;text-decoration:none;transition:filter .12s,transform .12s}#opArch .sa-s small.zhs{display:inline;font-size:inherit;color:inherit}#opArch a.sa-s:hover,#opArch a.sa-s:focus-visible,#opArch a.sa-s.hi{filter:brightness(1.6);transform:translateY(-1px)}",
    "#opArch .k-writing{background:#4a3d5c}#opArch .k-info{background:#2f4f55}#opArch .k-longdoc{background:#2c4059}#opArch .k-ops{background:#2c473b}#opArch .k-coding{background:#5a4a2a}",
    "#opArch .sa-s.off{background:#2a2b2d;color:#77756f}#opArch .sa-s.wide{grid-column:span 2}#opArch .sa-s.new{background:#d8c779;color:#17150f;font-weight:800}",
    "#opArch .sa-legend{display:flex;flex-wrap:wrap;gap:6px 20px;margin:0 0 14px;font-size:14px;color:#cfc7b4}#opArch .sa-legend span{display:inline-flex;align-items:center;gap:7px}#opArch .sa-legend i{width:13px;height:13px;border-radius:4px}#opArch .sa-legend small.zhs{display:inline;color:inherit}",
    "#opArch .sa-queue{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:14px 18px;border-radius:14px;background:rgba(216,199,121,.07);font-size:15px}#opArch .sa-queue p{margin:0 12px 0 0}#opArch .sa-queue .sa-s{padding:0 12px}",
    "#opArch .sa-nums{display:flex;flex-wrap:wrap;gap:18px 56px;margin:30px 0 6px}#opArch .sa-nums div{font-size:15px;color:#9a9485}#opArch .sa-nums .sa-big{display:block;font-size:38px;font-weight:800;line-height:1.3;color:#d8c779}#opArch .sa-nums small.zhs{display:inline;color:inherit}#opArch .sa-nums .sa-big *{font-size:inherit;color:inherit}",
    "#opArch .sa-more{margin:28px 0 0}#opArch .sa-more>summary{cursor:pointer;font-weight:700;color:#cfc7b4;padding:10px 0}#opArch .sa-more[open]>summary{color:#d8c779}",
    "#opArch .sa-pair{display:grid;grid-template-columns:1fr 1fr;gap:28px}#opArch .sa-pair .sa-srv>div{grid-template-columns:repeat(2,1fr)}",
    "#opArch .sa-layers{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin:0 0 30px}#opArch .sa-layers>div{position:relative;font-size:15px;line-height:1.6;color:#cfc7b4}#opArch .sa-layers .sa-h{display:block;font-weight:700;font-size:17px;color:#f3efe5;margin-bottom:6px}#opArch .sa-layers>div:not(:last-child)::after{content:'\\2192';position:absolute;top:0;right:-22px;color:#8d8676;font-size:22px}",
    "#opArch .sa-ol{counter-reset:o;list-style:none;padding:0;margin:0 0 24px}#opArch .sa-ol li{counter-increment:o;position:relative;padding:0 0 0 38px;margin:12px 0;line-height:1.7}#opArch .sa-ol li::before{content:counter(o);position:absolute;left:0;top:2px;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:rgba(216,199,121,.18);color:#d8c779;font-size:13px;font-weight:800}",
    "#opArch .sa-t .sa-h{font-weight:700}#opArch .sa-scroll{overflow-x:auto}#opArch .sa-t{width:100%;border-collapse:collapse;font-size:15px;line-height:1.6}#opArch .sa-t th{text-align:left;color:#9a9485;font-weight:600}#opArch .sa-t th,#opArch .sa-t td{padding:10px 12px 10px 0;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:top}#opArch .sa-t small.zhs{white-space:normal}",
    "#opArch .sa-cv{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#opArch .sa-cv button{cursor:pointer;font:700 15px inherit;padding:7px 14px;border:0;border-radius:999px;background:rgba(255,255,255,.05);color:#cfc7b4}#opArch .sa-cv button[aria-selected=true]{background:rgba(216,199,121,.22);color:#d8c779}",
    "#opArch .sa-kv{display:flex;gap:2px;height:22px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,.06);margin:4px 0}#opArch .sa-kv span{display:block;font:700 12px/22px sans-serif;text-align:center;color:#ece7da;overflow:hidden}#opArch .sa-kvn{margin:14px 0 4px;font-size:14px;color:#9a9485}#opArch .sa-slots{display:flex;gap:5px}#opArch .sa-slots span{flex:1;height:12px;border-radius:4px;background:rgba(255,255,255,.07)}",
    "@media (max-width:760px){#opArch .sa-flow,#opArch .sa-layers,#opArch .sa-pair{grid-template-columns:1fr}#opArch .sa-flow{gap:20px}#opArch .sa-flow li{padding-left:60px;min-height:46px}#opArch .sa-flow li::before{position:absolute;left:0;top:0}#opArch .sa-flow li::after,#opArch .sa-layers>div::after{display:none}#opArch .sa-lead{font-size:21px}}",
    "@media (max-width:620px){#opArch .sa-srv>div{grid-template-columns:repeat(2,1fr)}#opArch .sa-gpu>span{grid-template-columns:repeat(2,minmax(0,1fr))}}"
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

    var slot = function (s) {
      if (!s) return '<i class="sa-s"></i>';
      if (!s.d) return '<i class="sa-s ' + s.c + '">' + (s.t ? tx(s.t) : "") + "</i>";
      var d = s.d, k = cat[d.kind], hint = d.en + " · " + (k ? k.en : "no category") + "｜" + d.zh + " · " + (k ? k.zh : "未分類");
      return '<a class="sa-s k-' + d.kind + '" data-d="' + slug(d.en) + '" title="' + esc(hint) + '" href="customize.html#' + (d.en === "Other" ? "plan-s1" : "plan-dept-" + slug(d.en)) + '">' + tx(short(d)) + "</a>";
    };
    var gpu = function (g) {
      var slots = g.slots || [], wide = slots.filter(function (s) { return /wide/.test(s.c || ""); }).length, h = "";
      for (var q = 0; q < 8 - wide; q++) h += slot(slots[q]);
      return '<div class="sa-gpu ' + (g.kind || "") + '"><b>' + g.name + "</b><span>" + h + "</span>" + (g.foot ? "<small>" + tx(g.foot) + "</small>" : "") + "</div>";
    };
    var server = function (title, cards) { return '<div class="sa-srv"><span class="sa-t0">' + tx(title) + "</span><div>" + cards.map(gpu).join("") + "</div></div>"; };
    /* the first `normal` cards run all day, the rest are added at peak, the others stay spare */
    var fleet = function (held, normal) {
      var ns = Math.ceil(held.length / NC), out = "";
      for (var v = 0; v < ns; v++) {
        var cards = []; for (var c = 0; c < NC; c++) { var k = v * NC + c; cards.push(k < held.length ? { name: "G" + c, slots: held[k], kind: k < normal ? "" : "added" } : { name: "G" + c, kind: "spare" }); }
        var t = "Server " + (v + 1) + " · " + NC + " × PRO 6000";
        out += server([t, t], cards);
      }
      return out;
    };
    var legend = function () {
      var used = {}; depts.forEach(function (d) { if (d.kind) (used[d.kind] = used[d.kind] || []).push(short(d)); });
      var n = Object.keys(used).length, none = KIND.filter(function (k) { return !used[k]; });
      return '<div class="sa-legend">' + KIND.filter(function (k) { return used[k]; }).map(function (k) { return '<span><i class="k-' + k + '"></i><span>' + bi(cat[k].en, cat[k].zh) + "</span></span>"; }).join("") + "</div>" +
        '<p class="sa-note">' + bi(n + " of the " + KIND.length + " use-case categories appear here" + (none.length ? " (no department is filed under " + none.map(function (k) { return cat[k].en; }).join(", ") + ")" : "") + ". Click a square to open its use cases in Customize. A card is not reserved for a department.",
          "本圖含 " + n + " 種使用情境（共 " + KIND.length + " 種" + (none.length ? "；沒有部門歸在「" + none.map(function (k) { return cat[k].zh; }).join("、") + "」" : "") + "）。點格子可到 Customize 看該部門的使用情境。示意，卡不固定給部門。") + "</p>";
    };

    var cards = function (per, pct) { var req = M.people * pct / 100; return Math.max(Math.ceil(req / per.slots), per.longPerCard ? Math.ceil(req * M.longShare / 100 / per.longPerCard) : 0); };
    var rate = M.rates, gN = cards(mix, rate[0]), gP = cards(mix, rate[1]), peak = Math.round(M.people * rate[1] / 100);
    var sN = Math.ceil(gN / NC), sP = Math.ceil(gP / NC);
    var held = deal(alloc(peak), gP), one = held.slice(0, NC).map(function (s, c) { return { name: "G" + c, slots: s.slice() }; });
    var nums = '<div class="sa-nums"><div>' + bi("Normal: " + rate[0] + "% ask at once", "一般：" + rate[0] + "% 同時提問") + '<span class="sa-big">' + bi(sN + " servers", sN + " 台") + "</span>" + bi(gN + " cards", gN + " 卡") + "</div><div>" + bi("Peak: " + rate[1] + "%", "巔峰：" + rate[1] + "%") + '<span class="sa-big">' + bi(sP + " servers", sP + " 台") + "</span>" + bi(gP + " cards", gP + " 卡") + "</div></div>" +
      '<p class="sa-note">' + bi(M.people + " people. Server counts are estimates from single-card tests.", M.people + " 人。台數由單卡實測試算，多卡未實測。") + "</p>";

    /* ---- overview: the four steps and one 8-GPU picture ---- */
    var O = A.offload4, pic = one.map(function (g) { return { name: g.name, slots: g.slots.slice() }; });
    var mark = function (c, n) { pic[c].foot = O.tags[n]; };
    var enter = function (c, label) { pic[c].slots = pic[c].slots.slice(0, 7).concat([{ c: "new", t: [label, label] }]); };
    var borrowed = function (label) { var s = [{ c: "wide k-longdoc", t: label }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return s; };
    enter(0, "①"); mark(0, 0); mark(1, 1); enter(3, "②"); mark(3, 2);
    pic[2] = { name: "G2", slots: borrowed(["④ 128K", "④ 128K"]), kind: "borrowed", foot: O.tags[3] };
    var queue = function (label, list) { return '<div class="sa-queue"><p>' + tx(label) + "</p>" + list.map(slot).join("") + "</div>"; };
    var waiting = [0, 1, 2].map(function () { return { c: "off", t: ["waiting", "等待"] }; });
    var deptRows = alloc(peak).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).map(function (g) {
      return [tx([g.d.en, g.d.zh]), "<b>" + g.n + "</b>", g.d.len, g.d.uses.map(function (u) { return "<span>" + bi(u.en, u.zh) + "</span>"; }).join("<br>")];
    });
    var fixed = T[0].sides[0], fN = cards(fixed, rate[0]), fP = cards(fixed, rate[1]);
    var overview = lead(O.title) + steps(O.steps) + legend() + server(O.server, pic) + queue(O.queue, waiting) + nums +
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
    var general = lead(["8 requests per card, at most one 64K: " + M.people + " people need " + sN + " servers, " + sP + " at peak.", "每張卡 8 筆、64K 最多 1 筆：" + M.people + " 人一般 " + sN + " 台、巔峰 " + sP + " 台。"]) +
      legend() + fleet(held, gN) + '<p class="sa-note">' + bi("Faded cards are added at peak.", "淡色的卡是巔峰才加開。") + "</p>" + badge([F0.st]) + para(F0.note) +
      more(["Details: why one 64K per card, and how memory is shared", "細節：為什麼每卡 64K 只放 1 筆、記憶體怎麼共用"], para(T[0].note) + kv(0));

    /* ---- heavy traffic: routing, one very long request, peak ---- */
    var R = T[5], B = A.borrow, X = T[3], P = T[4];
    var layers = '<div class="sa-layers">' + R.layers.map(function (L) { return '<div><span class="sa-h">' + tx(L.b) + "</span><span>" + tx(L.x) + "</span><br>" + badge(L.st) + '<p class="sa-note">' + tx(L.n) + "</p></div>"; }).join("") + "</div>";
    var two = deal(alloc(64), NC), s1 = two.map(function (s, c) { return c === 5 ? { name: "G5", kind: "down", foot: ["failed · cooling 30 s", "故障冷卻 30 秒"] } : { name: "G" + c, slots: s }; });
    var s2 = deal(alloc(8), 1)[0], s2c = []; for (var c = 0; c < NC; c++) s2c.push({ name: "G" + c, slots: c ? [] : s2 });
    var routing = layers + '<div class="sa-pair">' + server(["Server 1 · full", "第 1 台 · 全滿"], s1) + server(["Server 2 · takes new requests", "第 2 台 · 接新請求"], s2c) + "</div>" +
      "<p class=\"sa-p\">" + badge(["c"]) + " " + bi("G5 fails → its requests move to the other cards of server 1.", "G5 故障 → 它的請求改送第 1 台其他卡。") + "<br>" + badge(["p"]) + " " + bi("Server 1 full → new requests go to server 2.", "第 1 台滿 → 新請求送第 2 台。") + "</p>" +
      more(["All " + R.table.length + " situations", "全部 " + R.table.length + " 種情況"], table([["Situation", "情境"], ["What happens", "處理"], ["Status", "狀態"]], R.table.map(function (r) { return ['<span class="sa-h">' + tx(r.s) + "</span>", tx(r.h), badge(r.st)]; })) + para(R.note, "sa-note"));
    var away = one.map(function (g) { return { name: g.name, slots: g.slots }; });
    away[2] = { name: "G2", slots: borrowed(["Long 128K", "超長 128K"]), kind: "borrowed", foot: ["borrowed", "借用中"] };
    var V = A.cardviews;
    var view = function (v, i) {
      var sl = v.long ? [{ c: "wide k-longdoc", t: [v.long + "K", v.long + "K"] }] : [], busy = v.short + (v.long ? 1 : 0), kvbar = v.long ? '<span class="k-longdoc" style="width:' + (v.long / 2.56) + '%">' + v.long + "K</span>" : "";
      for (var q = sl.length; q < 8; q++) sl.push(q < busy ? { c: "k-ops", t: ["8K", "8K"] } : v.free[0] === "Free" ? { c: "", t: null } : { c: "off", t: v.free });
      for (var w = 0; w < v.short; w++) kvbar += '<span class="k-ops" style="width:' + (9 / 2.56) + '%"></span>';
      return '<div data-cv="' + i + '"' + (i ? " hidden" : "") + ">" + badge(v.st) + '<div class="sa-srv"><div>' + gpu({ name: "1 × PRO 6000", slots: sl }) + '</div></div><p class="sa-kvn">KV 256K</p><div class="sa-kv">' + kvbar + '</div><p class="sa-note">' + tx(V.mark) + "</p>" + para(v.x) + "</div>";
    };
    var solo = function (c, t) { var s = [{ c: "wide " + c, t: t }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return { slots: s, kind: "borrowed", foot: ["reserved", "常備"] }; };
    var kept = one.concat([solo("k-writing", ["128K", "128K"]), solo("k-longdoc", ["256K", "256K"])]).map(function (g, i) { g = { name: g.name || "G" + (i % NC), slots: g.slots, kind: g.kind, foot: g.foot }; return g; });
    var long = steps(B.list.map(function (t) { return { t: t }; })) + server(["One server while a card is borrowed", "借卡期間的一台"], away) + badge(["c"]) + para(A.farms.borrow.note) +
      more(["Details: cost and gain, single-card results, dedicated cards", "細節：代價與好處、單卡實測、常備專用卡"],
        B.lines.concat(B.notes).map(function (x) { return para(x); }).join("") + table(A.long.head, A.long.rows.map(function (r) { return r.map(tx); })) + para(A.long.foot, "sa-note") +
        '<h4 class="sa-p">' + tx(V.title) + '</h4><div class="sa-cv">' + V.views.map(function (v, i) { return '<button type="button" data-cvb="' + i + '" aria-selected="' + !i + '">' + tx(v.tab) + "</button>"; }).join("") + "</div>" + V.views.map(view).join("") +
        '<h4 class="sa-p">' + tx(B.other) + "</h4>" + server(["One server plus two dedicated cards", "一台再加 2 張專用卡"], kept.slice(0, NC)) + server(["Dedicated cards", "專用卡"], kept.slice(NC).map(function (g, i) { g.name = "G" + i; return g; })) + badge(["p"]) + para(A.farms.alt.note) + kv(3));
    var full = deal(alloc(gP * 8), gP), line = [];
    alloc(9).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (g) { for (var i = 0; i < g.n; i++) line.push({ d: g.d }); });
    var peakPart = fleet(full, gN) + queue(["Waiting in the Gateway (9, the most seen on one card)", "Gateway 排隊（9 筆，單卡實測最多）"], line) + badge(["m"]) + para(A.farms["4"].note) + P.points.map(function (x) { return para(x); }).join("") +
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
    /* hovering a square lights up the same department in that picture */
    var light = function (e, on) { var a = e.target.closest("a[data-d]"); if (a) all('[data-pane]:not([hidden]) a[data-d="' + a.getAttribute("data-d") + '"]').forEach(function (x) { x.classList.toggle("hi", on); }); };
    host.addEventListener("mouseover", function (e) { light(e, true); });
    host.addEventListener("mouseout", function (e) { light(e, false); });
    if (done) done();
  });
};
