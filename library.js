// Café Lab library: history, traditions, brew methods, decaf, pre-ground, lessons, glossary, myths.
// The texts live in lib/*.js (English, Portuguese, Dutch; other languages: lang.js) and load the first time a section is opened.
(function(){
"use strict";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=u=>/^https:\/\//i.test(String(u||""))?String(u):"";
let LANG="en";
const L=x=>x==null?"":typeof x==="object"?(x[LANG]||XL.tx(LANG,x.en)||""):String(x);
const t=x=>esc(L(x));
const U=(en,pt,nl)=>esc(LANG==="pt"?pt:LANG==="nl"?nl:XL.tx(LANG,en));
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${(window.IC||{})[n]||""}</svg>`;
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

// ---------- data loading
const got={};
const release=()=>{const v=document.documentElement.dataset.release;return v?"?v="+v:""}; // sw.js: never an older copy from the browser's memory
function need(file){return got[file]||(got[file]=new Promise((ok,no)=>{const s=document.createElement("script");s.src="lib/"+file+".js"+release();s.onload=()=>ok();s.onerror=()=>{delete got[file];s.remove();no(new Error("load"))};document.head.appendChild(s)}))}
const D=()=>window.LIB||{};
const K=()=>window.KNOW||{topics:[],origins:[],world:[],facts:[],icons:[]};

// ---------- sections
const SECS=[
 {id:"basics",ic:"book",name:["The basics","O essencial","De basis"],sub:["Plant, processing, roasting, freshness","Planta, processamento, torra, frescura","Plant, verwerking, branden, versheid"]},
 {id:"methods",ic:"dripper",files:["methods"],name:["Brew and dial in","Preparar e afinar","Zetten en instellen"],sub:["Every brewer: recipe, levers, fixes","Cada método: receita, ajustes, soluções","Elke methode: recept, knoppen, oplossingen"]},
 {id:"trad",ic:"globe",files:["trad"],name:["Coffee traditions","Tradições do café","Koffietradities"],sub:["How the world makes and orders coffee","Como o mundo prepara e pede café","Hoe de wereld koffie zet en bestelt"]},
 {id:"history",ic:"clock",files:["history"],name:["History","História","Geschiedenis"],sub:["From Ethiopian forests to your cup","Das florestas da Etiópia à tua chávena","Van Ethiopische bossen tot je kopje"]},
 {id:"decaf",ic:"leaf",files:["decaf"],name:["Decaf","Descafeinado","Cafeïnevrij"],sub:["How each process works and what to buy","Como funciona cada processo e o que comprar","Hoe elk proces werkt en wat je koopt"]},
 {id:"preground",ic:"bag",files:["preground"],name:["Pre-ground coffee","Café já moído","Gemalen koffie"],sub:["Get the most from the pack you have","Tira o máximo do pacote que tens","Haal het meeste uit je pak"]},
 {id:"learn",ic:"cap",files:["learn"],name:["Deep dives","Aprofundar","Verdieping"],sub:["Science, tasting, farming, ethics, health","Ciência, prova, cultivo, ética, saúde","Wetenschap, proeven, teelt, ethiek, gezondheid"]},
 {id:"rare",ic:"star",files:["methods"],name:["Rare and famous coffees","Cafés raros e famosos","Zeldzame en beroemde koffies"],sub:["What they are and whether to buy them","O que são e se valem a compra","Wat ze zijn en of je ze moet kopen"]},
 {id:"origins",ic:"bean",name:["Growing countries","Países produtores","Koffielanden"],sub:["What each origin tastes like","A que sabe cada origem","Hoe elke herkomst smaakt"]},
 {id:"words",ic:"notebook",files:["words"],name:["Glossary","Glossário","Woordenlijst"],sub:["Every coffee word, explained","Todas as palavras do café, explicadas","Elk koffiewoord uitgelegd"]},
 {id:"myths",ic:"info",files:["words","history","decaf"],name:["Myths and facts","Mitos e factos","Fabels en feiten"],sub:["What people say, and what is true","O que se diz e o que é verdade","Wat men zegt en wat klopt"]},
 {id:"facts",ic:"sun",name:["Fun facts","Curiosidades","Weetjes"],sub:["Small things worth knowing","Pequenas coisas que vale a pena saber","Kleine dingen om te weten"]}
];
const secById=id=>SECS.find(s=>s.id===id);
const nm=a=>U(a[0],a[1],a[2]);

// ---------- shared pieces
const srcHTML=src=>{const xs=(src||[]).filter(s=>Array.isArray(s)&&url(s[1]));return xs.length?`<div class="lbSrc"><b>${U("Sources","Fontes","Bronnen")}</b>${xs.map(([n,u])=>`<a href="${esc(url(u))}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join("")}</div>`:""};
const list=(xs,tag)=>xs&&xs.length?`<${tag||"ul"} class="lbList">${xs.map(x=>`<li>${t(x)}</li>`).join("")}</${tag||"ul"}>`:"";
const pairs=(xs,a,b)=>xs&&xs.length?`<div class="lbPairs">${xs.map(([p,f])=>`<div class="lbPair"><b>${t(p)}</b><span>${t(f)}</span></div>`).join("")}</div>`:"";
const factsHTML=xs=>xs&&xs.length?`<div class="lbFacts">${xs.map(([k,v])=>`<div><span>${t(k)}</span><b>${t(v)}</b></div>`).join("")}</div>`:"";
const h3=s=>`<h3 class="lbH">${s}</h3>`;
const head=(title,sub,extra)=>`<h2 id="sheetTitle" class="lbTitle">${title}</h2>${sub?`<p class="lbLead">${sub}</p>`:""}${extra||""}`;
const tags=xs=>xs&&xs.length?`<div class="lbTags">${xs.map(x=>`<span class="pill">${t(x)}</span>`).join("")}</div>`:"";
const FIXN={sour:["Sour, sharp, thin","Azedo, acre, ralo","Zuur, scherp, dun"],bitter:["Bitter, dry","Amargo, seco","Bitter, droog"],weak:["Weak, watery","Fraco, aguado","Slap, waterig"],strong:["Too strong, heavy","Forte demais, pesado","Te sterk, zwaar"],muddy:["Muddy, gritty","Turvo, com borra","Troebel, korrelig"],harsh:["Harsh, burnt","Áspero, queimado","Wrang, verbrand"]};

// ---------- articles
function articleB(it){ // generic article
 let h=head(t(it.title),t(it.sub),tags(it.tags))+factsHTML(it.facts);
 for(const b of it.blocks||[])h+=h3(t(b.h))+(b.p||[]).map(p=>`<p>${t(p)}</p>`).join("")+list(b.ol,"ol")+list(b.ul)+(b.note?`<p class="lbNote">${t(b.note)}</p>`:"")+(b.warn?`<p class="lbWarn">${t(b.warn)}</p>`:"");
 if(it.dial&&it.dial.length)h+=h3(U("If it tastes wrong","Se não sabe bem","Als het niet goed smaakt"))+pairs(it.dial);
 if(it.try)h+=`<p class="lbNote"><b>${U("Try it","Experimenta","Probeer het")}:</b> ${t(it.try)}</p>`;
 if(it.expert)h+=`<p class="lbNote"><b>${U("Going deeper","Mais fundo","Dieper")}:</b> ${t(it.expert)}</p>`;
 if(it.say)h+=`<div class="ksay">${t(it.say)}</div>`;
 if(it.quiz&&it.quiz.length)h+=h3(U("Check yourself","Testa-te","Test jezelf"))+it.quiz.map((q,i)=>`<div class="lbQuiz" data-ok="${+q.ok}"><b>${i+1}. ${t(q.q)}</b><div class="lbOpts">${q.a.map((a,j)=>`<button type="button" class="ghost" data-lq="${j}">${t(a)}</button>`).join("")}</div><p class="lbWhy" hidden>${t(q.why)}</p></div>`).join("");
 return h+srcHTML(it.src)}
function articleTrad(it){const r=it.recipe||{},canBrew=it.method&&typeof window.LIB_BREW==="function"&&window.LIB_BREW(it.method,true);
 let h=head(`${esc(it.flag||"")} ${t(it.title)}`,t(it.sub),`<p class="lbMeta">${t(it.country)}${it.local?` · <i lang="und">${esc(it.local)}</i>`:""}</p>`);
 h+=h3(U("The recipe","A receita","Het recept"))+factsHTML([[{en:"Coffee",pt:"Café",nl:"Koffie"},r.coffee],[{en:"Water",pt:"Água",nl:"Water"},r.water],[{en:"Grind",pt:"Moagem",nl:"Maling"},r.grind],[{en:"Roast",pt:"Torra",nl:"Branding"},r.roast],[{en:"Brewer",pt:"Utensílio",nl:"Zetter"},r.brewer],[{en:"Serve",pt:"Servir",nl:"Serveren"},r.serve]].filter(x=>x[1]));
 if(r.approx)h+=`<p class="lbNote">${U("These are traditional household measures, not an official standard. Treat them as a starting point.","São medidas tradicionais de casa, não uma norma oficial. Usa-as como ponto de partida.","Dit zijn traditionele huishoudmaten, geen officiële norm. Gebruik ze als startpunt.")}</p>`;
 h+=list(r.steps,"ol");
 if(canBrew)h+=`<button type="button" class="lbBrew" data-brew="${esc(it.method)}">${ico("play")}<span>${U("Brew it with the step timer","Prepara com o temporizador passo a passo","Zet het met de stappentimer")}</span></button>`;
 if(it.dial&&it.dial.length)h+=h3(U("Dial it in","Afina","Stel het in"))+pairs(it.dial);
 if(it.order&&it.order.length)h+=h3(U("How to order and drink it","Como pedir e beber","Zo bestel en drink je het"))+list(it.order);
 if(it.facts&&it.facts.length)h+=h3(U("Good to know","Vale a pena saber","Goed om te weten"))+list(it.facts);
 if(it.mistakes&&it.mistakes.length)h+=h3(U("Common mistakes","Erros comuns","Veelgemaakte fouten"))+list(it.mistakes);
 return h+srcHTML(it.src)}
function articleMethod(it){const canBrew=it.method&&typeof window.LIB_BREW==="function"&&window.LIB_BREW(it.method,true);
 let h=head(t(it.title),t(it.sub))+factsHTML(it.facts);
 if(it.target)h+=`<div class="ksay"><b>${U("What you are aiming for","O que procuras","Waar je naartoe wilt")}</b><br>${t(it.target)}</div>`;
 h+=h3(U("Step by step","Passo a passo","Stap voor stap"))+list(it.steps,"ol");
 if(canBrew)h+=`<button type="button" class="lbBrew" data-brew="${esc(it.method)}">${ico("play")}<span>${U("Brew it with the step timer","Prepara com o temporizador passo a passo","Zet het met de stappentimer")}</span></button>`;
 if(it.levers&&it.levers.length)h+=h3(U("What you can change","O que podes mudar","Wat je kunt veranderen"))+pairs(it.levers);
 const fx=Object.keys(FIXN).filter(k=>it.fix&&it.fix[k]&&it.fix[k].length);
 if(fx.length)h+=h3(U("Dial it in: fix by taste","Afina: corrige pelo sabor","Instellen: los op naar smaak"))+fx.map(k=>`<div class="lbFix"><b>${nm(FIXN[k])}</b>${list(it.fix[k])}</div>`).join("");
 if(it.preground&&it.preground.length)h+=h3(U("With pre-ground coffee","Com café já moído","Met gemalen koffie"))+list(it.preground);
 if(it.mistakes&&it.mistakes.length)h+=h3(U("Common mistakes","Erros comuns","Veelgemaakte fouten"))+list(it.mistakes);
 if(it.safety&&it.safety.length)h+=h3(U("Safety","Segurança","Veiligheid"))+`<div class="lbWarn">${list(it.safety)}</div>`;
 return h+srcHTML(it.src)}
function articleRare(it){return head(t(it.title),t(it.sub))+h3(U("What it is","O que é","Wat het is"))+`<p>${t(it.what)}</p>`+h3(U("How to brew it","Como preparar","Zo zet je het"))+`<p>${t(it.brew)}</p>`+(it.caution?`<p class="lbWarn">${t(it.caution)}</p>`:"")+srcHTML(it.src)}
function articleTopic(i){const k=K(),tp=k.topics[i];if(!tp)return "";return head(t(tp[0]),t(tp[1]))+list(tp[2])+`<div class="ksay"><b>${U("Say it like an expert","Diz como um especialista","Zeg het als een expert")}</b><br>${t(tp[3])}</div>`}

// ---------- lists
const card=(attrs,icon,title,sub,more)=>`<button type="button" class="kcard lbCard" ${attrs}>${icon?`<span class="lbCi" aria-hidden="true">${icon}</span>`:""}<span class="lbCt"><b>${title}</b>${sub?`<small>${sub}</small>`:""}</span>${more?`<span class="kmore">${more}</span>`:""}</button>`;
const chips=(name,opts,cur)=>`<div class="kchips">${opts.map(([k,l])=>`<button type="button" class="kchip" data-${name}="${esc(k)}" aria-pressed="${cur===k}">${l}</button>`).join("")}</div>`;
const searchBox=(q,ph)=>`<label class="lbSearch">${ico("search")}<input type="search" data-lbq value="${esc(q||"")}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="search"></label>`;
const REG=[["all",["All","Tudo","Alles"]],["europe",["Europe","Europa","Europa"]],["middleeast",["Middle East","Médio Oriente","Midden-Oosten"]],["africa",["Africa","África","Afrika"]],["asia",["Asia","Ásia","Azië"]],["americas",["Americas","Américas","Amerika"]],["oceania",["Oceania","Oceânia","Oceanië"]]];
const TAGS=[["all",["All","Tudo","Alles"]],["origin",["Origins","Origens","Oorsprong"]],["trade",["Trade","Comércio","Handel"]],["culture",["Culture","Cultura","Cultuur"]],["technology",["Inventions","Invenções","Uitvindingen"]],["science",["Science","Ciência","Wetenschap"]],["ethics",["Ethics","Ética","Ethiek"]]];
const hay=(...xs)=>norm(xs.map(x=>x&&typeof x==="object"?[x.en,x.pt,x.nl,XL.tx(LANG,x.en)].join(" "):x||"").join(" "));
const none=()=>`<p class="hint">${U("Nothing matches. Try another word.","Nada corresponde. Tenta outra palavra.","Niets gevonden. Probeer een ander woord.")}</p>`;
const myths=xs=>`<div class="lbMyths">${xs.map(m=>`<div class="lbMyth"><p class="lbM"><span class="pill">${U("Myth","Mito","Fabel")}</span>${t(m.m)}</p><p class="lbT"><span class="pill good">${U("Fact","Facto","Feit")}</span>${t(m.t)}</p></div>`).join("")}</div>`;

function body(st){const d=D(),k=K(),q=norm(st.q||"");
 switch(st.sec){
 case "basics":return `<div class="kgrid">${k.topics.map((tp,i)=>card(`data-art="topic:${i}"`,k.icons[i]||"",t(tp[0]),t(tp[1]),U("Read","Ler","Lezen")+" →")).join("")}</div>`;
 case "origins":{const regs=[["all",["All","Tudo","Alles"]],["africa",["Africa & Arabia","África e Arábia","Afrika & Arabië"]],["americas",["The Americas","Américas","Amerika"]],["asia",["Asia & Pacific","Ásia e Pacífico","Azië & Pacific"]]],r=st.reg||"all";
  return chips("reg",regs.map(([a,b])=>[a,nm(b)]),r)+`<div class="kgrid">${k.origins.filter(o=>r==="all"||o[1]===r).map(o=>`<div class="kcard"><b>${esc(LANG==="nl"?o[4]:XL.tx(LANG,o[0]))}</b><span>${t(o[2])}</span><small>${t(o[3])}</small></div>`).join("")}</div>`}
 case "facts":return `<ul class="kfacts">${k.facts.map(f=>`<li>${t(f)}</li>`).join("")}</ul>`;
 case "trad":{const r=st.reg||"all",xs=(d.trad?.items||[]).filter(x=>(r==="all"||x.region===r)&&(!q||hay(x.title,x.country,x.local,x.sub).includes(q))).sort((a,b)=>L(a.country).localeCompare(L(b.country),LANG));
  return searchBox(st.q,U("Search a country or a drink","Procura um país ou uma bebida","Zoek een land of een drankje"))+chips("reg",REG.map(([a,b])=>[a,nm(b)]),r)+`<div class="kgrid" data-res>${xs.length?xs.map(x=>card(`data-art="trad:${esc(x.id)}"`,`<span class="lbFlag">${esc(x.flag||"")}</span>`,t(x.title),`${t(x.country)}${x.local?` · ${esc(x.local)}`:""}`,"")).join(""):none()}</div>`}
 case "methods":{const xs=d.methods?.items||[],g=d.methods?.grinds||[];
  return `<p class="lbLead">${U("Pick how you brew. Each guide gives the standard recipe, what each change does, and what to try when the cup is sour, bitter, weak or too strong.","Escolhe como preparas. Cada guia dá a receita de base, o que cada alteração faz e o que tentar quando a chávena sai azeda, amarga, fraca ou forte demais.","Kies hoe je zet. Elke gids geeft het basisrecept, wat elke aanpassing doet en wat je probeert als het kopje zuur, bitter, slap of te sterk is.")}</p><div class="kgrid">${xs.map(x=>card(`data-art="methods:${esc(x.id)}"`,x.method&&window.MI2&&window.MI2[x.method]?`<svg viewBox="0 0 48 48" class="jico">${window.MI2[x.method]}</svg>`:ico("dripper"),t(x.title),t(x.sub),"")).join("")}</div>`+(g.length?h3(U("Grind names on the pack","Nomes de moagem no pacote","Malingnamen op het pak"))+`<div class="lbPairs">${g.map(x=>`<div class="lbPair"><b>${esc(x.term)}</b><span>${t(x.meaning).replace(/\.$/,"")}. ${t(x.fits)} <i>(${t(x.country)})</i></span></div>`).join("")}</div>`:"")}
 case "rare":return `<div class="kgrid">${(d.methods?.rare||[]).map(x=>card(`data-art="rare:${esc(x.id)}"`,ico("star"),t(x.title),t(x.sub),"")).join("")}</div>`;
 case "history":{const tab=st.tab||"time",H=d.history||{},tabs=[["time",U("Timeline","Cronologia","Tijdlijn")],["stories",U("Stories","Histórias","Verhalen")],["inv",U("Inventions","Invenções","Uitvindingen")]];
  if(tab==="time"){const tg=st.tag||"all",xs=(H.timeline||[]).filter(x=>tg==="all"||x.tag===tg);
   return chips("tab",tabs,tab)+chips("tag",TAGS.map(([a,b])=>[a,nm(b)]),tg)+`<ol class="lbTime">${xs.map(x=>`<li><span class="lbY num">${t(x.y)}</span><div><b>${t(x.h||x.t)}</b>${x.legend?` <span class="pill">${U("Legend","Lenda","Legende")}</span>`:""}${x.h?`<p>${t(x.t)}</p>`:""}</div></li>`).join("")}</ol>`}
  const xs=(H.items||[]).filter(x=>(tab==="inv")===!!x.inv);
  return chips("tab",tabs,tab)+`<div class="kgrid">${xs.map(x=>card(`data-art="history:${esc(x.id)}"`,ico(tab==="inv"?"settings":"book"),t(x.title),t(x.sub),"")).join("")}</div>`}
 case "words":{const xs=(d.words?.terms||[]).filter(x=>!q||hay(x.w,x.d).includes(q));
  return searchBox(st.q,U("Search a word","Procura uma palavra","Zoek een woord"))+`<dl class="lbTerms" data-res>${xs.length?xs.map(x=>`<div><dt>${t(x.w)}</dt><dd>${t(x.d)}</dd></div>`).join(""):none()}</dl>`}
 case "myths":return myths([...(d.words?.myths||[]),...(d.history?.myths||[]),...(d.decaf?.myths||[])]);
 default:{const S=d[st.sec]||{},its=S.items||[],groups=[...new Set(its.map(x=>L(x.group)).filter(Boolean))],g=st.grp||"all",xs=its.filter(x=>g==="all"||L(x.group)===g);
  return (S.intro?`<p class="lbLead">${t(S.intro)}</p>`:"")+(groups.length>1?chips("grp",[["all",U("All","Tudo","Alles")],...groups.map(x=>[x,esc(x)])],g):"")+`<div class="kgrid">${xs.map(x=>card(`data-art="${esc(st.sec)}:${esc(x.id)}"`,ico(secById(st.sec)?.ic||"book"),t(x.title),t(x.sub),"")).join("")}</div>`+(S.timeline&&S.timeline.length?h3(U("Timeline","Cronologia","Tijdlijn"))+`<ol class="lbTime">${S.timeline.map(x=>`<li><span class="lbY num">${t(x.y)}</span><div>${x.h?`<b>${t(x.h)}</b><p>${t(x.t)}</p>`:`<p>${t(x.t)}</p>`}</div></li>`).join("")}</ol>`:"")}
 }}
function article(ref){const [sec,id]=String(ref).split(/:(.*)/s),d=D();
 if(sec==="topic")return articleTopic(+id);
 if(sec==="trad"){const it=(d.trad?.items||[]).find(x=>x.id===id);return it?articleTrad(it):""}
 if(sec==="methods"){const it=(d.methods?.items||[]).find(x=>x.id===id);return it?articleMethod(it):""}
 if(sec==="rare"){const it=(d.methods?.rare||[]).find(x=>x.id===id);return it?articleRare(it):""}
 const it=(d[sec]?.items||[]).find(x=>x.id===id);return it?articleB(it):""}

// ---------- hub
function hub(){const hide=Array.isArray(window.LIB_HIDE)?window.LIB_HIDE:[];return `<div class="lbHub">${SECS.filter(s=>!hide.includes(s.id)).map(s=>`<button type="button" class="lbTile" data-sec="${s.id}">${ico(s.ic)}<b>${nm(s.name)}</b><small>${nm(s.sub)}</small></button>`).join("")}</div>`}
function draw(host){const st=host._lb,s=secById(st.sec);
 if(!s){host.innerHTML=hub();return}
 const top=`<div class="lbTop"><button type="button" class="kchip" data-sec="">← ${U("All topics","Todos os temas","Alle onderwerpen")}</button><h3>${nm(s.name)}</h3></div>`;
 const files=s.files||[];
 if(files.some(f=>!got[f]||got[f]._done!==true)){host.innerHTML=top+`<p class="hint lbWait">${U("Loading…","A carregar…","Laden…")}</p>`;
  Promise.all(files.map(f=>need(f).then(()=>{got[f]._done=true}))).then(()=>{if(host._lb===st&&st.sec===s.id)draw(host)},()=>{if(host._lb===st)host.innerHTML=top+`<p class="hint">${U("This part could not be loaded. Check your connection and try again.","Não foi possível carregar esta parte. Verifica a ligação e tenta outra vez.","Dit deel kon niet laden. Controleer je verbinding en probeer opnieuw.")}</p><button type="button" class="ghost" data-sec="${s.id}">${U("Try again","Tentar outra vez","Opnieuw proberen")}</button>`});return}
 host.innerHTML=top+`<div data-body>${body(st)}</div>`}

window.renderLibrary=function(host,lang,open,sec){LANG=window.XL&&XL.known(lang)?lang:"en";host._lb={sec:sec||host._lb?.sec||"",q:"",open};host.classList.add("lb");draw(host);
 if(host._lbWired)return;host._lbWired=true;
 host.addEventListener("click",e=>{const a=e.target.closest("[data-sec],[data-art],[data-reg],[data-tab],[data-tag],[data-grp]");if(!a||!host.contains(a))return;const st=host._lb,d=a.dataset;
  if("sec" in d){host._lb={sec:d.sec,q:"",open:st.open};draw(host);host.scrollIntoView({block:"start",behavior:"auto"});return}
  if(d.art){const h=article(d.art);if(h)st.open(`<div class="lb lbArt">${h}</div>`);return}
  if(d.reg)st.reg=d.reg;if(d.tab)st.tab=d.tab;if(d.tag)st.tag=d.tag;if(d.grp)st.grp=d.grp;draw(host)});
 host.addEventListener("input",e=>{if(!e.target.matches("[data-lbq]"))return;const st=host._lb;st.q=e.target.value;const tmp=document.createElement("div");tmp.innerHTML=body(st);const a=host.querySelector("[data-res]"),b=tmp.querySelector("[data-res]");if(a&&b)a.innerHTML=b.innerHTML})};
// open one article straight away (used by hints elsewhere in the app)
window.LIB_OPEN=function(lang,file,ref,open){LANG=window.XL&&XL.known(lang)?lang:"en";return need(file).then(()=>{got[file]._done=true;const h=article(ref);if(h)open(`<div class="lb lbArt">${h}</div>`)}).catch(()=>{})};
// fixes for one brewer and one complaint, in the current language (used after a brew is rated)
window.LIB_FIX=function(lang,method,kind,noGrind){const it=(D().methods?.items||[]).find(x=>x.method===method&&x.fix&&x.fix[kind]&&x.fix[kind].length);if(!it)return [];const l=window.XL&&XL.known(lang)?lang:"en";return it.fix[kind].filter(x=>!noGrind||!/\bgrind|\bground\b/i.test(x.en)).map(x=>x[l]||XL.tx(l,x.en))};
window.LIB_GUIDE=function(method){const it=(D().methods?.items||[]).find(x=>x.method===method);return it?it.id:""};
window.LIB_NEED=f=>need(f).then(()=>{got[f]._done=true});
// quiz answers and the "brew it" button work wherever an article is shown
document.addEventListener("click",e=>{const o=e.target.closest("[data-lq]");if(o){const q=o.closest(".lbQuiz");if(!q||q.dataset.done)return;q.dataset.done="1";const ok=+q.dataset.ok;q.querySelectorAll("[data-lq]").forEach(b=>{b.disabled=true;if(+b.dataset.lq===ok)b.classList.add("ok");else if(b===o)b.classList.add("no")});const w=q.querySelector(".lbWhy");if(w)w.hidden=false;return}
 const b=e.target.closest(".lbBrew[data-brew]");if(b&&typeof window.LIB_BREW==="function")window.LIB_BREW(b.dataset.brew)});
})();
