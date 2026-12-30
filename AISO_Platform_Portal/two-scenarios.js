/* Two scenarios (R&D 12/30): one source, data/two-scenarios.json, drawn into every [data-two-scenarios] box
   (the HPE-2 retest report and the Research page), so both show the same table, files and status. */
(() => {
  const boxes = document.querySelectorAll("[data-two-scenarios]");
  if (!boxes.length) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const bi = p => `${esc(p[0])}<small class="zhs">${esc(p[1])}</small>`;
  const css = `.ts-w table{width:100%;border-collapse:collapse}.ts-w th,.ts-w td{font-size:16px;text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid rgba(243,239,229,.12);white-space:normal;min-width:72px}
.ts-w th{color:#b9b2a3;font-weight:600}.ts-w .ts-o{color:#e8c46a;font-weight:700}.ts-w h3{font-size:24px;color:#e8d98a;margin:24px 0 8px}.ts-w p,.ts-w li{font-size:16px;line-height:1.7}
.ts-w .ts-warn{margin:14px 0;padding:10px 14px;border:1px solid rgba(232,196,106,.45);border-radius:8px;color:#e9e5da}.ts-w .table-wrap{overflow-x:auto}
.ts-w small.zhs{white-space:normal}@media(max-width:600px){.ts-w th,.ts-w td{padding:8px 6px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  const tab = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${bi(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  fetch("data/two-scenarios.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    const prep = `<b class="ts-o">${bi(D.prep)}</b>`, res = `<b class="ts-o">${bi(D.result)}</b>`;
    const link = (href, label) => (href ? `<a href="${esc(href)}">${bi(label)}</a>` : prep);
    const html = `<p>${bi(D.lead)}</p>` +
      tab([["Scenario", "情境"], ["Users and GPUs", "人數與卡"], ["30% general chat", "30% 一般對話"], ["70% long text", "70% 長文本"], ["Result", "結果"]],
        D.rows.map(r => [`<b>${bi(r.name)}</b>`, bi(r.users), bi(r.chat), bi(r.long), res])) +
      `<h3>${bi(["What each workload looks like", "實際使用情境"])}</h3><ul>${D.workload.map(t => `<li>${bi(t)}</li>`).join("")}</ul>` +
      `<p class="ts-warn">${bi(["⚠ " + D.stress[0], "⚠ " + D.stress[1]])}</p>` +
      `<h3>${bi(["Scripts and input documents", "腳本與輸入文件"])}</h3>` +
      tab([["Item", "項目"], ["Content", "內容"], ["Status", "狀態"]], D.files.map(f => [bi(f.item), bi(f.what), link(f.href, ["Download", "下載"])])) +
      `<h3>${bi(["Source datasets", "來源資料集"])}</h3>` +
      tab([["Dataset", "資料集"], ["Used for", "用途"], ["License", "授權"]], D.datasets.map(d => [esc(d.name), bi(d.use), d.license ? esc(d.license) : prep]));
    boxes.forEach(b => { b.classList.add("ts-w"); b.innerHTML = html; });
  });
})();
