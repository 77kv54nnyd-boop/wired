(function(){
"use strict";
const panel=document.getElementById("editPanel");
const area=document.getElementById("editArea");
const metrics=document.getElementById("metrics");
const status=document.getElementById("status");
const mode=document.body.dataset.mode;
function fitToViewport(){
 const vv=window.visualViewport;
 const h=vv?vv.height:window.innerHeight;
 const top=vv?vv.offsetTop:0;
 const root=document.documentElement.style;
 root.setProperty("--app-h",h+"px");
 root.setProperty("--app-top",top+"px");
 if(window.scrollX||window.scrollY)window.scrollTo(0,0);
 updateMetrics();
}
function fitEditArea(){
 const keepScroll=panel.scrollTop;
 area.style.height="auto";
 const room=window.innerHeight-area.getBoundingClientRect().top-24;
 area.style.height=Math.max(160,Math.min(area.scrollHeight,room))+"px";
 panel.scrollTop=keepScroll;
 updateMetrics();
}
function updateMetrics(){
 const vv=window.visualViewport;
 const round=n=>Math.round(n);
 metrics.textContent=[
 "Mode: "+mode,
 "window.innerHeight: "+round(window.innerHeight),
 "visualViewport.height: "+(vv?round(vv.height):"not available"),
 "visualViewport.offsetTop: "+(vv?round(vv.offsetTop):"not available"),
 "documentElement.clientHeight: "+round(document.documentElement.clientHeight),
 "window.scrollY: "+round(window.scrollY),
 "editor panel scrollTop: "+round(panel.scrollTop),
 "textarea height: "+round(area.getBoundingClientRect().height),
 "textarea scrollHeight: "+round(area.scrollHeight)
 ].join("\n");
}
function loadLongText(){
 const p="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae justo nec urna facilisis consequat. Donec non sem sed erat interdum tincidunt. ";
 area.value=Array.from({length:25},(_,i)=>"Paragraph "+(i+1)+". "+p).join("\n\n");
 fitEditArea();
 area.focus({preventScroll:true});
 updateMetrics();
}
document.getElementById("loadText").addEventListener("click",loadLongText);
document.getElementById("fitArea").addEventListener("click",fitEditArea);
document.getElementById("resetScroll").addEventListener("click",()=>{panel.scrollTop=0;area.scrollTop=0;updateMetrics()});
area.addEventListener("input",updateMetrics);
area.addEventListener("focus",()=>{status.textContent="Textarea focused. Observe the panel position and metrics while the iPhone keyboard opens."});
area.addEventListener("blur",()=>{status.textContent="Textarea blurred. Tap it again to repeat the keyboard test."});
if(window.visualViewport){
 window.visualViewport.addEventListener("resize",fitToViewport);
 window.visualViewport.addEventListener("scroll",fitToViewport);
}
window.addEventListener("resize",fitToViewport);
window.addEventListener("scroll",updateMetrics,{passive:true});
fitToViewport();
fitEditArea();
})();
