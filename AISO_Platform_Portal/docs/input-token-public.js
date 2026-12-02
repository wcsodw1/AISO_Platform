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
  bar.innerHTML = `<button type="button" data-v="mine" class="on">${bi("Personal", "個人資料")}</button><button type="button" data-v="pub">${bi("Public evidence", "官方數據佐證")}</button>`;
  mine.parentNode.insertBefore(bar, mine); mine.parentNode.insertBefore(pub, mine.nextSibling);
  let P = null, M = null;
  const ld = u => fetch(u).then(r => r.json());
  function paint() {
    const pick = cat => (M.rows || []).filter(x => x.cat === cat && x.calls > 0);
    const yrow = (en, zh, n, i, o) => `<tr class="itp-you"><td>${bi(en, zh)}<span class="itp-what">${n} ${bi("prompts", "筆")}</span></td><td>median</td><td class="itp-in">${k(i)}</td><td>${k(o)}</td><td></td></tr>`;
    const nsrc = P.groups.reduce((a, g) => a + g.rows.length, 0), nplat = new Set(P.groups.flatMap(g => g.rows.map(r => r.src.split(/ [·(]/)[0]))).size;
    const groups = P.groups.map(g => {
      const mr = g.mine ? pick(g.mine) : [];
      const rows = g.rows.map(r => `<tr><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)}</a><span class="itp-what" title="${esc(r.what[0] + " / " + r.what[1])}">${esc(r.what[0])}<small class="zhs">${esc(r.what[1])}</small></span></td><td>${esc(r.metric)}</td><td class="itp-in">${esc(r.in)}</td><td>${esc(r.out)}</td><td><span class="itp-tag itp-${r.tag}">${esc(P.tags[r.tag][0])}<small class="zhs">${esc(P.tags[r.tag][1])}</small></span></td></tr>`).join("");
      const o = mr.length ? med(mr.map(x => x.output / x.calls)) : 0;
      const you = !mr.length ? "" : g.id === "chat" ? yrow("Your typed message (per turn)", "你打的訊息（每輪）", mr.length, med(mr.map(x => x.user_text)), o) : yrow("Your data, whole call (incl. cached)", "你的資料，整次呼叫（含快取）", mr.length, med(mr.map(x => x.cum_input / x.calls)), o) + yrow("Your data, new part only", "你的資料，只算新增", mr.length, med(mr.map(x => x.cum_new / x.calls)), o);
      return `<section class="itp-g"><h3>${bi(g.en, g.zh)}</h3><table><thead><tr><th>${bi("Source", "來源")}</th><th>${bi("Metric", "指標")}</th><th>${bi("Input", "輸入")}</th><th>${bi("Output", "輸出")}</th><th>${bi("Type", "性質")}</th></tr></thead><tbody>${rows}${you}</tbody></table></section>`;
    }).join("");
    pub.innerHTML = `<p class="itp-lead"><b>${bi("Chat is hundreds of tokens, coding agents send 70K–130K per call (95 %+ cached)", "聊天只有數百 token，程式 agent 每次呼叫送 7 萬～13 萬（95% 以上是快取）")}</b></p>
      <p class="itp-sub">${nsrc} ${bi("sources", "個來源")} · ${esc(P.updated)}</p>${groups}<p class="itp-note">${bi(P.note[0], P.note[1])}</p>`;
  }
  function show(v) {
    bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    mine.hidden = v !== "mine"; pub.hidden = v !== "pub";
    if (v === "pub" && !P) Promise.all([ld("data/input-token-public.json"), ld("data/input-token-category.json")]).then(r => { P = r[0]; M = r[1]; paint(); }).catch(() => { pub.innerHTML = `<p class="itp-note">${bi("Could not load the public data.", "公開資料載入失敗。")}</p>`; });
  }
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.v); });
})();
