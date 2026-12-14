/* Inference engine speed (David 2026-12-14): one page, every engine measured under the same parameters, compared with
   llama.cpp on the same card the same day. Data: data/engine-speed.json. Positive % = better. */
(() => {
  const $ = id => document.getElementById(id);
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CELL = c => { const [n, i] = c.split("x"); return [`${n} ${n === "1" ? "user" : "users"} · ${i / 1024}K`, `${n} 人・輸入 ${i / 1024}K`]; };
  const pct = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(0) + "%";
  let D, M = 0, C = "5x16384";
  const gain = (b, r, k) => k === "tok_s" ? (r / b - 1) * 100 : (1 - r / b) * 100;   // first token: shorter = better
  function chart() {
    const m = D.models[M], rows = [];
    for (const k of ["tok_s", "ttft_s"]) {
      const items = m.engines.map(e => { const b = e.base.find(x => x.cell === C), r = e.run.find(x => x.cell === C); return { e, b: b[k], r: r[k] }; });
      const max = Math.max(...items.flatMap(x => [x.b, x.r]));
      const unit = k === "tok_s" ? "tok/s" : "s";
      const t = k === "tok_s" ? bi("Total output (higher is better)", "總輸出（越高越好）") : bi("First token wait (shorter is better)", "首字等待（越短越好）");
      const bars = items.map(x => {
        const g = gain(x.b, x.r, k), cls = g >= 0 ? "g" : "r";
        return `<div class="es-row"><div class="nm">llama.cpp<em>${bi("same card, same day", "同卡同日對照")}</em></div><div class="es-bar"><i style="width:${x.b / max * 100}%"></i><span>${x.b} ${unit}</span></div><div class="pc n">—</div></div>` +
          `<div class="es-row"><div class="nm">${esc(x.e.name)}<em>${x.e.quality_fail ? `<b class="r">${bi("answers broken, not usable", "答案錯亂，不可用")}</b>` : x.e.same_precision ? bi("same precision", "同精度") : bi("precision differs", "精度不同")}</em></div><div class="es-bar"><i class="eng${x.e.same_precision ? "" : " diff"}" style="width:${x.r / max * 100}%"></i><span>${x.r} ${unit}</span></div><div class="pc ${x.e.quality_fail ? "n" : cls}">${x.e.quality_fail ? "✕ " : ""}${pct(g)}</div></div>`;
      }).join("");
      rows.push(`<div class="es-card"><h2>${t}</h2>${bars}</div>`);
    }
    $("esChart").innerHTML = rows.join("") + `<p class="es-note">${bi("Striped bar = engine runs at a different precision (not like for like).", "斜紋 = 引擎以不同精度運算（非同條件）。")}</p>`;
  }
  function table() {
    const m = D.models[M], cells = m.engines[0].base.map(x => x.cell);
    const head = `<tr><th>${bi("Users · input", "人數・輸入")}</th>${m.engines.map(e => `<th>${esc(e.name)}<br>${bi("output / first token", "總輸出／首字")}</th>`).join("")}</tr>`;
    const body = cells.map(c => `<tr><td>${bi(...CELL(c))}</td>${m.engines.map(e => {
      const b = e.base.find(x => x.cell === c), r = e.run.find(x => x.cell === c), a = gain(b.tok_s, r.tok_s, "tok_s"), f = gain(b.ttft_s, r.ttft_s, "ttft_s");
      return `<td><b class="${a >= 0 ? "g" : "r"}">${pct(a)}</b> / <b class="${f >= 0 ? "g" : "r"}">${pct(f)}</b></td>`;
    }).join("")}</tr>`).join("");
    const notes = m.engines.map(e => `<li><b>${esc(e.name)}</b>${bi(esc(e.note_en), esc(e.note_zh))} · <a href="${esc(e.result)}">Benchmark Result</a> · <a href="${esc(e.report)}">${bi("Report", "報告")}</a></li>`).join("");
    $("esTable").innerHTML = `<div class="es-card"><h2>${bi("All six cells, vs llama.cpp", "全部 6 格，相對 llama.cpp")}</h2><div class="es-tbl"><table><thead>${head}</thead><tbody>${body}</tbody></table></div><p class="es-note">${bi("Positive = better. First token: positive = shorter wait.", "正值＝較佳；首字為正代表等待較短。")}</p><ul class="es-l">${notes}</ul></div>`;
  }
  function other() {
    const li = a => a.map(x => `<li><b>${esc(x.name)}</b>${x.model ? esc(x.model) + " · " : ""}${bi(esc(x.en), esc(x.zh))} · <a href="${esc(x.report)}">${bi("Report", "報告")}</a></li>`).join("");
    $("esOther").innerHTML = (D.pending.length ? `<div class="es-card"><h2>${bi("Testing today", "今日測試中")}</h2><ul class="es-l">${li(D.pending)}</ul></div>` : "") +
      `<div class="es-card"><h2>${bi("Not yet under the same conditions", "尚未以相同條件測試")}</h2><ul class="es-l">${li(D.not_same)}</ul></div>`;
  }
  function pick() {
    const mb = D.models.map((m, i) => `<button type="button" class="es-b${i === M ? " on" : ""}" data-m="${i}">${esc(m.name)}</button>`).join("");
    const cb = D.models[M].engines[0].base.map(x => `<button type="button" class="es-b${x.cell === C ? " on" : ""}" data-c="${x.cell}">${bi(...CELL(x.cell))}</button>`).join("");
    $("esPick").innerHTML = `<div class="es-grp"><span>${bi("Model", "模型")}</span>${mb}</div><div class="es-grp"><span>${bi("Users · input", "人數・輸入")}</span>${cb}</div>`;
  }
  function draw() { pick(); chart(); table(); other(); }
  document.addEventListener("click", e => { const b = e.target.closest("button.es-b"); if (!b || !$("esPick").contains(b)) return; if (b.dataset.m) M = +b.dataset.m; if (b.dataset.c) C = b.dataset.c; draw(); });
  fetch("data/engine-speed.json?t=" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(d => {
    D = d; const n = d.models.reduce((s, m) => s + m.engines.length, 0);
    $("esHead").innerHTML = `<b>${bi("Engines against llama.cpp under identical settings", "各引擎與 llama.cpp 相同條件比較")}</b>${bi(esc(d.conditions_en), esc(d.conditions_zh))} · ${esc(d.machine)} · ${esc(d.date)}`;
    draw();
  });
})();
