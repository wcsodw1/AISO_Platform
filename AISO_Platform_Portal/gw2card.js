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
  fetch(URL_, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    if (!D) return;
    host.innerHTML = `<style>#brGw .v2-table{min-width:0;width:100%}#brGw .v2-table th,#brGw .v2-table td{white-space:normal;overflow-wrap:anywhere}</style><section class="report-section st-std" aria-label="Two-card tests">
      <header><h2>Two cards<span class="zh">兩卡實測 12/14</span></h2></header>
      <p style="color:#f3efe5;font-size:28px;margin:8px 0">A second card added 21–64% total output, not double<small class="zhs">加第二張卡：總輸出多 4K +21～42%、16K +28～64%，都不到兩倍</small></p>
      ${p("First word within 3 s (4K input, llama.cpp): one card did not meet it even with 4 people; two cards met it with 4, not with 8. Head count is not final: the slowest person's speed was not recorded.", "首字 3 秒內（4K、llama.cpp）：單卡 4 人即未達；兩卡 4 人達到、8 人未達。每人最慢速度未記錄，可服務人數待補。")}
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
