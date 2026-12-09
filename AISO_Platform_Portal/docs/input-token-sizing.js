/* Shared workforce weighting and the reference machine-sizing example. */
(function () {
  "use strict";

  const esc = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const bi = (en, zh) => `${esc(en)}<small class="zhs">${esc(zh)}</small>`;
  const table = (label, headings, rows) => `
    <div class="its-scroll" role="region" aria-label="${esc(label)}" tabindex="0">
      <table>
        <thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join("")}</tr></thead>
        <tbody>${rows.map(([label, ...values]) => `<tr><th scope="row">${label}</th>${values.map(value => `<td>${esc(value)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>`;

  function workforceRows(data) {
    const { workforceSizing, categories, departments } = data;
    const categoryById = new Map(categories.map(category => [category.id, category]));
    const rows = departments.map(department => ({
      name: bi(department.en, department.zh),
      count: workforceSizing.occupations[department.en],
      input: parseFloat(categoryById.get(department.cat).rec)
    }));
    rows.push({
      name: bi("Other occupations", "其餘未對應職類"),
      count: workforceSizing.total - rows.reduce((sum, row) => sum + row.count, 0),
      input: workforceSizing.otherInput
    });
    return rows;
  }

  function workforce(data) {
    const { workforceSizing } = data;
    const rows = workforceRows(data);
    const weighted = rows.reduce((sum, row) => sum + row.count / workforceSizing.total * row.input, 0);
    const formatted = rows.map(row => [
      row.name, (100 * row.count / workforceSizing.total).toFixed(2) + "%",
      row.input + "K", (row.count / workforceSizing.total * row.input).toFixed(2) + "K"
    ]);
    formatted.push([bi("Weighted average", "加權平均"), "100%", "—", weighted.toFixed(2) + "K"]);
    return `
      <section class="its-section">
        <h3>${bi("Workforce share × typical input", "部門人數占比 × 預設輸入")}</h3>
        <p>${bi("U.S. semiconductor and electronic component manufacturing occupations mapped to departments. Other occupations use 8K for this estimate.",
                 "以美國半導體與電子零組件製造業職類對應部門。其餘職類暫採 8K。")} <a href="${esc(workforceSizing.source)}">BLS OEWS · May 2023</a></p>
        ${table("Workforce share and typical input", [bi("Department", "部門"), bi("Workforce share", "人數占比"), bi("Typical input", "預設輸入"), bi("Weighted input", "加權貢獻")], formatted)}
      </section>`;
  }

  function machines(data) {
    const cases = data.workforceSizing.machineCases;
    const formatted = cases.map(row => [
      bi(...row.label), ...row.phases.map(([gpus, machines]) => `${gpus} GPU / ${machines} 台`)
    ]);
    return `
      <section class="its-section">
        <h3>${bi("Reference GPU and machine sizing", "GPU 與機台配置試算")}</h3>
        <p>${bi("Reference case: 70% concurrent usage, even traffic across Gemma 4 26B, Qwen3.6-35B and Qwen3.8-27B. RTX PRO 6000 96 GB (86.4 GB usable), eight GPUs per machine, one model per GPU. No standby machines included.",
                 "固定試算案例：70% 同時使用，三個模型平均分流。RTX PRO 6000 每卡 96 GB（可用 86.4 GB），每台八卡、一卡一模型，未含備援。")}</p>
        ${table("Reference GPU and machine sizing", [bi("Capacity condition", "配置條件"), bi("500 users / NP 350", "第一階段"), bi("4,000 users / NP 2,800", "第二階段")], formatted)}
        <p>${bi("Memory budget uses Q4_K_M weights, FP16 KV at 4K, 8K and 64K, 5 GB runtime per replica and 15% headroom. The NP 13 and NP 10 rows come from the single-GPU ladder test (llama.cpp Q4_K_M): about 13 users per GPU keep ≥20 tok/s at 4K, fewer at 16K. 64K is not measured. An estimate.",
                 "記憶體用 Q4_K_M 權重，分別加總 4K、8K、64K 的 FP16 KV，每個模型副本另加 5 GB 執行開銷與 15% 餘裕。NP 13／10 兩列依單卡階梯實測：4K 時每卡約 13 人可維持每請求 ≥20 tok/s，16K 更少；64K 未測。為估算。")}</p>
      </section>`;
  }

  function workload(data) {
    const counts = new Map();
    for (const {input, count} of workforceRows(data)) {
      counts.set(input, (counts.get(input) || 0) + count);
    }
    return Array.from(counts, ([input, count]) => ({input, count}))
      .sort((left, right) => left.input - right.input);
  }

  function replicas(groups, room, speed) {
    if (groups.some(group => group.count > 0 && group.perRequest > room)) return null;
    const np = groups.reduce((sum, group) => sum + group.count, 0);
    const kv = groups.reduce((sum, group) => sum + group.count * group.perRequest, 0);
    const minimum = Math.max(1, Math.ceil(kv / room), Math.ceil(np / speed));
    // Spread each input length across replicas, putting extra long requests on the lightest GPUs.
    for (let number = minimum; number <= Math.max(1, np); number++) {
      const bins = Array.from({length: number}, () => ({np: 0, kv: 0}));
      const fit = groups.every(group => {
        const base = Math.floor(group.count / number);
        const remainder = group.count % number;
        bins.sort((left, right) => left.kv - right.kv || left.np - right.np);
        return bins.every((bin, index) => {
          const add = base + Number(index < remainder);
          bin.np += add;
          bin.kv += add * group.perRequest;
          return bin.np <= speed && bin.kv <= room;
        });
      });
      if (fit) return {
        count: number,
        peakKV: bins.reduce((peak, bin) => Math.max(peak, bin.kv), 0)
      };
    }
    return null;
  }

  function calculate(core, mix, phases, models, settings) {
    const {gpuGB, perMachine, runtimeGB, headroomPct, modelShares} = settings;
    const headroom = 1 + headroomPct / 100;
    const speeds = settings.speeds || [Infinity, 13, 10];      // NP per GPU tiers; Customize passes its own for H100 / H200 / B300
    return phases.filter(phase => phase.np > 0).map(phase => {
      const requests = core.splitConcurrency(phase.np, mix.map(group => group.count));
      const byModel = models.map(() => []);
      const remaining = core.splitConcurrency(phase.np, modelShares);
      mix.forEach((group, index) => {
        const counts = core.splitConcurrency(requests[index], remaining);
        models.forEach((model, i) => {
          byModel[i].push({
            ...group, count: counts[i],
            perRequest: core.kvPerRequestGB(model, group.input * 1024, settings.kvBits)
          });
          remaining[i] -= counts[i];
        });
      });
      const rows = models.map((model, i) => {
        const groups = byModel[i];
        const weights = core.weightsOf(model, settings.quant).gb;
        const base = weights + runtimeGB;
        const room = gpuGB / headroom - base;
        const layouts = room > 0 ? speeds.map(speed => replicas(groups, room, speed)) : speeds.map(() => null);
        return {
          name: model.name, groups, layouts,
          memory: (base + groups.reduce((sum, group) => sum + group.count * group.perRequest, 0)) * headroom,
          peakGB: layouts[1] ? (base + layouts[1].peakKV) * headroom : null
        };
      });
      const totals = speeds.map((_, index) => {
        if (rows.some(row => !row.layouts[index])) return null;
        const gpus = rows.reduce((sum, row) => sum + row.layouts[index].count, 0);
        return {gpus, machines: Math.ceil(gpus / perMachine)};
      });
      return {...phase, rows, totals, requests};
    });
  }

  function liveMemory(phase) {
    return phase ? table("Memory budget by model",
      [bi("Model", "模型"), bi("Requests by input", "各輸入檔位 NP"), bi("Weights + KV + runtime", "單一模型副本總預算"), bi("Peak GPU budget at NP 13", "NP 13 配置每卡最高預算")],
      phase.rows.map(row => [
        esc(row.name), row.groups.map(group => group.input + "K × " + group.count).join(" · "),
        row.memory.toFixed(1) + " GB", row.peakGB === null ? "—" : row.peakGB.toFixed(1) + " GB"
      ])) : "";
  }

  function liveMachines(phases, levelOf) {
    if (!phases.length) return "";
    const labels = [
      bi("Memory fit only", "只看記憶體"),
      bi("If each GPU sustains NP 13", "每卡 NP 13 達速時"),
      bi("If each GPU sustains NP 10", "每卡 NP 10 達速時")
    ];
    return `
      <section class="its-section">
        <h3>${bi("RTX PRO 6000 capacity and machine count", "RTX PRO 6000 GPU 與機台數")}</h3>
        ${table("RTX PRO 6000 machine estimate",
          [bi("Capacity condition", "配置條件"), ...phases.map(phase => bi("Phase " + phase.number, phase.people + " 人 · NP " + phase.np))],
          labels.map((label, index) => [label, ...phases.map(phase => {
            const result = phase.totals[index];
            if (!result) return "Single-GPU layout unavailable / 單卡配置不可用";
            const level = levelOf(result.gpus, result.machines);
            return `${result.gpus} GPU / ${level.zh} × ${level.n} 台`;
          })]))}
        <p>${bi("One model per GPU. NP 13 and 10 come from the single-GPU ladder test (an estimate); 64K speed is not measured. Counts exclude spare machines.",
                 "一卡一模型。NP 13／10 依單卡階梯實測估算，64K 未測。台數未含備援。")}</p>
      </section>`;
  }

  const api = { workforce, machines, workload, calculate, liveMemory, liveMachines, data: null };
  window.InputTokenSizing = api;
  const workforceHost = document.getElementById("czWorkforceSizing");
  if (!workforceHost) return;
  fetch("data/input-token-public.json?v=workforce-1")
    .then(response => {
      if (!response.ok) throw new Error("Could not load sizing data");
      return response.json();
    })
    .then(data => {
      workforceHost.innerHTML = workforce(data);
      api.data = data;
      window.dispatchEvent(new Event("aiso-workforce"));
    })
    .catch(() => {
      workforceHost.textContent = "Could not load the workforce estimate. 部門加權資料載入失敗。";
    });
})();
