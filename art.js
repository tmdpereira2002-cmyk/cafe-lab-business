// The soft drink pictures of the Café Lab home app (its art.js), only the part that draws drinks, plus the colours a café
// menu needs. All drawings are fixed strings from this file; amounts are numbers. CLART.drink({cup,L:[[0,share,colour]],n})
(function(){
"use strict";
const stops=a=>a.map(([o,c,op])=>`<stop offset="${o}" stop-color="${c}"${op!=null?` stop-opacity="${op}"`:""}/>`).join("");
const H=(id,...s)=>`<linearGradient id="cl${id}">${stops(s)}</linearGradient>`;
const V=(id,...s)=>`<linearGradient id="cl${id}" x1="0" y1="0" x2="0" y2="1">${stops(s)}</linearGradient>`;
const R=(id,cx,cy,r,...s)=>`<radialGradient id="cl${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const DEFS=[
 R("Plate",.42,.35,.75,[0,"#FFFFFF"],[.7,"#EEF1F4"],[1,"#CBD2DA"]),
 H("Glass",[0,"#FFFFFF",.75],[.1,"#FFFFFF",.18],[.5,"#FFFFFF",.05],[.88,"#FFFFFF",.16],[1,"#FFFFFF",.6]),
 V("Coffee",[0,"#6E4226"],[.35,"#472818"],[1,"#28150C"]),
 R("Crema",.4,.36,.72,[0,"#DDA566"],[.55,"#C07C3B"],[1,"#8A5121"]),
 V("Latte",[0,"#EBCFA9"],[1,"#D3AC7F"]),
 V("Foam",[0,"#FFFFFF"],[1,"#F6EDDF"]),
 R("FoamTop",.4,.3,.8,[0,"#FFFFFF"],[.7,"#FBF4E9"],[1,"#E6D6BE"]),
 V("Long",[0,"#9A6238"],[1,"#5E3419"]),
 V("Choc",[0,"#6A3A22"],[1,"#3A1D10"]),
 V("Cream",[0,"#FFF8E8"],[1,"#EED9AE"]),
 V("Milk",[0,"#FFFBF3"],[1,"#E9D7BC"]),
 V("Matcha",[0,"#B7CE86"],[1,"#7FA24B"]),
 V("Chai",[0,"#D9AF7C"],[1,"#A8763F"]),
 V("Tea",[0,"#C98A4A"],[1,"#8C4F22"]),
 V("Filter",[0,"#7A4A2B"],[1,"#3E2214"]),
 V("Syrup",[0,"#DDA04C"],[1,"#A9691F"]),
 V("Ice",[0,"#F4FBFE"],[1,"#BFDCE8"]),
 R("Shade",.5,.5,.5,[0,"#1A0F08",.34],[.6,"#1A0F08",.14],[1,"#1A0F08",0]),
 `<linearGradient id="clTemp"><stop offset="0" stop-color="#F0C878"/><stop offset=".5" stop-color="#E8914A"/><stop offset="1" stop-color="#C9402A"/></linearGradient>`
].join("");
function putDefs(){if(document.getElementById("clDefs")||!document.body)return;
 document.body.insertAdjacentHTML("afterbegin",`<svg id="clDefs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${DEFS}</defs></svg>`)}
putDefs();if(!document.body)document.addEventListener("DOMContentLoaded",putDefs);

let uid=0;const nid=()=>"ca"+(++uid)+Math.random().toString(36).slice(2,5);
const m=id=>`url(#cl${id})`,n=x=>Math.round(x*100)/100;
const sh=(cx,cy,rx,ry)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry||n(rx*.13)}" fill="${m("Shade")}"/>`;
const el=(cx,cy,rx,ry,fill,ex)=>`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${ex?" "+ex:""}/>`;
const ci=(cx,cy,r,fill,ex)=>`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${ex?" "+ex:""}/>`;
const re=(x,y,w,h,r,fill,ex)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}"${ex?" "+ex:""}/>`;
const pa=(d,fill,ex)=>`<path d="${d}" fill="${fill}"${ex?" "+ex:""}/>`;
const ln=(d,col,w,ex)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${ex?" "+ex:""}/>`;
const fr=(cx,y1,r1,y2,r2,fill,k=.18)=>pa(`M${n(cx-r1)} ${n(y1)}L${n(cx-r2)} ${n(y2)}A${n(r2)} ${n(r2*k)} 0 0 0 ${n(cx+r2)} ${n(y2)}L${n(cx+r1)} ${n(y1)}A${n(r1)} ${n(r1*k)} 0 0 1 ${n(cx-r1)} ${n(y1)}Z`,fill);
const steam=(x,y,h=14)=>`<g class="st" fill="none" stroke="var(--muted)" stroke-width="2.4" stroke-linecap="round" opacity=".32"><path d="M${x-6} ${y}c-4-${n(h*.36)} 4-${n(h*.6)} 0-${h}"/><path d="M${x+6} ${y+1}c-4-${n(h*.36)} 4-${n(h*.6)} 0-${h}"/></g>`;
function vessel(cx,s,layers,o={}){const [r1,y1,r2,y2,bowl]=s,k=o.k||.15,wall=o.wall||2,h=y2-y1,rad=(t)=>bowl?r2+(r1-r2)*Math.sqrt(Math.max(0,1-Math.pow(t,2.4))):r1+(r2-r1)*t;
 const outline=(off,yb)=>{let l="",r="";const N=16;for(let i=0;i<=N;i++){const y=y1+(yb-y1)*i/N,q=rad(Math.min(1,(y-y1)/h))-off;l+=`${i?"L":"M"}${n(cx-q)} ${n(y)}`;r=`L${n(cx+q)} ${n(y)}`+r}const qb=rad(Math.min(1,(yb-y1)/h))-off;return `${l}A${n(qb)} ${n(qb*k)} 0 0 0 ${n(cx+qb)} ${n(yb)}${r}Z`};
 const id=nid(),yb=y2-(o.base||3),fill0=y1+h*(o.head!=null?o.head:.12),H=yb-fill0;let y=yb,parts=[];
 layers.forEach(([f,mat,surf])=>{const a=y-H*f;parts.push([a,mat,surf]);y=a});
 const q=yy=>rad(Math.min(1,Math.max(0,(yy-y1)/h)))-wall;
 let g="";for(let i=parts.length-1;i>=0;i--){const [a,mat]=parts[i],w=q(a);
  g+=pa(`M${n(cx-w-3)} ${n(a)}H${n(cx-w)}A${n(w)} ${n(w*k)} 0 0 0 ${n(cx+w)} ${n(a)}H${n(cx+w+3)}V${n(y2+8)}H${n(cx-w-3)}Z`,m(mat));
  if(i<parts.length-1)g+=pa(`M${n(cx-w-3)} ${n(a-1.6)}H${n(cx-w)}A${n(w)} ${n(w*k)} 0 0 0 ${n(cx+w)} ${n(a-1.6)}H${n(cx+w+3)}V${n(a)}H${n(cx+w)}A${n(w)} ${n(w*k)} 0 0 1 ${n(cx-w)} ${n(a)}H${n(cx-w-3)}Z`,m(mat),'opacity=".38"')}
 const last=parts[parts.length-1],ws=last?q(last[0]):0;
 const handle=o.handle?`<g>${ln(o.handle,"#8FA2B1",5.4,'opacity=".75"')}${ln(o.handle,"#EEF4F8",3.8)}${ln(o.handle,"#fff",1.2,'transform="translate(-.8 -.8)"')}</g>`:"";
 return `${o.shadow===0?"":sh(cx,y2+(o.sy!=null?o.sy:2),r2*1.7,o.shy||r2*.24)}${o.saucer||""}${handle}<defs><clipPath id="${id}"><path d="${outline(wall,yb)}"/></clipPath></defs>
  ${pa(outline(0,y2),"#EAF2F7",'opacity=".42"')}<g clip-path="url(#${id})">${g}${o.inside||""}</g>${last?el(cx,last[0],ws,ws*k,last[2]):""}${o.over||""}
  ${pa(outline(0,y2),m("Glass"),'stroke="#8FA2B1" stroke-opacity=".55" stroke-width=".9"')}
  ${ln(`M${n(cx-rad(.12)+4.4)} ${n(y1+h*.14)}L${n(cx-rad(bowl?.52:.8)+4.8)} ${n(y1+h*(bowl?.52:.8))}`,"#fff",2.2,'opacity=".6"')}${el(cx,y1,r1-.4,(r1-.4)*k,"none",'stroke="#fff" stroke-width="1.7" opacity=".9"')}${el(cx,y1,r1,r1*k,"none",'stroke="#8FA2B1" stroke-width=".7" opacity=".6"')}`}
function ice(list,sz=11){return list.map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})">${re(-sz/2,-sz/2,sz,sz,2.4,m("Ice"),'opacity=".82"')}${ln(`M${-sz/2+2.4} ${sz/2-3}V${-sz/2+2.4}H${sz/2-3}`,"#fff",1.2,'opacity=".9"')}</g>`).join("")}
const LAY={esp:["Coffee",m("Crema")],milk:["Latte","#F0DABB"],foam:["Foam",m("FoamTop")],water:["Long","#A9713F"],choc:["Choc","#5A3120"],ice:["Ice","#E6F4FA"],cream:["Cream","#FFF6E2"],filter:["Filter","#6B3F22"],matcha:["Matcha","#C5D998"],chai:["Chai","#E3C194"],tea:["Tea","#D29A5C"],syrup:["Syrup","#E3AE63"],oat:["Milk","#FFFBF3"]};
const SHAPE={demi:[21,56,12,90,1],small:[27,49,15,91,1],cup:[36,45,18,93,1],mug:[27,30,25,97],glass:[25,42,20,97],togo:[26,22,20,98],tall:[20,16,15.5,99]};
const HAND={demi:"M119 62c12-2 12 16-2 16",small:"M125 57c14-2 14 21-3 21",cup:"M134 53c16-2 15 25-5 25",mug:"M127 42c17-2 17 36-1 36"};
function drink(d){const s=SHAPE[d.cup]||SHAPE.cup,cold=/^Affogato/.test(d.n)||d.L.some(l=>l[2]==="ice"),sau=["demi","small","cup"].includes(d.cup),b=s[3],rx=s[0]*1.75;
 const L=d.L.filter(l=>l[2]!=="ice").map(([,f,c])=>[f,LAY[c][0],LAY[c][1]]),iced=d.L.some(l=>l[2]==="ice");
 if(iced){const tot=L.reduce((a,l)=>a+l[0],0);L.forEach(l=>l[0]/=tot)}
 const saucer=sau?sh(100,b+6,rx*1.12,6)+el(100,b+3.8,rx,rx*.125,"#B4BDC7")+el(100,b+2.4,rx,rx*.12,m("Plate"))+el(100,b+1.8,s[2]*1.5,s[2]*.17,"#AEB7C1",'opacity=".45"'):"";
 const o={handle:HAND[d.cup],saucer,shadow:sau?0:1,sy:2,k:.15,head:cold?.1:.11};
 if(iced)o.inside=ice([[93,36,14],[107,41,-14],[94,52,30],[107,58,6]]);
 if(/^Affogato/.test(d.n))return `<svg class="cupS" viewBox="32 6 136 102" aria-hidden="true">${vessel(100,s,[[.46,"Coffee",m("Crema")]],{...o,over:`${ci(100,54,18.5,m("Cream"))}${pa("M81 60c3-3 5 1 8-1s5 2 8 0 5 2 8 0 5 2 8 0 5-1 6 1c0 6-6 12-19 12S81 66 81 60Z","#F3E2BC")}${ci(94,46,4.5,"#fff",'opacity=".55"')}${pa("M85 48C87 34 113 34 115 48C115 54 111.5 53 110.5 50C109 47 107 56 104 56C100.5 56 102.5 49.5 98.5 49.5C95 49.5 96 59 92.5 58C89.5 57 91 50 88.5 50C86.5 50 85 52 85 48Z",m("Coffee"),'opacity=".9"')}${ln("M91 42C94 39 98 38 102 38","#B07A4E",1.6,'opacity=".8"')}`})}</svg>`;
 const top=d.L[d.L.length-1],puffy=top[2]==="foam"&&top[1]>=.3||top[2]==="cream";
 if(puffy){const y=s[1]+(s[3]-3-s[1])*.02+3,r=s[0]-3;o.over=pa(`M${100-r} ${n(y+3)}C${100-r} ${n(y-7)} ${100+r} ${n(y-7)} ${100+r} ${n(y+3)}A${r} ${n(r*.15)} 0 0 1 ${100-r} ${n(y+3)}Z`,m("FoamTop"))}
 return `<svg class="cupS" viewBox="32 6 136 102" aria-hidden="true">${vessel(100,s,L,o)}${cold?"":steam(100,s[1]-7,s[1]<24?9:14)}</svg>`}
window.CLART={drink};
})();
