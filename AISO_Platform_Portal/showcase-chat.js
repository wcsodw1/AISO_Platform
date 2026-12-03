"use strict";
/* Home > Local AI / Interfaces: every interface preview plays one real chat turn.
   1 type the request into the message box  2 send it (it moves into the chat)  3 the model "thinks"  4 the answer streams in word by word.
   app.js calls ShowcaseChat.play(slide) when a slide is shown and waits for ShowcaseChat.ready(hold) before rotating.
   With reduced motion the preview just shows the finished conversation. */
window.ShowcaseChat = (function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cache = new WeakMap();
  let run = 0, busy = false, doneAt = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const split = el => { const z = el.querySelector(".copy-zh"); return { en: [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim(), zh: z ? z.textContent : "" }; };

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
    const p = { user, box, ans, field, send, skel: slide.querySelector(".interface-skeleton"),
      q: user ? split(user) : null, a: ans ? split(ans) : null, ph: field ? field.textContent : "Message…" };
    cache.set(slide, p);
    return p;
  }
  function answer(p, en, zh, caret) {
    p.ans.textContent = en;
    if (zh) { const z = document.createElement("span"); z.className = "copy-zh"; z.lang = "zh-Hant"; z.textContent = zh; p.ans.append(z); }
    if (caret) { const c = document.createElement("i"); c.className = "sc-caret"; (zh ? p.ans.lastChild : p.ans).append(c); }
  }
  function finished(p) {
    p.user.classList.remove("sc-hide"); p.box.classList.remove("sc-hide");
    answer(p, p.a.en, p.a.zh, false);
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing");
    if (p.send) p.send.classList.remove("sc-send-on");
    if (p.skel) p.skel.hidden = false;
  }

  async function play(slide) {
    const id = ++run, alive = () => id === run;
    const p = parts(slide);
    if (!p.user || !p.ans || !p.field || !p.q || !p.a) { busy = false; doneAt = Date.now(); return; }
    if (reduced.matches) { finished(p); busy = false; doneAt = Date.now(); return; }
    busy = true;
    answer(p, p.a.en, p.a.zh, false); p.ans.style.minHeight = p.ans.offsetHeight + "px";   // keep the box size, so nothing jumps while the answer streams
    p.user.classList.add("sc-hide"); p.box.classList.add("sc-hide"); if (p.skel) p.skel.hidden = true;
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing"); if (p.send) p.send.classList.remove("sc-send-on");
    await wait(450); if (!alive()) return;
    p.field.classList.add("sc-typing");                                                    // 1 type the request
    for (let i = 1; i <= p.q.en.length; i++) { p.field.textContent = p.q.en.slice(0, i); await wait(26 + Math.random() * 30); if (!alive()) return; }
    if (p.send) p.send.classList.add("sc-send-on");
    await wait(380); if (!alive()) return;
    p.field.textContent = p.ph; p.field.classList.remove("sc-typing"); if (p.send) p.send.classList.remove("sc-send-on");
    p.user.classList.remove("sc-hide");                                                    // 2 the request moves into the chat
    await wait(320); if (!alive()) return;
    p.box.classList.remove("sc-hide");                                                     // 3 the model is working
    p.ans.innerHTML = '<span class="sc-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    if (p.skel) p.skel.hidden = false;
    await wait(850); if (!alive()) return;
    if (p.skel) p.skel.hidden = true;
    let en = "";                                                                           // 4 the answer streams in
    for (const w of p.a.en.split(/(\s+)/)) { en += w; if (!w.trim()) continue; answer(p, en, "", true); await wait(42 + Math.random() * 40); if (!alive()) return; }
    for (let i = 1; i <= p.a.zh.length; i++) { answer(p, en, p.a.zh.slice(0, i), true); await wait(22 + Math.random() * 24); if (!alive()) return; }
    answer(p, p.a.en, p.a.zh, false); if (p.skel) p.skel.hidden = false;
    busy = false; doneAt = Date.now();
  }
  return { play, ready: hold => !busy && Date.now() - doneAt >= hold };
})();
