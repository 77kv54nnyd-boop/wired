(function () {
  "use strict";
  if (!new URLSearchParams(location.search).has("safari-square-diagnostic")) return;
  const panel = document.createElement("section");
  panel.id = "safariSquareDiagnostic";
  panel.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));max-height:38vh;overflow:auto;padding:10px;border:2px solid #8ab;background:rgba(15,20,28,.97);color:#fff;border-radius:12px;font:13px/1.4 -apple-system,sans-serif;box-shadow:0 3px 18px #0008";
  panel.innerHTML = '<strong>Safari white-square diagnostic (top-level page)</strong><p id="sqStatus">Ready. Tap “Arm”, then tap the white square.</p><button id="sqArm" type="button">Arm tap inspection</button> <button id="sqCopy" type="button">Copy report</button> <button id="sqHide" type="button">Hide panel</button><pre id="sqReport" style="white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.4 ui-monospace,monospace">No tap captured yet.</pre>';
  document.body.appendChild(panel);
  const status=panel.querySelector("#sqStatus"), report=panel.querySelector("#sqReport");
  let armed=false,last="";
  function describe(el,i) {
    if(!el)return i+". <none>";
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    return i+". "+el.tagName.toLowerCase()+"#"+(el.id||"")+"."+((typeof el.className==="string"?el.className:"").trim().replace(/\s+/g,"."))+
      "\n rect="+[r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10).join(",")+
      " position="+s.position+" display="+s.display+" visibility="+s.visibility+" opacity="+s.opacity+
      " z-index="+s.zIndex+" background="+s.backgroundColor+" color="+s.color+" overflow="+s.overflow;
  }
  document.addEventListener("click",function(ev){
    if(!armed || panel.contains(ev.target))return;
    armed=false;panel.querySelector("#sqArm").textContent="Arm tap inspection";
    const stack=document.elementsFromPoint(ev.clientX,ev.clientY),lines=[
      "Captured top-level page click at x="+ev.clientX+", y="+ev.clientY,
      "URL: "+location.href,
      "Hit-test stack (front to back):",
      ...stack.slice(0,15).map(describe),
      "",
      "Pseudo-elements on hit target and ancestors:"
    ];
    let n=stack[0],depth=0;
    while(n&&n.nodeType===1&&depth<7){
      for(const p of ["::before","::after"]){const s=getComputedStyle(n,p);
        if(s.content!=="none"||s.display!=="none"||s.backgroundColor!=="rgba(0, 0, 0, 0)")
          lines.push(describe(n,depth+1)+p+" content="+s.content+" background="+s.backgroundColor+" size="+s.width+"x"+s.height);
      } n=n.parentElement;depth++;
    }
    last=lines.join("\n");report.textContent=last;status.textContent="Page click captured. DOM stack recorded.";
  },true);
  panel.querySelector("#sqArm").addEventListener("click",()=>{armed=true;status.textContent="Armed. Tap the white square on the page, outside this panel.";});
  panel.querySelector("#sqCopy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(last||report.textContent);status.textContent="Report copied.";}catch(e){status.textContent="Copy unavailable; select and copy report text.";}});
  panel.querySelector("#sqHide").addEventListener("click",()=>panel.remove());
})();