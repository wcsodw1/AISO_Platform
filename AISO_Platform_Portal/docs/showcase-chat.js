"use strict";
/* Home > Local AI / Interfaces: every interface preview plays one real chat turn, and the turns cycle through the
   usage scenarios of Benchmark > Input token category (Normal Conversation, Document, Coding, Web Crawl, Analysis, Ops).
   1 (attach a file) and type the request  2 send it  3 the model works (dots, or what it is doing)  4 the answer streams in.
   app.js calls ShowcaseChat.play(slide) when a slide is shown and waits for ShowcaseChat.ready(hold) before rotating.
   With reduced motion the preview just shows the finished conversation. Files and answers are illustrations (the mock says "UI concept"). */
window.ShowcaseChat = (function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  // one scenario per Input token category; cat = [English, 中文] as in the Benchmark tab
  const SCENARIOS = [
    { cat: ["Normal Conversation", "一般對話"],
      q: ["Hi, introduce yourself in one sentence.", "你好，請用一句話介紹你自己。"],
      a: ["Hi! I can help you answer questions, organize information and write content.", "你好！我是你的 AI 助理，可以協助你解答問題、整理資訊與撰寫內容。"] },
    { cat: ["Document", "文件"], file: "Server_Install_Guide.pdf · 50 pages",
      q: ["Summarize this install guide in three steps.", "把這份安裝手冊整理成三個步驟。"],
      a: ["1. Check the hardware and BIOS settings. 2. Install the driver and runtime. 3. Run the health check before going live.", "一、確認硬體與 BIOS 設定；二、安裝驅動與執行環境；三、上線前先跑健康檢查。"] },
    { cat: ["Coding", "編碼"], file: "app.js · 712 lines",
      q: ["This button does nothing when I click it. Please fix it.", "這個按鈕點了沒反應，幫我修好。"],
      a: ["The click handler points to an element that no longer exists. I added a check, so the rest of the script runs again.", "點擊事件綁在一個已經不存在的元素上，我加了檢查，後面的程式就能繼續執行。"] },
    { cat: ["Web Crawl", "網頁瀏覽／爬取"], work: ["Reading 3 web pages…", "正在閱讀 3 個網頁…"],
      q: ["Find the latest llama.cpp release notes and summarize them.", "幫我找 llama.cpp 最新的版本說明並摘要。"],
      a: ["I read the newest release page and listed the main changes, each with its link.", "我讀了最新的版本頁面，整理出主要變更，並附上每一項的連結。"] },
    { cat: ["Analysis", "調查分析"], file: "benchmark_result.csv · 1,200 lines", work: ["Reading the file…", "正在讀取檔案…"],
      q: ["Which setting gives the highest tokens per second?", "哪一組設定的 tokens/s 最高？"],
      a: ["In this file, NP 4 with an 8K input is the fastest; above NP 8 the latency rises quickly.", "這份檔案裡 NP 4、輸入 8K 最快；超過 NP 8 之後延遲明顯上升。"] },
    { cat: ["Ops / Deploy", "維運部署"], work: ["Running a health check…", "正在檢查服務狀態…"],
      q: ["Is the inference server up? Restart it if it is down.", "推論服務有在跑嗎？沒有的話幫我重啟。"],
      a: ["It was down, so I restarted it. The health check now returns 200 and the model is loaded.", "服務原本沒在跑，已經重啟；健康檢查回 200，模型已載入。"] }
  ];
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
    if (p.tag) p.tag.innerHTML = `${esc(sc.cat[0])}<small>${esc(sc.cat[1])}</small>`;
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
    Promise.all([document.readyState === "complete" ? null : new Promise(r => window.addEventListener("load", r, { once: true })), document.fonts ? document.fonts.ready : null]),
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
