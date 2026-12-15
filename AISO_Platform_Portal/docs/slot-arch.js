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
    "#opArch .sa-part{display:flex;align-items:center;gap:14px;font-size:21px;margin:56px 0 18px}#opArch .sa-part b{display:grid;place-items:center;width:38px;height:38px;border-radius:8px!important;background:rgba(216,199,121,.18);color:#d8c779;flex:none}",
    "#opArch .sa-p{margin:12px 0;font-size:17px;line-height:1.7;color:#e4dfd2}#opArch .sa-alert{max-width:460px;margin:18px 0 22px;padding:14px 18px;border:1px solid #b0564a;border-radius:12px!important;background:rgba(176,86,74,.12)}#opArch .sa-alert p{margin:6px 0;font-size:14px;line-height:1.6}#opArch .sa-alert .sa-alh{color:#9d978a;font-size:12px}#opArch .sa-alert .sa-alt{font-size:18px;font-weight:800;color:#f3c4bc}#opArch .sa-alb{display:flex;gap:10px}#opArch .sa-alb i{font-style:normal;border:1px solid rgba(243,196,188,.45);border-radius:8px!important;padding:4px 14px}#opArch .sa-note{margin:12px 0;font-size:14px;line-height:1.6;color:#9a9485}",
    "#opArch .sa-flow{list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(4,1fr);gap:28px;padding:0;margin:0 0 36px}#opArch .sa-flow li{counter-increment:s;position:relative;margin:0;font-size:16px;line-height:1.6;padding:14px 18px 10px;border:1px solid rgba(216,199,121,.4);border-radius:12px!important}#opArch .sa-flow li::before{content:counter(s);display:block;margin-bottom:4px;color:#d8c779;font-weight:800;font-size:20px}#opArch .sa-flow li:not(:last-child)::after{content:'\\2192';position:absolute;top:50%;margin-top:-17px;right:-24px;color:#8d8676;font-size:22px}#opArch .sa-flow p{margin:0 0 8px}",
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
    "@media (max-width:760px){#opArch .sa-flow,#opArch .sa-layers,#opArch .sa-pair{grid-template-columns:1fr}#opArch .sa-flow{gap:20px}#opArch .sa-flow li{padding-left:48px}#opArch .sa-flow li::before{position:absolute;left:18px;top:14px}#opArch .sa-flow li::after,#opArch .sa-layers>div::after{display:none}#opArch .sa-lead{font-size:21px}}",
    "@media (max-width:620px){#opArch .sa-srv{padding:12px 10px}#opArch .sa-srv>div:last-child{grid-template-columns:repeat(2,1fr);gap:8px}#opArch .sa-gpu{padding:10px 6px}#opArch .sa-gpu>span.sa-row{gap:2px}#opArch .sa-sh{font-size:18px}#opArch .sa-pic{font-size:19px}}",
    "#opArch .sa-arch{margin:0 0 44px}#opArch .sa-arch small.zhs{display:inline;font-size:inherit;color:inherit}#opArch .sa-box,#opArch .sa-node{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;border:1px solid rgba(255,255,255,.2);padding:18px 14px}#opArch .sa-box.lite{background:rgba(63,95,138,.28);border-color:#4b6f9d}#opArch .sa-bt{font-size:22px;font-weight:800;color:#f3efe5}#opArch .sa-bs{font-size:16px;color:#b9b3a4;line-height:1.6}#opArch .sa-bg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px}#opArch .sa-down{text-align:center;font-size:22px;color:#8d8676;margin:8px 0}",
    "#opArch .sa-tiles i{position:relative;cursor:pointer}#opArch .sa-tiles i:hover,#opArch .sa-tiles i:focus{outline:2px solid #d8c779}#opArch .sa-pop{display:none;position:absolute;top:100%;right:0;z-index:30;width:210px;padding:10px 12px;background:#14130f;border:1px solid #d8c779;color:#e9e4d6;text-align:left;line-height:1.5;font-size:13px}#opArch .sa-tiles i:nth-child(4n+1) .sa-pop,#opArch .sa-tiles i:nth-child(4n+2) .sa-pop{left:0;right:auto}#opArch .sa-tiles i:hover .sa-pop,#opArch .sa-tiles i:focus .sa-pop,#opArch .sa-tiles i.open .sa-pop{display:block}#opArch .sa-pop>span{display:block}#opArch .sa-pop .sa-pt{font-weight:700;margin-bottom:6px}#opArch .sa-pop .sa-pc{display:flex;gap:3px;margin-bottom:6px}#opArch .sa-pop b{flex:1;height:18px;background:rgba(255,255,255,.1)}#opArch .sa-pop b.k-long{background:#3f5f8a}#opArch .sa-pop b.k-std{background:#3d6b53}#opArch .sa-tip{border:1px solid #d8c779;border-radius:12px!important;padding:16px 20px;margin:0 0 22px}#opArch .sa-tip p{margin:4px 0;font-size:17px}#opArch .sa-tip .sa-tipt{color:#d8c779;font-weight:800;font-size:22px}#opArch .sa-tip .sa-tipl{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;margin:10px 0}#opArch .sa-tipl b{min-width:70px;color:#d8c779}#opArch .sa-tipl em{margin-left:auto;font-style:normal;font-weight:800;font-size:22px}#opArch .sa-bands{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px!important}#opArch .v20{color:#6fcf97}#opArch .v15{color:#b9d77a}#opArch .v10{color:#e0a458}#opArch .v0{color:#e0705c}#opArch .sa-case{font-size:20px;font-weight:800;margin:0 0 12px}#opArch .sa-box,#opArch .sa-node{border-radius:12px!important}#opArch .sa-tiles i{border-radius:7px!important}#opArch .sa-term{display:grid;grid-template-columns:200px 1fr;gap:2px 16px;margin:0;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:16px;line-height:1.6}#opArch .sa-term b{color:#d8c779}#opArch .sa-term .sa-st{grid-column:2}@media (max-width:760px){#opArch .sa-term{grid-template-columns:1fr}#opArch .sa-term .sa-st{grid-column:1}}#opArch .sa-tip .sa-tipn{font-size:28px;font-weight:800;margin:6px 0 0}#opArch .sa-tip .sa-tips{margin:0 0 10px;opacity:.75}#opArch .sa-trio{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 0 26px}#opArch .sa-case3:hover{background:rgba(216,199,121,.08)}#opArch .sa-case3{cursor:pointer;border:1px solid rgba(216,199,121,.4);border-radius:12px!important;padding:14px 18px;display:flex;flex-direction:column;gap:4px}#opArch .sa-case3 p{margin:0;font-size:15px;line-height:1.6}#opArch .sa-case3 .sa-case3t{font-size:19px;font-weight:800;color:#d8c779}#opArch .sa-case3 .sa-case3m{font-size:22px;font-weight:800}#opArch .sa-case3 button{margin-top:auto;align-self:flex-start;cursor:pointer;font:700 14px inherit;background:none;border:0;padding:6px 0 0;color:#d8c779;text-decoration:underline}@media (max-width:760px){#opArch .sa-trio{grid-template-columns:1fr}}#opArch .sa-tiles i.fail,#opArch .sa-legend i.d-fail{background:#6e332c;color:#f3c4bc}#opArch .sa-why{margin:0 0 18px;padding-left:18px;color:#9d978a;font-size:13px;line-height:1.8}#opArch .sa-why li{margin:0}#opArch .sa-sw{margin:18px 0 6px}#opArch .sa-sw button[aria-selected=true]{background:#d8c779;color:#17150f;font-weight:800}#opArch .sa-sit{margin-top:8px}#opArch .sa-sit[hidden],#opArch [data-gvp][hidden]{display:none}#opArch .sa-fork.one{height:22px}#opArch .sa-sit{margin:26px 0 0;border-top:2px solid rgba(216,199,121,.35);padding-top:18px}#opArch .sa-sithead{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;margin:0 0 14px}#opArch .sa-count{font-size:30px;font-weight:800;color:#d8c779}#opArch .sa-sithead button{margin-left:auto;cursor:pointer;font:700 15px inherit;background:none;border:0;color:#d8c779;text-decoration:underline;text-underline-offset:3px}#opArch .sa-flow.two{grid-template-columns:1fr 1fr;margin:18px 0 8px}#opArch .sa-tiles i.idle,#opArch .sa-legend i.d-idle{background:rgba(255,255,255,.05);color:#6f6b62}#opArch .sa-fork{position:relative;height:44px}#opArch .sa-fork::before{content:'';position:absolute;left:50%;top:0;height:100%;border-left:2px solid #6f695c}#opArch .sa-fork i{position:absolute;top:50%;bottom:0;left:16.6%;right:16.6%;border:2px solid #6f695c;border-bottom:0}#opArch .sa-nodes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 0 14px}#opArch .sa-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:100%;margin:6px 0}#opArch .sa-tiles i,#opArch .sa-legend i.d-ok,#opArch .sa-legend i.d-long,#opArch .sa-legend i.d-next{font-style:normal;background:#2c473b;color:#a8d3bd}#opArch .sa-tiles i{line-height:34px;font-size:16px}#opArch .sa-tiles i.meas{box-shadow:inset 0 0 0 2px #d8c779}#opArch .sa-tiles i.x4{opacity:.38}#opArch .sa-prelim{font-size:16px;color:#cfc7b4;margin:4px 0 8px}#opArch .sa-tiles i.long,#opArch .sa-legend i.d-long{background:#3f5f8a;color:#dbe8fa}#opArch .sa-tiles i.next,#opArch .sa-legend i.d-next{background:#6a5a2c;color:#f0e2ae}",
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
      return '<div class="sa-legend"><span><i class="k-long"></i><span>' + bi("Long", "長請求") + '</span></span><span><i class="k-std"></i><span>' + bi("Normal", "一般") + "</span></span></div>" +
        '<p class="sa-note">' + bi("Point at a cell for the department; click for its use cases.", "游標移至格位顯示部門，點選查看使用情境（示意）。") + "</p>";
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
    var pop = function (n, c, cls, list) {
      var long = cls === "long", fail = cls === "fail", cells = "", count = {}, order = [], rows = "";
      if (fail) { rows = "<span>" + bi("Failed: no work assigned", "故障：暫停派工") + "</span>"; }
      else if (long) { cells = '<b class="k-long wide"></b>'; rows = "<span>" + bi("1 very long document (128K)", "超長文件 1 筆（128K）") + "</span>"; }
      else {
        for (var q = 0; q < 8; q++) cells += '<b class="' + (list[q] ? (list[q].d.len === "64K" ? "k-long" : "k-std") : "") + '"></b>';
        list.forEach(function (x) { var k = x.d.en; if (!count[k]) { count[k] = { d: x.d, n: 0 }; order.push(k); } count[k].n++; });
        order.forEach(function (k) { var o = count[k], len = o.d.len === "64K" ? "64K" : "8K"; rows += "<span>" + bi(o.d.en + " " + len + " × " + o.n, o.d.zh + " " + len + " × " + o.n) + "</span>"; });
        if (!order.length) rows = "<span>" + bi("Spare: nothing assigned", "備用：未分配") + "</span>";
      }
      var total = fail ? "0 Slots" : long ? "1 Slot" : list.length + " / 8 Slots";
      return '<span class="sa-pop"><span class="sa-pt">Server ' + n + " · G" + c + " · " + total + '</span><span class="sa-pc">' + cells + "</span>" + rows + "</span>";
    };
    var node = function (n, used, hot, role, held) {
      var tiles = ""; for (var c = 0; c < NC; c++) { var cls = c < used ? hot[c] || "" : "idle"; tiles += '<i class="' + cls + '" tabindex="0"><span>G' + c + "</span>" + pop(n, c, cls, c < used ? held[(n - 1) * NC + c] || [] : []) + "</i>"; }
      return '<div class="sa-node"><span class="sa-bt">Server ' + n + '</span><span class="sa-tiles">' + tiles + '</span><span class="sa-bs">' + tx(role) + '</span><span class="sa-bs">' + NC + " × PRO 6000</span></div>";
    };
    var sit = function (tab, name, pct, cardsUsed, hot, from, to, start, held) {
      var ns = Math.ceil(cardsUsed / NC), req = Math.round(M.people * pct / 100), nodes = "";
      for (var v = 0; v < ns; v++) {
        var used = Math.min(NC, cardsUsed - v * NC);
        var role = used === NC ? (hot[v] && hot[v][2] === "long" ? ["G2 runs one very long request", "G2 超長獨占"] : hot[v] && hot[v][0] === "next" ? ["Takes the overflow", "接手溢出請求"] : ["All 8 cards working", "8 張卡都在處理"]) : [used + " cards working, " + (NC - used) + " spare", used + " 張卡處理、" + (NC - used) + " 張備用"];
        nodes += node(v + 1, used, hot[v] || {}, role, held);
      }
      return '<section class="sa-sit" data-ovp="' + (tab - 1) + '"' + (tab > 1 ? " hidden" : "") + '><div class="sa-sithead"><span class="sa-bt">' + tx(name) + '</span><span class="sa-bs">' + bi(req + " requests at once (" + pct + "%)", req + " 筆同時請求（" + pct + "%）") + '</span><span class="sa-count">' + bi(ns + " servers · " + cardsUsed + " cards", ns + " 台 · " + cardsUsed + " 卡") + '</span><button type="button" data-goto="' + tab + '">' + bi("Details →", "詳細資料 →") + "</button></div>" + '<p class="sa-p"><span>' + tx(tab === 1 ? ["Servers 1 and 2 run; requests are assigned by length, keeping 20+ tok/s.", "啟用 Server 1、2；依請求長度分配至可用 Slot，維持 TPS 20 以上。"] : ["Server 3 is started to keep 20+ tok/s; large input takes a dedicated card, overflow queues.", "啟用 Server 3 以維持 TPS 20 以上；超長輸入專卡處理，超出部分佇列排隊。"]) + "</span></p>" +
        (tab === 2 ? '<p class="sa-case">' + bi("A 128K / 256K request suddenly arrives", "突然收到 128K／256K 請求") + "</p>" : "") +
        '<div class="sa-nodes" style="grid-template-columns:repeat(' + ns + ',1fr)">' + nodes + "</div>" + "</section>";
    };
    var sit2 = function (i, head, prelim, hot) {
      var tiles = "";
      for (var c = 0; c < NC; c++) {
        var m = c === 2 || c === 3, cls = (hot[c] || "") + (m ? " meas" : " x4");
        var tip = m ? (hot[c] === "long" ? ["Measured card · a 64K request fills it (sketch)", "實測卡・64K 塞滿此卡（示意）"] : hot[c] === "next" ? ["Measured card · takes the new requests (sketch)", "實測卡・接手新請求（示意）"] : ["Measured card (two-card test)", "實測卡（兩卡測試）"]) : ["×4 scale-up from the two measured cards", "由兩張實測卡 ×4 換算"];
        tiles += '<i class="' + cls + '" tabindex="0"><span>G' + c + '</span><span class="sa-pop"><span class="sa-pt">Server · G' + c + "</span><span>" + tx(tip) + "</span></span></i>";
      }
      return '<section class="sa-sit" data-ovp="' + i + '"' + (i ? " hidden" : "") + '><div class="sa-sithead"><span class="sa-bt">' + tx(head) + '</span><span class="sa-count">' + bi("Not tested (S0–S5 two-card runs)", "待測（S0～S5 兩卡測試）") + '</span></div>' +
        '<p class="sa-prelim">' + tx(prelim) + "</p>" +
        '<p class="sa-p"><span>' + bi("One model per card with several slots; a new request goes to the less busy card and moves to the other card when one is full. Bar: 4K/8K first word p95 ≤ 3 s, ≥ 20 tok/s per user, no failures.", "每張卡一個模型、多個 slot；新請求送到較空的卡，卡滿時轉另一張卡。門檻：4K／8K 首字 p95 ≤3 秒、每人 ≥20 tok/s、0 失敗。") + "</span></p>" +
        '<div class="sa-nodes" style="grid-template-columns:1fr"><div class="sa-node"><span class="sa-bt">Server</span><span class="sa-tiles">' + tiles + '</span><span class="sa-bs">' + bi("G2, G3 measured (bright) · other 6 cards ×4 scale-up (faded)" + (i === 2 ? " · sketch" : ""), "G2、G3 實測（亮色）・其餘 6 張 ×4 換算（淡色）" + (i === 2 ? "・示意" : "")) + '</span><span class="sa-bs">' + NC + " × PRO 6000</span></div></div>" + '<div class="sa-st-host" data-st-scene="' + ["normal", "peak", "fault"][i] + '"></div></section>';
    };
    var toggle = function (attr, names) { return '<div class="sa-cv sa-sw">' + names.map(function (n, i) { return '<button type="button" ' + attr + '="' + i + '" aria-selected="' + !i + '">' + tx(n) + "</button>"; }).join("") + "</div>"; };
    var sketch = '<div class="sa-arch">' +
      box("", [M.people + " Users", M.people + " Users"], ["Short + very long requests", "短請求＋超長請求"]) + down +
      box("lite", ["LiteLLM | one API entrance", "LiteLLM｜統一 API 入口"], ["Models, keys, routing", "模型、金鑰、路由"], tag("p", ["Planned", "規劃"])) + down +
      box("", ["AISO Scheduler", "AISO Scheduler｜分流"], ["Length · slot · KV", "長度 · Slot · KV"],
        tag("m", ["One card measured", "單卡實測"]) + " " + tag("c", ["Multi-card untested", "多卡未測"]) + " " + tag("p", ["GPU load, TTFT planned", "GPU 負載、TTFT 規劃"])) +
      '<div class="sa-fork one" aria-hidden="true"></div>' +
      '<div class="sa-legend"><span><i class="d-long"></i><span>' + bi("Very long request", "超長請求") + '</span></span><span><i class="d-next"></i><span>' + bi("Takes new requests", "接手新請求") + '</span></span><span><i class="d-ok"></i><span>' + bi("Running normally", "正常運作") + '</span></span><span><i class="d-idle"></i><span>' + bi("Spare", "備用") + '</span></span><span><i class="d-fail"></i><span>' + bi("Failed", "故障") + '</span></span></div><p class="sa-note">' + bi("Point at a card to see its slots.", "游標移至 GPU 卡可檢視 Slot 分配（示意）。") + "</p>" +
      /* David 2026-12-11 「基本上總覽就是描述兩個情境 一般跟大流量」: one block each, with its servers and its steps */
      toggle("data-ov", [["Normal use", "一般"], ["Heavy traffic", "大流量"], ["Faults", "異常狀況"]]) +
      /* R&D 2026-12-15 (David 「更新的設計請平台部門更新」): two-card simulation. One 8-card server: G2 and G3 measured, the other 6 are the ×4 scale-up.
         Big numbers are 待測 until the S0–S5 two-card runs; small print keeps the preliminary vLLM random-arrival figures. */
      sit2(0, ["Normal: 75 at once (15%) · measured on two cards with 19 users, ×4", "一般 75 人同時（15%）・實測兩張卡 19 人 ×4"], ["Preliminary (Gemma 4 only, vLLM, users arriving over time): 2 cards · 1 server", "目前初步數字（只測 Gemma 4、vLLM、使用者陸續到達）：2 張・1 台"], {}) +
      sit2(1, ["Peak: 150 at once (30%) · measured on two cards with 38 users, ×4", "巔峰 150 人同時（30%）・實測兩張卡 38 人 ×4"], ["Preliminary (Gemma 4 only, vLLM, users arriving over time): 3 cards · 1 server", "目前初步數字（只測 Gemma 4、vLLM、使用者陸續到達）：3 張・1 台"], {}) +
      sit2(2, ["64K surge: three 64K requests within 10 s; when one card is full the other takes over", "64K 爆量：10 秒內 3 筆 64K，一張卡滿時另一張卡接手"], ["Not tested yet", "待測"], { 2: "long", 3: "next" }) + "</div>";
    var borrowed = function (label) { var s = [{ c: "wide k-long", t: label }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return s; };
    var queue = function (label, list) { return '<div class="sa-queue"><p>' + tx(label) + "</p>" + list.map(slot).join("") + "</div>"; };
    var deptRows = alloc(peak).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).map(function (g) {
      return [tx([g.d.en, g.d.zh]), "<b>" + g.n + "</b>", g.d.len, g.d.uses.map(function (u) { return "<span>" + bi(u.en, u.zh) + "</span>"; }).join("<br>")];
    });
    var fixed = T[0].sides[0], fN = cards(fixed, rate[0]), fP = cards(fixed, rate[1]);
    /* the counts still hold with one card per server set aside for large input: 2 servers give 14 cards for 10, 3 give 21 for 20 */
    var fact = function (t, d) { return '<div class="sa-term"><b><span>' + tx(t) + "</span></b><span>" + tx(d) + "</span></div>"; };
    var suggest = '<div class="sa-tip"><p class="sa-tipt">' + bi("Conclusion: Phase 1, " + M.people + " people", "結論：Phase 1（" + M.people + " 人）") + "</p>" +
      /* R&D 2026-12-15: conclusion replaced; the earlier 2–3 servers is speed only */
      '<p class="sa-tipn"><span>' + bi("Two-card tests (S0–S5) not run yet. Preliminary: one server for both normal and peak (2 / 3 cards; Gemma 4 only, vLLM, users arriving over time). The earlier '2–3 servers' was a speed-only (20 tok/s) figure, kept for reference.", "兩卡模擬測試（S0～S5）待跑；目前初步：一般與大流量都是 1 台（2 張／3 張卡；只測 Gemma 4、vLLM、使用者陸續到達）。舊『2～3 台』是只看速度（20 tok/s）的結論，列為參考。") + "</span></p>" +
      fact(["Allocation", "分配邏輯"], ["One model per card with several slots; a new request goes to the less busy card and moves on when one is full. Whether long documents get their own card is decided by S3.", "每卡一個模型、多個 slot；新請求送到較空的卡，卡滿時轉另一張；長文件是否用專卡由 S3 決定。"]) +
      fact(["Model", "建議模型"], ["Gemma 4 26B (Qwen3.6 measured faster; see the full figures)", "Gemma 4 26B（本次實測 Qwen3.6 較快，見完整數據）"]) +
      fact(["Heavy traffic", "大流量對策"], ["Peak, 150 at once: preliminary one server (3 cards); being checked with 38 users on two cards ×4. No third server needed.", "尖峰 150 人同時：初步 1 台（3 張卡）即可；兩卡測試 38 人 ×4 驗證中，不需要啟用第 3 台。"]) +
      fact(["Measured, one card (Gemma 4) (old method, reference)", "單卡實測（Gemma 4）（舊測法，參考）"], ["Large input alone 38 tok/s; 8 mixed 25; 12 users at random: median 18, slowest 7.", "超長輸入專卡 38 tok/s；混合 8 筆 25；12 人隨機併發中位 18、最慢 7。"]) +
      '<p class="sa-note">' + bi("Speed: 20+ smooth, 15+ good, 10+ acceptable. Server counts are estimates from one card; whole servers are not tested yet. Eight per card meets the speed target only, not the first-reply wait.", "速度分級：20 以上流暢、15 以上良好、10 以上可接受。台數由單卡實測試算，整機與多卡未實測。每卡 8 筆僅速度達標，開始回答前等待未達標。") + "</p></div>";
    var overview = suggest + sketch +
      more(O.more, para(["Offload sends a request that has not started to another service; one already running is not moved. The scheduler decides, not the inference engine. Server counts are estimates from single-card tests; sending to another server is planned.", "Offload 是把還沒開始推論的請求轉給另一個推論服務，不搬走執行中的。決定送哪張卡的是分流程式，不是推論引擎。台數由單卡實測試算；跨伺服器分流為規劃。"]) + '<p class="sa-note">' + tx(A.depts.note) + "</p>" + table(A.depts.head, deptRows) +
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
      var word = { longdoc: ["Long documents", "長文件"], coding: ["Coding", "寫程式"], ops: ["Operations", "業務營運"], writing: ["Writing", "寫作"], info: ["Lookup", "查詢"] };
      var items = kinds.map(function (k) { return '<a class="' + (cat[k].rec === "64K" ? "c-long" : "c-std") + '" href="customize.html#plan-dept-' + slug(by[k][0].en) + '"><span>' + tx(word[k]) + "</span></a>"; });
      return '<p class="sa-by"><span>' + bi("Use cases: ", "使用情境：") + "</span>" + items.join("<span> · </span>") +
        ' <a class="sa-go" href="customize.html#plan-s1"><span>' + bi("→ Table", "→ 使用情境表") + "</span></a></p>";
    };
    var calm = Math.round(M.people * rate[0] / 100), longs = function (n) { return Math.ceil(n * M.longShare / 100); };
    /* KV per card is the tested mix: 1×64K + 6×8K + 1×4K = 116K of the 256K pool */
    var why = '<ul class="sa-why"><li><span>' + bi("Normal: " + calm + " requests, " + longs(calm) + " of them long; 8 slots and at most 1 long per card (KV about 116K of the 256K pool) → " + gN + " cards, " + sN + " servers.", "一般：" + calm + " 筆併發（長請求 " + longs(calm) + " 筆）；每卡 8 Slot、長請求至多 1 筆，KV 約用 116K／256K → " + gN + " 卡，" + sN + " 台。") + "</span></li><li><span>" +
      bi("Peak: " + peak + " requests, " + longs(peak) + " of them long; the long ones set the count → " + gP + " cards, " + sP + " servers.", "巔峰：" + peak + " 筆併發（長請求 " + longs(peak) + " 筆）；每卡限 1 筆長請求決定卡數 → " + gP + " 卡，" + sP + " 台。") + "</span></li></ul>";
    var general = lead([M.people + " people: " + sN + " servers normally, " + sP + " at peak", M.people + " 人：一般 " + sN + " 台、巔峰 " + sP + " 台"]) + why + basis() +
      toggle("data-gv", [["Normal hours", "一般時段"], ["Peak", "巔峰時段"]]) + '<div data-gvp="0">' + pictureTitle(["Normal hours | " + calm + " requests at once", "一般時段｜" + calm + " 筆同時請求"]) + legend() + fleet(deal(alloc(calm), gN), gN) + '</div><div data-gvp="1" hidden>' + pictureTitle(["Peak | " + peak + " requests at once (dashed = added)", "巔峰時段｜" + peak + " 筆同時請求（虛線＝加開）"]) + fleet(held, gN) + "</div>" + badge([F0.st]) + para(["Qwen3.8 (dense, slower): split cards, 5 slots for short requests, 2 for long.", "Qwen3.8（Dense，單卡較慢）：長短分卡，短請求卡 5 Slot、長請求卡 2 Slot。"]) +
      more(["Details", "細節"], para(F0.note) + para(T[0].note) + kv(0));

    /* ---- heavy traffic: routing, one very long request, peak ---- */
    var R = T[5], B = A.borrow, X = T[3], P = T[4];
    var layers = '<div class="sa-layers">' + R.layers.map(function (L) { return '<div><span class="sa-h">' + tx(L.b) + "</span><span>" + tx(L.x) + "</span><br>" + badge(L.st) + '<p class="sa-note">' + tx(L.n) + "</p></div>"; }).join("") + "</div>";
    var two = deal(alloc(64), NC), s1 = two.map(function (s, c) { return { name: "G" + c, slots: s }; });
    var broken = two.map(function (s, c) { return c === 5 ? { name: "G5", kind: "down", foot: ["Failed", "故障"] } : { name: "G" + c, slots: s }; });
    var s2 = deal(alloc(8), 1)[0], s2c = []; for (var c = 0; c < NC; c++) s2c.push({ name: "G" + c, slots: c ? [] : s2 });
    var term = function (t, d, st) { return '<div class="sa-term"><b><span>' + tx(t) + "</span></b><span>" + tx(d) + "</span>" + (st ? badge(st) : "") + "</div>"; };
    var away = one.map(function (g) { return { name: g.name, slots: g.slots }; });
    away[2] = { name: "G2", slots: borrowed(["Long 128K", "超長 128K"]), kind: "borrowed", foot: ["Dedicated", "專用中"] };
    var V = A.cardviews;
    var view = function (v, i) {
      var sl = v.long ? [{ c: "wide k-long", t: [v.long + "K", v.long + "K"] }] : [], busy = v.short + (v.long ? 1 : 0), kvbar = v.long ? '<span class="k-long" style="width:' + (v.long / 2.56) + '%">' + v.long + "K</span>" : "";
      for (var q = sl.length; q < 8; q++) sl.push(q < busy ? { c: "k-std", t: null } : v.free[0] === "Free" ? { c: "", t: null } : { c: "off", t: v.free });
      for (var w = 0; w < v.short; w++) kvbar += '<span class="k-std" style="width:' + (9 / 2.56) + '%"></span>';
      return '<div data-cv="' + i + '"' + (i ? " hidden" : "") + ">" + badge(v.st) + '<div class="sa-srv"><div>' + gpu({ name: "G0", slots: sl }) + '</div></div><p class="sa-kvn">KV 256K</p><div class="sa-kv">' + kvbar + '</div><p class="sa-note">' + tx(V.mark) + "</p>" + para(v.x) + "</div>";
    };
    var solo = function (c, t) { var s = [{ c: "wide " + c, t: t }]; for (var q = 2; q < 8; q++) s.push({ c: "off", t: null }); return { slots: s, kind: "borrowed", foot: ["reserved", "常備"] }; };
    var kept = one.concat([solo("k-long", ["128K", "128K"]), solo("k-long", ["256K", "256K"])]).map(function (g, i) { g = { name: g.name || "G" + (i % NC), slots: g.slots, kind: g.kind, foot: g.foot }; return g; });
    var full = deal(alloc(gP * 8), gP), line = [];
    alloc(9).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (g) { for (var i = 0; i < g.n; i++) line.push({ d: g.d }); });

    var many = term(["Dynamic allocation", "動態分配"], ["The Gateway (LiteLLM) assigns each request to an available GPU by length, slot and KV budget (LiteLLM integration planned).", "Gateway（LiteLLM）依請求長度、可用 Slot 與 KV 預算，分配至可用 GPU。（LiteLLM 串接規劃中）"], ["c"]) +
      term(["Queueing", "佇列排隊"], ["When every slot is taken, requests wait and are served in order.", "全部滿載時依序排隊處理。"], ["m"]) +
      term(["Measured, one card, 12 users", "單卡實測（12 人併發）"], ["62 of 62 completed; median 18 tok/s, slowest 7; first reply 99 s (target not met).", "62/62 完成；速度中位 18、最慢 7 tok/s；首次回應 99 秒，未達目標。"]) +
      pictureTitle(["Server 1 full: new requests go to server 2", "第 1 台滿載：新請求分配至第 2 台"]) + '<div class="sa-pair">' + server(["Server 1 · full", "Server 1 · 滿載"], s1) + server(["Server 2", "Server 2"], s2c) + "</div>" +
      queue(["Gateway (LiteLLM) queue (9, the most seen on one card)", "Gateway（LiteLLM）佇列（單卡實測最多 9 筆）"], line) +
      more(["Details", "細節"], layers + table([["Situation", "情境"], ["What happens", "處理"], ["Status", "狀態"]], R.table.map(function (r) { return ['<span class="sa-h">' + tx(r.s) + "</span>", tx(r.h), badge(r.st)]; })) + para(R.note, "sa-note") +
        legend() + fleet(full, gN) + para(A.farms["4"].note) + P.points.map(function (x) { return para(x); }).join("") + kv(4));

    var big = term(["Dedicated card", "專卡處理"], ["One card stops taking new requests, empties, runs only the large input, then returns.", "指定 1 張卡暫停接收新請求，清空後僅處理超長輸入，完成後恢復。"], ["c"]) +
      term(["Measured, empty card (Gemma 4)", "單卡實測（Gemma 4、空卡）"], ["128K: 38 tok/s, first reply 57 s. 256K: 22 tok/s, 198 s.", "128K：38 tok/s，首次回應 57 秒；256K：22 tok/s，198 秒。"], ["m"]) +
      term(["Without a dedicated card", "未專卡處理"], ["Inserted into a busy card: 128K waited 432 s, 256K 452 s; with 256K, 6 of 68 short requests were refused after 600 s in the queue.", "插入忙碌中的卡：128K 首次回應 432 秒、256K 452 秒；256K 期間 68 筆短請求有 6 筆排隊逾 600 秒被拒。"], ["m"]) +
      pictureTitle(["Large input: one dedicated card", "超長輸入：1 張卡專用"]) + server(["Server 1", "Server 1"], away) +
      more(["Details", "細節"],
        B.list.concat([A.farms.borrow.note], B.lines, B.notes).map(function (x) { return para(x); }).join("") + table(A.long.head, A.long.rows.map(function (r) { return r.map(tx); })) + para(A.long.foot, "sa-note") +
        '<h4 class="sa-p">' + tx(V.title) + '</h4><div class="sa-cv">' + V.views.map(function (v, i) { return '<button type="button" data-cvb="' + i + '" aria-selected="' + !i + '">' + tx(v.tab) + "</button>"; }).join("") + "</div>" + V.views.map(view).join("") +
        '<h4 class="sa-p">' + tx(B.other) + "</h4>" + server(["Server 1", "Server 1"], kept.slice(0, NC)) + server(["Dedicated cards", "專用卡"], kept.slice(NC).map(function (g, i) { g.name = "G" + i; return g; })) + badge(["p"]) + para(A.farms.alt.note) + kv(3));

    var heavy = lead(["Heavy traffic: many users and large input", "大流量：多人併發與超長輸入"]) +
      part(1, ["Many users", "多人併發"]) + many + part(2, ["Large input (128K / 256K)", "超長輸入（128K／256K）"]) + big;

    var fault = lead(["A card fails: the Gateway (LiteLLM) moves requests to other GPUs or slots", "單卡故障：Gateway（LiteLLM）自動改派至其他 GPU 或 Slot"]) +
      server(["Server 1", "Server 1"], broken) +
      '<p class="sa-bt" style="margin:22px 0 4px"><span>' + bi("When a card is taken out", "停用條件") + "</span></p>" +
      term(["One failed call", "單次呼叫失敗"], ["No new work for 30 s, then it returns by itself.", "暫停派工 30 秒後自動恢復。"], ["c"]) +
      term(["The unanswered request", "未回應的請求"], ["Sent to another card (retry has to be switched on).", "改派其他卡（需開啟重試）。"], ["c"]) +
      term(["3 failures in 10 minutes", "10 分鐘內失敗 3 次"], ["The card is taken out and the administrator is notified (off by default).", "停用該卡並通知系統管理員（預設關閉）。"], ["c"]) +
      term(["Back in service", "恢復派工"], ["Only after the administrator confirms the repair.", "管理員確認修復後手動恢復。"], ["c"]) +
      term(["Finished requests keep memory", "做完的請求仍佔記憶體"], ["The count looked free, so a batch failed together (Qwen3.6 measured: 8 of 148).", "帳面以為有空，一批請求同時失敗（Qwen3.6 實測 8/148）。"], ["m"]) +
      term(["Countermeasure", "對策"], ["Keep counting what is left in the slot, or clear it after each request. Rerun 12/14: 150 of 150 OK.", "殘留照算，或每筆做完即清。12/14 重跑 150/150 成功。"], ["m"]) +
      '<div class="sa-alert"><p class="sa-alh"><span>' + bi("Notification (screen is a mock-up)", "通知示意（畫面為規劃）") + '</span></p><p class="sa-alt"><span>' + bi("⚠ Server 1 · GPU 5 taken out", "⚠ Server 1 · GPU 5 已停用") + "</span></p><p><span>" + bi("3 failures in 10 minutes. New requests go to the other 7 cards (56 slots).", "10 分鐘內失敗 3 次。新請求改派其餘 7 張卡（56 Slots）。") + "</span></p><p><span>" + bi("To: system administrator", "通知對象：系統管理員") + '</span></p><p class="sa-alb"><i><span>' + bi("View log", "查看紀錄") + "</span></i><i><span>" + bi("Resume", "恢復派工") + "</span></i></p></div>" +
      '<p class="sa-p"><span>' + bi("A user cancels: the slot is free in 0.11 s.", "請求中斷：0.11 秒釋放 Slot。") + "</span></p>" + badge(["m"]) +
      '<p class="sa-p"><span>' + bi("Queued too long: the request is told to retry (429).", "排隊逾時：回傳 429，請使用者稍後重試。") + "</span></p>" + badge(["m"]);

    var tabs = [[["Overview", "總覽"], overview], [["General (mixed)", "一般（混合）"], general], [["Heavy traffic", "大流量"], heavy], [["Faults", "異常狀況"], fault]];
    host.innerHTML = '<div class="sa-tabs" role="tablist">' + tabs.map(function (t, i) { return '<button type="button" role="tab" data-sa="' + i + '" aria-selected="' + !i + '">' + tx(t[0]) + "</button>"; }).join("") + "</div>" +
      tabs.map(function (t, i) { return '<div data-pane="' + i + '"' + (i ? " hidden" : "") + ">" + t[1] + "</div>"; }).join("");
    var all = function (q) { return Array.prototype.slice.call(host.querySelectorAll(q)); };
    var pick = function (attr, panel) {
      all("[" + attr + "]").forEach(function (b) { b.onclick = function () {
        all("[" + attr + "]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        all("[" + panel + "]").forEach(function (p) { p.hidden = p.getAttribute(panel) !== b.getAttribute(attr); });
      }; });
    };
    pick("data-sa", "data-pane"); pick("data-cvb", "data-cv"); pick("data-ov", "data-ovp"); pick("data-gv", "data-gvp");
    all("[data-goto]").forEach(function (b) { b.onclick = function () { var t = host.querySelector('[data-sa="' + b.getAttribute("data-goto") + '"]'); t.click(); t.scrollIntoView({ block: "start" }); }; });
    /* tap or click keeps a card open (touch screens have no hover) */
    all(".sa-tiles i").forEach(function (t) { t.onclick = function () { var on = !t.classList.contains("open"); all(".sa-tiles i.open").forEach(function (x) { x.classList.remove("open"); }); t.classList.toggle("open", on); }; });
    /* hovering a square lights up the same department in that picture */
    var light = function (e, on) { var a = e.target.closest("a[data-d]"); if (a) all('[data-pane]:not([hidden]) a[data-d="' + a.getAttribute("data-d") + '"]').forEach(function (x) { x.classList.toggle("hi", on); }); };
    host.addEventListener("mouseover", function (e) { light(e, true); });
    host.addEventListener("mouseout", function (e) { light(e, false); });
    if (done) done();
  });
};
