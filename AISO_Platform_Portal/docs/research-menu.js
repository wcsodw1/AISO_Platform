/* Benchmark shortcut (David 2026-11-22): pressing "Benchmark" / "Benchmarking" while one of our machines is running a test goes straight to that machine's Run page.
   Local page only (the website never contacts a machine). The status is asked in the background (read-only, at most once a minute) so the click itself is instant. */
(function () {
  if (!/^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) || /[?&]web=1\b/.test(location.search)) return;
  const KEY = "aiso-bench-busy";
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const write = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode: no shortcut */ } };
  const ask = () => fetch("/api/benchmark/executor/active", { cache: "no-store" }).then(r => r.json()).then(d => { const v = { t: Date.now(), to: (d && d.to) || "", machine: (d && d.machine) || "" }; write(v); return v; });
  const poll = () => ask().catch(() => {});      // answered from the server's cache: instant
  poll(); setInterval(poll, 15000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });      // a background tab does not run its timer: ask again when it comes back
  let passing = false;
  const sameRunPage = c => location.pathname.endsWith("/" + c.to.split("#")[0]) && location.hash === "#" + c.to.split("#")[1];      // already on that Run page: the link works as before
  const jump = c => {
    try { sessionStorage.setItem("aiso-jump", JSON.stringify({ machine: c.machine, t: Date.now() })); } catch (x) { /* no storage: lands on the machine page */ }      // the Run page opens the engine that is running, on its Run step (the Run log)
    location.href = c.to; if (location.pathname.endsWith("/benchmark.html")) location.reload();
  };
  document.addEventListener("click", e => {
    if (passing) return;
    const a = e.target.closest('.site-nav a[href^="benchmark-hub"], .site-nav .nav-menu > a[href*="benchmark"]'); if (!a) return;
    const c = read();
    if (c && Date.now() - c.t < 30000) { if (c.to && !sameRunPage(c)) { e.preventDefault(); e.stopImmediatePropagation(); jump(c); } return; }
    // the answer is old (background tab) or missing: ask once now (instant, from the server's cache), then jump or let the click do what it always did
    e.preventDefault(); e.stopImmediatePropagation();
    ask().catch(() => ({ to: "" })).then(v => { if (v.to && !sameRunPage(v)) jump(v); else { passing = true; a.click(); passing = false; } });
  }, true);
})();
/* Research nav dropdown: read from data/rd-list.json with the same state rule as research.html (In progress / Pending / To start / Done); items nobody started say Not started. */
(function(){
 var nav=document.querySelector(".site-nav");if(!nav)return;
 /* David 2026-12-14 「slot是Customize類」: it is listed under Customize, not under Research */
 var cm=nav.querySelector('.nav-dropdown[aria-label="Customize menu"]');if(cm&&!cm.querySelector('a[href="slot-report.html"]'))cm.insertAdjacentHTML("beforeend",'<a role="menuitem" href="slot-report.html">Slot test<small>單卡多人</small></a>');
 var el=nav.querySelector("#researchLink")||nav.querySelector('a[href="research.html"]');if(!el||el.closest(".nav-menu"))return;
 var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
 var wrap=document.createElement("div");wrap.className="nav-menu";
 el.parentNode.insertBefore(wrap,el);wrap.appendChild(el);
 var caret=document.createElement("span");caret.className="caret";caret.setAttribute("aria-hidden","true");el.appendChild(caret);
 var dd=document.createElement("div");dd.className="nav-dropdown nav-research";dd.setAttribute("role","menu");dd.setAttribute("aria-label","Research menu");wrap.appendChild(dd);
 var all='<a role="menuitem" class="nd-all" href="research.html">All research<small>全部研究</small></a><a role="menuitem" class="nd-mb" href="sizing.html">Memory Budget<small>記憶體預算</small></a><a role="menuitem" class="nd-mb" href="live-tests.html">Live Tests<small>測試進度</small></a><a role="menuitem" class="nd-mb" href="two-card-sim.html">Multi-card Slot simulation<small>多卡 Slot 模擬測試</small></a>';
 dd.innerHTML=all;
 fetch("data/rd-list.json",{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){
  var DAY=864e5,W0=new Date((d.weeks_from||"2026-11-09")+"T00:00:00"),NOW=Math.floor((Date.now()-W0)/DAY/7),wk=function(v){return Math.floor((new Date(v+"T00:00:00")-W0)/DAY/7)};
  var done=(d.results||[]).slice().sort(function(a,b){return String(b.done).localeCompare(String(a.done))});
  var isDone=function(x){return done.some(function(r){return r.task.toLowerCase().indexOf(x.task.toLowerCase())===0})};
  /* David 2026-12-04: the menu is grouped by category (3 R&D lines + Others), the state is a small tag on each row */
  var doneOf=function(x){return done.filter(function(r){return r.task.toLowerCase().indexOf(x.task.toLowerCase())===0})[0]};
  var CATS=[["Inference acceleration","推論加速","推論引擎與加速"],["Memory & MoE","記憶體與 MoE 優化","記憶體與 MoE 優化"],["Deployment & serving","部署與服務管理","部署與服務管理"],["Others","其他",null]];
  var STATE={run:["In progress 進行中","#f2b441"],pend:["Pending 待你決定","#e8935a"],queue:["To start 待啟動","#7fb0ff"],done:["Done 完成","#3ddc84"],todo:["Not started 未開始","#8b93a3"],stage:["Next stage 待下一階段","#b9a1ff"]};
  var STG=["基本測試","完整測試","結論","研究報告＋調校"];
  var zone=function(x,r){if(r||x.status==="done")return "done";if(x.status!=="progress")return "todo";var k=x.now&&x.now.kind;return k==="run"?"run":(k==="decide"||k==="stuck")?"pend":(x.stages&&x.stages[0]==="done")?"stage":"queue"};
  var rows=(d.items||[]).map(function(x){var r=doneOf(x),st=zone(x,r);return {stages:x.stages,task:x.task,href:(r&&r.href)||x.href,cat:x.category,st:st}});
  /* finished results that have no row in the list (e.g. Ray Serve) are still shown, in their own category */
  var CATOF=function(r){return r.category||(r.task.indexOf("LiteLLM")===0||r.task.indexOf("Ray Serve")===0?"部署與服務管理":"")};
  done.forEach(function(r){if(!(d.items||[]).some(function(x){return r.task.toLowerCase().indexOf(x.task.toLowerCase())===0}))rows.push({task:r.task,href:r.href,cat:CATOF(r),st:"done"})});
  rows=rows.filter(function(x){return x.task!=="Slot Benchmark"});
  var ORDER={run:0,pend:1,stage:2,queue:3,done:4,todo:5};
  function label(x){if(x.st!=="stage")return STATE[x.st][0];var i=x.stages.findIndex(function(s){return s!=="done"});if(i<0)i=3;return "Stage "+(i+1)+"/4 "+STG[i]}
  function item(x){return '<a role="menuitem" class="st-'+x.st+'" style="--st:'+STATE[x.st][1]+'" href="'+esc(x.href||"research.html")+'">'+esc(x.task==="Optimize"?"加速組合 Acceleration combo":x.task)+'<small>'+esc(label(x))+'</small></a>'}
  function grp(en,zh,list,href){list=list.slice().sort(function(a,b){return ORDER[a.st]-ORDER[b.st]});return '<div class="nd-g" data-href="'+href+'" tabindex="0" role="menuitem" aria-haspopup="true"><span class="nd-gt">'+en+'<small>'+zh+'</small></span><span class="nd-n">'+list.length+'</span><span class="nd-arrow" aria-hidden="true"></span><div class="nd-fly" role="menu">'+(list.length?list.map(item).join(""):'<p class="nd-none">None right now · 目前沒有</p>')+'</div></div>'}
  var named=CATS.filter(function(c){return c[2]}).map(function(c){return c[2]});
  /* David 2026-12-09 「推論還是不能按」: the category title itself is a link (desktop); hover still opens the list, a click on the title opens the Research page at that category */
  var CATID=["inference","memory","deployment","others"];
  /* David 2026-12-09 「先改兩類 1.Status 2.Category」: the menu has two kinds of grouping, by status and by category */
  var SLAB={run:["In progress","進行中"],pend:["Pending","待你決定"],stage:["Next stage","待下一階段"],queue:["To start","待啟動"],done:["Done","完成"],todo:["Not started","未開始"]};
  /* David 2026-12-09 「這邊也只秀兩類 點擊再進去」: the menu shows only two entries, Status and Category; hover lists their few links, one more click goes in */
  function lk(en,zh,n,href){return '<a role="menuitem" href="'+href+'">'+en+' <small>'+zh+' · '+n+'</small></a>'}
  function two(en,zh,links,href){return '<div class="nd-g" data-href="'+href+'" tabindex="0" role="menuitem" aria-haspopup="true"><span class="nd-gt">'+en+'<small>'+zh+'</small></span><span class="nd-arrow" aria-hidden="true"></span><div class="nd-fly" role="menu">'+links+'</div></div>'}
  var stLinks=["run","pend","stage","queue","done","todo"].map(function(k){var n=rows.filter(function(x){return x.st===k}).length;return n?lk(SLAB[k][0],SLAB[k][1],n,"research.html#zone-"+k):""}).join("");
  var catLinks=CATS.map(function(c,i){var n=rows.filter(function(x){return c[2]?x.cat===c[2]:named.indexOf(x.cat)<0}).length;return lk(c[0],c[1],n,i?"research-"+CATID[i]+".html":"research.html#cat-inference")}).join("");
  dd.innerHTML=all+two("Status","狀態",stLinks,"research.html")+two("Category","類別",catLinks,"research.html#cat-inference");
  dd.querySelectorAll(".nd-g").forEach(function(g,i){g.style.cursor="pointer";g.addEventListener("click",function(e){if(matchMedia("(max-width:700px)").matches||e.target.closest(".nd-fly"))return;location.href=g.dataset.href})});
  /* open to the right; flip to the left when there is no room */
  dd.querySelectorAll(".nd-g").forEach(function(g){var f=g.querySelector(".nd-fly"),chk=function(){g.classList.remove("flip");f.style.top=f.style.maxHeight="";if(matchMedia("(max-width:700px)").matches)return;var r=g.getBoundingClientRect();if(r.right+f.offsetWidth>innerWidth-8)g.classList.add("flip");
   /* keep the whole list on screen: slide it up, and scroll inside when it is longer than the window */
   f.style.maxHeight=(innerHeight-16)+"px";var h=f.offsetHeight,top=Math.min(-8,innerHeight-8-r.top-h);f.style.top=Math.max(8-r.top,top)+"px"};g.addEventListener("mouseenter",chk);g.addEventListener("focus",chk)});
 }).catch(function(){});
})();

/* Phone / tablet: there is no hover. First tap on Home / Benchmark / Research opens its menu (a panel under the header, full width), a second tap follows the link;
   inside the Research menu a tap on a category opens that list under it (an accordion, nothing opens to the side). Tap outside closes. */
(function () {
  const mq = window.matchMedia("(max-width:700px)");
  const closeAll = () => document.querySelectorAll(".site-nav .nav-menu.open").forEach(m => { m.classList.remove("open"); const b = m.firstElementChild; if (b && b.setAttribute) b.setAttribute("aria-expanded", "false"); });
  function place(m) { const h = document.querySelector(".site-header, .topbar"), dd = m.querySelector(".nav-dropdown"); if (h && dd) dd.style.top = Math.round(h.getBoundingClientRect().bottom + 6) + "px"; }
  document.addEventListener("click", e => {
    if (!mq.matches) return;
    const g = e.target.closest(".nav-research .nd-g");
    if (g) { g.classList.toggle("nd-open"); return; }
    const t = e.target.closest(".site-nav .nav-menu > a, .site-nav .nav-menu > button");
    if (t) {
      const m = t.parentElement;
      if (m.classList.contains("open")) { closeAll(); return; }      // second tap: the link / button works as before
      e.preventDefault(); e.stopImmediatePropagation();
      closeAll(); m.classList.add("open"); place(m); t.setAttribute("aria-expanded", "true");
      return;
    }
    if (!e.target.closest(".nav-dropdown")) closeAll();
  }, true);
  window.addEventListener("scroll", () => { const m = document.querySelector(".site-nav .nav-menu.open"); if (m) place(m); }, { passive: true });
})();

/* David 2026-12-14 「每個research可以直接在上方這區點擊其他同類的研究」: a row of the same category's reports at the top of each report page, from data/rd-list.json */
(function(){
 var main=document.querySelector("main");if(!main)return;
 var here=(location.pathname.split("/").pop()||"").replace(/^_t_/,"");
 if(!/\.html$/.test(here))return;
 var EN={"推論引擎與加速":"Inference acceleration","記憶體與 MoE 優化":"Memory & MoE","部署與服務管理":"Deployment & serving","AMD 平台":"AMD"};
 var SHORT={"Optimize":["Acceleration combo","加速組合"],"Slot Benchmark":["Slot","單卡多人"],"Project Maya":["Maya"],"NVIDIA Dynamo":["Dynamo"],"AMD ROCm / AI 軟體":["ROCm"],"Questionnaire":["Questionnaire","需求問卷"],"Use":["Use","人數與模型"],"Memory budget":["Memory budget","記憶體預算"],"Machines":["Machines","推薦機台"]};
 var SAME={"AMD 平台":"推論引擎與加速"};
 var MOVE={"slot-report.html":"Customize"};   /* David 2026-12-14 「slot是Customize類」 */
 var PAIR=["推論引擎與加速","推論加速技術","部署與服務管理"],NAME={"推論引擎與加速":["Engines","推論引擎"],"推論加速技術":["Speed-up","加速技術"],"部署與服務管理":["Deploy","部署"]};
 /* David 2026-12-14 「請分開 推論引擎跟加速技術」: these keep the engine and change a setting, plug-in or backend */
 var ACC={"optimize-report.html":1,"eagle4-report.html":1,"lmcache-report.html":1,"reuse-report.html":1,"rocm-report.html":1};
 var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
 fetch("data/rd-list.json",{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){
  var rows=[],seen={};
  (d.items||[]).concat(d.results||[]).forEach(function(x){if(!x.href||!x.category)return;var h=x.href.split(/[?#]/)[0];if(seen[h])return;seen[h]=1;rows.push({h:h,href:x.href,t:x.task,c:MOVE[h]||(ACC[h]?"推論加速技術":SAME[x.category]||x.category)})});
  [["Questionnaire","start"],["Use","use"],["Memory budget","memory"],["Machines","machines"]].forEach(function(k){rows.push({h:"customize.html",href:"customize.html#"+k[1],t:k[0],c:"Customize"})});
  /* David 2026-12-14 「套用到所有research」: the category list pages carry the same row */
  var LIST={"engine-speed.html":"推論引擎與加速","research-memory.html":"記憶體與 MoE 優化","research-deployment.html":"部署與服務管理","research-others.html":"推論引擎與加速"};
  var me=rows.filter(function(x){return x.h===here})[0]||(LIST[here]?{h:here,c:LIST[here],list:1}:null);if(!me)return;
  var css=document.createElement("style");
  css.textContent=".rs-sib{position:relative;display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 18px;z-index:5}.rs-t{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;background:transparent;border:1px solid rgba(243,239,229,.22);border-radius:8px!important;color:#f3efe5;font:inherit;font-size:16px;font-weight:700;line-height:1.4;cursor:pointer}.rs-t i{font-style:normal;color:#98a0ad}.rs-t b{color:var(--gold,#d8c779);border-left:1px solid rgba(243,239,229,.22);padding-left:8px}.rs-t small.zhs,.rs-p a small.zhs{margin:0;font-size:inherit;color:inherit}.rs-g.cur>.rs-t{border-color:#d8c779}.rs-p{display:none;position:absolute;left:0;top:100%;max-width:100%;flex-wrap:wrap;gap:8px;padding:12px;background:#10141b;border:1px solid rgba(216,199,121,.6);box-shadow:0 22px 50px rgba(0,0,0,.65)}.rs-g:hover>.rs-p,.rs-g:focus-within>.rs-p,.rs-g.open>.rs-p{display:flex}.rs-g{position:relative}.rs-g>.rs-p{width:max-content;max-width:min(680px,calc(100vw - 32px));margin-top:6px}.rs-g>.rs-p::before{content:\"\";position:absolute;left:0;right:0;top:-8px;height:8px}.rs-g>.rs-p.flip{left:auto;right:0}.rs-p a{padding:7px 14px;border:1px solid rgba(243,239,229,.22);border-radius:8px!important;color:#f3efe5;text-decoration:none;font-size:16px;font-weight:700;line-height:1.4}.rs-p a:hover{border-color:#d8c779}.rs-p a[aria-current]{background:#f3efe5;border-color:#f3efe5;color:#14171c}";
  document.head.appendChild(css);
  var bar=document.createElement("nav");bar.className="rs-sib";bar.setAttribute("aria-label","Related research");
  var btn=function(x){var s=SHORT[x.t]||[x.t];return '<a href="'+esc(x.href)+'"'+(x.h===here?' aria-current="page"':"")+">"+(s[1]?"<span>"+esc(s[0])+'</span><small class="zhs">'+esc(s[1])+"</small>":esc(s[0]))+"</a>"};
  var cats=PAIR.indexOf(me.c)>-1?PAIR:[me.c];
  /* David 2026-12-14 「這邊可以一排 全部 推論 部署 滑鼠過去才展開」: one row of group names; a group opens its reports on hover, focus or tap */
  var bi=function(en,zh){return "<span>"+esc(en)+'</span><small class="zhs">'+esc(zh)+"</small>"};
  var group=function(en,zh,inner,cur){return '<div class="rs-g'+(cur?" cur":"")+'"><button type="button" class="rs-t" aria-expanded="false">'+bi(en,zh)+(cur?'<b>'+cur+"</b>":"")+'<i aria-hidden="true">▾</i></button><div class="rs-p">'+inner+"</div></div>"};
  var name=function(x){var s=SHORT[x.t]||[x.t];return s[1]?bi(s[0],s[1]):esc(s[0])};
  var all=me.c==="Customize"?"":group("All","全部",'<a href="research.html#status">'+bi("By status","依狀態")+'</a><a href="research.html#cat-inference">'+bi("By category","依類別")+"</a>","");
  bar.innerHTML=all+cats.map(function(c){var n=NAME[c]||[EN[c]||c,c];return group(n[0],n[1],(c==="推論引擎與加速"?'<a href="engine-speed.html"'+(here==="engine-speed.html"?' aria-current="page"':"")+">"+bi("Speed comparison","速度比較")+"</a>":"")+rows.filter(function(x){return x.c===c}).map(btn).join(""),c===me.c&&!me.list?name(me):"")}).join("");
  Array.prototype.forEach.call(bar.querySelectorAll(".rs-g"),function(g){var t=g.firstChild,fit=function(){var p=g.querySelector(".rs-p");if(!p)return;p.classList.remove("flip");requestAnimationFrame(function(){if(p.getBoundingClientRect().right>innerWidth-8)p.classList.add("flip")})},set=function(on){g.classList.toggle("open",on);t.setAttribute("aria-expanded",on?"true":"false")};
   g.addEventListener("mouseenter",fit);g.addEventListener("focusin",fit);t.addEventListener("click",function(){var on=!g.classList.contains("open");Array.prototype.forEach.call(bar.querySelectorAll(".rs-g.open"),function(o){o.classList.remove("open")});set(on);fit()});
   g.addEventListener("mouseleave",function(){set(false);if(g.contains(document.activeElement))document.activeElement.blur()})});
  document.addEventListener("click",function(e){if(!bar.contains(e.target))Array.prototype.forEach.call(bar.querySelectorAll(".rs-g.open"),function(o){o.classList.remove("open")})});
  var hero=main.querySelector(".v2-hero");
  if(hero)hero.after(bar);else{var first=main.querySelector("section");if(first)first.before(bar);else main.prepend(bar)}
 }).catch(function(){});
})();

/* David 2026-12-15: Benchmark menu = PRO 6000 on its own (used most), then Benchmark Result with two flyouts:
   By Tool → PRO 6000 / AISO1 / other machines (tools tested on each), By Vendor → the machine list grouped by vendor. */
(function(){
 var a=document.querySelector('.site-nav .nav-dropdown a[href="benchmark-result.html"]');if(!a||a.closest(".nd-sub,.nd-sub2"))return;
 var dd=a.parentNode;
 dd.insertAdjacentHTML("beforeend","");
 var tc=dd.querySelector('a[href="live-tests.html"]');if(tc&&!dd.querySelector('a[href="two-card-sim.html"],a[href="three-card-sim.html"]'))tc.insertAdjacentHTML("afterend",'<a role="menuitem" href="two-card-sim.html">Multi-card Slot simulation<small>多卡 Slot 模擬測試</small></a>');
 var pro=document.createElement("a");pro.setAttribute("role","menuitem");pro.href="stress-test-pro6000-q4km.html#std";pro.innerHTML="PRO 6000<small>NVIDIA 伺服器・最常用</small>";dd.insertBefore(pro,a);
 var fly=function(list){return '<div class="nd-fly" role="menu">'+list.map(function(x){return '<a role="menuitem" href="'+x[0]+'">'+x[1]+'<small>'+x[2]+'</small></a>'}).join("")+'</div>'};
 var T=[["benchmark-result.html#optimize-pro6000","PRO 6000","NVIDIA 伺服器上測的工具"],["benchmark-result.html#optimize-aiso1","AISO1","AMD 迷你工作站上測的工具"],["benchmark-result.html#optimize-other","Other machines","其他機台：GB10・B60・B70"]];
 var w=document.createElement("div");w.className="nd-sub";dd.insertBefore(w,a);w.appendChild(a);
 var s=a.querySelector("small");if(s)s.textContent="By Tool · By Vendor";
 a.insertAdjacentHTML("beforeend",'<span class="nd-arrow" aria-hidden="true"></span>');a.setAttribute("aria-haspopup","true");
 w.insertAdjacentHTML("beforeend",'<div class="nd-fly" role="menu"><div class="nd-sub2"><a role="menuitem" href="benchmark-result.html#optimize">By Tool<small>依工具：引擎・加速・部署</small><span class="nd-arrow" aria-hidden="true"></span></a>'+fly(T)+'</div><a role="menuitem" href="benchmark-result.html">By Vendor<small>依廠商：NVIDIA・AMD・INTEL</small></a></div>');
 [w].concat([].slice.call(w.querySelectorAll(".nd-sub2"))).forEach(function(x){x.addEventListener("mouseenter",function(){x.classList.remove("flip");var b=x.getBoundingClientRect();if(b.right+260>innerWidth-8||(x!==w&&w.classList.contains("flip")))x.classList.add("flip")})});
 w.addEventListener("click",function(e){var t=e.target.closest("a");if(!t)return;var h=t.getAttribute("href");if(/^benchmark-result\.html#/.test(h)&&/benchmark-result\.html$/.test(location.pathname)){e.preventDefault();location.hash=h.split("#")[1];location.reload();}});
})();
