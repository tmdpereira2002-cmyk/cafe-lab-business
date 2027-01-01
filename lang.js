/* More languages (Italian first). Shared by Café Lab and Café Lab Business: keep this file identical in both.
   English, Portuguese and Dutch are written in the code. Every other language is one file, lang/<code>.js: English text -> translation.
   It is only fetched by someone who uses that language. A text without a translation stays in English (npm run test:lang finds it).
   To add a language: a line in LIST, a file in lang/ (copy lang/it.js), the file in SHELL in sw.js, a button in the language menu (index.html),
   and a section in the legal pages.
   In a lang file {0}, {1} stand for the parts that change ("Delete {0}?"), {0:o|i} writes "o" when that part is empty and "i" when it is not
   (English "step{0}" with an s for more than one), and {} stands for an amount such as 250 ml. */
(function(){
 const LIST={it:{name:"Italiano",html:"it",loc:"it-IT"}};Object.setPrototypeOf(LIST,null);
 const me=document.currentScript,src=me&&me.src||"",store=me&&me.dataset.store||"setup";
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),none=()=>Object.create(null);
 const packs=none(),later=new Set(),busy=none();
 for(const l in LIST)packs[l]={D:none(),RX:[],T:none(),Q:x=>x,tpl:[],on:false};
 // {0} templates become patterns, the most specific first. One with hardly any words of its own would fit everything, so it is only used whole.
 const quote=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 function template(en,to){const lit=en.replace(/\{\d+\}/g,"").replace(/[^\p{L}]/gu,"").length;if(lit<2)return null;const ids=[],parts=en.split(/\{(\d+)\}/);let re="^";
  parts.forEach((p,i)=>{if(i%2){const at=ids.indexOf(p);if(at<0){ids.push(p);re+="([\\s\\S]*?)"}else re+="\\"+(at+1)}else re+=quote(p)});
  return {re:new RegExp(re+"$"),ids,to,lit,head:parts[0],tail:parts[parts.length-1]}}
 function add(l,p){const P=packs[l];if(!P||P.on)return;Object.assign(P.D,p.D);Object.assign(P.T,p.T);P.Q=p.Q;
  for(const k in P.D)if(k.includes("{0}")||/\{\d\}/.test(k)){const t=template(k,P.D[k]);if(t)P.tpl.push(t)}P.tpl.sort((a,b)=>b.lit-a.lit);
  const word=x=>own(P.D,x)?P.D[x]:x,part=x=>own(P.D,x)?P.D[x]:P.Q(x);
  for(const [r,to] of p.RX(word,P.Q))P.RX.push([r,typeof to==="function"?to:(...m)=>to.replace(/\$(\d)/g,(x,i)=>m[i]===undefined?"":part(m[i]))]);
  P.on=true;for(const en of later)if(!own(P.D,en)){const x=tx(l,en);if(x!==en)P.D[en]=x}}
 // the translation of one English text, or the text itself
 function tx(l,en,deep=0){const P=packs[l];if(!P||!P.on||typeof en!=="string")return en;if(own(P.D,en))return P.D[en];
  const k=en.trim();if(!k||!/\p{L}/u.test(k))return deep?P.Q(en):en;const edge=x=>en===k?x:en.replace(k,()=>x);
  if(own(P.D,k))return edge(P.D[k]);if(k.length>6000)return en;
  for(const [r,f] of P.RX)if(r.test(k))return edge(k.replace(r,f));
  for(const t of P.tpl){if(!k.startsWith(t.head)||!k.endsWith(t.tail))continue;const m=t.re.exec(k);if(!m)continue;
   return edge(t.to.replace(/\{(\d+)(?::([^|{}]*)\|([^{}]*))?\}/g,(x,i,one,many)=>{const v=m[t.ids.indexOf(i)+1]||"";return one===undefined?(deep<3?tx(l,v,deep+1):v):v?many:one}))}
  return deep?P.Q(en):en}
 // a text that is put together while the app runs: its translation goes into the list, for the texts already on the page
 function reg(en){for(const l in packs){const P=packs[l];if(P.on){if(!own(P.D,en)){const x=tx(l,en);if(x!==en)P.D[en]=x}}else if(later.size<9000)later.add(en)}return en}
 const url=l=>src.replace(/lang\.js(?=$|\?)/,"lang/"+l+".js");
 function load(l){if(!packs[l])return Promise.reject(new Error("language"));if(packs[l].on)return Promise.resolve();
  return busy[l]||(busy[l]=new Promise((ok,no)=>{const s=document.createElement("script");s.src=url(l);s.onload=()=>{delete busy[l];packs[l].on?ok():no(new Error("language"))};s.onerror=()=>{delete busy[l];s.remove();no(new Error("load"))};document.head.append(s)}))}
 // the language of this phone: what was chosen before, otherwise the first one in the phone's list that the app speaks
 const known=l=>l==="en"||l==="pt"||l==="nl"||!!LIST[l];
 function device(){try{for(const x of navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""]){const c=String(x).slice(0,2).toLowerCase();if(known(c))return c}}catch(e){}return "en"}
 function saved(){try{const s=JSON.parse(localStorage.getItem(store==="cafeWork"?"cafeWork:"+(localStorage.getItem("clbActive")||"guest"):store)||"{}");return s&&(store!=="setup"||s.langSet)&&known(s.lang)?s.lang:null}catch(e){return null}}
 window.XL={list:LIST,packs,add,tx,reg,load,known,device,on:l=>!!packs[l]&&packs[l].on,html:l=>LIST[l]?LIST[l].html:l==="pt"?"pt-PT":l||"en",loc:l=>LIST[l]?LIST[l].loc:null};
 // before the rest of the page, so the first screen is already in the right language
 const first=saved()||device();if(LIST[first]&&document.readyState==="loading")document.write('<script src="'+url(first).replace(/[<>"&]/g,"")+'"><\/script>');
})();
