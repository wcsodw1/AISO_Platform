/* AISO1-Windows: Gemma 4 26B A4B vs Inkling 2 Mini, efficiency + capability in one view. Data: round-1 efficiency JSON + capability JSON. */
(function(){
 const el=document.getElementById("capCmp");if(!el)return;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const pct=(a,b)=>Math.round(100*a/b)+"%";
 Promise.all([fetch("data/benchmark-aiso1win/AISO_AISO1Win_llamacpp_round1_20261202.json",{cache:"no-store"}).then(r=>r.json()),
              fetch("data/benchmark-aiso1win/capability/capability_20261202.json",{cache:"no-store"}).then(r=>r.json())]).then(([eff,cap])=>{
  const run=(m,np,inp)=>eff.aiso1win_runs.find(r=>r.model===m&&r.np===np&&r.input===inp)||{};
  const M=[{k:"Gemma26",c:cap.results.gemma,n:"Gemma 4 26B A4B"},{k:"Inkling",c:cap.results.inkling,n:"Inkling 2 Mini"}];
  const rows=[
   ["Speed 速度",[["TTFT · NP1 · 4K","首字等待",m=>run(m.k,1,4096).ttft_s.toFixed(1)+" s"],["TPOT · NP1 · 4K","每字間隔",m=>run(m.k,1,4096).tpot_ms.toFixed(0)+" ms"],["TPS · NP1 · 4K","每秒輸出",m=>run(m.k,1,4096).aggregate_tps.toFixed(1)+" tok/s"]]],
   ["Capability 能力",[["HumanEval+ (50)","",m=>m.c.humaneval_plus.pass+" / "+m.c.humaneval_plus.of+" · "+pct(m.c.humaneval_plus.pass,m.c.humaneval_plus.of)],["MBPP+ (30)","",m=>m.c.mbpp_plus.pass+" / "+m.c.mbpp_plus.of+" · "+pct(m.c.mbpp_plus.pass,m.c.mbpp_plus.of)],["Self-made (20)","自編：修 bug 12 + 長文件 8",m=>m.c.self_made_20.bugfix.pass+m.c.self_made_20.longdoc.pass+" / "+(m.c.self_made_20.bugfix.of+m.c.self_made_20.longdoc.of)],["Time per question","每題時間",m=>m.c.avg_seconds_per_question.toFixed(0)+" s"]]]];
  const g=M[0].c,i=M[1].c;
  el.innerHTML=`<header><h2>Efficiency + Capability<span class="zh">效率與能力</span></h2>
   <div class="cap-notes" tabindex="0"><span>Notes<small class="zhs">備註</small></span><ul>
    <li>Inkling cannot switch thinking off: effort “none” only shortens it. ${i.finish.length} answers hit the 2048-token limit and 1 timed out; all count as fail. 思考關不掉，被截斷的題算失敗。</li>
    <li>NP4 at 16K does not run usably on this machine (Overload 超負載).</li>
    <li>HumanEval+ 50 + MBPP+ 30 sampled from the full sets (164 + 378), one answer each, greedy. Self-made 20 (12 bug fix + 8 long document) are too easy: both 20 / 20. 抽樣題，分不出小差距；自編 20 題太簡單。</li>
    <li>Q4_K_M results, not the models' published scores. 量化版結果。</li></ul></div></header>
   <p class="cap-lead">Gemma is faster and scores higher here<span class="zhs">Gemma 較快、分數也較高</span></p>
   <div class="cap-grid">${M.map(m=>`<div class="cap-card"><h3>${esc(m.n)}</h3>${rows.map(([t,items])=>`<h4>${t}</h4>${items.map(([l,z,f])=>`<div class="cap-row"><span>${l}${z?`<small class="zhs">${z}</small>`:""}</span><b>${esc(f(m))}</b></div>`).join("")}`).join("")}</div>`).join("")}</div>`;
 }).catch(e=>{el.innerHTML=`<p class="v2-fine">載入失敗：${esc(e.message)}</p>`});
})();
