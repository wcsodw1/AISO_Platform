"use strict";
/* Home > Local AI / Use cases: one chat box, one turn per use case (image, create, files, voice, code).
   1 type or speak the request  2 send it  3 the model works  4 the answer appears. Then hold and move to the next use case.
   The content lives in index.html (both languages; lang-switch.js shows one). This is an illustration ("UI concept"), not a live model.
   With reduced motion every use case just shows the finished conversation and nothing rotates by itself. */
(function () {
  const root = document.getElementById("showreelSection");
  if (!root) return;
  const titles = [...root.querySelectorAll(".uc-title")], scenes = [...root.querySelectorAll(".uc-scene")];
  const tabs = [...root.querySelectorAll("[data-uc]")], draft = root.querySelector(".uc-draft"), toggle = root.querySelector("#interfaceAuto");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let current = 0, run = 0, busy = false, doneAt = Date.now(), paused = reduced.matches, hovered = false, focused = false, visible = false;

  // wrap every word (English) or character (Chinese) of the answers, so they can appear in place without changing the layout
  function split(el, re) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      const frag = document.createDocumentFragment();
      (n.textContent.match(re) || []).forEach(t => { const s = document.createElement("span"); s.className = "w"; s.textContent = t; frag.append(s); });
      n.replaceWith(frag);
    });
  }
  const answers = scenes.map(scene => {
    const en = [...scene.querySelectorAll(".uc-answer .lg-en")], zh = [...scene.querySelectorAll(".uc-answer .zhs")];
    en.forEach(e => split(e, /\S+\s*|\s+/g)); zh.forEach(e => split(e, /[\s\S]/g));
    return [en, zh].map(list => list.flatMap(e => [...e.querySelectorAll(".w")]));
  });

  function reset() {
    root.classList.remove("is-typing", "is-recording", "is-sending");
    draft.textContent = "";
    scenes.forEach(s => s.classList.remove("s-nouser", "s-nobot", "s-work", "s-stream"));
    root.querySelectorAll(".uc-answer .on").forEach(x => x.classList.remove("on"));
  }
  async function play() {
    const id = ++run, alive = () => id === run;
    reset();
    if (reduced.matches) { busy = false; doneAt = Date.now(); return; }
    busy = true;
    const scene = scenes[current], cls = scene.classList;
    cls.add("s-nouser", "s-nobot");
    await wait(450); if (!alive()) return;
    if (scene.hasAttribute("data-voice")) {                       // 1 speak
      root.classList.add("is-recording");
      await wait(1800); if (!alive()) return;
      root.classList.remove("is-recording");
    } else {                                                      // 1 type, in both languages so switching works mid-way
      const q = scene.querySelector(".uc-q"), full = [q.querySelector(".lg-en").textContent, q.querySelector(".zhs").textContent];
      draft.innerHTML = '<span class="lg-en"></span><span class="zhs" lang="zh-Hant"></span>';
      root.classList.add("is-typing");
      for (let i = 1; i <= full[0].length; i++) {
        draft.firstChild.textContent = full[0].slice(0, i);
        draft.lastChild.textContent = full[1].slice(0, Math.ceil(full[1].length * i / full[0].length));
        await wait(26 + Math.random() * 26); if (!alive()) return;
      }
      root.classList.add("is-sending");
      await wait(380); if (!alive()) return;
      root.classList.remove("is-typing", "is-sending"); draft.textContent = "";
    }
    cls.remove("s-nouser");                                       // 2 the request moves into the chat
    await wait(350); if (!alive()) return;
    cls.add("s-work"); cls.remove("s-nobot");                     // 3 working
    await wait(1400); if (!alive()) return;
    cls.add("s-stream"); cls.remove("s-work");                    // 4 the answer appears
    const pic = scene.querySelector(".uc-gen");
    if (pic) { await wait(60); if (!alive()) return; pic.classList.add("on"); await wait(1100); if (!alive()) return; }
    const words = answers[current], steps = Math.max(1, words[0].length, words[1].length);
    for (let i = 1; i <= steps; i++) {
      words.forEach(list => list.slice(0, Math.ceil(list.length * i / steps)).forEach(w => w.classList.add("on")));
      await wait(45 + Math.random() * 30); if (!alive()) return;
    }
    cls.remove("s-stream");
    busy = false; doneAt = Date.now();
  }

  function show(index) {
    current = (index + scenes.length) % scenes.length;
    [titles, scenes].forEach(list => list.forEach((el, i) => {
      el.classList.toggle("is-on", i === current); el.inert = i !== current; el.setAttribute("aria-hidden", String(i !== current));
    }));
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === current)));
    if (window.UiMinType) window.UiMinType.lift();
    play();
  }
  function playback() {
    toggle.innerHTML = paused ? '<span class="lg-en">Play</span><span class="zhs" lang="zh-Hant">播放</span>' : '<span class="lg-en">Pause</span><span class="zhs" lang="zh-Hant">暫停</span>';
    toggle.setAttribute("aria-label", paused ? "Play automatic rotation" : "Pause automatic rotation");
  }
  const manual = index => { paused = true; playback(); show(index); };
  tabs.forEach((b, i) => b.addEventListener("click", () => manual(i)));
  root.querySelector("#interfacePrev").addEventListener("click", () => manual(current - 1));
  root.querySelector("#interfaceNext").addEventListener("click", () => manual(current + 1));
  toggle.addEventListener("click", () => { paused = !paused; playback(); });
  root.querySelector(".uc-controls").addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault(); manual(current + (e.key === "ArrowRight" ? 1 : -1)); tabs[current].focus();
  });
  root.addEventListener("mouseenter", () => { hovered = true; });
  root.addEventListener("mouseleave", () => { hovered = false; });
  root.addEventListener("focusin", () => { focused = true; });
  root.addEventListener("focusout", e => { focused = root.contains(e.relatedTarget); });
  reduced.addEventListener("change", () => { if (reduced.matches) { paused = true; playback(); run++; busy = false; reset(); } });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: .15 }).observe(root);
  // move on only after the current turn has finished, then hold it for 2.5 s
  setInterval(() => { if (!paused && !hovered && !focused && visible && !document.hidden && !reduced.matches && !busy && Date.now() - doneAt >= 2500) show(current + 1); }, 500);
  playback();
  play();
})();
