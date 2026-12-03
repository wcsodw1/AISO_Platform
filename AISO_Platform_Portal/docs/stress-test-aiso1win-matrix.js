/* AISO1-Windows: test status (three items) + live output-1024 matrix. Data is rewritten after every finished cell by benchmark/runners/aiso1win_matrix_publish.py */
(function(){
const box=document.getElementById("matrixLive");if(!box)return;
const NAME={gemma26:"Gemma 4 26B A4B",inkling:"Inkling 2 Mini"},kn=n=>(n/1024)+"K",f=(v,d)=>Number.isFinite(v)?v.toFixed(d):"—";
const badge=(cls,en,zh)=>`<span class="mx-st ${cls}">${en}<small>${zh}</small></span>`;
function cell(c){
 if(!c||c.status==="waiting")return '<td class="mx-wait">Waiting<small>待測</small></td>';
 if(c.status==="running")return `<td class="mx-run">Running<small>測試中 ${c.repeats_done}/3</small></td>`;
 if(c.status==="fail")return '<td class="mx-over">Failed<small>未通過</small></td>';
 return `<td><b>${f(c.ttft_s,c.ttft_s<10?1:0)} s</b><small>${f(c.tpot_ms,0)} ms · ${f(c.tps_aggregate,1)} tok/s</small></td>`;
}
fetch("data/benchmark-aiso1win/matrix1024_20261203.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
 const done=d.cells.filter(c=>c.status==="pass"||c.status==="fail").length,all=d.cells.length,fin=done===all;
 const st=fin?badge("ok","Done","完成"):d.alive?badge("run",`Running ${done}/${all}`,"測試中"):badge("over",`Stopped ${done}/${all}`,"已停止");
 const item=(n,en,zh,s)=>`<li><i>${n}</i><span>${en}<small>${zh}</small></span>${s}</li>`;
 const rows=["gemma26","inkling"].map(m=>[1,2,4,5].map((np,i)=>`<tr>${i?"":`<th rowspan="4" class="mx-m">${NAME[m]}</th>`}<th>NP${np}</th>${np>2?'<td colspan="3" class="mx-over">Overload<small>超負載</small></td>':[4096,8192,16384].map(n=>cell(d.cells.find(c=>c.model===m&&c.np===np&&c.input===n))).join("")}</tr>`).join("")).join("");
 const sub=(en,zh,s)=>`<li class="mx-sub"><span>${en}<small>${zh}</small></span>${s}</li>`;
 const group=(n,en,zh)=>`<li class="mx-head"><i>${n}</i><span>${en}<small>${zh}</small></span></li>`;
 box.innerHTML=`<header><h2>Test status<span class="zh">測試狀態</span></h2></header>
 <ol class="mx-items">${group(1,"Efficiency","效率")}${sub("Round 1 · output 256","第一輪",badge("ok","Done","完成"))}${sub("Full matrix · output 1024","完整矩陣（下表）",st)}</ol>
 <div class="table-wrap"><table class="mx-t"><thead><tr><th>Model<small>模型</small></th><th>NP</th><th>4K</th><th>8K</th><th>16K</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="mx-foot">Big: first-word wait · Small: per-word gap, total speed<small>大字：首字等待；小字：每字間隔、合計速度。3 次平均。更新 ${d.updated.replace("T"," ")}</small></p>
 <ol class="mx-items">${item(2,"Capability, 100 questions","能力 100 題（分數見下方卡片）",badge("ok","Done","完成"))}</ol>`;
}).catch(e=>{box.innerHTML='<p class="mx-foot">Status unavailable<small>狀態暫時無法顯示</small></p>'});
})();
