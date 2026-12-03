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
   ["Capability 能力",[["HumanEval+ (50)","",m=>m.c.humaneval_plus.pass+" / "+m.c.humaneval_plus.of+" · "+pct(m.c.humaneval_plus.pass,m.c.humaneval_plus.of)],["MBPP+ (30)","",m=>m.c.mbpp_plus.pass+" / "+m.c.mbpp_plus.of+" · "+pct(m.c.mbpp_plus.pass,m.c.mbpp_plus.of)],["Self-made (20)","自編：修 bug 12 + 長文件 8",m=>m.c.self_made_20.bugfix.pass+m.c.self_made_20.longdoc.pass+" / "+(m.c.self_made_20.bugfix.of+m.c.self_made_20.longdoc.of)],["Time per question","每題時間",m=>m.c.avg_seconds_per_question.toFixed(0)+" s"]]]];
  const g=M[0].c,i=M[1].c;
  el.innerHTML=`<header><h2>Capability<span class="zh">能力</span></h2>
   <div class="cap-notes" tabindex="0"><span>Notes<small class="zhs">備註</small></span><ul>
    <li>Inkling cannot switch thinking off: effort “none” only shortens it. ${i.finish.length} answers hit the 2048-token limit and 1 timed out; all count as fail. 思考關不掉，被截斷的題算失敗。</li>
    <li>NP4 at 16K does not run usably on this machine (Overload 超負載).</li>
    <li>HumanEval+ 50 + MBPP+ 30 sampled from the full sets (164 + 378), one answer each, greedy. Self-made 20 (12 bug fix + 8 long document) are too easy: both 20 / 20. 抽樣題，分不出小差距；自編 20 題太簡單。</li>
    <li>Q4_K_M results, not the models' published scores. 量化版結果。</li></ul></div></header>
   <p class="cap-lead">Gemma scores higher on the public questions<span class="zhs">公開題 Gemma 分數較高；自編題兩者滿分</span></p>
   <div class="cap-how"><div><h4>What we test<small class="zhs">測什麼</small></h4><ul><li>Coding only: write and read Python<small class="zhs">只測寫程式、讀程式，不測聊天、翻譯、中文</small></li><li>HumanEval+ 50: write a function from a description<small class="zhs">依說明寫函式</small></li><li>MBPP+ 30: basic Python tasks<small class="zhs">基礎 Python 題</small></li><li>Self-made 20: fix a planted bug (12), answer from a long source file (8)<small class="zhs">自編：修 bug 12、長文件問答 8</small></li></ul></div>
   <div><h4>How we test<small class="zhs">怎麼測</small></h4><ul><li>Same questions for both models, one answer each, temperature 0<small class="zhs">兩模型同題、每題一次、不隨機</small></li><li>Official tests run on the answer in a sandbox, no network<small class="zhs">答案放進沙盒跑官方測試</small></li><li>No answer, cut off or timeout = fail<small class="zhs">沒答案、被截斷、逾時都算錯</small></li></ul></div>
   <div><h4>Source<small class="zhs">出處：公開、可查證的題庫</small></h4><ul><li>HumanEval+ (public benchmark): 50 of 164 questions · OpenAI HumanEval (<a href="https://arxiv.org/abs/2107.03374" target="_blank" rel="noopener">paper</a>) hardened by EvalPlus (<a href="https://arxiv.org/abs/2305.01210" target="_blank" rel="noopener">paper</a>, NeurIPS 2023), v0.1.10<small class="zhs">公開題庫，抽 50 題，固定亂數種子 1202</small></li><li>MBPP+ (public benchmark): 30 of 378 questions · Google MBPP (<a href="https://arxiv.org/abs/2108.07732" target="_blank" rel="noopener">paper</a>) hardened by EvalPlus, v0.2.0<small class="zhs">公開題庫，抽 30 題，同一種子</small></li><li>Grader: <a href="https://github.com/evalplus/evalplus" target="_blank" rel="noopener">EvalPlus</a> 0.3.1, its official tests<small class="zhs">評分用官方測試，不是自己寫的</small></li><li>Self-made 20: AISO wrote them, NOT a public benchmark, reference only; long-document questions use Python 3.12 <a href="https://github.com/python/cpython/blob/3.12/Lib/fractions.py" target="_blank" rel="noopener">fractions.py</a><small class="zhs">自編 20 題非公開基準，僅供參考；不計入公開分數的可信度，收到 Diana 的原題後取代</small></li></ul></div></div>
   <div class="cap-grid">${M.map(m=>`<div class="cap-card"><h3>${esc(m.n)}</h3>${rows.map(([t,items])=>`<h4>${t}</h4>${items.map(([l,z,f])=>`<div class="cap-row"><span>${l}${z?`<small class="zhs">${z}</small>`:""}</span><b>${esc(f(m))}</b></div>`).join("")}`).join("")}</div>`).join("")}</div>`;
   if(window.BV){
   const METRICS={ttft_s:{short:"TTFT",zh:"首字延遲",unit:"s",higher:false},tpot_ms:{short:"TPOT",zh:"每個字的間隔",unit:"ms/token",higher:false},norm_tps:{short:"TPS (Normalized)",zh:"每請求每秒輸出 token（含首字等待）",unit:"tok/s",higher:true},aggregate_tps:{short:"TPS (Aggregate)",zh:"NP 個請求合計每秒輸出 token（含首字等待）",unit:"tok/s",higher:true}};
   const groups=[1,4].flatMap(np=>[4096,16384].map(inp=>({label:"NP"+np+" · "+inp/1024+"K",sub:"",np,inp})));
   const series=[{key:"Gemma26",label:"Gemma 4 26B A4B",color:"#4fd1b0"},{key:"Inkling",label:"Inkling 2 Mini",color:"#e6c35c"}];
   const get=(k,g)=>{const r=run(k,g.np,g.inp);return r&&Number.isFinite(r.ttft_s)?{...r,norm_tps:r.aggregate_tps/r.np}:null};
   const w=Math.max(320,((document.getElementById('effCharts')||el).clientWidth||860)-100);
   const host=document.getElementById("effCharts")||el,box=document.createElement("div");box.className="bv-model cap-charts";
   box.innerHTML='<h3 class="bv-mh">Efficiency charts<span class="zh-i">效率圖表 · 輸出 256 · 3 次平均</span></h3><p class="v2-fine"><a class="v2-dl" href="stress-test-aiso1win.html">Full Stress Test page<small class="zhs">完整 Stress Test 頁（各 NP、各輸入、逐情境數值）</small> →</a></p>'+BV.blocks(Object.entries(METRICS).map(([k,d])=>({k,def:d,groups,series,get,baseline:"Gemma26",width:w,context:"AISO1-Win · llama.cpp",message:"",tableNote:"NP4 · 16K 的 3 次平均含嚴重退化的第 2、3 次，見 Stress Test 頁。"})));
   const p=eff.profile,cm=eff.config_by_model||{},kv=[["Machine 機器",p.machine],["Framework",p.framework+" · "+p.backend],["Runtime",p.runtime],["OS",p.os],["Input 輸入","4K / 16K"],["Output 輸出",p.output_tokens+" tokens"],["NP 並發","1 / 4"],["Repeat 重複",p.repeat+" 次取平均"],["Batch / Ubatch",p.batch+" / "+p.ubatch],["Context / slot",p.per_slot_context],["Slots",p.slots],["KV cache",p.kv_cache_type],["Prefix cache",p.prefix_cache],["Flash Attention",p.flash_attention],["Split",p.split],["Unified KV",p.unified_kv],["Continuous batching",p.cont_batching],["Context shift",p.context_shift],["GPU layers",p.gpu_layers],["Gemma 4 26B A4B",(cm.Gemma26||{}).format+" · "+((cm.Gemma26||{}).source||"")],["Inkling 2 Mini",(cm.Inkling||{}).format+" · "+((cm.Inkling||{}).source||"")]];
   const det=document.createElement("details");det.className="cap-params";
   det.innerHTML='<summary>Test parameters<small class="zhs">測試參數（兩個模型相同，只有模型檔不同）</small></summary><dl>'+kv.map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd></div>').join("")+'</dl>';
   host.appendChild(box);host.appendChild(det);
  }
 }).catch(e=>{el.innerHTML=`<p class="v2-fine">載入失敗：${esc(e.message)}</p>`});
})();
