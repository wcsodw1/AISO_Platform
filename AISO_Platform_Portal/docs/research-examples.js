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
.rt-detail a{display:inline-block;margin:8px 24px 0 0;color:var(--gold,#d6b26b);font-size:16px}
.rt-story{margin:8px 0 0;font-size:16px;color:#b9b2a3}.rt-arch{margin-top:14px}.rt-arch:empty{display:none}.rt-arch>.lr-box{border:0;padding:0;margin:0}
.rt-c{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin-top:14px}
.rt-i{border:1px solid rgba(243,239,229,.18);border-radius:8px!important;padding:10px 14px;cursor:help;min-width:0}.rt-i>b{display:block;font-size:16px;color:var(--gold,#d6b26b)}.rt-i>b::after{content:" ⓘ";color:#98a0ad;font-weight:400}
.rt-i>p{margin:2px 0 0;font-size:18px;font-weight:700;line-height:1.45}.rt-i:hover,.rt-i:focus{border-color:#d8c779;outline:0}
.rt-pop{display:none;position:absolute;left:0;right:0;top:100%;z-index:6;margin:0;padding:12px 16px 12px 34px;background:#10141b;border:1px solid rgba(216,199,121,.6);box-shadow:0 22px 50px rgba(0,0,0,.65);font-size:16px;line-height:1.7}.rt-pop li{white-space:normal}
.rt-i:hover>.rt-pop,.rt-i:focus>.rt-pop{display:block}
.rt-out{margin-top:12px}.rt-out>h3{margin:0 0 8px;font-size:21.33px}.rt-out>h3 em{font-style:normal;font-size:16px;font-weight:400;color:#98a0ad;margin-left:10px}
.rt-outg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.rt-o{border:1px solid rgba(243,239,229,.18);border-radius:8px!important;padding:12px 14px;min-width:0}.rt-o.hot{border-color:rgba(242,180,65,.7)}
.rt-o>span{display:block;font-size:16px;color:#b9b2a3}.rt-o>b{display:block;font-size:40px;line-height:1.15;font-variant-numeric:tabular-nums;color:#b9b2a3}.rt-o.hot>b{color:#f2b441}.rt-o>b small{font-size:16px;font-weight:700;margin-left:8px}
.rt-o>i{display:block;height:8px;margin:6px 0;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}.rt-o>i>u{display:block;height:100%;width:0;background:#8d8a80}.rt-o.hot>i>u{background:#f2b441}
.rt-o>p{margin:0;min-height:3.2em;font-size:18px;line-height:1.6;overflow-wrap:anywhere}.rt-o>p::after{content:"▍";color:#f2b441;animation:rtCur .8s steps(1) infinite}.rt-o.done>p::after{content:""}
@keyframes rtCur{50%{opacity:0}}
@media(max-width:600px){.rt-outg{grid-template-columns:minmax(0,1fr)}.rt-o>b{font-size:32px}}
.rt-cases h3{margin:0 0 8px;font-size:21.33px}.rt-cases h3 em{font-style:normal;font-size:16px;font-weight:400;color:#98a0ad;margin-left:10px}
.rt-cr{display:grid;grid-template-columns:minmax(0,8em) minmax(0,1fr) 4.5em;gap:4px 12px;align-items:center;margin:8px 0;font-size:16px}.rt-cr>div{min-width:0}
.rt-cr div div{display:flex;align-items:center;gap:8px}.rt-cr div div i{height:10px;border-radius:3px;background:#8d8a80}.rt-cr div div+div i{background:#f2b441}.rt-cr>b{color:#6fdc9a;text-align:right}.rt-cr>b.r{color:#ef8f78}
.rt-detail dd,.rt-detail dd small.zhs{white-space:normal!important;overflow-wrap:anywhere}
@media(max-width:600px){.rt-fig.key b{font-size:56px}.rt-cmp{flex-direction:column;align-items:stretch}.rt-cmp>i{display:none}}
/* David 2026-12-14 「太雜了…空間舒服度 美感」: one thing per line, generous space between layers, conditions one hover away */
.rt-sol{padding:32px 36px 36px;margin:18px 0 28px}
.rt-sol>h2{font-size:28px;line-height:1.4;letter-spacing:.01em}
.rt-lead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;margin:12px 0 0}
.rt-scn{color:var(--gold,#d6b26b)}.rt-scn small{display:inline;margin:0;font-size:inherit;color:inherit}.rt-lead .rt-story{margin:0;font-size:17px;line-height:1.7;max-width:46em}
.rt-cond{position:relative;font-size:16px;color:#98a0ad;border:1px solid rgba(243,239,229,.16);border-radius:8px!important;padding:6px 14px;cursor:help;white-space:nowrap}
.rt-cond>p{display:none;position:absolute;right:0;top:calc(100% + 6px);z-index:7;width:min(420px,78vw);margin:0;padding:12px 16px;white-space:normal;line-height:1.7;color:#e9e5da;background:#10141b;border:1px solid rgba(216,199,121,.6);box-shadow:0 22px 50px rgba(0,0,0,.65)}
.rt-cond:hover>p,.rt-cond:focus>p{display:block}
.rt-top{gap:28px 56px;margin:32px 0 0;padding:28px 0 0;border-top:1px solid rgba(243,239,229,.1)}
.rt-figs{gap:18px 40px}.rt-fig>span{display:block;margin-top:6px;color:#b9b2a3}.rt-fig.key>span{margin-top:8px}
.rt-cmp{gap:16px}.rt-side{padding:14px 20px}.rt-side>b{font-size:24px;margin:4px 0}.rt-track{margin-top:10px}
.rt-arch{margin-top:36px}.rt-out{margin-top:36px}.rt-charts{margin-top:36px}.rt-charts .rt-cases+.rt-cases{margin-top:28px}.rt-c{gap:14px;margin-top:36px}.rt-i{padding:16px 18px}.rt-i>p{margin-top:8px}
.rt-more{margin-top:28px;padding-top:18px;border-top:1px solid rgba(243,239,229,.14);font-size:16px}.rt-more>summary{cursor:pointer;color:var(--gold,#d6b26b)}.rt-more>summary small.zhs{display:inline;margin:0;font-size:inherit;color:inherit}.rt-more>.rt-story{margin-top:12px}.rt-serve h3{display:none}.rt-serve{margin-top:12px}.rt-serve h3{margin:0 0 6px;font-size:21.33px}.rt-serve table{width:100%;max-width:44em;border-collapse:collapse}.rt-serve th,.rt-serve td{padding:8px 6px;text-align:left;font-size:16px;border-bottom:1px solid rgba(243,239,229,.14)}.rt-serve thead th{color:var(--gold,#d6b26b)}.rt-serve tbody th{font-weight:600}.rt-serve td b{font-size:32px;color:#f2b441}.rt-serve td span{color:#98a0ad;white-space:nowrap}.rt-serve td b i{font-style:normal;font-size:16px;font-weight:400;color:#98a0ad}.rt-serve p{margin:8px 0 0;font-size:16px;line-height:1.7;color:#b9b2a3;max-width:52em}.rt-serve a{display:inline-block;margin-top:8px;color:var(--gold,#d6b26b);font-size:16px}@media(max-width:600px){.rt-serve td b{font-size:24px}.rt-serve td span{display:block}}
.rt-why{margin-top:36px;padding-top:24px;border-top:1px solid rgba(243,239,229,.14)}.rt-why h3{margin:0 0 12px;font-size:21.33px}.rt-why ul{margin:0;padding-left:20px;font-size:16px;line-height:1.8;max-width:62em}.rt-why details{margin-top:12px;font-size:16px}.rt-why summary{cursor:pointer;color:#a3a9b5}.rt-why a{color:inherit;overflow-wrap:anywhere}
.rt-detail{padding:26px 36px;margin:0 0 24px}.rt-detail h3{margin-bottom:16px}.rt-detail dl{gap:14px 24px}.rt-detail dd{line-height:1.8;max-width:52em}
.rt-more small.zhs,.rt-more .lg-en,.rt-more span.en{white-space:normal!important}.rt-more p{overflow-wrap:anywhere}
.rt-serve .rt-sv-c,.rt-serve .rt-sv-c *{font-size:19px!important;font-weight:700!important;color:#f3efe5!important}.rt-serve .rt-sv-c{margin:0 0 12px}
.rt-sv-d{margin:12px 0 0;border:1px solid rgba(243,239,229,.14);padding:8px 12px}.rt-sv-d>summary{cursor:pointer;color:var(--gold,#d6b26b);font-size:16px}.rt-sv-d>summary small.zhs{display:inline;margin:0;font-size:inherit;color:inherit}.rt-sv-d p{font-size:16px}
.rt-basis{width:100%;margin:10px 0 0;padding:6px 10px;border-left:3px solid #e8d98a;font-size:16px;color:#e9e2d2;background:rgba(232,217,138,.06)}.rt-basis small.zhs{white-space:normal!important}
@media(max-width:600px){.rt-sol{padding:20px 16px 24px}.rt-sol>h2{font-size:23px}.rt-top{margin-top:22px;padding-top:20px}.rt-detail{padding:18px 16px}.rt-detail dl{grid-template-columns:minmax(0,1fr);gap:4px}.rt-detail dd{margin-bottom:10px}.rt-cond>p{right:auto;left:0}}
`;
  fetch("data/research-examples.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    const x = D && D[key], main = document.querySelector("main");
    if (!x || !main || document.getElementById("rsExample")) return;
    const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
    const side = (v, hot) => `<div class="rt-side${hot ? " hot" : ""}"><span>${two(v[0])}</span>${v[1].map((t, i) => (i ? `<em>${two(t)}</em>` : `<b>${two(t)}</b>`)).join("")}</div>`;
    const fig = (c, i) => `<div class="rt-fig${i ? "" : " key"}${c.good ? "" : " bad"}"><b>${esc(c.v)}</b><span>${bi(c.en, c.zh)}</span></div>`;
    const box = p => `<div class="rt-i" tabindex="0"><b>${bi(p[0], p[1])}</b><p>${bi(p[2], p[3])}</p><ul class="rt-pop">${p[4].map(d => `<li>${two(d)}</li>`).join("")}</ul></div>`;
    /* how many people one card serves, first under the title (R&D 2026-12-15, NP sweep 12/14) */
    const cellv = v => `<td><b>${v[0] === "待測" ? bi("Retest", "待測") : v[0] === "未測" ? `<i>${bi("Not tested", "未測")}</i>` : esc(v[0])}</b>${v[1] ? ` <span>(${esc(v[1])})</span>` : ""}</td>`;
    const serve = S => `<div class="rt-serve"><h3>${S.head ? two(S.head) : bi("Users one card serves", "一張卡能服務幾人")}</h3>${S.concl ? `<p class="rt-sv-c">${two(S.concl)}</p>` : ""}<table><thead><tr><th>${bi("Input", "輸入")}</th>${(S.cols || [["4K", "4K"], ["8K", "8K"], ["16K", "16K"]]).map(c => `<th>${two(c)}</th>`).join("")}</tr></thead><tbody>${S.rows.map(r => `<tr><th>${two(r.m)}</th>${r.v.map(cellv).join("")}</tr>`).join("")}</tbody></table>` +
      /* with a one-line conclusion, the bar, notes and guesses fold away (TPI-Admin 2026-12-21, LMCache) */
      (S.concl ? `<details class="rt-sv-d"><summary>${bi("Details: bar, conditions and notes", "細節：門檻、條件與說明")}</summary>` : "") +
      [S.bar, S.note, S.common, S.guess].filter(Boolean).map(t => `<p>${two(t)}</p>`).join("") + (S.concl ? "</details>" : "") + (S.link === false ? "" : `<a href="benchmark-result.html#engines">${bi("Every cell →", "全部數據 →")}</a>`) + "</div>";
    const sol = document.createElement("section");
    sol.id = "rsExample"; sol.className = "rt-sol";
    sol.innerHTML = (x.title ? `<h2>${two(x.title)}</h2>` : "") +
      (x.story ? `<div class="rt-lead"><p class="rt-story"><b class="rt-scn">${bi("Test scenario: ", "測試情境配置（Scenario）：")}</b>${two(x.story)}</p></div>` : "") +
      (x.chips ? `<div class="rt-top"><div class="rt-figs">${x.chips.map(fig).join("")}</div>${x.basis ? `<p class="rt-basis">${two(x.basis)}</p>` : ""}${x.a ? `<div class="rt-cmp">${side(x.a)}<i aria-hidden="true">→</i>${side(x.b, true)}</div>` : ""}</div>` : "") +
      '<div class="rt-arch"></div><div class="rt-charts"></div>' + (x.points ? `<div class="rt-c">${x.points.map(box).join("")}</div>` : "") +
      /* why it is faster or slower: R&D points; sources folded (David 2026-12-14, reader feedback) */
      (x.why ? `<div class="rt-why"><h3>${two(x.why.h)}</h3><ul>${x.why.p.map(t => `<li>${two(t)}</li>`).join("")}</ul><details><summary>${bi("Sources", "依據")}</summary><p>${bi("Our measurements", "本團隊量測")}${x.why.src.map(u => ` · <a href="${esc(u[1])}" target="_blank" rel="noopener">${esc(u[0])}</a>`).join("")}</p></details></div>` : "") +
      /* David 2026-12-16 「怎麼又變冗長了 看看 dynamo」: title, then the scenario line, then the figures - nothing in between.
         The served-users table and the test conditions sit folded at the end. */
      (x.serve || x.note ? `<details class="rt-more"><summary>${x.serve ? (x.serve.head ? two(x.serve.head) : bi("Users one card serves", "一張卡能服務幾人")) : bi("Test conditions", "測試條件")}</summary>${x.serve ? serve(x.serve) : ""}${x.note ? `<p class="rt-story">${two(x.note)}</p>` : ""}</details>` : "");
    let detail = null;
    if (x.detail) {
      detail = document.createElement("section");
      detail.className = "rt-detail";
      detail.innerHTML = "<h3>" + bi("Study notes", "研究說明") + "</h3><dl>" + x.detail.map(r => `<dt>${bi(r[0], r[1])}</dt><dd>${bi(r[2], r[3])}</dd>`).join("") + "</dl>" +
        (key === "optimize" || key === "glimmer" || key === "kyojin" || key === "basalt" || key === "litellm" || key === "rayserve" ? '<a href="benchmark-result.html' + (key === "optimize" ? "" : "#" + (key === "litellm" || key === "rayserve" ? "gateway2" : key)) + '">' + bi("Benchmark Result →", "到 Benchmark Result →") + "</a>" : "") +
        /* the engines in the testing department's side-by-side table */
        (["maya", "magnitude", "basalt", "kyojin"].indexOf(key) > -1 ? '<a href="benchmark-result.html#engines">' + bi("All engines side by side →", "推論引擎總表 →") + "</a>" : "");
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
    /* the two answers side by side, started together and replayed at the measured times (David 2026-12-14) */
    if (x.out && x.a && x.b) {
      const O = x.out, isWait = O.kind === "wait", slow = isWait ? Math.max(O.a, O.b) : 1;
      const k = isWait ? 4 / slow : 1;                               // screen seconds per measured second
      const total = isWait ? 0 : Math.round(5 * Math.min(O.a, O.b));  // same answer length on both sides; the slower one needs 5 s
      const times = n => (n >= 10 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, ""));
      const same = O.unit && /tok/.test(O.unit[0]) ? [`${total} tokens`, `${total} tokens`] : [`${total} words`, `${total} 字`];
      const pace = !isWait ? [`real time · same ${same[0]} each`, `原速播放・兩側同為 ${same[1]}`] : Math.abs(k - 1) < .15 ? ["real time", "原速播放"] : k > 1 ? [`slowed ${times(k)}×`, `放慢 ${times(k)} 倍播放`] : [`sped up ${times(1 / k)}×`, `加快 ${times(1 / k)} 倍播放`];
      const what = isWait ? ["First-word wait is measured; the text is a sample.", "首字等待為實測值；文字為示意。"] : ["Output speed is measured; the text is a sample.", "輸出速度為實測值；文字為示意。"];
      const TXT = ["This is a sample answer. It appears word by word, following the measured result of each side.", "此段為示意回答，文字依兩側各自之實測結果逐步呈現，以比較速度差異。"];
      const out = document.createElement("div"); out.className = "rt-out";
      const col = (v, i) => `<div class="rt-o${i ? " hot" : ""}"><span>${two(v[0])}</span><b></b><i><u></u></i><p></p></div>`;
      out.innerHTML = `<h3>${bi("Output", "輸出對照")}<em>${bi(pace[0], pace[1])}</em></h3><div class="rt-outg">${col(x.a, 0)}${col(x.b, 1)}</div>` +
        `<p class="rt-story">${bi(what[0], what[1])}${O.extra ? " " + two(O.extra) : ""}</p>`;
      sol.querySelector(".rt-arch").after(out);
      const boxes = [...out.querySelectorAll(".rt-o")];
      const draw = t => {            // t = screen seconds since both started
        const zh = document.documentElement.getAttribute("data-lang") === "zh", text = TXT[zh ? 1 : 0];
        boxes.forEach((box, i) => {
          const v = i ? O.b : O.a, head = box.children[1], bar = box.children[2].firstChild, p = box.children[3];
          let shown, label;
          if (isWait) {
            const real = Math.min(t / k, v), after = t - v * k;       // the text speed is the same on both sides
            shown = after <= 0 ? 0 : Math.min(1, after / 1.6);
            label = `${real < 1 ? Math.round(real * 1000) : real.toFixed(2)}<small>${real < 1 ? "ms" : "s"} ${after >= 0 ? (zh ? "開始回答" : "first word") : (zh ? "等待中" : "waiting")}</small>`;
            bar.style.width = (real / slow * 100) + "%";
          } else {
            const got = Math.min(total, t * v); shown = got / total;
            label = `${(got / v).toFixed(1)}<small>s · ${v} ${esc(O.unit[zh ? 1 : 0])}${shown >= 1 ? (zh ? " · 完成" : " · done") : ""}</small>`;
            bar.style.width = (shown * 100) + "%";
          }
          head.innerHTML = label;
          p.textContent = text.slice(0, Math.round(text.length * shown));
          box.classList.toggle("done", shown >= 1);
        });
      };
      const cycle = (isWait ? slow * k + 1.6 : 5) + 2.5;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) draw(cycle);
      else { let t0 = null; const tick = now => { if (t0 === null) t0 = now; draw(((now - t0) / 1000) % cycle); requestAnimationFrame(tick); }; requestAnimationFrame(tick); draw(0); }
    }
    /* a page whose newest figures are not in its own report blocks draws them here (rows: label, control, candidate) */
    if (x.cases) {
      /* one chart or several; C.lower = smaller is better (seconds) */
      sol.querySelector(".rt-charts").innerHTML = [].concat(x.cases).map(C => {
        const max = Math.max(...C.rows.flatMap(r => [r[2], r[3]]));
        const bar = v => `<div><i style="width:${(v / max * 80).toFixed(1)}%"></i><span>${v}</span></div>`;
        return `<div class="rt-cases"><h3>${two(C.head)}<em>${esc(C.a)} / <span style="color:#f2b441">${esc(C.b)}</span></em></h3>` +
          C.rows.map(r => { const d = Math.round((r[3] / r[2] - 1) * 100); return `<div class="rt-cr"><span>${two([r[0], r[1]])}</span><div>${bar(r[2])}${bar(r[3])}</div><b class="${(C.lower ? d > 0 : d < 0) ? "r" : ""}">${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)}%</b></div>`; }).join("") + "</div>";
      }).join("");
    }
    const CHART = { eagle4: "#none", optimize: "#opPh2 .p3-figs", sglang: "#lmPh2 .p3-figs", lmcache: "#lmPh2 .p3-figs", colibri: "#opPh2 figure.p3-fig", rayserve: "#rsPh1 figure.p3-fig",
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
