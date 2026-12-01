/* ?embed=1 : the page is shown inside the Customize one-pager, so hide its own header, back link and hero. */
(function () {
  if (!/[?&]embed=1/.test(location.search)) return;
  var s = document.createElement("style");
  s.textContent = ".site-header,.pg-back,.v2-hero,.bm-hero,.update-banner{display:none!important}html,body{min-height:0!important;height:auto!important}body{padding-top:0!important}main{padding-top:6px!important}";
  document.documentElement.appendChild(s);
})();
