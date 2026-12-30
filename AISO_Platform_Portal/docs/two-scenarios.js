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
.ts-w h4.ts-h4{font-size:21px;color:#9fd8ff;margin:18px 0 6px}.ts-w .ts-cell{border:1px solid rgba(243,239,229,.14);border-radius:8px;padding:8px 12px;margin:8px 0}.ts-w .ts-cell>summary{font-size:17px;color:#f3efe5}.ts-w .ts-pre{white-space:pre-wrap;font-size:16px;line-height:1.6;max-height:420px;overflow:auto;background:rgba(0,0,0,.25);padding:10px;border-radius:6px}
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
      const mode = b.getAttribute("data-mode") || "";
      const qlink = `<a href="scenarios-report.html#question-samples">${bi(["Questions →", "題目 →"])}</a>`;
      const navq = here === "research" ? nav : nav.replace('<div class="ts-nav">', '<div class="ts-nav">' + qlink);
      const status = D.status ? `<p>${bi(D.status)}</p>` : `<p>${bi(["Not run yet — question set being generated (question types approved). 4 models × typical / extreme, one model at a time on 8 GPUs, 100 users at once.", "尚未開跑：題庫產生中（題目方向已核准）。4 個模型 × 一般／極端，一次一個模型放滿 8 卡、同時 100 人。"])}</p>`;
      /* R&D 12/30 (David 「可以請更新到測試benchmark跟research」): the questions, one source for every page */
      const Q = D.questions, H4 = t => `<h4 class="ts-h4">${bi(t)}</h4>`;
      const PG = D.progress, pgHTML = () => !PG ? "" : `<p><b>${bi(["Question set progress (" + PG.as_of + ")", "題庫進度（" + PG.as_of + "）"])}</b></p><ul>${PG.items.map(x => `<li>${bi(x)}</li>`).join("")}</ul>` + (PG.wait && PG.wait.length ? `<p>${bi(["Still waiting for: " + PG.wait.map(w => w[0]).join("; "), "另外還在等：" + PG.wait.map(w => w[1]).join("、")])}</p>` : "");
      const qsHTML = () => !Q ? "" : `<p class="ts-warn">${bi(Q.note)}</p>` + pgHTML() + Q.groups.map(g => H4(g.name) + `<p>${bi(g.how)}</p>` +
        (g.sets ? tab([["Turn", "輪"]].concat(g.sets.map((x, i) => ["Set " + (i + 1) + ": " + x.name, "第 " + (i + 1) + " 組：" + x.name])), g.sets[0].qs.map((_, k) => [String(k + 1)].concat(g.sets.map(x => esc(x.qs[k])))))
          : tab(g.head, g.rows.map(r => r.map(c => esc(c)))))).join("");
      if (mode === "questions") { b.innerHTML = qsHTML(); return; }
      /* R&D 12/30 spec §7 (David 「這次測試要驗證公式是否合理」): prediction written before the run, measured after */
      const F = D.formula, fmHTML = () => !F ? "" : `<p>${bi(F.lead)}</p>` +
        tab([["Formula", "公式"], ["Prediction", "預測"], ["Measured", "實測對照"], ["Measured value", "實測"]], F.rows.map(r => [bi(r[0]), bi(r[1]), bi(r[2]), res])) + `<p>${bi(F.concl)}</p>`;
      /* R&D 12/30: every cell opens to what is tested, the model's outputs and the result */
      const pick = (k, n) => { const g = Q && Q.groups.find(x => x.k === k); if (!g) return ""; return g.sets ? `<ol>${g.sets[0].qs.slice(0, n).map(q => `<li>${esc(q)}</li>`).join("")}</ol>` : tab(g.head, g.rows.slice(0, n).map(r => r.map(c => esc(c)))); };
      const cellsHTML = () => (D.models || []).map(m => D.rows.map((r, i) => {
        const id = m.cell + r.cell, L = i ? ["long16k", "chat64k"] : ["long4k", "chat4k"], gname = k => Q.groups.find(x => x.k === k).name;
        return `<details class="ts-cell" data-cell="${esc(id)}"><summary><b>${esc(m.name)}</b> · ${bi(r.name)} · <code>${esc(id)}</code> · ${res}</summary><div class="ts-cb">` +
          H4(["What is tested", "在測什麼"]) + `<ul><li>${bi(["Model: " + m.name + " — " + m.how[0], "模型：" + m.how[1]])}</li><li>${bi(D.mix)}</li><li>${bi(["Long text " + r.long[0], "長文本 " + r.long[1]])}</li><li>${bi(["General chat " + r.chat[0], "一般對話 " + r.chat[1]])}</li></ul>` +
          (Q ? L.map(k => `<p><b>${bi(gname(k))}</b></p>` + pick(k, 3)).join("") : "") +
          H4(["Output", "Output（模型實際回答）"]) + `<div class="ts-out">${res}<p>${bi(["Each sample shows the full answer with output tokens, whether it hit 512 (cut off), first-token time, per-user tok/s and cache_n.", "每題顯示回答全文，以及輸出 token 數、是否寫到 512 被截斷、首字時間、每人 tok/s、cache_n。"])}</p></div>` +
          H4(["Result and formula check", "結果與公式對照"]) + `<div class="ts-fm">${fmHTML()}</div>` + "</div></details>";
      }).join("")).join("");
      if (mode === "report") {
        b.innerHTML = status + navq + `<p>${bi(["Click a cell to see what is tested, the outputs and the result.", "點開每一格，看在測什麼、模型回答與結果。"])}</p>` + cellsHTML();
        b.querySelectorAll("details.ts-cell").forEach(d => (() => {
          if (!D.outputs) return;
          fetch(D.outputs + d.dataset.cell + ".json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(o => {
            if (!o || (o.scan && (o.scan.ip || o.scan.path || o.scan.person_or_customer_name))) return;
            const sb = d.querySelector("summary .ts-o"); if (sb && o.status === "done") { sb.innerHTML = bi(["Done", "完成"]); sb.style.color = "#6fdc9a"; }
            const R = o.results || {}, G = R.grade || {}, F2 = o.formula || {}, n0 = v => (v == null ? "—" : esc(v)), K = { longtext_4k: ["Long text 4K", "長文本 4K"], longtext_16k: ["Long text 16K (turn 8)", "長文本 16K（第 8 輪）"], chat_4k: ["General chat 4K", "一般對話 4K"], chat_64k: ["General chat 64K", "一般對話 64K"] };
            const sp = x => (x >= 20 ? "#6fdc9a" : x >= 12 ? "#e8c46a" : "#ef8f78"), tt = x => (x <= 5 ? "#6fdc9a" : "#e8c46a"), cv = (x, f) => (x == null ? "—" : `<b style="color:${f(x)}">${esc(x)}</b>`);
            d.querySelector(".ts-out").innerHTML = tab([["Per-user tok/s p50 / slowest", "每人 tok/s 中位數／最慢"], ["≥20 / 12–20 / <12", "≥20／12～20／<12"], ["First token p50 / p95 (s)", "首字 p50／p95（秒）"], ["Output tokens p50 · cut at 512", "輸出 token 中位數・寫到 512"], ["Peak GPU memory", "顯存高峰"]],
              [[cv(R.tok_s_p50, sp) + " / " + cv(R.tok_s_min, sp), n0(G.ge20) + " / " + n0(G["12to20"]) + " / " + n0(G.lt12), cv(R.ttft_p50_s, tt) + " / " + cv(R.ttft_p95_s, tt), n0(R.out_tokens_p50) + " · " + n0(R.cut_at_512_pct) + "%", n0(R.peak_vram_gb_card) + " GB (" + n0(R.peak_vram_pct) + "%)"]]) +
              (o.examples || []).map(x => `<details><summary>${bi(K[x.kind] || [x.kind, x.kind])}：${esc(x.question || "")}</summary><p><small>${esc([(x.docs || []).join("、"), x.input_tokens + " in", x.output_tokens + " out", x.cut_at_512 ? "cut at 512" : "ended", "TTFT " + x.ttft_s + " s", x.tok_s + " tok/s", "cache_n " + x.cache_n, x.rule].filter(Boolean).join(" · "))}</small></p><pre class="ts-pre">${esc(x.answer || "")}</pre></details>`).join("");
            const fr = (k, en, zh) => { const f = F2[k]; if (!f) return null; const col = f.red ? "#ef8f78" : "#6fdc9a"; return [bi([en, zh]), n0(f.pred_gb != null ? f.pred_gb + " GB" : f.pred), n0(f.meas_gb != null ? f.meas_gb + " GB" : f.meas_p50 + " / " + f.meas_min), `<b style="color:${col}">${n0(f.diff_pct)}%</b>` + (f.why ? `<br><small>${esc(f.why)}</small>` : "")]; };
            const rows = [fr("vram", "GPU memory per card", "每卡顯存"), fr("speed", "Speed (per-user tok/s)", "速度（每人 tok/s）")].filter(Boolean);
            if (rows.length) { const fb = d.querySelector(".ts-fm"); if (fb) fb.innerHTML = tab([["Item", "項目"], ["Prediction (saved before run)", "預測（開跑前存檔）"], ["Measured", "實測"], ["Gap", "差多少"]], rows); }
          }).catch(() => {});
        })());
        return;
      }
      if (mode === "brief") { b.innerHTML = status + navq; return; }
      b.innerHTML = nav + `<p>${bi(D.lead)}</p>` +
        tab([["Scenario", "情境"], ["Users and GPUs", "人數與卡"], ["30% general chat", "30% 一般對話"], ["70% long text", "70% 長文本"]],
          D.rows.map(r => [`<b>${bi(r.name)}</b>`, bi(r.users), bi(r.chat), bi(r.long)])) +
        `<p class="ts-warn">${bi(["⚠ " + D.stress[0], "⚠ " + D.stress[1]])}</p>` +
        (D.models ? h(["Cells: one model at a time", "格子：一次一個模型"]) +
          tab([["#", "#"], ["Model", "模型"], ["How", "怎麼測"], ["Typical", "一般"], ["Extreme", "極端"]], D.models.map(m => [two(m.n), `<b>${two(m.name)}</b>`, bi(m.how), cell(m, D.rows[0]), cell(m, D.rows[1])])) +
          (D.matrix_note ? `<p>${bi(D.matrix_note)}</p>` : "") : "") +
        h(["What each workload looks like", "實際使用情境"]) + `<ul>${D.workload.map(t => `<li>${bi(t)}</li>`).join("")}</ul>` +
        (F ? h(["Formula check", "驗證公式"]) + fmHTML() : "") +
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
