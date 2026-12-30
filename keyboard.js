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
html.kbLow header{position:static!important}
html.kbTight .pkWrap .pkHead{display:none}html.kbTight .pkSearch{margin-top:8px}`;
 const st=document.createElement("style");st.id="kbCss";st.textContent=CSS;document.head.appendChild(st);
 const NOKEYS=/^(button|checkbox|radio|range|file|color|submit|reset|image|hidden|date|time|month|week|datetime-local)$/;
 const field=()=>{const e=document.activeElement;return e&&(e.isContentEditable||(e.tagName==="TEXTAREA"||e.tagName==="INPUT"&&!NOKEYS.test(e.type))&&!e.readOnly&&!e.disabled)?e:null};
 const touch=()=>navigator.maxTouchPoints>0||matchMedia("(any-pointer:coarse)").matches; // a mouse-only computer has no on-screen keyboard
 let full=0,width=0,turned=0,isOpen=false,raf=0;
 const px=n=>Math.round(n)+"px";
 function measure(){
  const now=vv.height*vv.scale,w=root.clientWidth,typing=field();
  if(w!==width&&width)turned=1;
  if(w!==width||!typing&&!isOpen){width=w;full=0} // turned, or no keyboard: this is the full height
  full=Math.max(full,now,root.clientHeight);
  const was=isOpen;isOpen=touch()&&full-now>120&&(was||!!typing); // 120: more than a browser's own bars
  root.classList.toggle("kbOpen",isOpen);root.classList.toggle("kbLow",isOpen&&vv.height<420);root.classList.toggle("kbTight",isOpen&&vv.height<260);
  if(isOpen){const s=root.style,H=root.clientHeight;s.setProperty("--kbT",px(vv.offsetTop));s.setProperty("--kbV",px(vv.height));s.setProperty("--kbH",px(Math.max(0,H-vv.height)));s.setProperty("--kbB",px(Math.max(0,H-vv.offsetTop-vv.height)))}
  return isOpen&&!was}
 // the part of the screen a field can be seen in: above the keyboard, and below a header that stays in place
 // Where that part starts, measured like getBoundingClientRect does. Usually that is offsetTop, but iPhones and iPads move the page and
 // those measurements along with the keyboard, and then it is 0. (Things with a fixed place still need offsetTop: see --kbT.)
 const eye=()=>typeof vv.pageTop==="number"?vv.pageTop+root.getBoundingClientRect().top:vv.offsetTop;
 function room(e){let top=eye();let bottom=top+vv.height;const h=document.querySelector("header"),nav=document.querySelector("body>nav");
  if(!isOpen&&nav&&!e.closest("dialog,#loginGate")&&getComputedStyle(nav).position==="fixed"){const t=nav.getBoundingClientRect().top;if(t>bottom/2)bottom=Math.min(bottom,t)} // keyboard closed: the bar at the bottom is back
  if(h&&!e.closest("dialog,#loginGate")&&/sticky|fixed/.test(getComputedStyle(h).position))top=Math.max(top,Math.min(h.getBoundingClientRect().bottom,bottom-60));return {top:top+8,bottom:bottom-12}}
 function reveal(first){const e=field();if(!e||!isOpen&&!(first&&touch()))return;
  const lab=e.closest("label"),search=e.type==="search",box=!search&&lab&&lab.offsetHeight<140?lab:e;
  const off=()=>{const r=box.getBoundingClientRect(),v=room(e);if(search&&first)return r.top-v.top;if(r.height>v.bottom-v.top)return first?r.top-v.top:0;return r.top<v.top?r.top-v.top:r.bottom>v.bottom?r.bottom-v.bottom:0};
  for(let n=box.parentElement;n&&n!==document.body&&n!==root;n=n.parentElement){const d=off();if(Math.abs(d)<1)return;
   if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))n.scrollTo({top:n.scrollTop+d,behavior:"instant"});
   if(n.tagName==="DIALOG")return}
  const d=off();if(Math.abs(d)>=1)window.scrollTo({top:window.scrollY+d,behavior:"instant"})}
 const soon=f=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(f)};
 // Phones don't always say when the keyboard has opened, and many scroll the page themselves a moment later. So while
 // someone types, look a few times a second; for the first moment put the field back in its place, unless a finger moved it.
 const LONG=4000; // a slow iPad was seen moving the page 2 seconds after the keyboard came up
 let timer=0,settle=0,spun=0,size=0; // spun: turning the device often closes the keyboard, but the field you were in stays in view
 function look(){const opened=measure(),h=Math.round(vv.height),grew=h!==size;size=h;
  if(opened||turned)settle=Date.now()+LONG;
  if(turned){turned=0;spun=settle}
  if(Date.now()<(isOpen?settle:Math.min(settle,spun)))reveal(true);else if(grew)reveal(false);
  if(!isOpen&&!field()){clearInterval(timer);timer=0}}
 vv.addEventListener("resize",()=>soon(look));
 vv.addEventListener("scroll",()=>{if(isOpen)measure()}); // the phone moved the visible part: windows move along
 document.addEventListener("focusin",()=>{if(!field())return;settle=Date.now()+LONG;if(!timer)timer=setInterval(look,200);if(isOpen)soon(look)});
 // a finger, or typing, is in charge from here: from now on only keep the field from hiding
 const hands=()=>{settle=0};for(const k of ["touchmove","wheel"])document.addEventListener(k,hands,{passive:true,capture:true});
 document.addEventListener("input",()=>{hands();if(isOpen)soon(()=>reveal(field()?.type==="search"))}); // new results can push the field away; a search box goes back above them
 measure();
})();
