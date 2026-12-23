/* Benchmark hub: show the test that is running now, at the top of Benchmarking.
   Only appears where live run data is reachable (the local server); hidden elsewhere. */
(function () {
  var panel = document.getElementById("tabBenchmarking");
  if (!panel) return;
  var SRC = "_internal-muse-out/progress.json";
  fetch(SRC + "?nc=" + Date.now(), { cache: "no-store" }).then(function (r) {
    if (!r.ok) return;
    var css = document.createElement("style");
    css.textContent = ".bh-live{margin:0 0 24px;scroll-margin-top:130px}.bh-live-h{font-size:24px;margin:0 0 8px}.bh-live-h small{display:block;font-size:16px;opacity:.8}";
    document.head.appendChild(css);
    var box = document.createElement("section");
    box.id = "bhLive";
    box.className = "bh-live";
    box.innerHTML = '<h2 class="bh-live-h"><span class="lg-en">Running now</span><small class="zhs" data-lg="1">目前測試</small></h2>' +
      '<iframe id="bhLiveFrame" title="Running now 目前測試" src="_internal-muse-io.html?embed=1" style="width:100%;border:0;min-height:600px;display:block"></iframe>';
    panel.insertBefore(box, panel.firstChild);
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin || !e.data || e.data.type !== "muse-io-height") return;
      document.getElementById("bhLiveFrame").style.height = Math.max(600, e.data.h + 20) + "px";
    });
    var go = function () { box.scrollIntoView({ block: "start" }); };
    if (!location.hash || location.hash === "#benchmarking" || location.hash === "#live") setTimeout(go, 300);
  }).catch(function () {});
})();
