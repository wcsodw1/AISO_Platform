/* David 2026-12-14: every research page shows one worked example with measured figures and the benefit. Data: data/research-examples.json. */
(() => {
  const m = location.pathname.match(/([a-z0-9]+)-report(?:\.html)?$/);
  const tabs = document.querySelector(".lr-ptabs");
  if (!m || !tabs) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const bi = (en, zh) => `${esc(en)}<small class="zhs">${esc(zh)}</small>`;
  fetch("data/research-examples.json", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(D => {
    const x = D && D[m[1]];
    if (!x) return;
    const two = p => (p[1] && p[1] !== p[0] ? bi(p[0], p[1]) : esc(p[0]));
    const card = (v, hot) => `<div style="flex:1 1 240px;min-width:0;border:2px solid ${hot ? "#6fdc9a" : "rgba(244,239,228,.3)"};padding:14px 16px">
      <div style="font-size:17px;color:#d4bb6a">${two(v[0])}</div>${v[1].map((t, i) => `<div style="font-size:${i ? 18 : 26}px;font-weight:${i ? 400 : 700};overflow-wrap:anywhere">${two(t)}</div>`).join("")}</div>`;
    const chip = c => `<span style="display:inline-block;margin:0 18px 6px 0;font-size:17px"><b style="font-size:26px;color:${c.good ? "#6fdc9a" : "#e0a283"}">${esc(c.v)}</b> <span>${bi(c.en, c.zh)}</span></span>`;
    const box = document.createElement("section");
    box.id = "rsExample";
    box.style.cssText = "margin:24px 0;text-align:left";
    box.innerHTML = `<h2 style="font-size:24px;margin:0 0 8px">${bi("Example with measured figures", "舉例：實測效益")}</h2>
      <p style="font-size:19px;margin:0 0 12px">${bi(x.story[0], x.story[1])}</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:stretch">${card(x.a, false)}<div aria-hidden="true" style="align-self:center;font-size:28px;color:#d4bb6a">→</div>${card(x.b, true)}</div>
      <p style="margin:12px 0 4px">${x.chips.map(chip).join("")}</p>
      <p style="font-size:16px;color:#b9b2a3;margin:0"><span>${bi(x.note[0], x.note[1])}</span></p>`;
    tabs.parentNode.insertBefore(box, tabs);
  }).catch(() => {});
})();
