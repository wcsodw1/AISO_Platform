/* David 2026-12-10: no three-tab switcher. Part 1 to Part 3 are stacked; Part 1 is open, the others folded with a one-line summary.
   Hover (short delay) opens a part; a click or tap opens or closes it. #part2 in the address opens that part. */
(function () {
  var bar = document.querySelector(".lr-ptabs"); if (!bar) return;
  var tabs = [].slice.call(bar.querySelectorAll(".lr-ptab")), items = [];
  var css = document.createElement("style");
  css.textContent = ".lr .lr-ptabs.pa-hide{display:none}.pa-h{display:block;width:100%;text-align:left;margin:14px 0 0;padding:14px 20px;border:1px solid var(--line,rgba(243,239,229,.18));border-left:4px solid var(--gold,#c8b875);border-radius:4px;background:rgba(255,255,255,.02);color:var(--ivory,#f3efe5);font:inherit;cursor:pointer}.pa-h:hover{background:rgba(200,184,117,.08)}.pa-t{display:block;font-size:22px;font-weight:700}.pa-t small.zhs{margin-left:8px;font-size:18px}.pa-t i{float:right;font-style:normal;color:var(--gold,#c8b875)}.pa-s{display:block;margin-top:6px;font-size:17px;line-height:1.5;color:#cfd5df}.pa-s:empty{display:none}.pa-s b{margin-right:12px;color:var(--gold,#c8b875)}.pa-s>span{margin-left:8px}.pa-s>b:first-child+span,.pa-s>.lg-en:first-child{margin-left:0}.lr .pa-b.pa-closed{display:none!important}.lr .pa-b.pa-open{display:block!important;margin-top:8px}";
  document.head.appendChild(css);
  function toggle(it, open) {
    it.body.classList.toggle("pa-open", open); it.body.classList.toggle("pa-closed", !open);
    it.head.setAttribute("aria-expanded", String(open)); it.mark.textContent = open ? "▾" : "▸";
  }
  tabs.forEach(function (tab, i) {
    var body = document.getElementById(tab.getAttribute("aria-controls")); if (!body) return;
    var head = document.createElement("button"); head.type = "button"; head.className = "pa-h"; head.setAttribute("aria-controls", body.id);
    head.innerHTML = '<span class="pa-t"><span></span><i aria-hidden="true"></i></span><span class="pa-s"></span>';
    body.parentNode.insertBefore(head, body);
    body.classList.add("pa-b"); body.removeAttribute("role"); body.removeAttribute("aria-labelledby");
    var it = { tab: tab, body: body, head: head, n: i + 1, mark: head.querySelector("i"), title: head.querySelector(".pa-t > span"), sum: head.querySelector(".pa-s") };
    var timer = 0;
    head.addEventListener("click", function () { clearTimeout(timer); toggle(it, !body.classList.contains("pa-open")); });
    head.addEventListener("mouseenter", function () { timer = setTimeout(function () { toggle(it, true); }, 350); });
    head.addEventListener("mouseleave", function () { clearTimeout(timer); });
    toggle(it, i === 0); items.push(it);   /* David 2026-12-10: Part 1 is open by default */
  });
  if (!items.length) return;
  bar.classList.add("pa-hide");
  /* keep Part 1, 2, 3 in order even when the page's own markup lists a later part first (LiteLLM) */
  items.reduce(function (prev, it) { if (prev && (prev.body.compareDocumentPosition(it.head) & Node.DOCUMENT_POSITION_PRECEDING)) { prev.body.after(it.head, it.body); } return it; }, null);
  /* the summary line is taken from the part's own content, so no second copy of any number is kept */
  function pick(it) {
    var b = it.body, rows = b.querySelectorAll(".p3-three > li");
    var own = b.querySelector("[data-pasum]"); if (own) return own;   /* a page may write its own summary line */
    if (rows.length) return it.n === 1 ? rows[rows.length - 1] : rows[Math.min(1, rows.length - 1)];
    return b.querySelector(".sa-lead") || b.querySelector(".st-say") || b.querySelector(".p3-t tbody tr td:last-child") || b.querySelector(".rs-big") || b.querySelector(".rs-m") || b.querySelector("p");
  }
  function paint() {
    items.forEach(function (it) {
      var name = it.tab.querySelector(".lr-pdesc") || it.tab.querySelector("em");
      var t = "Part " + it.n + " · " + (name ? name.innerHTML : "");
      if (it.title.dataset.v !== t) { it.title.dataset.v = t; it.title.innerHTML = t; }
      var src = pick(it); if (!src) return;
      var c = src.cloneNode(true); [].forEach.call(c.querySelectorAll("a,button,table,svg,.p3-go,.p3-miss"), function (x) { x.remove(); });
      if (it.sum.dataset.v !== c.innerHTML) { it.sum.dataset.v = c.innerHTML; it.sum.innerHTML = c.innerHTML; }
    });
  }
  var wait = 0, main = document.querySelector("main.lr") || document.body;
  new MutationObserver(function (list) {
    if (list.every(function (m) { var el = m.target.nodeType === 1 ? m.target : m.target.parentNode; return el && el.closest && el.closest(".pa-h"); })) return;
    clearTimeout(wait); wait = setTimeout(paint, 120);
  }).observe(main, { childList: true, subtree: true, characterData: true });
  paint();
  var h = /part([123])/i.exec(location.hash || "");
  /* the page scripts write #part1 on load, so only a part asked for by the link opens */
  if (h && +h[1] > 1 && items[h[1] - 1]) { toggle(items[h[1] - 1], true); }
})();
