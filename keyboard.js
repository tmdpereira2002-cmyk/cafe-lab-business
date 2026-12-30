/* Typing stays above the on-screen keyboard: iPhone, iPad, Android phones and tablets.
   Shared by Café Lab and Café Lab Business: keep this file identical in both.
   Most browsers slide the keyboard over the page without making the page smaller, so anything at the bottom ends up behind it.
   While the keyboard is open this file
   - fits every window (dialog) into the part of the screen that is still visible,
   - scrolls the field you type in into view; a search box goes to the top, so its results show under it,
   - hides the bars at the bottom and gives the page room to scroll its last field up.
   Nothing here needs to know which field or window it is, so new ones work by themselves. */
(function(){
 const vv=window.visualViewport,root=document.documentElement;if(!vv)return;
 const CSS=`html.kbOpen{padding-bottom:var(--kbH,0px)}
html.kbOpen :is(body>nav,#navInd,.runBar,.lsBar,.tour){visibility:hidden!important}
html.kbOpen #saveBtn{position:static}
html.kbOpen :is(.toast,.toastA,.undoBar){bottom:calc(var(--kbB,0px) + 12px)!important}
html.kbOpen dialog[open]{position:fixed;top:calc(var(--kbT,0px) + 8px)!important;bottom:auto!important;margin-top:0!important;margin-bottom:0!important;max-height:calc(var(--kbV,100%) - 16px)!important}
html.kbOpen dialog.pkWrap[open]{top:var(--kbT,0px)!important;height:var(--kbV,100%)!important;max-height:none!important}
html.kbOpen .pkWrap .pk{height:100%;max-height:100%;padding-bottom:0}
html.kbOpen .pkWrap .pkList{flex:1;min-height:0}
html.kbOpen #loginGate{padding-bottom:calc(var(--kbH,0px) + 24px)!important}
html.kbTight header{position:static!important}
html.kbTight .pkWrap .pkHead{display:none}html.kbTight .pkSearch{margin-top:8px}`;
 const st=document.createElement("style");st.id="kbCss";st.textContent=CSS;document.head.appendChild(st);
 const NOKEYS=/^(button|checkbox|radio|range|file|color|submit|reset|image|hidden|date|time|month|week|datetime-local)$/;
 const field=()=>{const e=document.activeElement;return e&&(e.isContentEditable||(e.tagName==="TEXTAREA"||e.tagName==="INPUT"&&!NOKEYS.test(e.type))&&!e.readOnly&&!e.disabled)?e:null};
 const touch=()=>navigator.maxTouchPoints>0||matchMedia("(any-pointer:coarse)").matches; // a mouse-only computer has no on-screen keyboard
 let full=0,width=0,isOpen=false,raf=0,late=0;
 const px=n=>Math.round(n)+"px";
 function measure(){
  const now=vv.height*vv.scale,w=root.clientWidth,typing=field();
  if(w!==width||!typing&&!isOpen){width=w;full=0} // turned, or no keyboard: this is the full height
  full=Math.max(full,now,root.clientHeight);
  const was=isOpen;isOpen=touch()&&full-now>120&&(was||!!typing); // 120: more than a browser's own bars
  root.classList.toggle("kbOpen",isOpen);root.classList.toggle("kbTight",isOpen&&vv.height<260);
  if(isOpen){const s=root.style,H=root.clientHeight;s.setProperty("--kbT",px(vv.offsetTop));s.setProperty("--kbV",px(vv.height));s.setProperty("--kbH",px(Math.max(0,H-vv.height)));s.setProperty("--kbB",px(Math.max(0,H-vv.offsetTop-vv.height)))}
  return isOpen&&!was}
 // the part of the screen a field can be seen in: above the keyboard, and below a header that stays in place
 function room(e){let top=vv.offsetTop;const bottom=vv.offsetTop+vv.height,h=document.querySelector("header");
  if(h&&!e.closest("dialog,#loginGate")&&/sticky|fixed/.test(getComputedStyle(h).position))top=Math.max(top,Math.min(h.getBoundingClientRect().bottom,bottom-60));return {top:top+8,bottom:bottom-12}}
 function reveal(first){const e=field();if(!isOpen||!e)return;
  const lab=e.closest("label"),search=e.type==="search",box=!search&&lab&&lab.offsetHeight<140?lab:e;
  const off=()=>{const r=box.getBoundingClientRect(),v=room(e);if(search&&first)return r.top-v.top;if(r.height>v.bottom-v.top)return first?r.top-v.top:0;return r.top<v.top?r.top-v.top:r.bottom>v.bottom?r.bottom-v.bottom:0};
  for(let n=box.parentElement;n&&n!==document.body&&n!==root;n=n.parentElement){const d=off();if(Math.abs(d)<1)return;
   if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))n.scrollTo({top:n.scrollTop+d,behavior:"instant"});
   if(n.tagName==="DIALOG")return}
  const d=off();if(Math.abs(d)>=1)window.scrollTo({top:window.scrollY+d,behavior:"instant"})}
 const soon=f=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(f)};
 vv.addEventListener("resize",()=>soon(()=>{const opened=measure();reveal(opened);if(opened)again(true)}));
 vv.addEventListener("scroll",()=>{if(isOpen)measure()}); // the phone moved the visible part: windows move along
 // once more when the phone has finished its own scrolling
 const again=first=>{clearTimeout(late);late=setTimeout(()=>{measure();reveal(first)},350)};
 document.addEventListener("focusin",()=>{if(!field())return;if(isOpen)soon(()=>reveal(true));again(true)});
 // not at once: a tap on a result must still land on it before anything moves
 document.addEventListener("focusout",()=>{clearTimeout(late);late=setTimeout(measure,400)});
 document.addEventListener("input",()=>{if(isOpen)soon(()=>reveal(false))}); // new results can push the field away
 measure();
})();
