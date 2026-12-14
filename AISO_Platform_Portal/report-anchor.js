/* A link such as ...-report.html#llCharts must show those charts: open the fold, switch to the phase that holds them, then scroll. */
(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const id = ((nav && nav.name.split("#")[1]) || location.hash.slice(1));   /* the page rewrites the hash before this runs */
  if (!/Charts$/.test(id)) return;
  let tries = 0;
  const go = () => {
    const el = document.getElementById(id);
    if (!el || el.offsetHeight + el.children.length === 0) { if (++tries < 40) setTimeout(go, 200); return; }
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p.tagName === "DETAILS") p.open = true;
      const m = p.id && p.id.match(/Phase(\d)$/);
      if (p.hidden) { const t = m && document.getElementById("lrTab" + m[1]); if (t) t.click(); p.hidden = false; }
      if (p !== document.body && getComputedStyle(p).display === "none") p.style.setProperty("display", "block", "important");
    }
    setTimeout(() => el.scrollIntoView(), 400);
  };
  setTimeout(go, 600);
})();
