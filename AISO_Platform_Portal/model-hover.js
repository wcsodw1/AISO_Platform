/* English first; on mouse-over of a block the Chinese REPLACES the English (same convention as the Research pages). Phones keep both. */
(function(){
 var root=document.getElementById("brModels");if(!root)return;
 function wrapEn(){
  try{Array.prototype.forEach.call(root.querySelectorAll("small.zhs,.zh-i,h2>span.zh,h3>span.zh"),function(z){
   if(z.__w)return;z.__w=1;
   var run=[],n=z.previousSibling;
   while(n){
    if(n.nodeType===3)run.unshift(n);
    else if(n.nodeType===1){if(n.classList.contains("en")||n.querySelector&&n.querySelector("small.zhs,.zh-i")||/^(P|UL|OL|DIV|TABLE|H1|H2|H3|H4|SVG|SECTION)$/i.test(n.tagName))break;run.unshift(n)}
    else break;
    n=n.previousSibling}
   if(!run.length||!run.some(function(x){return(x.textContent||"").trim()}))return;
   var s=document.createElement("span");s.className="en";z.parentNode.insertBefore(s,run[0]);run.forEach(function(x){s.appendChild(x)})})}catch(e){}}
 var t;function later(){clearTimeout(t);t=setTimeout(wrapEn,80)}
 new MutationObserver(later).observe(root,{childList:true,subtree:true});wrapEn();
})();
