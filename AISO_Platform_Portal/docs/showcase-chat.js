"use strict";
/* Home > Local AI / Interfaces: every interface preview plays one real chat turn, and the turns cycle through the
   usage scenarios of Benchmark > Input token category > Public evidence (coding agent, long documents, writing, information, business operations).
   1 (attach a file) and type the request  2 send it  3 the model works (dots, or what it is doing)  4 the answer streams in.
   app.js calls ShowcaseChat.play(slide) when a slide is shown and waits for ShowcaseChat.ready(hold) before rotating.
   With reduced motion the preview just shows the finished conversation. Files and answers are illustrations (the mock says "UI concept"). */
window.ShowcaseChat = (function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  // one scenario per category of Benchmark > Input token category > Public evidence (data/input-token-public.json).
  // Names and the suggested test input (rec) are read from that file at start, so the home page follows the Benchmark tab;
  // the values below are only the fallback if the file cannot be loaded.
  const SCENARIOS = [
    { id: "coding", cat: ["Coding (agent)", "寫程式（Agent）"], rec: "64K", file: "app.js · 712 lines", work: ["Reading 3 files and running the tests…", "正在讀 3 個檔案並執行測試…"],
      q: ["This button does nothing when I click it. Please fix it.", "這個按鈕點了沒反應，幫我修好。"],
      a: ["The click handler pointed to an element that no longer exists. I added a check, and the tests pass again.", "點擊事件綁在一個已經不存在的元素上，我加了檢查，測試重新通過。"] },
    { id: "longdoc", cat: ["Long documents & knowledge base", "長文件與知識庫"], rec: "8K", file: "Server_Install_Guide.pdf · 50 pages",
      q: ["Summarize this install guide in three steps.", "把這份安裝手冊整理成三個步驟。"],
      a: ["1. Check the hardware and BIOS settings. 2. Install the driver and runtime. 3. Run the health check before going live.", "一、確認硬體與 BIOS 設定；二、安裝驅動與執行環境；三、上線前先跑健康檢查。"] },
    { id: "writing", cat: ["Writing & editing", "寫作與潤稿"], rec: "4K",
      q: ["Polish this email to a customer so it sounds friendly and clear.", "幫我潤飾這封給客戶的信，語氣親切、清楚。"],
      a: ["Here is the revised email: shorter sentences, the request in the first line, and a friendly close.", "修改後的信：句子更短、第一行就說明請求，結尾更親切。"] },
    { id: "info", cat: ["Information & guidance", "資訊查詢與指導"], rec: "4K",
      q: ["How should I choose a GPU for running a 30B model?", "要跑 30B 的模型，GPU 該怎麼選？"],
      a: ["Check memory first: the weights plus the KV cache must fit. Then compare tokens per second at your expected number of users.", "先看記憶體：權重加上 KV cache 要放得下；再比較預期使用人數下的 tokens/s。"] },
    { id: "ops", cat: ["Business operations", "業務營運（客服、IT、行政）"], rec: "8K", work: ["Looking up the help-desk guide…", "正在查客服手冊…"],
      q: ["A customer says they cannot log in. Draft a reply and the steps to check.", "客戶說無法登入，幫我擬回覆和要檢查的步驟。"],
      a: ["Reply drafted. Steps to check: 1. account status, 2. password reset, 3. recent sign-in errors.", "回覆已擬好。檢查步驟：一、帳號狀態；二、重設密碼；三、最近的登入錯誤紀錄。"] }
  ];
  const fromData = fetch("data/input-token-public.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => {
    (d && d.categories || []).forEach(c => { const sc = SCENARIOS.find(x => x.id === c.id); if (!sc) return;
      if (c.en && c.zh) sc.cat = [c.en, c.zh]; if (c.rec) sc.rec = c.rec; });
  }).catch(() => null);
  const cache = new WeakMap();
  let run = 0, busy = false, doneAt = 0, next = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const zhSpan = t => `<span class="copy-zh" lang="zh-Hant">${esc(t)}</span>`;
  const fileChip = f => f ? `<span class="sc-file" aria-hidden="true">📎 ${esc(f)}</span>` : "";

  function parts(slide) {
    if (cache.has(slide)) return cache.get(slide);
    const user = slide.querySelector(".llama-message-user, .interface-user");
    const box = slide.querySelector(".llama-message-assistant, .interface-answer");
    const ans = box && box.querySelector("p");
    let field = slide.querySelector(".llama-input > span"), send = slide.querySelector(".llama-send");
    const composer = slide.querySelector(".interface-composer");
    if (!field && composer) {            // Open WebUI mock: "Message…" is a bare text node; wrap it so it can be typed into
      const arrow = composer.querySelector("span");
      composer.textContent = "";
      field = document.createElement("span"); field.className = "sc-field"; field.textContent = "Message…";
      composer.append(field); if (arrow) { composer.append(arrow); send = arrow; }
    }
    const bar = slide.querySelector(".llama-toolbar, .interface-chat > header");   // where the scenario label goes
    let tag = null;
    if (bar) { tag = document.createElement("span"); tag.className = "sc-tag"; const plus = bar.querySelector(".llama-new"); plus ? bar.insertBefore(tag, plus) : bar.append(tag); }
    const p = { user, box, ans, field, send, tag, skel: slide.querySelector(".interface-skeleton"), ph: field ? field.textContent : "Message…" };
    cache.set(slide, p);
    return p;
  }
  function answer(p, en, zh, caret) {
    p.ans.textContent = en;
    if (zh) { const z = document.createElement("span"); z.className = "copy-zh"; z.lang = "zh-Hant"; z.textContent = zh; p.ans.append(z); }
    if (caret) { const c = document.createElement("i"); c.className = "sc-caret"; (zh ? p.ans.lastChild : p.ans).append(c); }
  }
  function typed(p, sc, text) { p.field.innerHTML = fileChip(sc.file) + esc(text); }
  function setup(p, sc) {
    if (p.tag) { p.tag.innerHTML = `${sc.rec ? `<b>${esc(sc.rec)}</b>` : ""}${esc(sc.cat[0])}<small>${esc(sc.cat[1])}</small>`; p.tag.title = `Public evidence · suggested test input ${sc.rec || ""} 建議測試輸入`; }
    p.user.innerHTML = fileChip(sc.file) + esc(sc.q[0]) + zhSpan(sc.q[1]);
    p.ans.style.minHeight = ""; answer(p, sc.a[0], sc.a[1], false);
  }
  function finished(p, sc) {
    setup(p, sc);
    p.user.classList.remove("sc-hide"); p.box.classList.remove("sc-hide");
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing");
    if (p.send) p.send.classList.remove("sc-send-on");
    if (p.skel) p.skel.hidden = false;
  }

  // Keep the slide area at the tallest state any scenario reaches (finished chat with its skeleton lines, or the message box holding
  // the whole typed request), so neither the page nor the controls below move when a scenario changes. Measured again after the page
  // and its web fonts finish loading and after a resize; while playing, the lock only ever grows.
  let measured = false;
  const remeasure = () => { measured = false; };
  if (document.readyState !== "complete") window.addEventListener("load", remeasure, { once: true });
  if (document.fonts) document.fonts.ready.then(remeasure);
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(remeasure, 200); });
  const grow = view => { if (view && view.offsetHeight > (parseFloat(view.style.minHeight) || 0)) view.style.minHeight = view.offsetHeight + "px"; };
  function lockHeight(slide) {
    const view = slide.closest(".interface-viewport"); if (!view || measured) return; measured = true;
    // ui-min-type.js lifts small text to 16px but skips aria-hidden slides; lift every slide first so all are measured at their real size
    const hid = [...view.querySelectorAll('.interface-slide[aria-hidden="true"]')];
    hid.forEach(x => x.removeAttribute("aria-hidden")); if (window.UiMinType) window.UiMinType.lift(); hid.forEach(x => x.setAttribute("aria-hidden", "true"));
    view.style.minHeight = ""; let max = 0;
    view.querySelectorAll(".interface-slide").forEach(sl => { const q = parts(sl); if (!q.user || !q.ans || !q.field) return;
      if (q.skel) q.skel.hidden = false;
      SCENARIOS.forEach(sc => { setup(q, sc); q.user.classList.remove("sc-hide"); q.box.classList.remove("sc-hide");
        q.field.classList.add("sc-typing"); typed(q, sc, sc.q[0]); max = Math.max(max, view.offsetHeight);
        q.field.classList.remove("sc-typing"); q.field.textContent = q.ph; max = Math.max(max, view.offsetHeight); }); });
    if (max) view.style.minHeight = max + "px";
  }
  // the first measurement waits until the page and its fonts have loaded (at most 3 s), so the first lock is already right
  const settled = Promise.race([
    Promise.all([document.readyState === "complete" ? null : new Promise(r => window.addEventListener("load", r, { once: true })), document.fonts ? document.fonts.ready : null, fromData]),
    wait(3000)]);
  async function play(slide) {
    const id0 = run + 1; await settled; if (run >= id0) return;               // a newer play started while waiting
    lockHeight(slide);
    const view = slide.closest(".interface-viewport");
    const id = ++run, alive = () => id === run;
    const p = parts(slide), sc = SCENARIOS[next++ % SCENARIOS.length];
    if (!p.user || !p.ans || !p.field) { busy = false; doneAt = Date.now(); return; }
    if (reduced.matches) { finished(p, sc); busy = false; doneAt = Date.now(); return; }
    busy = true;
    setup(p, sc); p.ans.style.minHeight = p.ans.offsetHeight + "px";          // keep the answer's final size, so nothing jumps while it streams
    p.user.classList.add("sc-hide"); p.box.classList.add("sc-hide"); if (p.skel) p.skel.hidden = true;
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing"); if (p.send) p.send.classList.remove("sc-send-on");
    await wait(450); if (!alive()) return;
    p.field.classList.add("sc-typing");                                       // 1 attach the file (if any) and type the request
    if (sc.file) { typed(p, sc, ""); await wait(500); if (!alive()) return; }
    for (let i = 1; i <= sc.q[0].length; i++) { typed(p, sc, sc.q[0].slice(0, i)); grow(view); await wait(24 + Math.random() * 28); if (!alive()) return; }
    if (p.send) p.send.classList.add("sc-send-on");
    await wait(380); if (!alive()) return;
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing"); if (p.send) p.send.classList.remove("sc-send-on");
    p.user.classList.remove("sc-hide");                                       // 2 the request moves into the chat
    await wait(320); if (!alive()) return;
    p.box.classList.remove("sc-hide");                                        // 3 the model works: dots, plus what it is doing
    p.ans.innerHTML = '<span class="sc-dots" aria-hidden="true"><i></i><i></i><i></i></span>' + (sc.work ? `<span class="sc-work">${esc(sc.work[0])}<small>${esc(sc.work[1])}</small></span>` : "");
    if (p.skel) p.skel.hidden = false;
    await wait(sc.work ? 1500 : 850); if (!alive()) return;
    if (p.skel) p.skel.hidden = true;
    let en = "";                                                              // 4 the answer streams in
    for (const w of sc.a[0].split(/(\s+)/)) { en += w; if (!w.trim()) continue; answer(p, en, "", true); await wait(40 + Math.random() * 38); if (!alive()) return; }
    for (let i = 1; i <= sc.a[1].length; i++) { answer(p, en, sc.a[1].slice(0, i), true); await wait(22 + Math.random() * 22); if (!alive()) return; }
    answer(p, sc.a[0], sc.a[1], false); if (p.skel) p.skel.hidden = false; grow(view);
    busy = false; doneAt = Date.now();
  }
  return { play, ready: hold => !busy && Date.now() - doneAt >= hold, scenarios: SCENARIOS };
})();
