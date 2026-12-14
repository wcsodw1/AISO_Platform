/* David 2026-12-14: one template for every research page (「套用到所有research 以後都同樣模板化」).
   Order: one-line conclusion → key figure (large, orange-gold) and smaller ones → before / after as a race → architecture → test charts → four short boxes (details on hover / tap).
   No Part 1 to 3 (David 2026-12-14 「不用三個部分 可以跟上面結合」): everything else sits in one closed "full data" fold.
   All text and figures come from data/research-examples.json; a page only needs this script. The page's own head block is replaced, so no figure shows twice. */
(() => {
  const m = location.pathname.match(/([a-z0-9]+)-report(?:\.html)?$/);
  if (!m) return;
  const key = m[1];
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const bi = (en, zh) => `<span>${esc(en)}</span><small class="zhs">${esc(zh)}</small>`;
  const two = p => (p[1] && p[1] !== p[0] ? bi(p[0], p[1]) : `<span>${esc(p[0])}</span>`);
  const CSS = `.rt-sol{margin:14px 0 18px;padding:16px 18px;border:1px solid rgba(243,239,229,.18);border-left:4px solid var(--gold,#d6b26b);border-radius:8px!important;background:rgba(255,255,255,.02);text-align:left}
.rt-sol small.zhs{margin:0;font-size:inherit;color:inherit;white-space:normal}.rt-sol h2{margin:0;font-size:24px;line-height:1.35}
.rt-top{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;margin:10px 0 0}.rt-figs{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 28px}
.rt-fig b{display:block;font-size:34px;line-height:1.05;font-weight:800;color:#6fdc9a}.rt-fig>span{font-size:16px}.rt-fig.bad b{color:#e0a283}
.rt-fig.key b{font-size:72px;color:#f2b441}.rt-fig.key>span{font-size:20px;font-weight:700;color:#f2b441}.rt-fig.key.bad b,.rt-fig.key.bad>span{color:#ef8f78}
.rt-cmp{display:flex;flex:1 1 340px;min-width:0;align-items:center;gap:10px}.rt-cmp>i{font-style:normal;font-size:22px;color:var(--gold,#d6b26b)}
.rt-side{flex:1 1 0;min-width:0;border:1px solid rgba(243,239,229,.18);border-radius:8px!important;padding:6px 12px;color:#b9b2a3;overflow-wrap:anywhere}.rt-side.hot{border-color:rgba(242,180,65,.7);color:#f3efe5}
.rt-side>span,.rt-side>em{display:block;font-size:16px;font-style:normal}.rt-side>b{display:block;font-size:20px}
.rt-track{display:block;height:8px;margin-top:6px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden}.rt-track>i{display:block;height:100%;background:#8d8a80;border-radius:4px}.rt-track.win>i{background:#f2b441}
.rt-charts{margin-top:14px}.rt-charts:empty{display:none}.rt-charts .p3-figs,.rt-charts .e4-prev{margin:0}
.rt-more{margin:0 0 18px;border:1px solid rgba(243,239,229,.18);border-radius:8px!important;text-align:left}.rt-more>summary{padding:12px 16px;cursor:pointer;font-size:18px;font-weight:700}.rt-more>div{padding:0 12px 12px}
main .pa-h{display:none}main .rt-more .pa-b{display:block!important}
.rt-detail{margin:0 0 14px;padding:14px 18px;border:1px solid rgba(243,239,229,.18);border-radius:8px!important;text-align:left}.rt-detail h3{margin:0 0 8px;font-size:21.33px}
.rt-detail dl{display:grid;grid-template-columns:minmax(0,7em) minmax(0,1fr);gap:6px 14px;margin:0}.rt-detail dt{color:var(--gold,#d6b26b);font-weight:700;font-size:16px}.rt-detail dd{margin:0;font-size:17px;line-height:1.55;min-width:0;overflow-wrap:anywhere}
.rt-detail a{display:inline-block;margin-top:8px;color:var(--gold,#d6b26b);font-size:16px}
.rt-story{margin:8px 0 0;font-size:16px;color:#b9b2a3}.rt-arch{margin-top:14px}.rt-arch:empty{display:none}.rt-arch>.lr-box{border:0;padding:0;margin:0}
.rt-c{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin-top:14px}
.rt-i{border:1px solid rgba(243,239,229,.18);border-radius:8px!important;padding:10px 14px;cursor:help;min-width:0}.rt-i>b{display:block;font-size:16px;color:var(--gold,#d6b26b)}.rt-i>b::after{content:" ⓘ";color:#98a0ad;font-weight:400}
.rt-i>p{margin:2px 0 0;font-size:18px;font-weight:700;line-height:1.45}.rt-i:hover,.rt-i:focus{border-color:#d8c779;outline:0}
.rt-pop{display:none;position:absolute;left:0;right:0;top:100%;z-index:6;margin:0;padding:12px 16px 12px 34px;background:#10141b;border:1px solid rgba(216,199,121,.6);box-shadow:0 22px 50px rgba(0,0,0,.65);font-size:16px;line-height:1.7}.rt-pop li{white-space:normal}
.rt-i:hover>.rt-pop,.rt-i:focus>.rt-pop{display:block}
@media(max-width:600px){.rt-fig.key b{font-size:56px}.rt-cmp{flex-direction:column;align-items:stretch}.rt-cmp>i{display:none}}`;
  fetch("data/research-examples.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    const x = D && D[key], main = document.querySelector("main");
    if (!x || !main || document.getElementById("rsExample")) return;
    const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
    const side = (v, hot) => `<div class="rt-side${hot ? " hot" : ""}"><span>${two(v[0])}</span>${v[1].map((t, i) => (i ? `<em>${two(t)}</em>` : `<b>${two(t)}</b>`)).join("")}</div>`;
    const fig = (c, i) => `<div class="rt-fig${i ? "" : " key"}${c.good ? "" : " bad"}"><b>${esc(c.v)}</b><span>${bi(c.en, c.zh)}</span></div>`;
    const box = p => `<div class="rt-i" tabindex="0"><b>${bi(p[0], p[1])}</b><p>${bi(p[2], p[3])}</p><ul class="rt-pop">${p[4].map(d => `<li>${two(d)}</li>`).join("")}</ul></div>`;
    const sol = document.createElement("section");
    sol.id = "rsExample"; sol.className = "rt-sol";
    sol.innerHTML = (x.title ? `<h2>${two(x.title)}</h2>` : "") +
      (x.chips ? `<div class="rt-top"><div class="rt-figs">${x.chips.map(fig).join("")}</div>${x.a ? `<div class="rt-cmp">${side(x.a)}<i aria-hidden="true">→</i>${side(x.b, true)}</div>` : ""}</div>` : "") +
      (x.story ? `<p class="rt-story">${two(x.story)}${x.note ? " " + two(x.note) : ""}</p>` : "") +
      '<div class="rt-arch"></div><div class="rt-charts"></div>' + (x.points ? `<div class="rt-c">${x.points.map(box).join("")}</div>` : "");
    let detail = null;
    if (x.detail) {
      detail = document.createElement("section");
      detail.className = "rt-detail";
      detail.innerHTML = "<h3>" + bi("Details that matter", "重要細節") + "</h3><dl>" + x.detail.map(r => `<dt>${bi(r[0], r[1])}</dt><dd>${bi(r[2], r[3])}</dd>`).join("") + "</dl>" +
        (key === "optimize" ? '<a href="benchmark-result.html">' + bi("Benchmark Result →", "到 Benchmark Result →") + "</a>" : "");
    }
    /* before → after as a race to the finish: the faster side arrives first. Time values: less is faster; speeds: more is faster. */
    const num = v => { const t = String(v[1][0][0]).replace(/,/g, ""), f = t.match(/\d+(\.\d+)?/g); return f ? +f[f.length - 1] : 0; };
    const sides = sol.querySelectorAll(".rt-side");
    if (x.a && x.b && sides.length === 2) {
      const a = num(x.a), b = num(x.b), t0 = x.a[1][0][0], time = !/\/s\b/i.test(t0) && /\bms\b|\bs\b|seconds|first word|wait/i.test(t0);
      if (a && b) [a, b].forEach((v, i) => {
        const other = i ? a : b, win = time ? v < other : v > other, run = 3 * (time ? v / Math.max(a, b) : Math.min(a, b) / v);
        sides[i].insertAdjacentHTML("beforeend", '<span class="rt-track' + (win ? " win" : "") + '" aria-hidden="true"><i></i></span>');
        const bar = sides[i].querySelector(".rt-track>i"), T = 4.4;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !bar.animate) { bar.style.width = (v / Math.max(a, b) * 100) + "%"; return; }
        bar.animate([{ width: "0%", offset: 0 }, { width: "100%", offset: run / T }, { width: "100%", offset: 1 }], { duration: T * 1000, iterations: Infinity });
      });
    }
    const CHART = { eagle4: "#opPh2 .p3-figs", optimize: "#opPh2 .p3-figs", sglang: "#lmPh2 .p3-figs", lmcache: "#lmPh2 .p3-figs", colibri: "#opPh2 figure.p3-fig", rayserve: "#rsPh1 figure.p3-fig",
      litellm: "#lrMain .lr-charts" }[key] || "#opPh2 .e4-prev > *:first-child";
    let more = null;
    /* the head block and the architecture are drawn by the page's own script, so wait for them */
    let placed = false;
    const place = () => {
      const head = main.querySelector("#opHead, #lmHead, #lrHead, #rsHead");
      if (!placed) {
        const at = head || main.querySelector(".lr-ptabs");
        if (!at) return;
        at.parentNode.insertBefore(sol, at); placed = true;
        if (detail) sol.after(detail);
        if (head && x.title) head.style.display = "none";
      }
      const slot = sol.querySelector(".rt-arch");
      if (!slot.firstChild) {
        const arch = main.querySelector("#opArch, #lrFlow, #rsArch") || main.querySelector(".lr-ph2 .lr-vs");
        if (arch && arch.children.length) {
          const label = arch.previousElementSibling;
          if (label && label.classList.contains("lr-stp")) label.style.display = "none";
          slot.appendChild(arch);
        }
      }
      const charts = sol.querySelector(".rt-charts");
      if (!charts.firstChild) {
        let found = key === "colibri" || key === "rayserve" ? [...main.querySelectorAll(CHART)] : [main.querySelector(CHART)].filter(Boolean);
        if (key === "dynamo") {   /* the 16K total-output chart is the one behind the headline figure */
          const block = main.querySelectorAll("#dyHeavy .bv-block")[3];
          if (block) block.insertAdjacentHTML("afterbegin", '<p class="rt-story">' + bi("Opening text 16K", "前文 16K") + "</p>");
          found = block ? [block] : [];
        }
        found.forEach(el => charts.appendChild(el));
      }
      /* everything else: one closed fold, filled once the accordion has built its headers */
      if (placed && main.querySelector(".pa-h")) {
        const bodies = [...main.querySelectorAll(".pa-b")].filter(el => !el.closest(".rt-more"));
        if (bodies.length) {
          if (!more) {
            more = document.createElement("details"); more.className = "rt-more";
            more.innerHTML = "<summary>" + bi("Full data and test notes", "完整數據與測試紀錄") + "</summary><div></div>";
            (detail || sol).after(more);
          }
          bodies.forEach(el => more.lastElementChild.appendChild(el));
        }
      }
    };
    place();
    new MutationObserver(place).observe(main, { childList: true, subtree: true });
  }).catch(() => {});
})();
