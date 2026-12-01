/* One head count for the whole sizing flow: Memory Budget (Total users) and Build Your Own System (People) read and write the same value in this browser. */
(function () {
  var K = "aiso.people", inp = document.getElementById("bsPpl") || document.getElementById("szUsers");
  if (!inp) return;
  try {
    var v = Number(localStorage.getItem(K));
    if (v >= 1 && v <= 10000) { inp.value = String(v); inp.dispatchEvent(new Event("input", { bubbles: true })); }
  } catch (e) {}
  inp.addEventListener("input", function () {
    try {
      var n = Math.round(Number(inp.value));
      if (n >= 1 && n <= 10000) localStorage.setItem(K, String(n)); else if (inp.value === "") localStorage.removeItem(K);
    } catch (e) {}
  });
})();
