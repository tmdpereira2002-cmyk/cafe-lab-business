// Café Lab: step-by-step milk steaming guide with animations. English and Dutch built in; Portuguese comes from the page's PT dictionary when there is one.
(function(){
const B=(en,nl)=>({en,nl});
const css=`
.mg{display:flex;flex-direction:column;gap:12px}
.mgArt{width:100%;aspect-ratio:5/3;max-height:240px}
.mgArt svg{width:100%;height:100%;overflow:visible}
.mgArt text{font:600 9px var(--body,system-ui);fill:var(--muted)}
.mgDots{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.mgDots button{width:30px;height:30px;border-radius:99px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:600 12px var(--body,system-ui);cursor:pointer;padding:0;min-height:0}
.mgDots button[aria-current="true"]{background:var(--crema);border-color:var(--crema);color:var(--on-crema)}
.mgNav{display:flex;gap:8px}.mgNav button{flex:1}
.mgStep h3{margin:0 0 4px}.mgStep ul{margin:6px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.mgTip{padding:10px 12px;border-radius:12px;background:var(--crema-soft);font-size:14px}
.mgTable{width:100%;border-collapse:collapse;font-size:14px}.mgTable td,.mgTable th{text-align:left;vertical-align:top;padding:8px 6px;border-bottom:1px solid var(--line)}.mgTable th{color:var(--muted);font-weight:600}
.mgSrc{font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}.mgSrc a{color:var(--crema)}
@media (prefers-reduced-motion:no-preference){
 .mgA .fillIn{transform-box:fill-box;transform-origin:50% 100%;animation:mgFill 3s ease-out infinite}
 .mgA .grow{transform-box:fill-box;transform-origin:50% 100%;animation:mgGrow 4s ease-in-out infinite}
 .mgA .puff{transform-box:fill-box;transform-origin:center;animation:mgPuff 1.6s ease-out infinite}.mgA .puff.p2{animation-delay:.5s}.mgA .puff.p3{animation-delay:1s}
 .mgA .dip{animation:mgDip 3s ease-in-out infinite}
 .mgA .bub{animation:mgBub 1.4s ease-in infinite}.mgA .bub.b2{animation-delay:.45s}.mgA .bub.b3{animation-delay:.9s}
 .mgA .wave{transform-box:fill-box;transform-origin:0 50%;animation:mgWave 1s ease-out infinite}.mgA .wave.w2{animation-delay:.33s}.mgA .wave.w3{animation-delay:.66s}
 .mgA .lower{animation:mgLower 4s ease-in-out infinite}
 .mgA .spin{transform-box:fill-box;transform-origin:center;animation:mgSpin 2.2s linear infinite}.mgA .spin.slow{animation-duration:4s}
 .mgA .therm{transform-box:fill-box;transform-origin:50% 100%;animation:mgTherm 5s ease-in-out infinite}
 .mgA .stop{animation:mgStop 5s step-end infinite}
 .mgA .wipe{animation:mgWipe 2.4s ease-in-out infinite}
 .mgA .tap{animation:mgTap 3s ease-in-out infinite}.mgA .swirl{transform-box:fill-box;transform-origin:50% 90%;animation:mgSwirl 3s ease-in-out infinite}
 .mgA .shine{animation:mgShine 3s ease-in-out infinite}
 .mgA .pourJug{transform-box:view-box;transform-origin:120px 40px;animation:mgPour 5s ease-in-out infinite}
 .mgA .stream{transform-box:fill-box;transform-origin:50% 0;animation:mgStream 5s ease-in-out infinite}
 .mgA .cupFill{transform-box:fill-box;transform-origin:50% 100%;animation:mgCup 5s ease-in-out infinite}
 .mgA .heart{transform-box:fill-box;transform-origin:center;animation:mgHeart 5s ease-in-out infinite}
 .mgA .bar{transform-box:fill-box;transform-origin:0 50%;animation:mgBar 2.5s cubic-bezier(.2,.8,.2,1) both}.mgA .bar.d2{animation-delay:.25s}.mgA .bar.d3{animation-delay:.5s}
}
@keyframes mgFill{0%{transform:scaleY(0)}60%,100%{transform:scaleY(1)}}
@keyframes mgGrow{0%,10%{transform:scaleY(1)}70%,100%{transform:scaleY(1.28)}}
@keyframes mgPuff{0%{opacity:.9;transform:scale(.3)}100%{opacity:0;transform:scale(1.6) translateY(6px)}}
@keyframes mgDip{0%,15%{transform:translateY(-14px)}45%,100%{transform:none}}
@keyframes mgBub{0%{opacity:0;transform:translateY(6px)}30%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
@keyframes mgWave{0%{opacity:.9;transform:scale(.6)}100%{opacity:0;transform:scale(1.4)}}
@keyframes mgLower{0%,10%{transform:none}70%,100%{transform:translateY(6px)}}
@keyframes mgSpin{to{transform:rotate(360deg)}}
@keyframes mgTherm{0%{transform:scaleY(.08)}75%,100%{transform:scaleY(1)}}
@keyframes mgStop{0%{opacity:0}75%{opacity:1}100%{opacity:1}}
@keyframes mgWipe{0%,100%{transform:translateY(0)}50%{transform:translateY(30px)}}
@keyframes mgTap{0%,8%,16%,100%{transform:none}4%,12%{transform:translateY(-6px)}40%{transform:none}}
@keyframes mgSwirl{0%,30%{transform:none}45%{transform:rotate(-6deg)}60%{transform:rotate(6deg)}75%{transform:rotate(-4deg)}90%,100%{transform:none}}
@keyframes mgShine{0%,40%{opacity:0}60%{opacity:.9}100%{opacity:0}}
@keyframes mgPour{0%,10%{transform:none}30%,80%{transform:rotate(-38deg)}95%,100%{transform:none}}
@keyframes mgStream{0%,25%{transform:scaleY(0)}32%,78%{transform:scaleY(1)}86%,100%{transform:scaleY(0)}}
@keyframes mgCup{0%,28%{transform:scaleY(.2)}80%,100%{transform:scaleY(1)}}
@keyframes mgHeart{0%,60%{opacity:0;transform:scale(.4)}78%,100%{opacity:1;transform:none}}
@keyframes mgBar{from{transform:scaleX(0)}to{transform:none}}

.mgArt{aspect-ratio:9/5;max-height:300px}
.mgArt text{font:600 10.5px var(--body,system-ui);fill:var(--ink)}
.mgArt text.cap{font:700 11px var(--body,system-ui);fill:var(--muted)}
.mgArt text.tick{font:600 9.5px var(--mono,ui-monospace,monospace);fill:var(--muted)}
.mgArt text.cname{font:700 11px var(--body,system-ui)}
.mgArt text.ph{font:700 8px var(--body,system-ui);fill:var(--ink)}.mgArt text.ph.on{fill:var(--on-crema,#fff)}
.mgArt text.stopT{font:800 11px var(--body,system-ui);fill:#fff;letter-spacing:.08em}
@media (prefers-reduced-motion:no-preference){
 .mgA .pourC{animation:mgCarton 3s ease-out infinite}.mgA .streamA{transform-box:fill-box;transform-origin:50% 0;animation:mgStreamA 3s ease-out infinite}
 .mgA .knobT{transform-box:fill-box;transform-origin:50% 100%;animation:mgKnob 2.4s ease-in-out infinite}
 .mgA .drip{animation:mgDrip 2.4s ease-in infinite}.mgA .drip.d2{animation-delay:.2s}
 .mgA .puff{animation-duration:2.4s}.mgA .puff.late{animation-delay:1.3s}
 .mgA .pulse{transform-box:fill-box;transform-origin:center;animation:mgPulse 1.6s ease-in-out infinite}
 .mgA .shrink{transform-box:fill-box;transform-origin:center;animation:mgShrink 3s ease-in infinite}
 .mgA .needle{animation:mgNeedle 6s cubic-bezier(.4,0,.2,1) infinite}.mgA .stopPill{animation:mgStopPill 6s step-end infinite}
 .mgA .impact{animation:mgImpact 4s ease-out infinite}.mgA .swirlArrow{animation:mgSwArrow 4s ease-in-out infinite}
 .mgA .tap{animation:mgTap2 4s ease-in-out infinite}.mgA .swirl{animation:mgSwirl2 4s ease-in-out infinite}.mgA .shine{animation:mgShine2 4s ease-in-out infinite}
 .mgA .jugMove{transform-box:view-box;transform-origin:150px 8px;animation:mgJug 8s ease-in-out infinite}
 .mgA .streamHi{animation:mgHi 8s step-end infinite}.mgA .streamLo{animation:mgLo 8s step-end infinite}
 .mgA .cupFill{animation:mgCup2 8s ease-in-out infinite}
 .mgA .whiteDot{transform-box:fill-box;transform-origin:center;animation:mgDot 8s ease-out infinite}.mgA .heart{animation:mgHeart2 8s ease-out infinite}
 .mgA .phaseA{animation:mgHi 8s step-end infinite}.mgA .phaseB{animation:mgLo 8s step-end infinite}
 .mgA .foamUp{transform-box:fill-box;transform-origin:50% 100%;animation:mgFoamUp 1.6s cubic-bezier(.2,.8,.2,1) both}
}
@media (prefers-reduced-motion:no-preference){
 .mgA .arrowDn{animation:mgArrowDn 1.8s ease-in-out infinite}
 .mgA .spinArrow{transform-box:view-box;transform-origin:124px 98px;animation:mgSpinArrow 2.2s ease-in-out infinite}
}
@media (prefers-reduced-motion:reduce){.mgA .streamLo,.mgA .whiteDot{display:none}}
@keyframes mgArrowDn{0%{opacity:0;transform:translateY(-6px)}30%,70%{opacity:1}100%{opacity:0;transform:translateY(8px)}}
@keyframes mgSpinArrow{0%{opacity:0;transform:rotate(-22deg)}25%,70%{opacity:1}100%{opacity:0;transform:rotate(26deg)}}
@keyframes mgCarton{0%{opacity:1}55%{opacity:1}75%,100%{opacity:0}}
@keyframes mgStreamA{0%,50%{transform:scaleY(1);opacity:1}62%,100%{transform:scaleY(0);opacity:0}}
@keyframes mgKnob{0%{transform:none}25%,70%{transform:rotate(90deg)}90%,100%{transform:none}}
@keyframes mgDrip{0%{opacity:0;transform:none}5%{opacity:1}30%{opacity:1;transform:translateY(40px)}31%,100%{opacity:0;transform:translateY(40px)}}
@keyframes mgPulse{0%,100%{transform:none}50%{transform:scale(1.35)}}
@keyframes mgShrink{0%{transform:none;opacity:1}100%{transform:scale(.35);opacity:.3}}
@keyframes mgNeedle{0%{transform:rotate(9deg)}70%,100%{transform:rotate(135deg)}}
@keyframes mgStopPill{0%{opacity:0}70%{opacity:1}}
@keyframes mgImpact{0%,2%{opacity:0}4%{opacity:1}12%{opacity:0}14%{opacity:1}22%,100%{opacity:0}}
@keyframes mgSwArrow{0%,30%{opacity:0}40%,85%{opacity:1}95%,100%{opacity:0}}
@keyframes mgTap2{0%,100%{transform:none}4%,14%{transform:translateY(-7px)}9%,19%{transform:none}}
@keyframes mgSwirl2{0%,30%{transform:none}42%{transform:translateX(-5px)}54%{transform:translateX(5px)}66%{transform:translateX(-4px)}78%{transform:translateX(3px)}90%,100%{transform:none}}
@keyframes mgShine2{0%,60%{opacity:0}80%{opacity:.95}100%{opacity:.4}}
@keyframes mgJug{0%{transform:none}10%,42%{transform:rotate(-16deg)}52%,86%{transform:translate(-10px,46px) rotate(-26deg)}96%,100%{transform:none}}
@keyframes mgHi{0%{opacity:0}10%{opacity:1}46%,100%{opacity:0}}
@keyframes mgLo{0%,50%{opacity:0}52%{opacity:1}88%,100%{opacity:0}}
@keyframes mgCup2{0%,8%{opacity:0}46%{opacity:.8}86%,100%{opacity:1}}
@keyframes mgDot{0%,52%{opacity:0;transform:scale(.2)}68%,100%{opacity:1;transform:none}}
@keyframes mgHeart2{0%,76%{opacity:0}86%,100%{opacity:1}}
@keyframes mgFoamUp{from{transform:scaleY(0)}to{transform:none}}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

// ---------- illustrations: one hand for every step (viewBox 360 × 200) ----------
// Labels sit in boxes ("lbl") with a pointer line; drawings that labels must not cover carry the class "ob".
const MILK="#FBF5EA",MILK2="#EADBC3",FOAM="#FFFDF8",ESP="#3A2216",CREMA="#C88B4E",CREMA2="#E5B57E",ST1="#59616C",ST2="#8A929E",ST3="#C6CCD4",ST4="#F4F6F8",COLD="#4F8FD6",HOT="#D9573A";
let uid=0;
const CW=6.0,LH=13; // estimated width of one character and line height of label text (10.5px, semibold)
function lbl(x,y,lines,to,o={}){lines=lines.flatMap(l=>String(l).split("|")); // box at x,y (o.right: x is the right edge); pointer to "to" [x,y]
 const w=Math.ceil(Math.max(...lines.map(l=>l.length))*CW)+16,h=lines.length*LH+9,X=o.right?x-w:x;
 const tone=o.tone||"",fill=tone==="good"?"#E2F2E6":tone==="bad"?"#FBE5DE":"var(--surface)",stroke=tone==="good"?"#2B7A4B":tone==="bad"?"#CF4327":"var(--line)";
 let lead="";if(to){const cx=Math.max(X,Math.min(X+w,to[0])),cy=Math.max(y,Math.min(y+h,to[1]));lead=`<path d="M${cx} ${cy}L${to[0]} ${to[1]}" stroke="var(--crema)" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="1 3.2" opacity=".9"/><circle cx="${to[0]}" cy="${to[1]}" r="3.4" fill="var(--crema)" stroke="var(--surface)" stroke-width="1.6"/>`}
 return `<g class="lblWrap${o.cls?" "+o.cls:""}" data-to="${to?to.join(","):""}">${lead}<g class="lbl" data-right="${o.right?x:""}"><rect x="${X}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}"${tone?"":' filter="url(#mgLift)"'}/>${lines.map((l,i)=>`<text x="${X+8}" y="${y+15+i*LH}"${i===0&&o.bold!==false?' font-weight="700"':""}${tone?` style="fill:${tone==="good"?"#1C5130":"#8A2410"}"`:""}>${l}</text>`).join("")}</g></g>`}
const DEFS=`<defs>
 <linearGradient id="mgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--surface)"/><stop offset="1" style="stop-color:var(--sunk)"/></linearGradient>
 <linearGradient id="mgSteel" x1="0" x2="1"><stop offset="0" stop-color="${ST2}"/><stop offset=".16" stop-color="${ST3}"/><stop offset=".4" stop-color="${ST4}"/><stop offset=".62" stop-color="${ST3}"/><stop offset=".86" stop-color="${ST2}"/><stop offset="1" stop-color="#737B87"/></linearGradient>
 <linearGradient id="mgSteelV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ST4}"/><stop offset=".5" stop-color="${ST3}"/><stop offset="1" stop-color="${ST2}"/></linearGradient>
 <linearGradient id="mgIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8D95A1"/><stop offset=".5" stop-color="#B4BBC5"/><stop offset="1" stop-color="#C9CFD7"/></linearGradient>
 <linearGradient id="mgMilk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${FOAM}"/><stop offset=".14" stop-color="${MILK}"/><stop offset="1" stop-color="${MILK2}"/></linearGradient>
 <radialGradient id="mgTopMilk" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="${FOAM}"/><stop offset=".7" stop-color="${MILK}"/><stop offset="1" stop-color="${MILK2}"/></radialGradient>
 <linearGradient id="mgDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A515B"/><stop offset="1" stop-color="#23272D"/></linearGradient>
 <linearGradient id="mgEsp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A4126"/><stop offset="1" stop-color="${ESP}"/></linearGradient>
 <linearGradient id="mgCup" x1="0" x2="1"><stop offset="0" stop-color="#E4E8ED"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".75" stop-color="#F3F5F7"/><stop offset="1" stop-color="#D5DAE1"/></linearGradient>
 <filter id="mgSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
 <filter id="mgLift" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#17120F" flood-opacity=".14"/></filter>
</defs>`;
const shadow=(cx,rx,y=180)=>`<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="5" fill="#17120F" opacity=".16" filter="url(#mgSoft)"/>`;
const panel=()=>`<rect x="0" y="0" width="360" height="200" fill="url(#mgBg)"/><path d="M0 180H360V200H0z" style="fill:var(--line)" opacity=".55"/><path d="M0 180H360" stroke="#17120F" stroke-opacity=".1"/>`;
// stainless jug in cross-section: rim from (x,y), width w, height h; milk level as y inside; extras are drawn inside the clip
function jug(x,y,w,h,level,inside="",o={}){if(o.flip){const cx=x+w/2;return `<g transform="translate(${2*cx} 0) scale(-1 1)">${jug(x,y,w,h,level,inside,{...o,flip:0})}</g>`}
 const id="j"+(++uid),b=y+h,f=w*0.035,r=Math.min(13,w*0.15),sw=Math.max(4.5,w*0.055);
 const wall=`M${x} ${y}L${x-f} ${b-r}Q${x-f} ${b} ${x-f+r} ${b}H${x+w+f-r}Q${x+w+f} ${b} ${x+w+f} ${b-r}L${x+w} ${y}`,body=wall+"Z";
 const hx=x+w,hd=`M${hx+1} ${y+h*0.15}C${hx+w*0.4} ${y+h*0.07} ${hx+w*0.4} ${y+h*0.68} ${hx+f*0.7} ${y+h*0.7}`;
 const spout=`M${x+w*0.06} ${y}L${x-w*0.17} ${y-w*0.055}Q${x-w*0.2} ${y-w*0.02} ${x-w*0.15} ${y+w*0.03}L${x-f*0.35} ${y+h*0.2}Z`;
 const ww=w+2*f+16,wx=x-f-8;
 return `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
 <g class="ob"><path d="${hd}" fill="none" stroke="${ST1}" stroke-width="${sw+3.2}" stroke-linecap="round"/><path d="${hd}" fill="none" stroke="url(#mgSteelV)" stroke-width="${sw+1.2}" stroke-linecap="round"/><path d="${hd}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".65" transform="translate(-1.2 -.6)"/>
 <path d="${spout}" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width="1.2" stroke-linejoin="round"/>
 <path d="${body}" fill="url(#mgIn)"/><g clip-path="url(#${id})"><rect x="${wx}" y="${y}" width="${ww}" height="9" fill="#17120F" opacity=".1"/>
 ${level!=null?`<g class="${o.milkCls||""}"><path d="M${wx} ${level}q${ww/4} -2.6 ${ww/2} 0t${ww/2} 0V${b+6}H${wx}Z" fill="url(#mgMilk)"/><path d="M${wx} ${level+1.2}q${ww/4} -2.6 ${ww/2} 0t${ww/2} 0" fill="none" stroke="${FOAM}" stroke-width="3.4"/></g>`:""}${inside}
 <rect x="${x+w*0.13}" y="${y+7}" width="${Math.max(3,w*0.045)}" height="${h-20}" rx="2" fill="#fff" opacity=".28"/></g>
 <path d="${wall}" fill="none" stroke="${ST1}" stroke-width="${sw+2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${wall}" fill="none" stroke="url(#mgSteel)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></g>`}
// espresso machine corner (top right) with its steam knob, and a steam wand that ends at the tip
function machine(knob=""){return `<g class="ob"><path d="M262 -4H364V40a6 6 0 0 1-6 6H268a6 6 0 0 1-6-6z" fill="url(#mgDark)"/><rect x="262" y="38" width="102" height="8" rx="3" fill="url(#mgSteelV)"/><rect x="272" y="8" width="34" height="5" rx="2.5" fill="#fff" opacity=".12"/>
 <circle cx="334" cy="18" r="12.5" fill="#1B1E22"/><circle cx="334" cy="18" r="10" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width="1"/><g class="${knob}" style="transform-origin:334px 18px"><rect x="332.4" y="9.5" width="3.2" height="9" rx="1.6" fill="${HOT}"/></g></g>`}
function wand(tx,ty,from=[302,42]){const dx=tx-from[0],dy=ty-from[1],n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n,nx=tx-ux*11,ny=ty-uy*11,px=-uy,py=ux;
 return `<g class="ob"><path d="M${from[0]} ${from[1]}L${tx} ${ty}" stroke="${ST1}" stroke-width="9" stroke-linecap="round"/><path d="M${from[0]} ${from[1]}L${tx} ${ty}" stroke="${ST3}" stroke-width="6.6" stroke-linecap="round"/><path d="M${from[0]+px*1.6} ${from[1]+py*1.6}L${nx+px*1.6} ${ny+py*1.6}" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
 <circle cx="${from[0]}" cy="${from[1]}" r="7" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width="1.2"/>
 <path d="M${nx} ${ny}L${tx} ${ty}" stroke="#2B3037" stroke-width="10.5" stroke-linecap="round"/><path d="M${nx+px*2} ${ny+py*2}L${tx+px*2-ux} ${ty+py*2-uy}" stroke="#6B7480" stroke-width="1.6" stroke-linecap="round"/></g>`}
const puff=(x,y,r,c="")=>`<circle class="puff ${c}" cx="${x}" cy="${y}" r="${r}" fill="#D5E0EC" stroke="#9FB0C4" stroke-width="1" opacity=".95" filter="url(#mgSoft)"/>`;
function phases(cur,L){const P=[L("stretch"),L("texture"),L("stop")];return `<g class="ob">${P.map((p,i)=>`<rect x="${14+i*112}" y="184" width="108" height="13" rx="6.5" ${i===cur?'fill="var(--crema)"':'style="fill:var(--surface)" stroke="var(--line)"'}/><text x="${68+i*112}" y="193.6" text-anchor="middle" class="ph${i===cur?" on":""}">${i+1}. ${p}</text>`).join("")}</g>`}
const svg=(inner,h=200)=>{const id="pc"+(++uid);return `<svg viewBox="0 0 360 ${h}" role="img">${DEFS}<defs><clipPath id="${id}"><rect x="0" y="0" width="360" height="${h}" rx="18"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g></svg>`};
// a jug seen from above: steel rim, spout to the right, handle to the left
const topJug=(cx,cy,r,inner="")=>`<g class="ob"><rect x="${cx-r-17}" y="${cy-5.5}" width="20" height="11" rx="5.5" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width="1.2"/><path d="M${cx+r-5} ${cy-12}L${cx+r+13} ${cy}L${cx+r-5} ${cy+12}Z" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width="1.2" stroke-linejoin="round"/>
 <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#mgTopMilk)"/>${inner}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ST1}" stroke-width="6.5"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#mgSteel)" stroke-width="4.5"/></g>`;
const DRAW=[
 // 1. cold milk to the bottom of the spout
 L=>svg(`${panel()}${shadow(180,62)}${jug(132,74,96,104,98,"",{milkCls:"fillIn"})}
  <g class="pourC ob"><g transform="translate(187 44) rotate(-112)"><path d="M-4 0V-6h8V0z" fill="#fff" stroke="${ST2}" stroke-width="1.1" stroke-linejoin="round"/><path d="M-17 17L-5 0H5L17 17V60a3 3 0 0 1-3 3H-14a3 3 0 0 1-3-3z" fill="#FDFDFB" stroke="${ST2}" stroke-width="1.2" stroke-linejoin="round"/><path d="M-17 17L-5 0H5L17 17z" fill="#EEF2F6" stroke="${ST2}" stroke-width="1.2" stroke-linejoin="round"/><rect x="-17" y="28" width="34" height="19" fill="${COLD}"/><path d="M0 31.5c3 3.6 4.6 5.7 4.600 7.600a4.6 4.6 0 0 1-9.2 0c0-1.9 1.6-4 4.6-7.600z" fill="#fff"/></g></g>
  <path class="streamA" d="M182 45.500C178.500 46 177 50 177 56V100h5V57c0-3 .6-5 1.800-7z" fill="${MILK}" stroke="${MILK2}" stroke-width=".6" stroke-linejoin="round"/>
  <path d="M112 98H250" stroke="var(--crema)" stroke-width="1.6" stroke-dasharray="5 4" stroke-linecap="round"/>
  ${lbl(10,80,[L("fillA"),L("fillB")],[114,98])}
  <g class="ob"><rect x="299" y="56" width="14" height="60" rx="7" fill="#fff" stroke="${ST2}" stroke-width="1.4"/><rect x="303.5" y="88" width="5" height="26" rx="2.5" fill="${COLD}"/><circle cx="306" cy="120" r="10.5" fill="#fff" stroke="${ST2}" stroke-width="1.4"/><circle cx="306" cy="120" r="7" fill="${COLD}"/><path d="M316 66h5M316 76h3.500M316 86h5M316 96h3.5" stroke="${ST2}" stroke-width="1.2" stroke-linecap="round"/><circle cx="303.5" cy="117.5" r="1.8" fill="#fff" opacity=".7"/></g>
  ${lbl(346,140,[L("coldA"),L("coldB")],[306,131],{right:true})}`),
 // 2. purge the wand into the drip tray
 L=>svg(`${panel()}${machine("knobT")}${wand(196,112)}
  <g class="ob"><rect x="118" y="164" width="162" height="16" rx="5" fill="url(#mgDark)"/><rect x="122" y="162" width="154" height="6" rx="3" fill="url(#mgSteelV)" stroke="${ST1}" stroke-width=".8"/>${Array.from({length:12},(_,i)=>`<rect x="${128+i*12.2}" y="163.4" width="7" height="3.2" rx="1.6" fill="#2B3037"/>`).join("")}</g>
  <g><path class="drip" d="M196 118c2.2 2.8 3.4 4.4 3.4 5.900a3.4 3.4 0 0 1-6.8 0c0-1.5 1.2-3.1 3.4-5.900z" fill="#6FB1EE"/><path class="drip d2" d="M191 121c1.7 2.2 2.6 3.4 2.6 4.600a2.6 2.6 0 0 1-5.2 0c0-1.2.9-2.4 2.6-4.600z" fill="#8CC2F3"/>
  ${puff(196,138,13)}${puff(184,148,11,"p2")}${puff(208,150,10,"p3")}</g>
  ${lbl(10,58,[L("purgeA"),L("purgeB")],[190,124])}
  ${lbl(10,130,[L("trayA")],[128,166])}
  ${lbl(256,54,[L("knobA")],[334,30],{right:true})}`),
 // 3. tip position: side view with a depth gauge, and the jug seen from above
 L=>svg(`${panel()}${shadow(90,56)}
  <g transform="rotate(-5 90 178)">${jug(42,86,92,90,108,"",{flip:1})}</g>
  <g class="dip">${wand(115,116,[182,4])}</g>
  <g class="ob"><path d="M70 108.500H84M70 117.500H84" stroke="var(--ink)" stroke-width="1.3" stroke-linecap="round"/><path d="M77 109.500V116.5" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round"/></g>
  ${lbl(10,12,[L("depthA"),L("depthB")],[77,108])}
  ${topJug(280,110,42,`<path d="M280 74V146M244 110H316" stroke="${ST2}" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/><path d="M324 98L300 104" stroke="${ST1}" stroke-width="7" stroke-linecap="round"/><path d="M324 98L300 104" stroke="${ST3}" stroke-width="4.6" stroke-linecap="round"/><circle class="pulse" cx="298" cy="104.5" r="6.5" fill="var(--crema)" stroke="#fff" stroke-width="2"/>`)}
  ${lbl(346,10,[L("threeA"),L("threeB")],[322,98],{right:true})}`),
 // 4. stretch: tip at the surface, milk grows, lower the jug, the "tss" sound
 L=>svg(`${panel()}${shadow(142,56)}
  <g class="lower">${jug(100,70,84,108,104,`<g class="foamIn"><circle class="bub" cx="124" cy="110" r="3" fill="#fff" stroke="${MILK2}"/><circle class="bub b2" cx="117" cy="113" r="2.3" fill="#fff" stroke="${MILK2}"/><circle class="bub b3" cx="131" cy="114" r="2" fill="#fff" stroke="${MILK2}"/><circle class="bub b2" cx="137" cy="110" r="1.6" fill="#fff" stroke="${MILK2}"/></g>`,{milkCls:"grow",flip:1})}</g>
  ${wand(160,105,[252,4])}
  <g fill="none" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round"><path class="wave" d="M146 98q-6 -7 0 -14"/><path class="wave w2" d="M139 100q-10 -11 0 -22"/><path class="wave w3" d="M132 102q-14 -15 0 -30"/></g>
  <g class="ob arrowDn" fill="none" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M210 112v22M203 127l7 8 7-8"/></g>
  ${lbl(10,18,[L("tssA"),L("tssB")],[130,86])}
  ${lbl(346,72,[L("lowerA"),L("lowerB")],[218,124],{right:true})}
  ${lbl(346,128,[L("airA"),L("airB")],null,{right:true,tone:"good"})}
  ${lbl(10,146,[L("growA"),L("growB")],[108,136])}
  ${phases(0,L)}`),
 // 5. the whirlpool seen from above, tip a little deeper
 L=>svg(`${panel()}
  ${topJug(124,98,62,`${(()=>{const arm=a0=>{let d="";for(let i=0;i<=26;i++){const t=i/26,r=7+t*45,a=a0+t*4.6;d+=(i?"L":"M")+(124+Math.cos(a)*r).toFixed(1)+" "+(98+Math.sin(a)*r).toFixed(1)}return d},A=[0,2.09,4.19].map(arm).join("");return `<g class="spin"><path d="${A}" fill="none" stroke="${MILK2}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path d="${A}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`})()}
   <g class="spin slow">${[0,1,2,3,4,5,6,7,8].map(i=>{const a=i*0.95,r=50-i*4;return `<circle class="shrink" style="animation-delay:${-i*0.33}s" cx="${124+Math.cos(a)*r}" cy="${98+Math.sin(a)*r}" r="${4.4-i*0.32}" fill="#fff" stroke="${MILK2}" stroke-width=".9"/>`}).join("")}</g>
   <circle cx="124" cy="98" r="9" fill="${MILK2}"/><circle cx="124" cy="98" r="4.5" fill="#D4C0A0"/>
   <path d="M196 84L156 92" stroke="${ST1}" stroke-width="8" stroke-linecap="round"/><path d="M196 84L156 92" stroke="${ST3}" stroke-width="5.6" stroke-linecap="round"/><circle cx="154" cy="92.5" r="5.5" fill="#2B3037"/>`)}
  <g class="spinArrow ob" fill="none" stroke="var(--crema)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M156 166a76 76 0 0 1-82-10"/><path d="M82 149l-10 6 5 10"/></g>
  ${shadow(286,34)}${jug(256,100,60,78,116,"",{flip:1})}${wand(300,136,[344,62])}
  <g class="ob"><path d="M330 116H344M330 136H344" stroke="var(--ink)" stroke-width="1.3" stroke-linecap="round"/><path d="M337 117.500V134.5" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round"/></g>
  ${lbl(346,6,[L("deepA"),L("deepB")],[337,126],{right:true})}
  ${lbl(10,6,[L("vortA"),L("vortB")],[104,62])}
  ${phases(1,L)}`),
 // 6. temperature dial: air until about 37 °C, stop at 55–65 °C, damage above 70 °C
 L=>{const cx=100,cy=156,r=84,ang=t=>Math.PI*(1-t/80),pt=(t,R)=>[cx+Math.cos(ang(t))*R,cy-Math.sin(ang(t))*R];
  const arc=(a,b,col,w=14)=>{const[p,q]=[pt(a,r-13),pt(b,r-13)];return `<path d="M${p[0]} ${p[1]}A${r-13} ${r-13} 0 0 1 ${q[0]} ${q[1]}" stroke="${col}" stroke-width="${w}" fill="none"/>`};
  return svg(`${panel()}<g class="ob"><path d="M${cx-r-4} ${cy+4}A${r+4} ${r+4} 0 0 1 ${cx+r+4} ${cy+4}Z" fill="#17120F" opacity=".14" filter="url(#mgSoft)"/><path d="M${cx-r} ${cy}A${r} ${r} 0 0 1 ${cx+r} ${cy}Z" style="fill:var(--surface)" stroke="${ST2}" stroke-width="1.4"/>
  ${arc(0,37,"#8FC0EE")}${arc(37,55,"#E9DDC9")}${arc(55,65,"#4FA868")}${arc(65,70,"#E9A452")}${arc(70,80,HOT)}
  ${[0,10,20,30,40,50,60,70,80].map(t=>{const big=t%20===0,[a,b]=[pt(t,r-23),pt(t,r-(big?30:27))];return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="var(--ink)" stroke-width="${big?1.5:1}" stroke-linecap="round" opacity="${big?1:.5}"/>`+(big&&t>0&&t<80?`<text x="${pt(t,r+10)[0]}" y="${pt(t,r+10)[1]+(t===0||t===80?-3:3.5)}" text-anchor="middle" class="tick">${t}</text>`:"")}).join("")}
  <text x="${cx}" y="${cy+22}" text-anchor="middle" class="tick">°C</text></g>
  <g class="needle" style="transform-origin:${cx}px ${cy}px"><path d="M${cx+8} ${cy}L${cx-r+26} ${cy}" stroke="var(--ink)" stroke-width="3.2" stroke-linecap="round"/><path d="M${cx-r+34} ${cy}L${cx-r+26} ${cy}" stroke="${HOT}" stroke-width="3.2" stroke-linecap="round"/></g><circle cx="${cx}" cy="${cy}" r="8" fill="var(--ink)"/><circle cx="${cx}" cy="${cy}" r="3" style="fill:var(--surface)"/>
  <g class="stopPill"><rect x="${cx-31}" y="${cy-52}" width="62" height="22" rx="11" fill="#2B7A4B"/><text x="${cx}" y="${cy-37}" text-anchor="middle" class="stopT">STOP</text></g>
  ${lbl(346,8,[L("airZoneA"),L("airZoneB")],null,{right:true})}
  ${lbl(346,50,[L("sweetA"),L("sweetB")],null,{right:true,tone:"good"})}
  ${lbl(346,92,[L("hotA"),L("hotB")],null,{right:true,tone:"bad"})}
  ${lbl(346,134,[L("handA"),L("handB")],null,{right:true})}
  ${phases(2,L)}`)},
 // 7. wipe with a damp cloth, then purge
 L=>svg(`${panel()}${machine()}${wand(206,126)}
  <g class="wipe"><g transform="translate(258 62) rotate(38)"><rect x="-21" y="-14" width="42" height="28" rx="8" fill="#7FB2E0" stroke="#3F74A8" stroke-width="1.3"/><path d="M-14 -6h28M-14 0h28M-14 6h28" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><path d="M-21 -4c-3 2 -3 6 0 8" fill="none" stroke="#3F74A8" stroke-width="1.3"/></g></g>
  ${puff(206,146,12,"late")}${puff(195,154,10,"p2 late")}
  ${lbl(10,40,[L("clothA"),L("clothB")],[246,72])}
  ${lbl(10,104,[L("thenA"),L("thenB")],[198,142])}
  ${lbl(10,158,[L("whyA")],null,{tone:"bad",bold:false})}`),
 // 8. tap, swirl, glossy
 L=>svg(`${panel()}${shadow(146,64)}
  <g class="tap"><g class="swirl">${jug(96,60,98,118,84,`<path class="shine" d="M112 92q34 -8 68 0" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round"/><path class="shine" d="M124 100q22 -5 44 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)}</g></g>
  <g class="impact" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"><path d="M84 182l-9 -4M210 182l9 -4M80 175l-10 -1M214 175l10 -1"/></g>
  <g class="swirlArrow" fill="none" stroke="var(--crema)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M84 146a62 18 0 0 0 124 0"/><path d="M200 150l9-5 1 10"/></g>
  ${lbl(10,10,[L("tapA"),L("tapB")],[98,66])}
  ${lbl(346,40,[L("goodA"),L("goodB")],null,{right:true,tone:"good"})}
  ${lbl(346,96,[L("badA"),L("badB")],null,{right:true,tone:"bad"})}
  ${lbl(346,148,[L("soonA"),L("soonB")],null,{right:true})}`),
 // 9. pour: high and thin, then low and faster, finish with a heart
 L=>svg(`${panel()}${shadow(132,70)}<defs><clipPath id="cupC"><path d="M72 114h120l-7 48a18 18 0 0 1-18 16H97a18 18 0 0 1-18-16z"/></clipPath></defs>
  <g class="ob"><path d="M190 126c24 -2 24 30 -4 30" fill="none" stroke="#C9CED6" stroke-width="9" stroke-linecap="round"/><path d="M190 126c24 -2 24 30 -4 30" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="132" cy="179" rx="84" ry="6.5" fill="url(#mgCup)" stroke="#C9CED6" stroke-width="1.2"/><path d="M72 114h120l-7 48a18 18 0 0 1-18 16H97a18 18 0 0 1-18-16z" fill="url(#mgCup)" stroke="#C3C9D1" stroke-width="1.4"/>
  <ellipse cx="132" cy="114" rx="60" ry="10.5" fill="#fff" stroke="#C3C9D1" stroke-width="1.4"/><ellipse cx="132" cy="114.6" rx="54" ry="8.2" fill="${CREMA}"/><ellipse cx="132" cy="114.6" rx="54" ry="8.2" fill="none" stroke="#9C6634" stroke-width="1" opacity=".6"/><ellipse class="whiteDot" cx="132" cy="114.6" rx="25" ry="4.8" fill="${FOAM}"/>
  <path class="heart" d="M132 121.500C122 116.5 108 113.5 112.5 108.200C116 105 125 106.2 132 111.400C139 106.2 148 105 151.5 108.200C156 113.5 142 116.5 132 121.500Z" fill="${FOAM}"/><path class="heart" d="M132 111.400L132 121" stroke="${CREMA}" stroke-width="1.2"/></g>
  <g class="jugMove">${jug(152,8,68,62,26,"",{})}</g>
  <rect class="streamHi" x="138.5" y="6" width="3" height="106" rx="1.5" fill="${MILK}" stroke="${MILK2}" stroke-width=".5"/><rect class="streamLo" x="137" y="78" width="6.5" height="34" rx="3.2" fill="${MILK}" stroke="${MILK2}" stroke-width=".5"/>
  ${lbl(10,12,[L("hiA"),L("hiB")],[140,92],{cls:"phaseA"})}
  ${lbl(10,58,[L("loA"),L("loB")],[136,106],{cls:"phaseB"})}
  ${lbl(346,140,[L("heartA"),L("heartB")],[150,115],{right:true})}`)
];
DRAW.foam=(L,rows,Lo)=>svg(`${panel()}${rows.map((f,i)=>{const x=34+i*104,fh=[8,17,31][i],g=`M${x} 48h76l-7 94a12 12 0 0 1-12 11H${x+19}a12 12 0 0 1-12-11z`;return `${shadow(x+38,34,156)}
 <defs><clipPath id="fc${i}"><path d="${g}"/></clipPath></defs>
 <g class="ob"><path d="${g}" fill="#fff" opacity=".55"/><g clip-path="url(#fc${i})"><rect x="${x-2}" y="118" width="80" height="38" fill="url(#mgEsp)"/><rect x="${x-2}" y="${50+fh}" width="80" height="${70-fh}" fill="#C99A6B"/><rect x="${x-2}" y="${112}" width="80" height="10" fill="#A8743F" opacity=".5"/><rect class="foamUp" style="animation-delay:${i*0.25}s" x="${x-2}" y="50" width="80" height="${fh}" fill="${FOAM}"/><rect x="${x+9}" y="54" width="5" height="84" rx="2.5" fill="#fff" opacity=".35"/></g>
 <path d="${g}" fill="none" stroke="${ST2}" stroke-width="1.8" stroke-linejoin="round"/></g>
 <path d="M${x+84} 50v${fh}M${x+80} 50h8M${x+80} ${50+fh}h8" stroke="var(--crema)" stroke-width="2" stroke-linecap="round"/><text x="${x+38}" y="172" text-anchor="middle" class="cname">${Lo(f[0])}</text><text x="${x+38}" y="186" text-anchor="middle" class="tick">+${f[1]}</text>`}).join("")}
 <text x="180" y="30" text-anchor="middle" class="cap">${L("foamCap")}</text>`);
const LBL={stretch:B("Stretch","Rekken"),texture:B("Texture","Textuur"),stop:B("Stop","Stop"),
 fillA:B("Fill line","Vullijn"),fillB:B("bottom of|the spout","onderkant|van de tuit"),coldA:B("3–5 °C","3–5 °C"),coldB:B("fridge-cold","koelkastkoud"),
 purgeA:B("Water out first","Eerst water eruit"),purgeB:B("open fully, 1–2 s","helemaal open, 1–2 s"),trayA:B("Aim into the drip tray","Richt in de lekbak"),knobA:B("Full open","Helemaal open"),
 depthA:B("Tip 0.5–1 cm","Tip 0,5–1 cm"),depthB:B("under the surface","onder het oppervlak"),above:B("Seen from above","Van boven gezien"),threeA:B("Seen from above","Van boven gezien"),threeB:B("wand in the spout","pijp in de tuit"),
 tssA:B("“tss-tss”","“tss-tss”"),tssB:B("like tearing paper","als scheurend papier"),lowerA:B("Lower the jug","Laat de kan zakken"),lowerB:B("as the milk grows","als de melk groeit"),growA:B("Milk grows","Melk groeit"),growB:B("+10–60 %","+10–60 %"),airA:B("Air only until","Alleen lucht tot"),airB:B("about 37 °C","ongeveer 37 °C"),
 deepA:B("Tip 1–2 cm deeper","Tip 1–2 cm dieper"),deepB:B("air sound stops","luchtgeluid stopt"),vortA:B("Whirlpool","Draaikolk"),vortB:B("big bubbles shrink","grote bellen krimpen"),
 airZoneA:B("0–37 °C","0–37 °C"),airZoneB:B("add air only here","alleen hier lucht"),sweetA:B("55–65 °C: stop","55–65 °C: stop"),sweetB:B("sweetest ~60 °C","zoetst ~60 °C"),hotA:B("70 °C and up","70 °C en hoger"),hotB:B("foam collapses","schuim zakt in"),handA:B("Hand test","Handtest"),handB:B("too hot after 2–3 s","te heet na 2–3 s"),
 clothA:B("Damp cloth","Vochtige doek"),clothB:B("only for the wand","alleen voor de pijp"),thenA:B("Then purge","Dan doorblazen"),thenB:B("1–2 seconds","1–2 seconden"),whyA:B("Dried milk blocks the holes","Opgedroogde melk verstopt gaatjes"),
 tapA:B("Tap 1–2 times","Tik 1–2 keer"),tapB:B("then swirl","dan walsen"),goodA:B("✓ Glossy","✓ Glanzend"),goodB:B("like wet paint","als natte verf"),badA:B("✕ Dull, stiff","✕ Dof, stijf"),badB:B("big bubbles","grote bellen"),soonA:B("Pour within","Schenk binnen"),soonB:B("30 seconds","30 seconden"),
 hiA:B("1. High and thin","1. Hoog en dun"),hiB:B("mix under the crema","meng onder de crema"),loA:B("2. Low and faster","2. Laag en sneller"),loB:B("foam stays on top","schuim blijft boven"),heartA:B("Heart","Hartje"),heartB:B("pull through","doortrekken"),
 foamCap:B("How much foam each drink gets","Hoeveel schuim elk drankje krijgt")};

const STEPS=[
 [B("Start with cold milk","Begin met koude melk"),[B("Use milk straight from the fridge (3–5 °C) and a cold, clean jug. Cold milk gives you more time to add air and spin it before it gets too hot.","Gebruik melk direct uit de koelkast (3–5 °C) en een koude, schone kan. Koude melk geeft je meer tijd om lucht toe te voegen en te laten draaien voordat hij te heet wordt."),B("Fill to just below the bottom of the spout, about a third of the jug. The milk grows while steaming, so it needs room.","Vul tot net onder de onderkant van de tuit, ongeveer een derde van de kan. De melk groeit tijdens het opschuimen, dus hij heeft ruimte nodig."),B("Pour only what the drink needs. Milk that is steamed twice never foams well again.","Schenk alleen wat het drankje nodig heeft. Melk die twee keer is opgeschuimd, schuimt nooit meer goed.")],B("Use a 350 ml jug for one drink and a 600 ml jug for two.","Gebruik een kan van 350 ml voor één drankje en 600 ml voor twee.")],
 [B("Purge the wand","Blaas de stoompijp door"),[B("Point the wand into the drip tray or a cloth and open it fully for 1–2 seconds. This blows out water that has condensed in the wand.","Richt de stoompijp naar de lekbak of een doek en draai hem 1–2 seconden helemaal open. Zo blaas je het condenswater uit de pijp."),B("Water left in the wand makes the milk thinner and cooler.","Water dat in de pijp achterblijft, maakt de melk dunner en kouder.")],B("Hold the cloth over the tip: the steam is hot.","Houd de doek over de tip: de stoom is heet.")],
 [B("Put the tip in the right place","Zet de tip op de goede plek"),[B("Rest the steam wand in the spout of the jug. The spout is your guide: it holds the wand at the same angle every time and keeps the tip a little off-centre.","Leg de stoompijp in de tuit van de kan. De tuit is je gids: hij houdt de stoompijp elke keer in dezelfde hoek en de tip iets uit het midden."),B("Lower the jug until the tip is just under the surface, about 0.5–1 cm deep, with the wand still touching the spout. Off-centre is what makes the milk spin later.","Laat de kan zakken tot de tip net onder het oppervlak zit, ongeveer 0,5–1 cm diep, terwijl de stoompijp de tuit blijft raken. Uit het midden zorgt ervoor dat de melk straks gaat draaien."),B("Only open the steam once the tip is in the milk, or it sprays.","Draai de stoom pas open als de tip in de melk zit, anders spat het.")],B("Open the steam fully: half power gives big, loose bubbles.","Draai de stoom helemaal open: half vermogen geeft grote, losse bellen.")],
 [B("Stretch: add the air","Rekken: lucht toevoegen"),[B("Keep the tip at the surface so it draws in air. You should hear a soft, steady \"tss-tss\", like tearing paper.","Houd de tip aan het oppervlak zodat hij lucht aanzuigt. Je hoort een zacht, regelmatig \"tss-tss\", als scheurend papier."),B("As the milk grows, lower the jug slowly, with the wand still resting in the spout, so the tip stays just at the surface.","Als de melk groeit, laat je de kan langzaam zakken, met de stoompijp nog in de tuit, zodat de tip net aan het oppervlak blijft."),B("Add air only while the milk is still cool, up to about body temperature (around 37 °C, when the jug just feels warm). After that, bubbles stay big.","Voeg alleen lucht toe zolang de melk nog koel is, tot ongeveer lichaamstemperatuur (rond 37 °C, als de kan net warm aanvoelt). Daarna blijven de bellen groot."),B("How long: about 2–3 seconds for a flat white, 3–5 for a latte, 5–8 for a cappuccino.","Hoe lang: ongeveer 2–3 seconden voor een flat white, 3–5 voor een latte, 5–8 voor een cappuccino.")],B("Loud screeching: tip too deep. Big spitting bubbles: tip too high.","Hard gepiep: tip te diep. Grote spattende bellen: tip te hoog.")],
 [B("Texture: make the whirlpool","Textureren: maak de draaikolk"),[B("Raise the jug a little so the tip sinks about 1–2 cm, keeping the wand in the spout. The air sound stops and the milk starts to spin.","Til de kan iets op zodat de tip ongeveer 1–2 cm zakt, met de stoompijp in de tuit. Het luchtgeluid stopt en de melk gaat draaien."),B("The whirlpool pulls big bubbles under and breaks them into tiny ones: that is microfoam.","De draaikolk trekt grote bellen naar beneden en breekt ze in kleine: dat is microschuim."),B("Keep the spin going until the milk is hot. If it stops spinning, tilt the jug a little more while the wand stays in the spout.","Houd het draaien vol tot de melk heet is. Stopt het draaien, kantel de kan dan iets meer terwijl de stoompijp in de tuit blijft.")],B("No sound and no spin? The tip is too deep, or the wand has slipped out of the spout to the middle.","Geen geluid en geen draaiing? De tip zit te diep, of de stoompijp is uit de tuit naar het midden geschoven.")],
 [B("Stop at the right temperature","Stop op de goede temperatuur"),[B("Stop at 55–65 °C. Milk tastes sweetest around 60 °C.","Stop bij 55–65 °C. Melk smaakt het zoetst rond 60 °C."),B("No thermometer? Keep a hand flat on the jug: when it is too hot to hold for more than 2–3 seconds, stop.","Geen thermometer? Leg een hand plat tegen de kan: als hij te heet is om langer dan 2–3 seconden vast te houden, stop dan."),B("Above about 70 °C the milk proteins break down: the foam collapses and the milk tastes cooked.","Boven ongeveer 70 °C gaan de melkeiwitten kapot: het schuim zakt in en de melk smaakt gekookt."),B("Close the steam before you take the tip out, or the milk sprays.","Draai de stoom dicht voordat je de tip eruit haalt, anders spat de melk.")],B("Plant milks: stop a bit cooler, around 55–60 °C.","Plantaardige melk: stop iets koeler, rond 55–60 °C.")],
 [B("Wipe and purge straight away","Meteen afvegen en doorblazen"),[B("Wipe the wand with a damp cloth kept only for the wand, then purge 1–2 seconds.","Veeg de stoompijp af met een vochtige doek die alleen voor de pijp is, en blaas hem dan 1–2 seconden door."),B("Milk dries in seconds and blocks the holes; it also spoils and taints the next jug.","Melk droogt binnen seconden op en verstopt de gaatjes; hij bederft ook en geeft een bijsmaak aan de volgende kan.")],B("Do it every time, even in a rush.","Doe het elke keer, ook als het druk is.")],
 [B("Tap and swirl","Tikken en walsen"),[B("Tap the jug firmly on the counter once or twice to pop any big bubbles left on top.","Tik de kan één of twee keer stevig op het aanrecht om grote bellen bovenop te laten knappen."),B("Swirl the milk in the jug until it looks glossy, like wet paint. Swirling keeps foam and milk mixed.","Wals de melk rond in de kan tot hij glanst als natte verf. Walsen houdt schuim en melk gemengd."),B("Pour within about 30 seconds; foam that waits separates from the milk.","Schenk binnen ongeveer 30 seconden; schuim dat wacht, scheidt van de melk.")],B("Dull and stiff on top? Too much air. Thin and watery? Not enough.","Dof en stijf bovenop? Te veel lucht. Dun en waterig? Te weinig.")],
 [B("Pour","Schenken"),[B("Start a little higher with a thin stream so the milk goes under the crema and mixes.","Begin iets hoger met een dunne straal zodat de melk onder de crema gaat en mengt."),B("When the cup is about half full, bring the jug close to the surface and pour a bit faster: the white foam now stays on top.","Als het kopje ongeveer half vol is, breng je de kan dicht bij het oppervlak en schenk je iets sneller: het witte schuim blijft nu bovenop."),B("For a heart: let a white circle form, then lift slightly and pull through the middle.","Voor een hartje: laat een witte cirkel ontstaan, til dan iets op en trek door het midden.")],B("Practise pouring with water and a drop of dish soap to save milk.","Oefen schenken met water en een druppel afwasmiddel om melk te besparen.")]
];
const CHECK=[B("Fills cold milk to the bottom of the spout, right amount for the drink","Vult koude melk tot onderkant tuit, juiste hoeveelheid voor het drankje"),
 B("Purges the wand before and after, every time","Blaast de stoompijp voor en na door, elke keer"),
 B("Rests the wand in the spout; tip just under the surface","Legt de stoompijp in de tuit; tip net onder het oppervlak"),
 B("Steady soft “tss” only at the start, no screeching","Rustig zacht “tss” alleen aan het begin, geen gepiep"),
 B("Milk spins in a whirlpool; no big bubbles","Melk draait in een draaikolk; geen grote bellen"),
 B("Stops at 55–65 °C (check with a thermometer)","Stopt bij 55–65 °C (controleer met een thermometer)"),
 B("Right foam for the drink: flat white, latte, cappuccino","Juist schuim voor het drankje: flat white, latte, cappuccino"),
 B("Tap and swirl: glossy like wet paint","Tikken en walsen: glanzend als natte verf"),
 B("Pours within 30 seconds, foam on top, clean cup","Schenkt binnen 30 seconden, schuim bovenop, schone kop"),
 B("Plant milk: less air, stops cooler, no splitting","Plantaardige melk: minder lucht, koeler stoppen, geen schifting")];
const FOAMTAB=[[B("Flat white","Flat white"),"10–15 %",B("thin, silky layer; 2–3 s of air","dun, zijdezacht laagje; 2–3 s lucht"),15],[B("Latte","Latte"),"20–30 %",B("about 1 cm of foam; 3–5 s of air","ongeveer 1 cm schuim; 3–5 s lucht"),30],[B("Cappuccino","Cappuccino"),"40–60 %",B("1.5–2 cm of thick foam; 5–8 s of air","1,5–2 cm dik schuim; 5–8 s lucht"),55]];
const WHY=[B("Proteins trap the air. They wrap around each bubble and link up, which is what makes foam last. More protein means firmer foam.","Eiwitten vangen de lucht. Ze leggen zich rond elke bel en haken aan elkaar, en daardoor blijft schuim staan. Meer eiwit betekent steviger schuim."),
 B("Fat gives the creamy taste but weakens foam: it competes with the proteins at the bubble. Whole milk makes the silkiest, sweetest drinks; skimmed milk makes stiffer, drier foam.","Vet geeft de romige smaak maar verzwakt schuim: het concurreert met de eiwitten bij de bel. Volle melk geeft de zachtste, zoetste drankjes; magere melk geeft stijver, droger schuim."),
 B("Heat helps up to a point: warm milk feels sweeter. Too hot (above about 70 °C) damages the proteins and the foam collapses.","Warmte helpt tot op zekere hoogte: warme melk voelt zoeter. Te heet (boven ongeveer 70 °C) beschadigt de eiwitten en het schuim zakt in."),
 B("Air goes in early, spin comes later. Bubbles made while the milk is cold become small and stable; air added late stays as big bubbles.","Lucht gaat er vroeg in, draaien komt later. Bellen die ontstaan terwijl de melk koud is, worden klein en stabiel; lucht die laat wordt toegevoegd, blijft als grote bellen.")];
const PLANT=[B("Use \"barista\" versions: they have extra fat, protein and stabilisers so they foam well and don't split in coffee.","Gebruik \"barista\"-versies: die hebben extra vet, eiwit en stabilisatoren, zodat ze goed schuimen en niet schiften in koffie."),
 B("Shake the carton and keep it cold.","Schud het pak en houd het koud."),
 B("Add less air than with cow's milk: plant proteins hold less. A short stretch, then a long spin.","Voeg minder lucht toe dan bij koemelk: plantaardige eiwitten houden minder vast. Kort rekken, dan lang laten draaien."),
 B("Stop cooler, around 55–60 °C. Heat and the acidity of coffee make plant milk split.","Stop koeler, rond 55–60 °C. Hitte en de zuren in koffie laten plantaardige melk schiften."),
 B("Oat is the most forgiving. Soy foams firmly but can split in very fresh or acidic coffee. Almond and coconut make thin foam.","Haver is het makkelijkst. Soja schuimt stevig maar kan schiften in heel verse of zure koffie. Amandel en kokos geven dun schuim."),
 B("Pour straight away: plant foam breaks down faster.","Schenk meteen: plantaardig schuim zakt sneller in.")];
const FIX=[[B("Big bubbles on top","Grote bellen bovenop"),B("Too much air, or air added too late. Shorter stretch, start the whirlpool earlier, tap and swirl.","Te veel lucht, of te laat lucht toegevoegd. Korter rekken, eerder de draaikolk starten, tikken en walsen.")],
 [B("No foam, watery milk","Geen schuim, waterige melk"),B("Tip went in too deep at the start: you never heard \"tss\". Start right at the surface.","Tip ging aan het begin te diep: je hoorde nooit \"tss\". Begin precies aan het oppervlak.")],
 [B("Loud screeching","Hard gepiep"),B("Tip too deep or touching the jug wall. Raise it a little and keep it off the wall.","Tip te diep of tegen de wand. Iets omhoog en weg van de wand.")],
 [B("Milk sprays everywhere","Melk spat overal"),B("Tip too high, or steam opened before the tip was in. Lower the tip slightly.","Tip te hoog, of stoom open voordat de tip erin zat. Tip iets lager.")],
 [B("Milk doesn't spin","Melk draait niet"),B("The wand slipped to the centre. Put it back in the spout and tilt the jug a little.","De stoompijp is naar het midden geschoven. Leg hem terug in de tuit en kantel de kan iets.")],
 [B("Foam and milk separate","Schuim en melk scheiden"),B("The jug waited too long. Swirl until glossy and pour within 30 seconds.","De kan stond te lang. Walsen tot hij glanst en binnen 30 seconden schenken.")],
 [B("Tastes cooked or flat","Smaakt gekookt of vlak"),B("Overheated. Stop at 55–65 °C; use the hand test.","Te heet geworden. Stop bij 55–65 °C; gebruik de handtest.")],
 [B("Plant milk splits in the cup","Plantaardige melk schift in de kop"),B("Too hot or a very acidic coffee. Stop cooler, use a barista version, pour gently.","Te heet of heel zure koffie. Koeler stoppen, barista-versie gebruiken, rustig schenken.")]];
const SRC=[["Barista Hustle: milk science","https://baristahustle.com/lesson/ms-3-03-anti-foams"],["Difford's Guide: the science of milk","https://www.diffordsguide.com/g/1113/coffee/science-of-milk"],["La Marzocco Home: how to steam milk like a pro barista","https://au.lamarzoccohome.com/blog/how-to-steam-milk-like-a-pro-barista/"],["Clive Coffee: glossy microfoam","https://clivecoffee.com/blogs/learn/how-to-steam-glossy-microfoam-instead-of-foamy-milk"],["Clive Coffee: steaming oat milk","https://clivecoffee.com/blogs/learn/how-to-steam-and-foam-oat-milk-on-a-home-espresso-machine-clive"]];
let step=0,tab="steps";
function fitLabels(root){root.querySelectorAll(".mgArt g.lbl").forEach(g=>{const r=g.querySelector("rect"),ts=[...g.querySelectorAll("text")];if(!r||!ts.length)return;
 let w=0;ts.forEach(t=>{try{w=Math.max(w,t.getComputedTextLength())}catch(e){}});if(!w)return;w=Math.ceil(w)+16;
 const right=g.dataset.right;let x=right!==""&&right!=null?+right-w:+r.getAttribute("x");r.setAttribute("x",x);r.setAttribute("width",w);ts.forEach(t=>t.setAttribute("x",x+8));
 const wrap=g.parentNode,to=(wrap.dataset.to||"").split(",").map(Number),lead=wrap.querySelector("path");
 if(lead&&to.length===2){const y=+r.getAttribute("y"),h=+r.getAttribute("height"),cx=Math.max(x,Math.min(x+w,to[0])),cy=Math.max(y,Math.min(y+h,to[1]));lead.setAttribute("d",`M${cx} ${cy}L${to[0]} ${to[1]}`)}})}
window.mgFitLabels=fitLabels;
window.openMilkGuide=function(open,lang){
 const PTD=lang==="pt"&&typeof PT!=="undefined"?PT:null,pt=en=>{if(!PTD)return en;if(PTD[en])return PTD[en];return String(en).includes("|")?String(en).split("|").map(p=>PTD[p]||p).join("|"):en};
const L=x=>x&&typeof x==="object"?(lang==="pt"?pt(x.en):x[lang]||x.en):x,T=(en,nl)=>lang==="nl"?nl:lang==="pt"?pt(en):en;
 const LL=k=>LBL[k]?L(LBL[k]):k;const art=i=>`<div class="mgArt mgA">${DRAW[i](LL)}</div>`;
 const tabs=[["steps",T("Step by step","Stap voor stap")],["foam",T("How much foam","Hoeveel schuim")],["why",T("Why it works","Waarom het werkt")],["plant",T("Plant milks","Plantaardige melk")],["fix",T("Problems","Problemen")],["check",T("Sign-off check","Aftekencheck")]];
 const body=()=>{let h="";
  if(tab==="steps"){const [t,pts,tip]=STEPS[step];
   try{document.dispatchEvent(new CustomEvent("mgstep",{detail:{step,total:STEPS.length}}))}catch(e){}
   h=`${art(step)}<div class="mgDots">${STEPS.map((_,i)=>`<button type="button" data-st="${i}" aria-current="${i===step}" aria-label="${T("Step","Stap")} ${i+1}">${i+1}</button>`).join("")}</div>
   <div class="mgStep"><h3>${step+1}. ${L(t)}</h3><ul>${pts.map(p=>`<li>${L(p)}</li>`).join("")}</ul></div><div class="mgTip"><b>${T("Tip","Tip")}:</b> ${L(tip)}</div>
   <div class="mgNav"><button type="button" class="ghost" data-mv="-1"${step?"":" disabled"}>← ${T("Back","Terug")}</button><button type="button" class="${step<STEPS.length-1?"":"ghost"}" data-mv="1"${step<STEPS.length-1?"":" disabled"}>${T("Next","Volgende")} →</button></div>`}
  if(tab==="foam")h=`<div class="mgArt mgA">${DRAW.foam(LL,FOAMTAB,L)}</div>
   <p class="hint" style="margin:0">${T("How much the milk grows while steaming, per drink.","Hoeveel de melk groeit tijdens het opschuimen, per drankje.")}</p><table class="mgTable"><tr><th>${T("Drink","Drankje")}</th><th>${T("Growth","Groei")}</th><th>${T("What you aim for","Waar je naar streeft")}</th></tr>${FOAMTAB.map(f=>`<tr><td><b>${L(f[0])}</b></td><td>+${f[1]}</td><td>${L(f[2])}</td></tr>`).join("")}</table>`;
  if(tab==="why")h=`<ul>${WHY.map(p=>`<li>${L(p)}</li>`).join("")}</ul>`;
  if(tab==="plant")h=`<ul>${PLANT.map(p=>`<li>${L(p)}</li>`).join("")}</ul>`;
  if(tab==="check")h=`<p class="hint" style="margin:0">${T("What a trainer should see before signing off milk steaming. Check yourself first, then show your trainer three drinks in a row.","Wat een trainer moet zien voordat melk opschuimen wordt afgetekend. Controleer jezelf eerst en laat dan drie drankjes achter elkaar zien.")}</p><div style="display:flex;flex-direction:column;gap:2px">${CHECK.map((c,i)=>`<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer"><input type="checkbox" style="width:22px;height:22px;min-height:0;flex:none;margin-top:1px">${L(c)}</label>`).join("")}</div>`;
  if(tab==="fix")h=`<table class="mgTable"><tr><th>${T("Problem","Probleem")}</th><th>${T("Cause and fix","Oorzaak en oplossing")}</th></tr>${FIX.map(f=>`<tr><td><b>${L(f[0])}</b></td><td>${L(f[1])}</td></tr>`).join("")}</table>`;
  return `<div class="kchips">${tabs.map(([k,l])=>`<button type="button" class="kchip" data-mtab="${k}" aria-pressed="${tab===k}">${l}</button>`).join("")}</div><div class="mg">${h}</div>
  <p class="mgSrc"><span>${T("Sources","Bronnen")}:</span>${SRC.map(s=>`<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join("")}</p>`};
 const host=open(`<h2 id="sheetTitle">${T("Steaming milk","Melk opschuimen")}</h2><p class="hint">${T("Silky microfoam, step by step.","Zijdezacht microschuim, stap voor stap.")}</p><div id="mgHost"></div>`);
 const paint=()=>{host.innerHTML=body();fitLabels(host)};
 host.onclick=e=>{const b=e.target.closest("[data-st],[data-mv],[data-mtab]");if(!b)return;e.stopPropagation();const d=b.dataset;
  if(d.st!=null)step=+d.st;if(d.mv!=null)step=Math.max(0,Math.min(STEPS.length-1,step+ +d.mv));if(d.mtab){tab=d.mtab;if(tab==="steps")step=step||0}paint()};
 paint()};
})();
