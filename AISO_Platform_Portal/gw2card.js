/* Benchmark Result #gateway2: two-card tests of 12/14 (one card vs two, LiteLLM vs Ray Serve). */
(() => {
  const host = document.getElementById("brGw"); if (!host) return;
  const URL_ = "data/AISO_PRO6000_gateway_2card_20261214.json";
  const bi = (en, zh) => `${en}<small class="zhs">${zh}</small>`;
  const ok = (good, v) => `<b style="color:${good ? "#6fdc9a" : "#e0a283"}">${v}</b>`;
  const table = (head, rows) => `<div class="table-wrap"><table class="v2-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const h3 = (en, zh) => `<h3 style="margin-top:28px">${bi(en, zh)}</h3>`;
  const p = (en, zh) => `<p style="font-size:18px;margin:8px 0">${bi(en, zh)}</p>`;
  function grid(rows, paths, heads) {
    const keys = [...new Set(rows.map(r => r.input + "|" + r.users))].sort((a, b) => parseInt(a) - parseInt(b) || +a.split("|")[1] - +b.split("|")[1]);
    return table([bi("Input · people", "輸入 × 人數")].concat(heads), keys.map(k => {
      const [input, users] = k.split("|");
      return [`${input} · ${users}`].concat(paths.map(path => {
        const r = rows.find(x => x.input === input && x.users === +users && x.path === path);
        return r ? `${ok(r.ttft_p95_s <= 3, r.ttft_p95_s.toFixed(1) + " s")} · ${Math.round(r.agg_tok_s)} tok/s` : "—";
      }));
    }));
  }
  const URL2 = "data/AISO_PRO6000_gateway_2card_20261215.json";
  const get = u => fetch(u, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  function heads(N) {
    if (!N) return "";
    const H = N.heads, n = v => ok(typeof v === "number", typeof v === "number" ? v : v.replace("<", "&lt;"));
    const S = N.slot_no64k, sr = (k, name) => [name, `${S[k].ok} / ${S[k].n}`, ok(S[k].ttft_p95 <= 3, S[k].ttft_p95.toFixed(1) + " s"), Math.floor(S[k].tok_s_min) + " tok/s", `${S[k].by_kind["8k"]} / ${S[k].n}`];
    return `${h3("How many people: two cards, 12/15", "能服務幾人：兩卡 12/15")}
      ${p("Bar: first word within 3 s (95%), slowest person at least 20 tok/s, nothing failed, in all 3 rounds.", "標準：3 輪都要首字 3 秒內（95%）、最慢的人每秒至少 20 token、無失敗。")}
      ${table([bi("llama.cpp, Q4_K_M", "一張卡對兩張卡"), "4K", "16K"], [["one-card-direct", bi("One card", "單卡")], ["two-cards-litellm", bi("Two cards, LiteLLM", "兩卡 LiteLLM")]].map(([k, name]) => [name, n(H.l1["4K"][k]), n(H.l1["16K"][k])]))}
      <p class="kv-fine">${bi("Two cards at 4 people: first word 4.0, 2.1 and 3.8 s across the 3 rounds, so not counted. One request failed at 8 people (round 3): LiteLLM stopped it because the model kept repeating the same blank text (error 500).", "兩卡 4 人三輪首字 4.0、2.1、3.8 秒，不穩定、不列入。8 人第 3 輪有 1 筆失敗：LiteLLM 偵測到模型重複輸出同一段空白而中斷（錯誤 500）。")}</p>
      ${table([bi("vLLM, BF16, two cards", "兩卡分流"), "4K", "8K"], [["litellm-router", bi("LiteLLM", "LiteLLM")], ["ray-serve-router", bi("Ray Serve", "Ray Serve")]].map(([k, name]) => [name, n(H.r3["4K"][k]), n(H.r3["8K"][k])]))}
      <p class="kv-fine">${bi("Ray Serve at 8K counts as 8: one round at 16 people was 3.4 s. Engine and precision differ from the table above.", "Ray Serve 8K 列 8 人：16 人有一輪 3.4 秒。引擎與精度和上表不同，兩表不可直接比較。")}</p>
      ${h3("12 people, mixed requests without 64K", "12 人混合情境（不含 64K）")}
      ${table([bi("Model", "模型"), bi("Requests done", "完成請求"), bi("First word (95%)", "首字"), bi("Slowest person", "最慢的人"), bi("8K requests", "8K 請求占比")], [sr("gemma26", "Gemma 4 26B"), sr("qwen36", "Qwen3.6 35B")])}
      <p class="kv-fine">${bi("Neither meets the 3 s bar with 12 people. Almost all requests were 8K this time, a different mix from the run that included 64K. llama.cpp, one card.", "12 人兩者都未達 3 秒標準。本次幾乎全是 8K 請求，組成和含 64K 那次不同。llama.cpp、單卡。")}</p>
      <p class="kv-fine"><a href="${URL2}" download style="color:#d4bb6a">Download .JSON (12/15)</a></p>`;
  }
  Promise.all([get(URL_), get(URL2)]).then(([D, N]) => {
    if (!D) return;
    host.innerHTML = `<style>#brGw .v2-table{min-width:0;width:100%}#brGw .v2-table th,#brGw .v2-table td{white-space:normal;overflow-wrap:anywhere}</style><section class="report-section st-std" aria-label="Two-card tests">
      <header><h2>Two cards<span class="zh">兩卡實測 12/14～12/15</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">A second card added 21–64% total output, not double<small class="zhs">加第二張卡：總輸出多 4K +21～42%、16K +28～64%，都不到兩倍</small></p>
      ${p("The 12/15 rerun, with each person's speed recorded, counts people below. The 12/14 tables follow.", "12/15 補測有記錄每人速度，人數以下面第一段為準；其後為 12/14 的表。")}
      ${heads(N)}
      ${h3("One card against two", "單卡對兩卡")}
      <p class="kv-fine">${bi("Each cell: first word (95% of requests) · total output. llama.cpp, Q4_K_M.", "每格：首字（95% 請求）· 總輸出。llama.cpp、Q4_K_M。")}</p>
      ${grid(D.l1, ["one-card-direct", "two-cards-litellm", "two-cards-roundrobin"], [bi("One card", "單卡"), bi("Two, LiteLLM", "兩卡 LiteLLM"), bi("Two, taking turns", "兩卡輪流")])}
      ${p("LiteLLM and taking turns were close at 8 and 16 people; at 4 people LiteLLM answered sooner (2.2 s vs 3.5 s).", "8、16 人時兩種分派接近；4 人時 LiteLLM 首字較快（2.2 秒對 3.5 秒）。")}
      ${p("Likely (not verified): with several long inputs, reading them makes the others wait.", "推測（未驗證）：多人長輸入時，讀入輸入的工作彼此排隊，首字因此拉長。")}
      ${h3("Router: LiteLLM or Ray Serve", "分流：LiteLLM 或 Ray Serve")}
      <p class="kv-fine">${bi("Two cards, vLLM, BF16. Engine and precision differ from the table above: do not compare the two.", "兩卡、vLLM、BF16。引擎與精度和上表不同，兩表不可直接比較。")}</p>
      ${grid(D.r3, ["litellm-router", "ray-serve-router"], [bi("LiteLLM", "分流器"), bi("Ray Serve", "內建路由")])}
      ${p("At 16–32 people LiteLLM's first word was 11–17% sooner and its output 8–11% higher; at 8 people Ray Serve was slightly ahead.", "16～32 人時 LiteLLM 首字快 11～17%、總輸出多 8～11%；8 人時 Ray Serve 略優。")}
      ${p("4K, 32 people: both within 3 s (2.4 s and 2.9 s). 8K, 32 people: neither (5.4 s and 6.0 s).", "4K 32 人：兩者皆在 3 秒內（2.4、2.9 秒）。8K 32 人：皆未達（5.4、6.0 秒）。")}
      ${h3("Extra layer and long run", "多一層與長時間")}
      ${table([bi("Test", "項目"), bi("Result", "結果")], [
        [bi("LiteLLM in front of Ray Serve, 16 people", "LiteLLM 疊在 Ray Serve 前，16 人"), bi("First word 1.41 → 1.51 s (+0.1 s)", "首字 1.41 → 1.51 秒（+0.1 秒）")],
        [bi("Ray Serve adds copies by itself, 16 people for 30 min", "Ray Serve 自動增減副本，16 人連續 30 分鐘"), bi("1622 requests, 0 failed, first word 0.54 s", "1622 筆、0 失敗、首字 0.54 秒")],
        [bi("LiteLLM with 4 worker processes against no router, one card", "LiteLLM 開 4 個程序 對 不經分流，單卡"), bi("1 person: same, 1 of 18 failed. 8 people: median first word 4.6 → 6.3 s", "1 人：相同，18 筆中 1 筆失敗。8 人：首字中位 4.6 → 6.3 秒")]])}
      <p class="kv-fine">${bi("RTX PRO 6000 × 2, Gemma 4 26B, 1024 output tokens, median of 3 rounds, 12/14.", "RTX PRO 6000 兩張、Gemma 4 26B、輸出 1024、3 輪中位數，12/14。")}</p>
      <p class="kv-fine"><a href="${URL_}" download style="color:#d4bb6a">Download .JSON</a></p>
    </section>`;
    if (location.hash === "#gateway2") host.scrollIntoView();
  }).catch(() => {});
})();
