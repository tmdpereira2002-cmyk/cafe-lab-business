// Café Lab: step-by-step milk steaming guide with animations. English and Dutch built in; Portuguese comes from the page's PT dictionary when there is one.
(function(){
const B=(en,nl)=>({en,nl});
const css=`
.mg{display:flex;flex-direction:column;gap:12px}
.mgArt{width:100%;aspect-ratio:5/3;max-height:240px}
.mgArt svg{width:100%;height:100%;overflow:visible}
.mgArt text{font:600 9px var(--body,system-ui);fill:var(--muted)}
.mgDots{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}.mgDots button{width:30px;height:30px;border-radius:99px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:600 12px var(--body,system-ui);cursor:pointer;padding:0;min-height:0}
.mgDots button[aria-current="true"]{background:var(--crema);border-color:var(--crema);color:var(--on-crema)}
.mgNav{display:flex;gap:8px}.mgNav button{flex:1}
.mgStep h3{margin:0 0 4px}.mgStep ul{margin:6px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.mgTip{padding:10px 12px;border-radius:12px;background:var(--crema-soft);font-size:14px}
.mgTable{width:100%;border-collapse:collapse;font-size:14px}.mgTable td,.mgTable th{text-align:left;vertical-align:top;padding:8px 6px;border-bottom:1px solid var(--line)}.mgTable th{color:var(--muted);font-weight:600}
.mgSrc{font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}.mgSrc a{color:var(--crema)}
@media (prefers-reduced-motion:no-preference){
 .mgA .fillIn{animation:mgFill 5s ease-out infinite}.mgA .streamA{transform-box:fill-box;transform-origin:50% 0;animation:mgStreamA 5s ease-out infinite}.mgA .pourC{animation:mgCarton 5s ease-in-out infinite}
 .mgA .knobT{animation:mgKnob 2.6s ease-in-out infinite}.mgA .drip{animation:mgDrip 2.6s ease-in infinite}.mgA .drip.d2{animation-delay:.2s}
 .mgA .puff{transform-box:fill-box;transform-origin:center;animation:mgPuff 2.6s ease-out infinite}.mgA .puff.p2{animation-delay:.5s}.mgA .puff.p3{animation-delay:1s}.mgA .puff.late{animation-delay:1.3s}
 .mgA .dip{animation:mgDip 3.4s ease-in-out infinite}.mgA .pulse{transform-box:fill-box;transform-origin:center;animation:mgPulse 1.8s ease-in-out infinite}
 .mgA .grow{animation:mgGrow 4.5s ease-in-out infinite}.mgA .lower{animation:mgLower 4.5s ease-in-out infinite}.mgA .arrowDn{animation:mgArrowDn 1.8s ease-in-out infinite}
 .mgA .bub{animation:mgBub 1.4s ease-out infinite}.mgA .bub.b2{animation-delay:.45s}.mgA .bub.b3{animation-delay:.9s}
 .mgA .wave{transform-box:fill-box;transform-origin:100% 50%;animation:mgWave 1.2s ease-out infinite}.mgA .wave.w2{animation-delay:.4s}.mgA .wave.w3{animation-delay:.8s}
 .mgA .spin{transform-box:view-box;transform-origin:124px 103px;animation:mgSpin 2.6s linear infinite}.mgA .spin.slow{animation-duration:4s}.mgA .shrink{transform-box:fill-box;transform-origin:center;animation:mgShrink 3s ease-in infinite}
 .mgA .spinArrow{transform-box:view-box;transform-origin:124px 102px;animation:mgSpinArrow 2.2s ease-in-out infinite}
 .mgA .needle{animation:mgNeedle 6s cubic-bezier(.4,0,.2,1) infinite}.mgA .stopPill{animation:mgStopPill 6s step-end infinite}
 .mgA .wipe{animation:mgWipe 2.4s ease-in-out infinite}
 .mgA .tap{animation:mgTap2 4s ease-in-out infinite}.mgA .swirl{animation:mgSwirl2 4s ease-in-out infinite}.mgA .shine{animation:mgShine2 4s ease-in-out infinite}.mgA .impact{animation:mgImpact 4s ease-out infinite}.mgA .swirlArrow{animation:mgSwArrow 4s ease-in-out infinite}
 .mgA .jugLift{animation:mgLift 8s ease-in-out infinite}.mgA .jugTilt{animation:mgTilt 8s ease-in-out infinite}.mgA .streamHi,.mgA .phaseA{animation:mgHi 8s step-end infinite}.mgA .streamLo,.mgA .phaseB{animation:mgLo 8s step-end infinite}
 .mgA .whiteDot{transform-box:fill-box;transform-origin:center;animation:mgDot 8s ease-out infinite}.mgA .heart{animation:mgHeart2 8s ease-out infinite}
 .mgA .foamUp{transform-box:fill-box;transform-origin:50% 100%;animation:mgFoamUp 1.6s cubic-bezier(.2,.8,.2,1) both}
}
@media (prefers-reduced-motion:reduce){.mgA .streamLo,.mgA .whiteDot{display:none}}
@keyframes mgFill{0%,6%{transform:translateY(38px)}62%,100%{transform:none}}
@keyframes mgStreamA{0%{transform:scaleY(0);opacity:1}6%,58%{transform:none;opacity:1}64%,100%{transform:none;opacity:0}}
@keyframes mgCarton{0%,58%{opacity:1;transform:none}72%,92%{opacity:0;transform:translate(10px,-10px)}100%{opacity:1;transform:none}}
@keyframes mgKnob{0%{transform:none}25%,70%{transform:rotate(90deg)}90%,100%{transform:none}}
@keyframes mgDrip{0%{opacity:0;transform:none}5%{opacity:1}30%{opacity:1;transform:translateY(38px)}31%,100%{opacity:0;transform:translateY(38px)}}
@keyframes mgPuff{0%{opacity:.85;transform:scale(.3)}100%{opacity:0;transform:scale(1.6) translateY(6px)}}
@keyframes mgDip{0%,12%{transform:translate(8.4px,-18px)}45%,100%{transform:none}}
@keyframes mgPulse{0%,100%{transform:none}50%{transform:scale(1.3)}}
@keyframes mgGrow{0%,10%{transform:translateY(8px)}70%,100%{transform:none}}
@keyframes mgLower{0%,10%{transform:translateY(-6px)}70%,100%{transform:none}}
@keyframes mgArrowDn{0%{opacity:0;transform:translateY(-6px)}30%,70%{opacity:1}100%{opacity:0;transform:translateY(8px)}}
@keyframes mgBub{0%{opacity:0;transform:translateX(14px)}30%{opacity:1}100%{opacity:0;transform:translateX(-10px)}}
@keyframes mgWave{0%{opacity:0;transform:scale(.7)}30%{opacity:1}100%{opacity:0;transform:scale(1.15)}}
@keyframes mgSpin{to{transform:rotate(360deg)}}
@keyframes mgShrink{0%{transform:none;opacity:1}100%{transform:scale(.35);opacity:.3}}
@keyframes mgSpinArrow{0%{opacity:0;transform:rotate(-22deg)}25%,70%{opacity:1}100%{opacity:0;transform:rotate(26deg)}}
@keyframes mgNeedle{0%{transform:rotate(9deg)}70%,100%{transform:rotate(135deg)}}
@keyframes mgStopPill{0%{opacity:0}70%{opacity:1}}
@keyframes mgWipe{0%,100%{transform:none}50%{transform:translate(-34px,30px)}}
@keyframes mgTap2{0%,100%{transform:none}4%,14%{transform:translateY(-7px)}9%,19%{transform:none}}
@keyframes mgSwirl2{0%,30%{transform:none}42%{transform:translateX(-5px)}54%{transform:translateX(5px)}66%{transform:translateX(-4px)}78%{transform:translateX(3px)}90%,100%{transform:none}}
@keyframes mgShine2{0%,60%{opacity:.25}80%{opacity:.95}100%{opacity:.5}}
@keyframes mgImpact{0%,2%{opacity:0}4%{opacity:1}12%{opacity:0}14%{opacity:1}22%,100%{opacity:0}}
@keyframes mgSwArrow{0%,30%{opacity:0}40%,85%{opacity:1}95%,100%{opacity:0}}
@keyframes mgLift{0%,46%{transform:none}52%,88%{transform:translateY(44px)}100%{transform:none}}
@keyframes mgTilt{0%{transform:rotate(30deg)}9%,88%{transform:none}96%,100%{transform:rotate(30deg)}}
@keyframes mgHi{0%{opacity:0}10%{opacity:1}46%,100%{opacity:0}}
@keyframes mgLo{0%,50%{opacity:0}52%{opacity:1}88%,100%{opacity:0}}
@keyframes mgDot{0%,52%{opacity:0;transform:scale(.2)}68%,80%{opacity:1;transform:none}86%,100%{opacity:0;transform:none}}
@keyframes mgHeart2{0%,76%{opacity:0}86%,100%{opacity:1}}
@keyframes mgFoamUp{from{transform:scaleY(0)}to{transform:none}}

.mgArt{aspect-ratio:9/5;max-height:300px}
.mgArt text{font:600 10.5px var(--body,system-ui);fill:var(--ink)}
.mgArt text.cap{font:700 11px var(--body,system-ui);fill:var(--muted)}
.mgArt text.tick{font:600 9.5px var(--mono,ui-monospace,monospace);fill:var(--muted)}
.mgArt text.cname{font:700 11px var(--body,system-ui)}
.mgArt text.ph{font:700 8px var(--body,system-ui);fill:var(--ink)}.mgArt text.ph.on{fill:var(--on-crema,#fff)}
.mgArt text.stopT{font:800 11px var(--body,system-ui);fill:#fff;letter-spacing:.08em}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

// ---------- illustrations: one hand for every step (viewBox 360 × 200), same look as art.js ----------
// Soft light from the upper left, real materials, no outlines. The jug is cut open so you can see the milk inside.
// Labels ("lbl") have a thin pointer line; drawings that labels must not cover carry the class "ob".
const COLD="#3F86C8",HOT="#D9502F",EDGE="#7F8894";
let uid=0;
const CW=6.0,LH=13; // estimated width of one character and line height of label text (10.5px, semibold)
function lbl(x,y,lines,to,o={}){lines=lines.flatMap(l=>String(l).split("|")); // box at x,y (o.right: x is the right edge); pointer to "to" [x,y]
 const w=Math.ceil(Math.max(...lines.map(l=>l.length))*CW)+16,h=lines.length*LH+9,X=o.right?x-w:x;
 const tone=o.tone||"",fill=tone==="good"?"#DFF1E4":tone==="bad"?"#FBE3DB":"none";
 let lead="";if(to){const cx=Math.max(X,Math.min(X+w,to[0])),cy=Math.max(y,Math.min(y+h,to[1]));lead=`<path d="M${cx} ${cy}L${to[0]} ${to[1]}" stroke="var(--muted)" stroke-width="1" stroke-linecap="round" opacity=".55"/><circle cx="${to[0]}" cy="${to[1]}" r="3" fill="var(--crema)" stroke="var(--surface)" stroke-width="1.4"/>`}
 return `<g class="lblWrap${o.cls?" "+o.cls:""}" data-to="${to?to.join(","):""}">${lead}<g class="lbl" data-right="${o.right?x:""}"><rect x="${X}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}"/>${lines.map((l,i)=>{const strong=i===0&&o.bold!==false,col=tone==="good"?"#1C5130":tone==="bad"?"#8A2410":strong?"":"var(--muted)";return `<text x="${X+8}" y="${y+15+i*LH}"${strong?' font-weight="700"':""}${col?` style="fill:${col}"`:""}>${l}</text>`}).join("")}</g></g>`}
const grad=(id,dir,...s)=>`<linearGradient id="mg${id}" ${dir==="v"?'x1="0" y1="0" x2="0" y2="1"':'x1="0" x2="1"'}>${s.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a!=null?` stop-opacity="${a}"`:""}/>`).join("")}</linearGradient>`;
const rgrad=(id,cx,cy,r,...s)=>`<radialGradient id="mg${id}" cx="${cx}" cy="${cy}" r="${r}">${s.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a!=null?` stop-opacity="${a}"`:""}/>`).join("")}</radialGradient>`;
const DEFS=`<defs>
 <linearGradient id="mgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--surface)"/><stop offset="1" style="stop-color:var(--sunk)"/></linearGradient>
 ${grad("Steel","h",[0,"#7F8894"],[.14,"#C9D0D7"],[.32,"#FAFBFC"],[.52,"#CDD3DA"],[.8,"#8B95A1"],[1,"#AEB6C0"])}
 ${grad("SteelV","v",[0,"#F7F9FA"],[.5,"#C8CFD6"],[1,"#8E98A4"])}
 ${grad("Spout","v",[0,"#F1F4F6"],[.3,"#BFC7CF"],[1,"#7F8894"])}
 ${grad("In","h",[0,"#99A2AD"],[.3,"#C9D0D7"],[.62,"#B4BCC6"],[1,"#7E8894"])}
 ${grad("InTop","v",[0,"#2A3038",.34],[1,"#2A3038",0])}
 ${grad("Milk","h",[0,"#EADAC0"],[.28,"#FFFCF5"],[.65,"#F8EFE0"],[1,"#DFCBAA"])}
 ${rgrad("TopMilk",.4,.34,.75,[0,"#FFFFFF"],[.65,"#FBF4E8"],[1,"#E8D8BE"])}
 ${grad("Dark","v",[0,"#4B535E"],[.4,"#2C3138"],[1,"#17191C"])}
 ${grad("Cup","h",[0,"#D3D9E0"],[.26,"#FFFFFF"],[.62,"#F4F6F8"],[1,"#C3CBD4"])}
 ${rgrad("Plate",.42,.35,.75,[0,"#FFFFFF"],[.7,"#EEF1F4"],[1,"#CBD2DA"])}
 ${rgrad("Crema",.4,.36,.72,[0,"#DDA566"],[.55,"#C07C3B"],[1,"#8A5121"])}
 ${grad("Coffee","v",[0,"#6E4226"],[.35,"#472818"],[1,"#28150C"])}
 ${grad("Latte","v",[0,"#EBCFA9"],[1,"#D3AC7F"])}
 ${grad("Cloth","v",[0,"#A9CBEA"],[.55,"#6E9FCD"],[1,"#4678AB"])}
 ${rgrad("Drop",.36,.62,.75,[0,"#D9F0FB"],[.5,"#8CC4E4"],[1,"#3F86B8"])}
 ${rgrad("Shade",.5,.5,.5,[0,"#1A0F08",.36],[.6,"#1A0F08",.14],[1,"#1A0F08",0])}
 ${rgrad("Face",.42,.36,.7,[0,"#FFFFFF"],[1,"#EDF0F3"])}
 <filter id="mgSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter>
</defs>`;
const shadow=(cx,rx,y=180)=>`<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${rx*0.11}" fill="url(#mgShade)"/>`;
const panel=()=>`<rect width="360" height="200" fill="url(#mgBg)"/>`;
// a steel tube: shaded edge, body, one highlight
const tube=(d,w,hx=-0.15,hy=-0.12)=>`<path d="${d}" fill="none" stroke="${EDGE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#CBD2D9" stroke-width="${w*0.7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w*0.24}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${w*hx} ${w*hy})"/>`;
// milk jug from the side. Rim from (x,y), width w, height h, spout to the left (o.flip: to the right). The bottom of the
// spout is at half height, so a correct fill (level) is a little below that.
const SPOUT=0.5;
function jug(x,y,w,h,level,inside="",o={}){if(o.flip){const cx=x+w/2;return `<g transform="translate(${2*cx} 0) scale(-1 1)">${jug(x,y,w,h,level,inside,{...o,flip:0})}</g>`}
 const id="j"+(++uid),b=y+h,f=w*0.075,r=w*0.17,ry=w*(o.ry||0.085),t=Math.max(2.6,w*0.034),cx=x+w/2;
 const side=`M${x} ${y}C${x} ${y+h*0.26} ${x-f} ${y+h*0.4} ${x-f} ${y+h*0.68}V${b-r}Q${x-f} ${b} ${x-f+r} ${b}H${x+w+f-r}Q${x+w+f} ${b} ${x+w+f} ${b-r}V${y+h*0.68}C${x+w+f} ${y+h*0.4} ${x+w} ${y+h*0.26} ${x+w} ${y}`;
 const body=side+`A${w/2} ${ry} 0 0 0 ${x} ${y}Z`;
 const spout=`M${x+w*0.24} ${y-ry*0.8}L${x-w*0.17} ${y-w*0.12}Q${x-w*0.23} ${y-w*0.11} ${x-w*0.2} ${y-w*0.05}C${x-w*0.13} ${y+h*0.12} ${x-w*0.07} ${y+h*0.28} ${x-f*0.62} ${y+h*SPOUT}L${x+w*0.1} ${y+ry*0.5}Z`;
 const hd=`M${x+w-1} ${y+h*0.12}C${x+w*1.2} ${y+h*0.02} ${x+w*1.4} ${y+h*0.12} ${x+w*1.37} ${y+h*0.38}C${x+w*1.34} ${y+h*0.62} ${x+w*1.2} ${y+h*0.74} ${x+w+f} ${y+h*0.76}`;
 const rim=`<ellipse cx="${cx}" cy="${y}" rx="${w/2}" ry="${ry}" fill="none" stroke="#9AA3AE" stroke-width="2.4"/><ellipse cx="${cx}" cy="${y-0.5}" rx="${w/2}" ry="${ry}" fill="none" stroke="#fff" stroke-width="1.2"/>`;
 let mid;
 if(o.solid){mid=`<path d="${body}" fill="url(#mgSteel)"/><g clip-path="url(#${id})"><rect x="${x-f}" y="${b-h*0.1}" width="${w+2*f}" height="${h*0.1}" fill="#2A3038" opacity=".12"/></g>
  <ellipse cx="${cx}" cy="${y}" rx="${w/2}" ry="${ry}" fill="url(#mgIn)"/><clipPath id="${id}r"><ellipse cx="${cx}" cy="${y}" rx="${w/2}" ry="${ry}"/></clipPath>${level!=null?`<g clip-path="url(#${id}r)"><ellipse cx="${cx}" cy="${level}" rx="${w*0.49}" ry="${ry}" fill="url(#mgTopMilk)"/>${inside}</g>`:""}`}
 else{const k=Math.max(0,Math.min(1,(level-y)/(h*0.62))),rx=w/2+f*k*k*(3-2*k),ey=ry*0.92;
  mid=`<path d="${body}" fill="url(#mgIn)"/><g clip-path="url(#${id})"><rect x="${x-f}" y="${y-ry}" width="${w+2*f}" height="${h*0.4}" fill="url(#mgInTop)"/></g>${o.before||""}<g clip-path="url(#${id})">
  <g class="${o.milkCls||""}"><path d="M${cx-rx} ${level}A${rx} ${ey} 0 0 0 ${cx+rx} ${level}L${x+w+f} ${level+h*0.1}V${b+6}H${x-f}V${level+h*0.1}Z" fill="url(#mgMilk)"/><ellipse cx="${cx}" cy="${level}" rx="${rx}" ry="${ey}" fill="url(#mgTopMilk)"/></g>${inside}
  <path d="M${x+w*0.09} ${y+h*0.12}C${x+w*0.07} ${y+h*0.4} ${x+w*0.02} ${y+h*0.5} ${x+w*0.02} ${b-h*0.16}" fill="none" stroke="#fff" stroke-width="${w*0.035}" stroke-linecap="round" opacity=".55"/></g>
  <path d="${side}" fill="none" stroke="${EDGE}" stroke-width="${t+1}" stroke-linecap="round"/><path d="${side}" fill="none" stroke="url(#mgSteelV)" stroke-width="${t}" stroke-linecap="round"/>`}
 return `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><g class="ob">${tube(hd,Math.max(4.6,w*0.075))}<path d="${spout}" fill="url(#mgSpout)"/><path d="M${x-w*0.17} ${y-w*0.12}Q${x-w*0.23} ${y-w*0.11} ${x-w*0.2} ${y-w*0.05}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>${mid}${rim}</g>`}
// espresso machine corner (top right) with its steam knob, and a steam wand that ends at the tip
function machine(knob=""){return `<g class="ob"><path d="M258 -4H364V38a7 7 0 0 1-7 7H265a7 7 0 0 1-7-7z" fill="url(#mgDark)"/><rect x="258" y="39" width="106" height="6" rx="3" fill="url(#mgSteelV)"/><rect x="270" y="7" width="38" height="3" rx="1.5" fill="#fff" opacity=".16"/>
 <circle cx="334" cy="18" r="12.5" fill="#101215"/><circle cx="334" cy="17.4" r="11" fill="url(#mgSteelV)"/><circle cx="334" cy="17.4" r="7.6" fill="#D5DBE1"/><g class="${knob}" style="transform-origin:334px 17.4px"><rect x="332.6" y="8" width="2.8" height="9" rx="1.4" fill="${HOT}"/></g></g>`}
function wand(tx,ty,from=[302,42],joint=true){const dx=tx-from[0],dy=ty-from[1],n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n,nx=tx-ux*9,ny=ty-uy*9;
 return `<g class="ob">${tube(`M${from[0]} ${from[1]}L${tx-ux*4} ${ty-uy*4}`,7.6)}${joint?`<circle cx="${from[0]}" cy="${from[1]}" r="7" fill="${EDGE}"/><circle cx="${from[0]-0.6}" cy="${from[1]-0.6}" r="5.8" fill="url(#mgPlate)"/>`:""}
 <path d="M${nx} ${ny}L${tx} ${ty}" stroke="#23272D" stroke-width="9.4" stroke-linecap="round"/><path d="M${nx-1.8} ${ny-1.2}L${tx-1.8-ux*2} ${ty-1.2-uy*2}" stroke="#7B8592" stroke-width="1.8" stroke-linecap="round"/></g>`}
const puff=(x,y,r,c="")=>`<circle class="puff ${c}" cx="${x}" cy="${y}" r="${r}" fill="#C3D0DD" opacity=".8" filter="url(#mgSoft)"/>`;
function phases(cur,L){const P=[L("stretch"),L("texture"),L("stop")];return `<g class="ob">${P.map((p,i)=>`<rect x="${14+i*112}" y="184" width="108" height="13" rx="6.5" fill="var(--${i===cur?"crema":"line"})"${i===cur?"":' opacity=".6"'}/><text x="${68+i*112}" y="193.6" text-anchor="middle" class="ph${i===cur?" on":""}">${i+1}. ${p}</text>`).join("")}</g>`}
const svg=(inner,h=200)=>{const id="pc"+(++uid);return `<svg viewBox="0 0 360 ${h}" role="img">${DEFS}<defs><clipPath id="${id}"><rect x="0" y="0" width="360" height="${h}" rx="18"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g></svg>`};
// a jug seen from above: steel rim, spout to the right, handle to the left
const topJug=(cx,cy,r,inner="")=>`${shadow(cx,r*1.25,cy+r*0.98)}<g class="ob">${tube(`M${cx-r+2} ${cy}H${cx-r-17}`,8.5,0,-0.18)}<path d="M${cx+r*0.78} ${cy-r*0.52}Q${cx+r+3} ${cy-9} ${cx+r+15} ${cy-3.4}Q${cx+r+18.5} ${cy} ${cx+r+15} ${cy+3.4}Q${cx+r+3} ${cy+9} ${cx+r*0.78} ${cy+r*0.52}Z" fill="url(#mgSteelV)"/>
 <circle cx="${cx}" cy="${cy}" r="${r+3}" fill="${EDGE}"/><circle cx="${cx}" cy="${cy-0.6}" r="${r+2.2}" fill="url(#mgSteelV)"/><circle cx="${cx}" cy="${cy}" r="${r-1.4}" fill="#8D97A3"/><circle cx="${cx}" cy="${cy+1}" r="${r-3}" fill="url(#mgTopMilk)"/>${inner}</g>`;
const waterDrop=(x,y,s,c)=>`<path class="drip ${c}" d="M${x} ${y}c${2.4*s} ${3.2*s} ${3.6*s} ${4.8*s} ${3.6*s} ${6.6*s}a${3.6*s} ${3.6*s} 0 0 1-${7.2*s} 0c0-${1.8*s} ${1.2*s}-${3.4*s} ${3.6*s}-${6.6*s}z" fill="url(#mgDrop)"/>`;
const gauge=(x,y1,y2)=>`<g class="ob"><path d="M${x-6} ${y1}h12M${x-6} ${y2}h12M${x} ${y1}V${y2}" stroke="var(--crema)" stroke-width="1.8" stroke-linecap="round"/></g>`;
const DRAW=[
 // 1. cold milk from a bottle, up to just under the spout
 L=>svg(`${panel()}${shadow(163,70)}${jug(116,82,94,96,138,"",{milkCls:"fillIn",before:`<path class="streamA" d="M173.5 35C164 35.5 159.6 43 159.2 57L158.4 172H164L164.6 60C165 50.5 168 46 175.4 44.6Z" fill="url(#mgMilk)"/>`})}
  <path d="M100 138H226" stroke="var(--crema)" stroke-width="1.6" stroke-dasharray="4 4" stroke-linecap="round"/>
  <g class="pourC ob"><g transform="translate(174 38) rotate(-100)">
   <clipPath id="mgBot"><path d="M-7.5 0V16C-7.5 25-20 28-20 42V92a7 7 0 0 0 7 7H13a7 7 0 0 0 7-7V42C20 28 7.5 25 7.5 16V0z"/></clipPath>
   <g clip-path="url(#mgBot)"><rect x="-22" y="-2" width="44" height="104" fill="#E4EEF4"/><g transform="rotate(100)"><path d="M-6 -3H110V60H-6z" fill="url(#mgMilk)"/><path d="M-6 -3H110" stroke="#fff" stroke-width="2.4"/></g><rect x="-22" y="52" width="44" height="26" fill="${COLD}" opacity=".9"/><path d="M0 57c4 5 6.2 7.8 6.2 10.6a6.2 6.2 0 0 1-12.4 0c0-2.8 2.2-5.6 6.2-10.6z" fill="#fff"/><rect x="9" y="30" width="4" height="64" rx="2" fill="#fff" opacity=".6"/></g>
   <path d="M-7.5 0V16C-7.5 25-20 28-20 42V92a7 7 0 0 0 7 7H13a7 7 0 0 0 7-7V42C20 28 7.5 25 7.5 16V0" fill="none" stroke="#A9B8C4" stroke-width="1.2" stroke-linejoin="round"/><rect x="-9" y="-1" width="18" height="5" rx="2.5" fill="#DCE6EC"/><rect x="-9" y="-1" width="18" height="5" rx="2.5" fill="none" stroke="#A9B8C4" stroke-width=".8"/></g></g>
  ${lbl(6,84,[L("fillA"),L("fillB")],[100,138])}
  <g class="ob"><rect x="299" y="72" width="13" height="58" rx="6.5" fill="#fff"/><rect x="299" y="72" width="13" height="58" rx="6.5" fill="none" stroke="#B4C0CA" stroke-width="1.2"/><circle cx="305.5" cy="133" r="10" fill="#fff" stroke="#B4C0CA" stroke-width="1.2"/><rect x="303.3" y="108" width="4.4" height="22" rx="2.2" fill="${COLD}"/><circle cx="305.5" cy="133" r="6.8" fill="${COLD}"/><circle cx="303.3" cy="130.6" r="1.8" fill="#fff" opacity=".7"/><path d="M316 82h5M316 92h3.5M316 102h5M316 112h3.5" stroke="var(--muted)" stroke-width="1.2" stroke-linecap="round"/></g>
  ${lbl(346,146,[L("coldA"),L("coldB")],null,{right:true})}`),
 // 2. purge the wand into the drip tray
 L=>svg(`${panel()}${shadow(199,104,181)}${machine("knobT")}
  <g class="ob"><rect x="116" y="163" width="166" height="17" rx="6" fill="url(#mgDark)"/><rect x="116" y="160" width="166" height="7" rx="3.5" fill="url(#mgSteelV)"/>${Array.from({length:12},(_,i)=>`<rect x="${125+i*12.6}" y="162" width="8" height="2.8" rx="1.4" fill="#3A414A"/>`).join("")}</g>
  ${wand(196,108)}
  <g>${puff(196,136,13)}${puff(184,147,11,"p2")}${puff(209,149,10,"p3")}${waterDrop(196,115,1,"")}${waterDrop(190,119,.75,"d2")}</g>
  ${lbl(10,50,[L("purgeA"),L("purgeB")],[184,112])}
  ${lbl(10,116,[L("trayA")],[126,163])}
  ${lbl(358,62,[L("knobA")],[334,30],{right:true})}`),
 // 3. tip position: side view with a depth gauge, and the jug seen from above
 L=>svg(`${panel()}${shadow(94,72)}
  ${jug(48,84,94,94,136,"",{flip:1})}
  <g class="dip">${wand(118,143,[184,2],false)}</g>${gauge(76,136,144)}
  ${lbl(10,10,[L("depthA"),L("depthB")],[76,128])}
  ${topJug(284,112,42,`<path d="M284 74V150M246 112H322" stroke="#B9A98C" stroke-width="1" stroke-dasharray="3 3.5" opacity=".7"/>${tube("M340 98L306 106",7)}<circle class="pulse" cx="303" cy="106.7" r="6" fill="var(--crema)" stroke="#fff" stroke-width="2"/>`)}
  ${lbl(352,10,[L("threeA"),L("threeB")],[334,99],{right:true})}`),
 // 4. stretch: tip at the surface, milk grows, lower the jug, the "tss" sound
 L=>svg(`${panel()}${shadow(148,70,178)}
  <g class="lower">${jug(104,76,88,100,118,`<g><circle class="bub" cx="126" cy="121" r="3" fill="#fff"/><circle class="bub b2" cx="119" cy="119" r="2.3" fill="#fff"/><circle class="bub b3" cx="133" cy="123" r="2.2" fill="#fff"/><circle class="bub b2" cx="139" cy="119" r="1.8" fill="#fff"/></g>`,{milkCls:"grow",flip:1})}</g>
  ${wand(168,120,[240,2],false)}
  <g fill="none" stroke="var(--crema)" stroke-width="2.2" stroke-linecap="round"><path class="wave" d="M154 108q-5 -6 0 -12"/><path class="wave w2" d="M147 110q-8 -9 0 -18"/><path class="wave w3" d="M140 112q-11 -12 0 -24"/></g>
  <g class="ob arrowDn" fill="none" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M222 104v24M215 121l7 8 7-8"/></g>
  ${lbl(10,12,[L("tssA"),L("tssB")],[134,96])}
  ${lbl(350,96,[L("lowerA"),L("lowerB")],null,{right:true})}
  ${lbl(350,142,[L("airA"),L("airB")],null,{right:true,tone:"good"})}
  ${lbl(6,138,[L("growA"),L("growB")],null)}
  ${phases(0,L)}`),
 // 5. the whirlpool seen from above, tip a little deeper
 L=>svg(`${panel()}
  ${topJug(124,102,58,`${(()=>{const arm=a0=>{let d="";for(let i=0;i<=26;i++){const t=i/26,r=5+t*44,a=a0+t*4.4;d+=(i?"L":"M")+(124+Math.cos(a)*r).toFixed(1)+" "+(103+Math.sin(a)*r).toFixed(1)}return d},A=[0,2.09,4.19].map(arm).join("");return `<g class="spin"><path d="${A}" fill="none" stroke="#DCC7A3" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="${A}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.4)"/></g>`})()}
   <g class="spin slow">${[0,1,2,3,4,5,6,7].map(i=>{const a=i*0.95,r=46-i*4;return `<circle class="shrink" style="animation-delay:${-i*0.36}s" cx="${(124+Math.cos(a)*r).toFixed(1)}" cy="${(103+Math.sin(a)*r).toFixed(1)}" r="${(3.8-i*0.3).toFixed(1)}" fill="#fff" stroke="#DCC7A3" stroke-width=".7"/>`}).join("")}</g>
   <circle cx="124" cy="103" r="8" fill="#E3D1B2"/><circle cx="124" cy="103.6" r="4.4" fill="#C9B08A"/>
   ${tube("M206 82L160 93",7.6)}<path d="M165 91.8L157 93.7" stroke="#23272D" stroke-width="9" stroke-linecap="round"/>`)}
  <g class="spinArrow ob" fill="none" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M152 172a76 76 0 0 1-76-12"/><path d="M83 153l-9 5 4 10"/></g>
  ${shadow(290,48,177)}${jug(260,96,60,78,126,"",{flip:1})}${wand(304,146,[343,60],false)}${gauge(276,126,146)}
  ${lbl(352,6,[L("deepA"),L("deepB")],[276,118],{right:true})}
  ${lbl(6,2,[L("vortA"),L("vortB")],[106,82])}
  ${phases(1,L)}`),
 // 6. thermometer dial: air until about 37 °C, stop at 55–65 °C, damage above 70 °C
 L=>{const cx=94,cy=92,r=80,ang=t=>Math.PI*(1-t/80),pt=(t,R)=>[+(cx+Math.cos(ang(t))*R).toFixed(1),+(cy-Math.sin(ang(t))*R).toFixed(1)];
  const arc=(a,b,col)=>{const p=pt(a,r-19),q=pt(b,r-19);return `<path d="M${p[0]} ${p[1]}A${r-19} ${r-19} 0 0 1 ${q[0]} ${q[1]}" stroke="${col}" stroke-width="9" fill="none"/>`};
  return svg(`${panel()}${shadow(cx,70,177)}<g class="ob"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${EDGE}"/><circle cx="${cx-0.6}" cy="${cy-0.8}" r="${r-0.8}" fill="url(#mgSteelV)"/><circle cx="${cx}" cy="${cy}" r="${r-7}" fill="#9AA3AE"/><circle cx="${cx}" cy="${cy+0.8}" r="${r-8}" fill="url(#mgFace)"/>
  ${arc(0,37,"#9CC6EA")}${arc(37,55,"#E8DCC6")}${arc(55,65,"#3F9A5B")}${arc(65,70,"#EFAE55")}${arc(70,80,HOT)}
  ${[0,10,20,30,40,50,60,70,80].map(t=>{const big=t%20===0,a=pt(t,r-26),b=pt(t,r-(big?33:30));return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#2B3037" stroke-width="${big?1.6:1}" stroke-linecap="round" opacity="${big?.9:.45}"/>`+(big&&t>0&&t<80?`<text x="${pt(t,r-41)[0]}" y="${pt(t,r-41)[1]+3.5}" text-anchor="middle" class="tick" style="fill:#4A525C">${t}</text>`:"")}).join("")}
  <text x="${cx}" y="${cy+26}" text-anchor="middle" class="tick" style="fill:#6B7480">°C</text></g>
  <g class="needle" style="transform-origin:${cx}px ${cy}px"><path d="M${cx+14} ${cy-1.8}L${cx-r+28} ${cy}L${cx+14} ${cy+1.8}Z" fill="${HOT}"/></g><circle cx="${cx}" cy="${cy}" r="7" fill="#23272D"/><circle cx="${cx-1.2}" cy="${cy-1.4}" r="4.6" fill="url(#mgSteelV)"/>
  <g class="stopPill"><rect x="${cx-27}" y="${cy+34}" width="54" height="20" rx="10" fill="#2B7A4B"/><text x="${cx}" y="${cy+47.8}" text-anchor="middle" class="stopT">STOP</text></g>
  ${lbl(350,8,[L("airZoneA"),L("airZoneB")],null,{right:true})}
  ${lbl(350,50,[L("sweetA"),L("sweetB")],null,{right:true,tone:"good"})}
  ${lbl(350,94,[L("hotA"),L("hotB")],null,{right:true,tone:"bad"})}
  ${lbl(350,138,[L("handA"),L("handB")],null,{right:true})}
  ${phases(2,L)}`)},
 // 7. wipe with a damp cloth, then purge
 L=>svg(`${panel()}${machine()}${wand(200,132)}
  <g class="wipe ob"><path d="M241 92C252 78 270 62 281 55Q291 51 293 61C293 76 298 92 297 106C290 111 285 104 277 109C269 114 263 107 255 113C249 117 243 114 241 109C239 103 238 97 241 92Z" fill="url(#mgCloth)"/><path d="M240 101C247 104 253 99 260 98C268 97 271 95 279 94C286 93 290 95 296 92" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M243 91C254 78 271 63 283 57" fill="none" stroke="#E4F0FA" stroke-width="2.2" stroke-linecap="round" opacity=".9"/><path d="M256 82C255 92 257 101 255 110M270 69C270 84 275 95 276 106M283 59C284 72 288 84 288 98" fill="none" stroke="#3D6C9C" stroke-width="1.6" stroke-linecap="round" opacity=".35"/></g>
  ${puff(198,152,12,"late")}${puff(187,160,10,"p2 late")}
  ${lbl(10,30,[L("clothA"),L("clothB")],[247,86])}
  ${lbl(10,88,[L("thenA"),L("thenB")],[188,142])}
  ${lbl(10,168,[L("whyA")],null,{tone:"bad",bold:false})}`),
 // 8. tap, swirl, glossy
 L=>svg(`${panel()}${shadow(140,80,179)}
  <g class="tap"><g class="swirl">${jug(92,72,96,106,79,`<ellipse class="shine" cx="126" cy="74" rx="21" ry="4.2" fill="#fff"/><path class="shine" d="M112 88q30 8 58 -3" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M118 84C132 76 156 78 160 84S146 92 136 88" fill="none" stroke="#E2CFAE" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,{solid:1,ry:0.2})}</g></g>
  <g class="impact" stroke="var(--muted)" stroke-width="2" stroke-linecap="round"><path d="M76 178l-10 -3M206 178l10 -3M74 169l-8 -5M208 169l8 -5"/></g>
  <g class="swirlArrow" fill="none" stroke="var(--crema)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M80 144a62 17 0 0 0 122 0"/><path d="M192.5 145.5l9.5-1.5 2.5 9.3"/></g>
  ${lbl(6,6,[L("tapA"),L("tapB")],null)}
  ${lbl(350,20,[L("goodA"),L("goodB")],[156,74],{right:true,tone:"good"})}
  ${lbl(350,84,[L("badA"),L("badB")],null,{right:true,tone:"bad"})}
  ${lbl(350,144,[L("soonA"),L("soonB")],null,{right:true})}`),
 // 9. pour: high and thin, then low and faster, finish with a heart. The jug hangs on its spout, so the milk always leaves the lip
 L=>svg(`${panel()}${shadow(132,104,184)}
  <g class="ob"><ellipse cx="132" cy="179" rx="86" ry="9" fill="url(#mgPlate)"/><ellipse cx="132" cy="177.6" rx="42" ry="4" fill="#1A0F08" opacity=".1"/>
  <path d="M184 128c26 -5 28 32 -8 33" fill="none" stroke="#C3CBD4" stroke-width="9" stroke-linecap="round"/><path d="M184 127.4c26 -5 28 32 -8 33" fill="none" stroke="#FBFCFD" stroke-width="6.4" stroke-linecap="round"/>
  <path d="M74 118C74 148 90 178 108 178H156C174 178 190 148 190 118Z" fill="url(#mgCup)"/><ellipse cx="132" cy="118" rx="58" ry="15" fill="#fff"/><ellipse cx="132" cy="118.8" rx="53.5" ry="12.8" fill="#D3D9E0"/><ellipse cx="132" cy="120" rx="52" ry="11.6" fill="url(#mgCrema)"/>
  <ellipse class="whiteDot" cx="132" cy="121" rx="27" ry="6.4" fill="#FFFDF8"/>
  <path class="heart" d="M132 130.4C118 126 98 121.5 102 115.2C106.5 109.2 125 110.4 132 117.2C139 110.4 157.5 109.2 162 115.2C166 121.5 146 126 132 130.4Z" fill="#FFFDF8"/></g>
  <path class="streamHi" d="M131 33.5C129.6 36 129.9 40 130 46L130.7 119.5Q132 120.5 133.3 119.5L134.4 46C134.5 40 135 37 136 34Z" fill="url(#mgMilk)"/><path class="streamLo" d="M129 77C127.6 80 128 84 128.2 88L128.8 119.5Q132 121.5 135.2 119.5L136 88C136.2 83 137 80 138 78Z" fill="url(#mgMilk)"/>
  <g transform="translate(133 34)"><g class="jugLift"><g class="jugTilt" style="transform-origin:0 0"><g transform="rotate(-38) translate(14.5 6.5)">${jug(0,0,68,72,4,"",{solid:1,ry:0.12})}</g></g></g></g>
  ${lbl(6,14,[L("hiA"),L("hiB")],[129,84],{cls:"phaseA"})}
  ${lbl(6,60,[L("loA"),L("loB")],[126,108],{cls:"phaseB"})}
  ${lbl(352,146,[L("heartA"),L("heartB")],[152,118],{right:true})}`)
];
DRAW.foam=(L,rows,Lo)=>svg(`${panel()}${rows.map((f,i)=>{const x=36+i*104,fh=[9,18,33][i],top=46,g=`M${x} ${top}h72l-6 92a11 11 0 0 1-11 10H${x+17}a11 11 0 0 1-11-10z`,el=(y,fill,w=0)=>`<ellipse cx="${x+36}" cy="${y}" rx="${35.2-w}" ry="4.6" fill="${fill}"/>`;return `${shadow(x+36,46,149)}
 <defs><clipPath id="fc${i}"><path d="${g}"/></clipPath></defs>
 <g class="ob"><path d="${g}" fill="#fff" opacity=".4"/><g clip-path="url(#fc${i})"><rect x="${x}" y="116" width="72" height="28" fill="url(#mgCoffee)"/><rect x="${x}" y="${56+fh}" width="72" height="${62-fh}" fill="url(#mgLatte)"/>${el(118,"#8A5A38",4)}<rect x="${x}" y="110" width="72" height="8" fill="#B98455" opacity=".45"/>
  <g class="foamUp" style="animation-delay:${i*0.25}s"><rect x="${x}" y="56" width="72" height="${fh}" fill="#FFFDF8"/>${el(56+fh,"#FFFDF8")}${el(56,"url(#mgTopMilk)")}</g><rect x="${x}" y="144" width="72" height="6" fill="#fff" opacity=".5"/><rect x="${x+8}" y="62" width="4" height="70" rx="2" fill="#fff" opacity=".5"/></g>
 <path d="${g}" fill="none" stroke="#A9B8C4" stroke-width="1.3" stroke-linejoin="round" opacity=".8"/><ellipse cx="${x+36}" cy="${top}" rx="36" ry="4.8" fill="none" stroke="#C6D0D8" stroke-width="1.3"/></g>
 <path d="M${x+82} 56v${fh}M${x+78} 56h8M${x+78} ${56+fh}h8" stroke="var(--crema)" stroke-width="1.8" stroke-linecap="round"/><text x="${x+36}" y="172" text-anchor="middle" class="cname">${Lo(f[0])}</text><text x="${x+36}" y="186" text-anchor="middle" class="tick">+${f[1]}</text>`}).join("")}
 <text x="180" y="24" text-anchor="middle" class="cap">${L("foamCap")}</text>`);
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
 [B("Put the tip in the right place","Zet de tip op de goede plek"),[B("Rest the steam wand in the spout of the jug. The spout is your guide: it holds the wand at the same angle every time and keeps the tip a little off-centre.","Leg de stoompijp in de tuit van de kan. De tuit is je gids: hij houdt de stoompijp elke keer in dezelfde hoek en de tip iets uit het midden."),B("Lower the jug until the tip is just under the surface, about 0.5–1 cm deep, with the wand still touching the spout. Off-centre is what makes the milk spin later.","Laat de kan zakken tot de tip net onder het oppervlak zit, ongeveer 0,5–1 cm diep, terwijl de stoompijp de tuit blijft raken. Doordat de tip uit het midden zit, gaat de melk straks draaien."),B("Only open the steam once the tip is in the milk, or it sprays.","Draai de stoom pas open als de tip in de melk zit, anders spat het.")],B("Open the steam fully: half power gives big, loose bubbles.","Draai de stoom helemaal open: half vermogen geeft grote, losse bellen.")],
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
 const more=en=>window.XL?XL.tx(lang,en):en; // Italian and later languages: lang.js
 const PTD=lang==="pt"&&typeof PT!=="undefined"?PT:null,pt=en=>{if(!PTD)return en;if(PTD[en])return PTD[en];return String(en).includes("|")?String(en).split("|").map(p=>PTD[p]||p).join("|"):en};
const L=x=>x&&typeof x==="object"?(lang==="pt"?pt(x.en):x[lang]||more(x.en)):x,T=(en,nl)=>lang==="nl"?nl:lang==="pt"?pt(en):more(en);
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
