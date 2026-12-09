/* Input token tab: two views - Personal (our own Claude Code prompts, the existing view) and Public evidence (numbers from published papers / traces, several platforms). Own file so the personal view code is untouched. */
(function () {
  "use strict";
  const tab = document.getElementById("tabTokens"), mine = document.getElementById("itcRoot"); if (!tab || !mine) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bi = (en, zh) => `${esc(en)}<small class="zhs">${esc(zh)}</small>`;
  const k = n => n >= 1e3 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K" : String(Math.round(n));
  const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };
  const bar = document.createElement("div"), pub = document.createElement("div");
  bar.className = "itp-seg"; pub.className = "itp-pub"; pub.hidden = true;
  bar.innerHTML = `<button type="button" data-v="pub" class="on">${bi("Public evidence", "官方數據佐證")}</button><button type="button" data-v="mine">${bi("Personal", "個人資料")}</button>`;
  mine.parentNode.insertBefore(bar, mine); mine.parentNode.insertBefore(pub, mine.nextSibling);
  let P = null, M = null;
  const ld = u => fetch(u).then(r => r.json());
  function paint() {
    const lnk = (t, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${t}</a>` : t;
    const ev = e => `<li>${esc(e.en)}<small class="zhs">${esc(e.zh)}</small> <span class="itp-src">${lnk(esc(e.src), e.url)}</span></li>`;
    const MINE = { coding: "Coding", analysis: "Analysis", ops: "Ops", document: "Document", chat: "Normal Conversation", web: "Web Crawl" };
    const pick = cat => (M.rows || []).filter(x => x.cat === cat && x.calls > 0);
    const part = (n, id, en, zh, noteEn, noteZh, body) => `<section class="itp-part" id="${id}"><h2 class="itp-h"><span class="itp-n itp-n${n}">${n}</span>${bi(en, zh)}</h2><p class="itp-gold">${bi(noteEn, noteZh)}</p>${body}</section>`;
    const fold = (head, body) => `<section class="itp-f hv-fold hv-closed"><header>${head}</header><div class="itp-fb">${body}</div></section>`;
    // 1 categories: name + recommended input; details on hover
    const cats = (P.categories || []).map(c => fold(
      `<span class="itp-fn">${bi(c.en, c.zh)}</span><span class="itp-fv"><b>${esc(c.rec)}</b><i>${bi("also", "加測")} ${c.also.filter(x => x !== c.rec).map(esc).join(" · ")}</i></span>`,
      `<h4>${bi("Why this category", "為何有這類")}</h4><ul>${c.why.map(ev).join("")}</ul><h4>${bi("Token evidence", "Token 佐證")}</h4><ul>${c.tok.map(ev).join("")}</ul><p class="itp-basis">${bi(c.basis[0], c.basis[1])}</p><p class="itp-map">${bi("Your personal data", "你的個人資料")}: ${c.mine.length ? c.mine.map(m => esc(MINE[m] || m)).join(" · ") : bi("none yet", "尚無")}</p>`)).join("");
    // 2 departments: name + use cases; details on hover
    const SH = P.shapes || {};
    // suggested test length = the section-1 category this department maps to (our mapping, no new numbers)
    const CAT = Object.fromEntries((P.categories || []).map(c => [c.id, c]));
    const len = c => `<span class="itp-fv"><b>${esc(c.rec)}</b><i>${bi("also", "加測")} ${c.also.filter(x => x !== c.rec).map(esc).join(" · ")}</i></span>`;
    const depts = (P.departments || []).map(dp => fold(
      `<span class="itp-fn">${bi(dp.en, dp.zh)}</span><span class="itp-fu">${dp.uses.map(u => esc(u.zh)).join("、")}</span>${CAT[dp.cat] ? len(CAT[dp.cat]) : ""}`,
      `<p class="itp-share">${lnk(bi(dp.share.en, dp.share.zh), dp.share.url)}</p>${CAT[dp.cat] ? `<p class="itp-basis">${bi("Test length follows the category: " + CAT[dp.cat].en + " (our mapping by main use, not measured)", "建議測試長度沿用類別：" + CAT[dp.cat].zh + "（依主要用途對應，為我們的判斷，非量測）")}</p>` : ""}<table class="itp-dt"><thead><tr><th>${bi("Use case", "使用情境")}</th><th>${bi("Shape", "型態")}</th><th>${bi("Input", "輸入量級")}</th><th>${bi("Token basis", "Token 依據")}</th></tr></thead><tbody>${dp.uses.map(u => { const sh = SH[u.shape] || {}; return `<tr><td>${bi(u.en, u.zh)}</td><td>${bi(sh.en || u.shape, sh.zh || "")}</td><td class="itp-in2">${esc(u.range)}${u.est ? ` <span class="itp-est" title="Our estimate around the public anchor / 以公開數字為基礎的推估">${bi("est.", "估")}</span>` : ""}</td><td>${lnk(esc(sh.src || ""), sh.url)}</td></tr>`; }).join("")}</tbody></table>`)).join("");
    // 3 sources: group name + count; table on hover
    const yrow = (en, zh, n, i, o) => `<tr class="itp-you"><td>${bi(en, zh)}<span class="itp-what">${n} ${bi("prompts", "筆")}</span></td><td>median</td><td class="itp-in">${k(i)}</td><td>${k(o)}</td><td></td></tr>`;
    const srcs = P.groups.map(g => {
      const mr = g.mine ? pick(g.mine) : [], o = mr.length ? med(mr.map(x => x.output / x.calls)) : 0;
      const you = !mr.length ? "" : g.id === "chat" ? yrow("Your typed message (per turn)", "你打的訊息（每輪）", mr.length, med(mr.map(x => x.user_text)), o) : yrow("Your data, whole call (incl. cached)", "你的資料，整次呼叫（含快取）", mr.length, med(mr.map(x => x.cum_input / x.calls)), o) + yrow("Your data, new part only", "你的資料，只算新增", mr.length, med(mr.map(x => x.cum_new / x.calls)), o);
      const rows = g.rows.map(r => `<tr><td>${lnk(esc(r.src), r.url)}<span class="itp-what">${esc(r.what[0])}<small class="zhs">${esc(r.what[1])}</small></span></td><td>${esc(r.metric)}</td><td class="itp-in">${esc(r.in)}</td><td>${esc(r.out)}</td><td>${bi(P.tags[r.tag][0], P.tags[r.tag][1])}</td></tr>`).join("");
      return fold(`<span class="itp-fn">${bi(g.en, g.zh)}</span><span class="itp-fu">${g.rows.map(r => esc(r.src.split(/ [·(]/)[0])).join("、")}</span>`,
        `<table class="itp-st"><thead><tr><th>${bi("Source", "來源")}</th><th>${bi("Metric", "指標")}</th><th>${bi("Input", "輸入")}</th><th>${bi("Output", "輸出")}</th><th>${bi("Type", "性質")}</th></tr></thead><tbody>${rows}${you}</tbody></table>`);
    }).join("");
    const toc = [["itp-p1", "Input token category", "輸入類別"], ["itp-p2", "By department", "套用到公司情境"], ["itp-p3", "Source", "來源"]].map((t, i) => `<a href="#${t[0]}" data-go="${t[0]}"><span class="itp-n itp-n${i + 1}">${i + 1}</span>${bi(t[1], t[2])}</a>`).join("");
    pub.innerHTML = `<nav class="itp-toc" aria-label="Contents">${toc}</nav>
      ${part(1, "itp-p1", "Input token category", "輸入類別", "Defined from published research · hover for sources", "依公開研究定義・滑過看來源", `<div class="itp-list">${cats}</div><p class="itp-foot">${bi(P.left_out[0], P.left_out[1])}</p>`)}
      ${part(2, "itp-p2", "By department", "套用到公司情境", "Each department, its use cases and input size", "各部門的使用情境與輸入量級", `<div class="itp-list">${depts}</div><p class="itp-foot">${bi(P.dept_note[0], P.dept_note[1])}</p>${window.InputTokenSizing.workforce(P)}${window.InputTokenSizing.machines(P)}`)}
      ${part(3, "itp-p3", "Source", "來源", "Every token number and where it comes from", "每個 token 數字與出處", `<div class="itp-list">${srcs}</div><p class="itp-foot">${bi(P.note[0], P.note[1])}</p>`)}`;
    if (window.HoverFold) window.HoverFold.init(pub);
    pub.querySelectorAll("[data-go]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); const t = document.getElementById(a.dataset.go); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  }
  function show(v) {
    bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    mine.hidden = v !== "mine"; pub.hidden = v !== "pub";
    if (v === "pub" && !P) Promise.all([ld("data/input-token-public.json?v=workforce-2"), ld("data/input-token-category.json")]).then(r => { P = r[0]; M = r[1]; paint(); }).catch(() => { pub.innerHTML = `<p class="itp-note">${bi("Could not load the public data.", "公開資料載入失敗。")}</p>`; });
  }
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.v); });
  show("pub");      /* official data is the main view (David 2026-12-03); personal data is second */
})();
