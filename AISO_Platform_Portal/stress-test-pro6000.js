"use strict";
/* PRO6000 single-machine page. Data: data/benchmark-pro6000 (registry key "single_machines").
   Each condition carries three modes: Without aiDAPTIV (baseline), Cold (Run1) and Warm (Run2/Run3 average). Not comparable with the other machines. */
const $s=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const METRICS={
 ttft_s:{short:"TTFT",zh:"首字延遲",unit:"s",higher:false},
 tpot_ms:{short:"TPOT",zh:"每個字的間隔",unit:"ms/token",higher:false},
 normalized_tps:{short:"TPS (Normalized)",zh:"每請求每秒輸出 token",unit:"tok/s",higher:true},
 aggregate_tps:{short:"TPS (Aggregate)",zh:"NP 個請求合計每秒輸出 token",unit:"tok/s",higher:true}};
const SERIES=[{key:"without",label:"Without aiDAPTIV",sum:"Without",color:"#8f9bff"},{key:"cold",label:"Cold (Run1)",sum:"Cold",color:"#ff8a4c"},{key:"warm",label:"Warm (Run2/3 avg)",sum:"Warm",color:"#4fd1b0"}];
let INPUTS=[1024,2048,4096,8192,16384];const kn=n=>n/1024+"K",ko=o=>o>=1024?o/1024+"K":String(o);
let DS,MODEL,OUT,NP;
const runs=()=>window.PRO_RUN_FILTER?DS.pro6000_runs.filter(window.PRO_RUN_FILTER):DS.pro6000_runs;
if(window.PRO_SERIES)window.PRO_SERIES.forEach((s,i)=>Object.assign(SERIES[i],s));
const MODES=()=>window.PRO_MODES||"Without aiDAPTIV · Cold (Run1) · Warm (Run2/Run3 avg)";
const FW=()=>DS.thresholds?esc(DS.profile.framework):"vLLM · runtime unverified";
const models=()=>[...new Set(runs().map(r=>r.model))];
const outs=m=>[...new Set(runs().filter(r=>r.model===m).map(r=>r.output))].sort((a,b)=>a-b);
const nps=(m,o)=>[...new Set(runs().filter(r=>r.model===m&&r.output===o).map(r=>r.np))].sort((a,b)=>a-b);
const cell=(i)=>runs().find(r=>r.model===MODEL&&r.output===OUT&&r.np===NP&&r.input===i);
function pick(list,cur){return list.includes(cur)?cur:list[0]}
function card(group,items,cur){return items.map(([k,l])=>`<button type="button" role="tab" class="has${String(k)===String(cur)?" on":""}" aria-selected="${String(k)===String(cur)}" data-g="${group}" data-k="${k}">${esc(l)}</button>`).join("")}
function controls(){
 MODEL=pick(models(),MODEL);OUT=pick(outs(MODEL),OUT);NP=pick(nps(MODEL,OUT),NP);
 $s("pModel").innerHTML=card("model",models().map(m=>[m,m]),MODEL);
 $s("pOut").innerHTML=card("out",outs(MODEL).map(o=>[o,"Output "+ko(o)]),OUT);
 $s("pNp").innerHTML=card("np",nps(MODEL,OUT).map(n=>[n,"NP"+n]),NP);
 document.querySelectorAll("#secPick .cmp-tabs button").forEach(b=>b.onclick=()=>{const g=b.dataset.g;if(g==="model")MODEL=b.dataset.k;if(g==="out")OUT=+b.dataset.k;if(g==="np")NP=+b.dataset.k;render()});
}
const ROUNDS=r=>{const o={};if(!DS.thresholds||!r||!r.n)return o;SERIES.forEach(s=>{const n=r.n[s.key];if(n!=null&&r.np&&n/r.np<3)o[s.key]=Math.round(n/r.np)});return o};
const NVNOTE=["two GPUs writing the SSD at the same time","兩張卡同時寫 SSD"];
const CNOTE=r=>String((r&&r.note)||"").replace(/(cold|warm)(、(cold|warm))* 與另一張卡的 aiDAPTIV 同時用 NVMe[；;]?/,"").trim();
const RNOTE=c=>[`${c} round (first word over 60 s, stopped by the rule)`,`${c} 輪（超過 60 秒，照規則停）`];
function metrics(){
 const w=Math.max(320,($s("pMetrics").clientWidth||860)-100);
 $s("pMetrics").innerHTML=BV.blocks(Object.entries(METRICS).map(([k,d])=>({k,def:d,groups:INPUTS.map(i=>({label:kn(i),sub:i.toLocaleString("en-US"),i})),series:SERIES,
  get:(mk,g)=>{const r=cell(g.i);if(!r)return null;const key=k==="ttft_s"?"ttft_ms":k,v=r[key]&&r[key][mk];if(!Number.isFinite(v))return null;return {[k]:k==="ttft_s"?v/1000:v}},
  baseline:"without",many:true,width:w,context:`${MODEL} · Output ${ko(OUT)} · NP${NP}`,message:"",tableNote:"差異以 Without aiDAPTIV 為基準；綠色 + 表示較佳、紅色 − 表示較差"})));
 const PEND=(window.PRO_PENDING||{})[NP]||(()=>{const w=Object.entries(window.PRO_SERIES_PENDING||{}).find(([k,v])=>v.np.includes(NP));return w?["",w[1].note]:null})();
 const short=(PEND?[PEND[1]]:INPUTS.map(i=>{const r=cell(i),o=ROUNDS(r),ks=Object.keys(o);return ks.length?`${kn(i)} ${ks.map(k=>SERIES.find(s=>s.key===k).sum).join(" / ")}：${RNOTE(o[ks[0]])[1]}`:""})).concat(INPUTS.map(i=>{const r=cell(i),nv=(r&&r.nvme_overlap)||[];return nv.length?`${kn(i)} ${nv.map(k=>SERIES.find(s=>s.key===k).sum).join(" / ")}：${NVNOTE[1]}`:""})).concat(((window.PRO_SERIES_PENDING||{}).warm||{np:[]}).np.includes(NP)?[]:[...new Set(INPUTS.map(i=>CNOTE(cell(i))).filter(Boolean))]).filter(Boolean);
 if(short.length)$s("pMetrics").insertAdjacentHTML("afterbegin",`<p class="v2-fine pro-cnote" style="font-size:16px;color:#d8c779;margin:0 0 12px;white-space:normal;overflow-wrap:anywhere">⚠ ${short.map(esc).join("；")}</p><style>.pro-cnote,.pro-cnote *{white-space:normal!important;overflow-wrap:anywhere}</style>`);
}
function notes(){
 const p=DS.profile;
 $s("pNotes").innerHTML=`<dl class="v2-params">
  <div><dt>Machine<small class="zhs">機器</small></dt><dd>${esc(p.machine)}</dd></div>
  <div><dt>GPUs<small class="zhs">GPU</small></dt><dd>${p.gpu_count_system} in system · ${p.gpus_used} used<small class="zhs">系統 ${p.gpu_count_system} 張，啟用 ${p.gpus_used} 張</small></dd></div>
  <div><dt>Framework<small class="zhs">框架</small></dt><dd>${DS.thresholds?esc(p.framework):esc(p.framework)+' · runtime unverified<small class="zhs">版本未核實</small>'}</dd></div>
  <div><dt>Modes<small class="zhs">模式</small></dt><dd>${MODES()}</dd></div>
  <div><dt>Source<small class="zhs">來源</small></dt><dd>${esc(DS.source_file)}</dd></div></dl>
  ${window.PRO_NOTE?`<p class="v2-fine"><b>${esc(window.PRO_NOTE[0])}</b><small class="zhs">${esc(window.PRO_NOTE[1])}</small></p>`:""}<p class="v2-fine">${esc(DS.comparability.text)}</p>`;
}
const num=(v,d=1)=>Number.isFinite(v)?v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
function params(){
 const p=DS.profile,r=(k,v,c)=>`<div${c?` class="${c}"`:""}><dt>${k}</dt><dd>${v}</dd></div>`;
 $s("pParams").innerHTML=[r("Machine <small class=\"zhs\">機器</small>",esc(p.machine)),r("Framework <small class=\"zhs\">框架</small>",FW()),r("Model <small class=\"zhs\">模型</small>",esc(MODEL)),
  r("Input <small class=\"zhs\">輸入</small>",INPUTS.map(kn).join(" / ")),r("Output <small class=\"zhs\">輸出</small>",(OUT).toLocaleString("en-US")+" tokens"),r("NP <small class=\"zhs\">並發</small>",String(NP)),
  r("GPUs <small class=\"zhs\">GPU</small>",`${p.gpus_used} used of ${p.gpu_count_system}`),r("Modes <small class=\"zhs\">模式</small>",MODES()),r("Source <small class=\"zhs\">來源</small>",esc(DS.source_file).split("; ").join("<br>"),"st-src")].join("");
}
function table(){
 const WP=window.PRO_SERIES_PENDING||{},f=(o,k,mk,d)=>{const v=o&&o[k]&&o[k][mk];if((v==null||WP[mk]?.force)&&WP[mk]&&WP[mk].np.includes(NP))return `<td style="color:#d8c779;white-space:nowrap">${esc(WP[mk].zh)}</td>`;return `<td>${num(k==="ttft_ms"?v/1000:v,d)}</td>`};
 const TH=DS.thresholds,pass=r=>{if(!TH||!r.status)return "";const ok=r.status==="PASS";const p95=r.ttft_p95_ms||{},mn=r.decode_tps_min||{},fl=r.failed||{};const rd=(window.PRO_PENDING||{})[r.np]?{}:ROUNDS(r),nv=r.nvme_overlap||[];const hit0=r.ssd_reload_hit===0&&!((window.PRO_SERIES_PENDING||{}).warm||{np:[]}).np.includes(r.np)?`<br><span style="color:#ef8f78">Warm 讀回 0 命中：SSD 只設 ${DS.ssd_kv_offload_gb||"—"} GB，放不下 ${r.np} 人的資料</span>`:"";const sOk=k=>p95[k]<=TH.ttft_p95_ms_max&&(mn[k]??0)>=TH.decode_tps_min&&(fl[k]||0)<=TH.failed;const why0=SERIES.filter(s=>p95[s.key]!=null).map(s=>`${sOk(s.key)?"✅":"❌"} ${s.sum}: p95 ${num(p95[s.key]/1000,2)} s · min ${num(mn[s.key],1)} tok/s · ${fl[s.key]||0} failed${rd[s.key]?` · <span style="color:#d8c779">${RNOTE(rd[s.key])[1]}</span>`:""}${nv.includes(s.key)?` · <span style="color:#d8c779">${NVNOTE[1]}</span>`:""}${r.ssd_gb&&r.ssd_gb[s.key]?` · SSD ${r.ssd_gb[s.key]} GB`:""}${s.key==="warm"&&r.ssd_hit&&r.ssd_hit.warm?` · <span style="color:${r.ssd_hit.warm.hit===r.ssd_hit.warm.total?"#6fdc9a":"#ef8f78"}">讀回命中 ${r.ssd_hit.warm.hit}/${r.ssd_hit.warm.total} 題，SSD 讀到 ${num(r.ssd_hit.warm.token_ratio*100,1)}% 輸入</span>`:""}`).join("<br>");const why=why0+hit0;return `<td class="l"><b style="color:${ok?"#6fdc9a":"#ef8f78"}">${ok?"✅ PASS":"❌ OVER"}</b><small>${why}</small></td>`};
 const rows=INPUTS.map(i=>{const r=cell(i);if(!r)return `<tr class="st-ovrow"><td>${kn(i)}</td><td colspan="${TH?13:12}"><span class="st-wait">未測 Not tested</span></td></tr>`;
  return `<tr><td>${kn(i)}</td>${pass(r)}${SERIES.map(s=>f(r,"ttft_ms",s.key,2)).join("")}${SERIES.map(s=>f(r,"tpot_ms",s.key,1)).join("")}${SERIES.map(s=>f(r,"normalized_tps",s.key,1)).join("")}${SERIES.map(s=>f(r,"aggregate_tps",s.key,1)).join("")}</tr>`}).join("");
 const grp=(t,u)=>`<th class="l" colspan="3">${t}<small>${u}</small></th>`;
 $s("pTableSub").textContent=`${MODEL} · Output ${ko(OUT)} · NP${NP} · Without / Cold / Warm 並排；「—」= 該欄沒有資料。`;
 const thP=TH?`<th rowspan="2" class="l">Pass<small>達標：首字 p95 ≤${TH.ttft_p95_ms_max/1000} 秒、最慢 ≥${TH.decode_tps_min} tok/s、${TH.failed} 失敗</small></th>`:"";
 $s("pTable").innerHTML=`<thead><tr><th rowspan="2">Input</th>${thP}${grp("TTFT","s")}${grp("TPOT","ms")}${grp("TPS Norm","tok/s/請求")}${grp("Aggregate","tok/s")}</tr><tr>${[0,1,2,3].map(()=>SERIES.map(s=>`<th>${esc(s.sum)}</th>`).join("")).join("")}</tr></thead><tbody>${rows}</tbody>`;
}
function cover(){
 const rows=models().flatMap(m=>outs(m).map(o=>{const n=nps(m,o);return `<tr><td>${esc(m)}</td><td>Output ${ko(o)}</td><td>NP${n.join(" / NP")} · ${runs().filter(r=>r.model===m&&r.output===o).length} 組</td></tr>`})).join("");
 $s("pCover").innerHTML=`<thead><tr><th>Model</th><th>Output</th><th class="l">PRO6000 已有資料</th></tr></thead><tbody>${rows}</tbody>`;
}
function repeats(){
 const el=$s("pRepeat");if(!el||typeof RC==="undefined")return;
 el.innerHTML=RC.html({width:el.clientWidth,machines:[{key:"without",label:"Without aiDAPTIV",color:SERIES[0].color}],runsFor:()=>runs().filter(r=>r.model===MODEL&&r.output===OUT&&r.np===NP&&r.repeats&&r.repeats.without).map(r=>({np:r.np,input:r.input,repeats:{ttft_s:r.repeats.without.ttft_s}})),metric:"ttft_s",inputs:INPUTS,np:NP,title:`${MODEL} · Output ${ko(OUT)} · NP${NP}`});
 RC.bind(el);
}
function answerTable(){
 const A=DS&&DS.answer_check,AH=$s("pAnsHost"),hosts=document.querySelectorAll(".pro-sum");if(!A||!(AH||hosts.length))return;let el=$s("pAns");
 if(!el){el=document.createElement("div");el.id="pAns";el.style.margin="0 0 20px";AH?AH.append(el):hosts[hosts.length-1].after(el)}
 const q=A.questions||[],nat=q.filter(x=>x.finish_reason==="stop").length;
 el.innerHTML=`<p style="font-size:18px;line-height:1.6;margin:0 0 10px;color:#f4efe4"><span class="lg-en">Step 5, full answers (${q.length} questions, aiDAPTIV ${esc(A.aidaptiv)}, reasoning low, max ${num(A.max_tokens,0)} tokens; R&amp;D reading): ${nat} of ${q.length} finished on their own, ${q.length-nat} were cut by the length limit.</span><small class="zhs" data-lg="1" style="font-size:16px;display:block;white-space:normal!important">步驟 ⑤ 補看回答（${q.length} 題，aiDAPTIV ${A.aidaptiv==="off"?"關":esc(A.aidaptiv)}，思考強度 low，上限 ${num(A.max_tokens,0)} tokens；研發部判讀）：${esc(A.summary)}</small></p>
 <div class="table-wrap"><table class="v2-table" style="font-size:16px"><thead><tr><th>題號</th><th>結束</th><th>思考 tokens</th><th>回答 tokens</th><th>首字 s</th><th>總時間 s</th><th>研發部判讀</th></tr></thead><tbody>${q.map(x=>`<tr><td style="white-space:nowrap">${esc(String(x.qid).replace(/^AN-/,""))}</td><td style="white-space:nowrap;color:${x.finish_reason==="stop"?"#6fdc9a":"#d8c779"}">${x.finish_reason==="stop"?"✅ 自然寫完":"✂ 長度上限截斷"}</td><td>${num(x.reasoning_tokens,0)}</td><td>${num(x.answer_tokens,0)}</td><td>${num(x.ttft_s,2)}</td><td>${num(x.total_s,1)}</td><td style="white-space:normal;min-width:260px">${esc(x.rd_reading)}</td></tr>`).join("")}</tbody></table></div>`;
}
function warmTable(){
 const WH=$s("pWarmHost"),host=document.querySelector(".pro-sum");if(!(WH||host)||!window.PRO_WARM_TABLE)return;let el=$s("pWarm");
 if(!el){el=document.createElement("div");el.id="pWarm";el.className="table-wrap";el.style.margin="0 0 20px";WH?WH.append(el):host.after(el)}
 const wp=((window.PRO_SERIES_PENDING||{}).warm||{np:[]}).np;const rs=runs().filter(r=>r.model===MODEL&&r.output===OUT&&r.ttft_ms&&r.ttft_ms.warm!=null&&r.ttft_ms.without!=null&&!wp.includes(r.np)).sort((a,b)=>a.np-b.np||a.input-b.input);
 if(!rs.length){el.innerHTML="";return}
 const pc=(a,b,low)=>{const p=(low?(a-b)/a:(b-a)/a)*100,c=p>=0.5?"#6fdc9a":p<=-0.5?"#ef8f78":"rgba(243,239,229,.72)";return `<span style="color:${c};font-weight:700">（${p>=0?"+":"−"}${Math.abs(p).toFixed(0)}%）</span>`};
 const s=v=>(v/1000).toFixed(2);
 el.innerHTML=`<table class="v2-table"><thead><tr><th class="l">Users × input<small class="zhs">人數 × 長度</small></th><th class="l">First word: OFF → SSD reload<small class="zhs">首字：OFF → 讀回（秒）</small></th><th class="l">Per user incl. first word: OFF → SSD reload<small class="zhs">每人實際速度（含等首字）：OFF → 讀回（tok/s）</small></th><th class="l">p95 pass<small class="zhs">首字 p95 達標</small></th></tr></thead><tbody>${rs.map(r=>{const t=r.ttft_ms,n=r.normalized_tps,p=r.ttft_p95_ms||{},ok=v=>v<=((DS.thresholds||{}).ttft_p95_ms_max||5000);
  return `<tr><td class="l">${r.np} × ${kn(r.input)}</td><td class="l">${s(t.without)} → <b>${s(t.warm)}</b> ${pc(t.without,t.warm,true)}</td><td class="l">${num(n.without,1)} → <b>${num(n.warm,1)}</b> ${pc(n.without,n.warm,false)}</td><td class="l">${p.without!=null?`<span style="color:${ok(p.without)?"#6fdc9a":"#ef8f78"}">${ok(p.without)?"✅":"❌"} ${s(p.without)}</span> → <span style="color:${ok(p.warm)?"#6fdc9a":"#ef8f78"}">${ok(p.warm)?"✅":"❌"} ${s(p.warm)}</span>`:"—"}</td></tr>`}).join("")}</tbody></table>`;
}
function render(){controls();params();metrics();table();cover();repeats();notes();warmTable();answerTable()}
document.addEventListener("hvopen",()=>repeats());
const loaded=(d,file)=>{DS=d;if(window.PRO_DATA_FILE)INPUTS=[...new Set(runs().map(r=>r.input))].sort((a,b)=>a-b);const dl=$s("pDl");if(dl)dl.href=file||"#";render();
 $s("pFoot").textContent=window.PRO_DATA_FILE?liveText(d):`資料更新至 ${DS.evidence_until}；由 data/benchmark-registry.json 登錄的 PRO6000 資料集自動帶入。`};
const liveText=d=>{const p=d.progress||{},f=k=>p[k]?`${p[k].done}/${p[k].total}`:"—";return `${d.live?"測試進行中，頁面每 15 秒自動更新（不用重新整理）":"測試完成"} · Without ${f("without")} · With aiDAPTIV ${f("with")} · 更新 ${d.updated}`};
const getJson=f=>fetch(f+(f.includes("?")?"&":"?")+"t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error(f+" "+r.status);return r.json()});
if(window.PRO_DATA_FILE){
 const f=window.PRO_DATA_FILE;let last="";
 const tick=()=>getJson(f).then(d=>{const sig=JSON.stringify([d.updated,d.pro6000_runs.length]);if(sig!==last){last=sig;loaded(d,f)}else if($s("pFoot"))$s("pFoot").textContent=liveText(d);$s("stErr").textContent="";if(!d.live&&window.__poll){clearInterval(window.__poll);window.__poll=null}}).catch(e=>{$s("stErr").textContent="載入失敗："+e.message});
 tick();window.__poll=setInterval(tick,15000);
}else fetch("data/benchmark-registry.json",{cache:"no-store"}).then(r=>r.json()).then(reg=>{
 const e=(reg.single_machines||[]).find(x=>x.machine==="pro6000");if(!e)throw new Error("registry: pro6000 missing");
 window.__pfile=e.file;return fetch(e.file,{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error(e.file+" "+r.status);return r.json()})
}).then(d=>loaded(d,window.__pfile)).catch(e=>{$s("stErr").textContent="載入失敗："+e.message});

/* Preflight record (runner, manifest, image, model files): data/pro6000-preflight.json, written after each preflight */
fetch("data/pro6000-preflight.json",{cache:"no-store"}).then(r=>r.json()).then(p=>{
 const mono=v=>`<code>${esc(v)}</code>`,row=(k,v)=>`<tr><th>${k}</th><td>${v}</td></tr>`;
 $s("pPre").innerHTML=`<div class="table-wrap"><table class="v2-table"><tbody>`
  +row("Updated<small>更新</small>",esc(p.updated))
  +row("Baseline<small>基準</small>",esc(p.baseline))
  +row("Image<small>映像</small>",esc(p.image.tag)+" · build "+esc(p.image.build)+"<br>"+mono(p.image.id))
  +row("Runner<small>執行程式</small>",esc(p.runner.file)+"<br>"+mono(p.runner.sha256))
  +row("Manifest<small>清單</small>",esc(p.manifest.file)+"<br>"+mono(p.manifest.sha256))
  +p.models.map(m=>row(esc(m.id),esc(m.file)+" · "+(m.size_bytes/1e9).toFixed(1)+" GB<br>"+mono(m.sha256))).join("")
  +p.checks.map(c=>row(esc(c.item),esc(c.result))).join("")
  +(p.fixes||[]).map((f,i)=>row("Fix "+(i+1)+"<small>解法</small>","<b>"+esc(f.problem)+"</b><br>Cause 原因: "+esc(f.cause)+"<br>Fix 解法: "+esc(f.fix))).join("")
  +row("Next<small>下一步</small>",esc(p.next))
  +`</tbody></table></div>`;
}).catch(()=>{});
