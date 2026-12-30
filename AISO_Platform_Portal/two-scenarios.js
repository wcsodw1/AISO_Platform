/* Two scenarios (R&D 12/30): one source, data/two-scenarios.json, and one download bundle (benchmark/two-scenarios/),
   drawn into every [data-two-scenarios] box: the Research page, Benchmark Result (PRO6000-HPE-2) and the HPE-2 retest report.
   data-here names the page, so its buttons lead to the other two. */
(() => {
  const boxes = document.querySelectorAll("[data-two-scenarios]");
  if (!boxes.length) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const bi = p => `${esc(p[0])}<small class="zhs">${esc(p[1])}</small>`;
  const css = `.ts-w table{width:100%;border-collapse:collapse}.ts-w th,.ts-w td{font-size:16px!important;text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid rgba(243,239,229,.12);white-space:normal!important;min-width:72px}
.ts-w th{color:#b9b2a3;font-weight:600}.ts-w .ts-o{color:#e8c46a;font-weight:700}.ts-w h3,.ts-w h4.ts-h{font-size:24px;color:#e8d98a;margin:24px 0 8px}.ts-w p,.ts-w li{font-size:16px;line-height:1.7}
.ts-w .ts-warn{margin:14px 0;padding:10px 14px;border:1px solid rgba(232,196,106,.45);border-radius:8px;color:#e9e5da}.ts-w .table-wrap{overflow-x:auto}
.ts-w small.zhs{white-space:normal!important}.ts-w code{font-size:16px;overflow-wrap:anywhere}.ts-w a{color:#9fd8ff;overflow-wrap:anywhere}
.ts-nav{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 14px}.ts-nav a,.ts-zip{display:inline-block;padding:8px 14px;border:1px solid rgba(159,216,255,.45);border-radius:8px;font-size:16px;font-weight:700;text-decoration:none}
.ts-zip{margin:4px 0 10px}.ts-w details{margin:6px 0}.ts-w summary{cursor:pointer;font-size:16px;color:#9fd8ff}.ts-w details ul{margin:6px 0;padding-left:20px}.ts-w td>details ul{columns:2 220px}
@media(max-width:600px){.ts-w th,.ts-w td{padding:8px 6px}.ts-w table{min-width:600px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  const tab = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${bi(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  fetch("data/two-scenarios.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    const prep = `<b class="ts-o">${bi(D.prep)}</b>`, res = `<b class="ts-o">${bi(D.result)}</b>`, B = D.base || "";
    const files = f => (f.status && !f.list ? `<b class="ts-o">${bi(f.status)}</b>` : f.list ? `<details><summary>${bi(["Files (" + f.list.length + ")", "檔案（" + f.list.length + " 個）"])}</summary><ul>${f.list.map(x => `<li><a href="${esc(B + x[0])}" target="_blank" rel="noopener">${esc(x[1])}</a></li>`).join("")}</ul></details>` : prep);
    boxes.forEach(b => {
      const here = b.getAttribute("data-here") || "";
      const nav = D.links ? `<div class="ts-nav">${D.links.filter(l => l.k !== here).map(l => `<a href="${esc(l.href)}">${bi(l.label)}</a>`).join("")}</div>` : "";
      const H = b.getAttribute("data-h") || "h3", h = t => `<${H} class="ts-h">${bi(t)}</${H}>`;
      b.classList.add("ts-w");
      const two = x => (Array.isArray(x) ? bi(x) : esc(x));
      const cell = (m, r) => `<code>${esc(m.cell + r.cell)}</code><br>${res}`;
      /* David 12/30 「這裡在幹嗎」: results pages show only one status line; the full plan lives on the Research page */
      if (b.getAttribute("data-mode") === "brief") {
        b.innerHTML = `<p>${bi(["Not run yet — waiting for approval and the question set. 4 models × typical / extreme, one model at a time on 8 GPUs, 100 users at once.", "尚未開跑，等待核准與題目決定。4 個模型 × 一般／極端，一次一個模型放滿 8 卡、同時 100 人。"])}</p>` + nav;
        return;
      }
      b.innerHTML = nav + `<p>${bi(D.lead)}</p>` +
        tab([["Scenario", "情境"], ["Users and GPUs", "人數與卡"], ["30% general chat", "30% 一般對話"], ["70% long text", "70% 長文本"]],
          D.rows.map(r => [`<b>${bi(r.name)}</b>`, bi(r.users), bi(r.chat), bi(r.long)])) +
        `<p class="ts-warn">${bi(["⚠ " + D.stress[0], "⚠ " + D.stress[1]])}</p>` +
        (D.models ? h(["Cells: one model at a time", "格子：一次一個模型"]) +
          tab([["#", "#"], ["Model", "模型"], ["How", "怎麼測"], ["Typical", "一般"], ["Extreme", "極端"]], D.models.map(m => [two(m.n), `<b>${two(m.name)}</b>`, bi(m.how), cell(m, D.rows[0]), cell(m, D.rows[1])])) +
          (D.matrix_note ? `<p>${bi(D.matrix_note)}</p>` : "") : "") +
        h(["What each workload looks like", "實際使用情境"]) + `<ul>${D.workload.map(t => `<li>${bi(t)}</li>`).join("")}</ul>` +
        (D.common ? `<details><summary>${bi(["Common conditions and what is measured", "共同條件與要量的數字"])}</summary><ul>${D.common.concat(D.measures || []).map(t => `<li>${bi(t)}${t[2] ? `<ul class="ts-src">${t[2].map(x => `<li><a href="${esc(x[0])}" target="_blank" rel="noopener">${bi([x[1], x[2]])}</a></li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></details>` : "") +
        (D.est ? `<details><summary>${bi(["Notes · estimate", "備註・估算"])}</summary><p>${bi(D.est)}</p></details>` : "") +
        h(["Scripts and input documents", "腳本與輸入文件"]) +
        (D.zip ? `<a class="ts-zip" href="${esc(D.zip.href)}" download>${bi(D.zip.label)} ↓</a>` : "") +
        tab([["Item", "項目"], ["Content", "內容"], ["Download", "下載"]], D.files.map(f => [bi(f.item), bi(f.what), files(f)])) +
        h(["Source datasets", "來源資料集"]) +
        tab([["Dataset", "資料集"], ["Used for", "用途"], ["License", "授權"]], D.datasets.map(d => [esc(d.name) + (d.nofile && D.nofile ? `<br><small>${bi(D.nofile)}</small>` : ""), bi(d.use), d.license ? esc(d.license) : (D.nolic ? bi(D.nolic) : prep)])) +
        (D.ds_note ? `<p>${bi(D.ds_note)}</p>` : "");
    });
  });
})();
