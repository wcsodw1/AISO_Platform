/* PRO6000 single-GPU Q4_K_M ladder. Results may arrive in batches. */
(function () {
  "use strict";
  const host = document.getElementById("pro6000LadderRows");
  if (!host) return;

  const models = [
    ["gemma26", "Gemma 4 26B"],
    ["qwen36", "Qwen3.6-35B"],
    ["qwen38", "Qwen3.8-27B"]
  ];
  const lengths = [4096, 16384];
  const steps = [10, 20, 30, 50, 100];
  const overload = /^(OVERLOAD|OOM)$/i;
  function render(rows) {
    host.innerHTML = models.map(([id, name]) => lengths.map(input => {
      const cells = steps.map(np => {
        const result = rows.find(row => row.model === id && row.input === input && row.np === np &&
          (overload.test(row.status) || (row.status === "PASS" && Number.isFinite(row.normalized_tps))));
        if (!result) return "Not tested yet<small class=\"zhs\">待測</small>";
        if (overload.test(result.status)) return "Overload<small class=\"zhs\">超負載</small>";
        return result.normalized_tps.toFixed(1) + " tok/s";
      });
      return `<tr><th scope="row">${name}</th><td>${input / 1024}K</td>${cells.map(cell => `<td>${cell}</td>`).join("")}</tr>`;
    }).join("")).join("");
  }

  render([]);
  fetch("data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_qwen.json")
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const baseline = data?.kv_types?.find(entry => entry.key === "baseline");
      if (Array.isArray(baseline?.rows)) render(baseline.rows);
    })
    .catch(() => {}); // Keep pending cells when the benchmark result file is unavailable.
})();
