/* Café Lab Business: a code on the manager's part, for a phone or tablet that baristas use too.
   Loaded before app.js. The manager picks 4 or 6 digits. While it is locked the app is the barista view;
   "Manager" asks for the code. It locks by itself after 5 minutes without a touch and when the app is closed.
   The code belongs to this device only: it is never synced (every barista can read the café's data, and a short
   code is quickly guessed from its hash). It keeps people out of the screens, not out of the browser's own tools:
   what a barista's own login may do is decided by firestore.rules. */
const LOCK_IDLE=5*60000,LOCK_SIZES=[4,6],LOCK_ROUNDS=200000;
const lockKey=()=>"clbLock:"+ACCOUNT.uid;
const isOwnerHere=()=>!!ACCOUNT.uid&&IS_OWNER&&!DEMO;
// null: no lock. A damaged one stays locked (n:0) and opens with the password.
function lockGet(){if(!isOwnerHere())return null;let s=null;try{s=localStorage.getItem(lockKey())}catch(e){}if(s==null)return null;
 try{const o=JSON.parse(s);if(o&&LOCK_SIZES.includes(o.n)&&/^[0-9a-f]{32}$/.test(o.s)&&/^[0-9a-f]{64}$/.test(o.h))return {n:o.n,s:o.s,h:o.h,bad:Number.isInteger(o.bad)&&o.bad>0?o.bad:0,until:Number.isFinite(o.until)?o.until:0}}catch(e){}
 return {n:0}}
const lockPut=o=>localStorage.setItem(lockKey(),JSON.stringify(o));
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function lockHash(code,salt){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(code),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode(salt),iterations:LOCK_ROUNDS},k,256))}
// 0000, 1234 and 4321 are the first ones anybody tries
const weakCode=c=>{const d=[...c].map(Number),steps=new Set(d.slice(1).map((x,i)=>x-d[i]));return steps.size===1&&[0,1,-1].includes([...steps][0])};

/* open or locked: "open" lasts while this window is used, and survives a reload (an update) but not closing the app */
let lockUsed=Date.now(),lockWrote=0;
function lockMark(){lockWrote=lockUsed=Date.now();try{sessionStorage.setItem("clbOpen",ACCOUNT.uid+"|"+lockUsed)}catch(e){}}
function lockFresh(){try{const [u,t]=(sessionStorage.getItem("clbOpen")||"").split("|"),ago=Date.now()-t;return u===ACCOUNT.uid&&ago>=0&&ago<LOCK_IDLE}catch(e){return false}}
// before the first screen is drawn
function lockStart(){if(S.role!=="boss"||!lockGet())return;if(lockFresh())lockMark();else{S.role="trainee";S.section=null}}
function lockNow(){try{sessionStorage.removeItem("clbOpen")}catch(e){}
 const skip=document.querySelector('#tourBox [data-tour="skip"]');if(skip)skip.click();document.querySelectorAll("dialog[open]").forEach(d=>d.close());
 slDone=null;slPw="";S.role="trainee";if(!(shotT&&S.section==="dial"))S.section=null;go()} // a running shot timer goes on
const lockDue=()=>!!window.__clbOK&&S.role==="boss"&&Date.now()-lockUsed>=LOCK_IDLE&&!!lockGet();
function lockTouch(){if(!window.__clbOK)return;if(lockDue())return lockNow();lockUsed=Date.now();if(S.role==="boss"&&lockUsed-lockWrote>5000&&lockGet())lockMark()}
// (not "scroll": a sync update scrolls by itself, and would keep a forgotten tablet open)
["pointerdown","keydown"].forEach(n=>addEventListener(n,e=>{if(lockDue()){e.preventDefault();e.stopPropagation()}lockTouch()},true));
addEventListener("wheel",lockTouch,{capture:true,passive:true});
setInterval(()=>{if(lockDue())lockNow()},5000);
["visibilitychange","pageshow"].forEach(n=>addEventListener(n,()=>{if(!document.hidden&&lockDue())lockNow()},true));
function enterManager(section){lockMark();S.role="boss";S.section=section||null;go()}

/* ---------- the windows ---------- */
const lockInput=(id,n,label)=>`<label class="field"><span>${label}</span><input id="${id}" class="lockIn num" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="${n}" autocomplete="off"></label>`;
const digitsOnly=i=>{const v=i.value.replace(/\D/g,"");if(v!==i.value)i.value=v};
const lockFail=(m)=>{const e=$("#lkErr");if(e){e.textContent=m;e.hidden=false}};
// ask for the code, then do next()
function askCode(next){const l=lockGet();if(!l)return next();if(!l.n)return askPassword(next);
 openDlg("",`<h2>🔒 ${T3("Manager code","Managercode","Código do gerente")}</h2><form id="lkForm" class="lockForm" novalidate>${lockInput("lkCode",l.n,T3(`Type your ${l.n} digits`,`Typ je ${l.n} cijfers`,`Escreve os teus ${l.n} dígitos`))}
 <p class="hint badT" id="lkErr" role="alert" hidden></p><button class="btn" type="submit">${T3("Open","Openen","Abrir")}</button><button type="button" class="linkBtn rListEd" id="lkForgot">${T3("Forgot the code?","Code vergeten?","Esqueceste o código?")}</button></form>`);
 const f=$("#lkForm"),i=$("#lkCode");let busy=false;i.focus();$("#lkForgot").onclick=()=>askPassword(next);
 const go1=async()=>{if(busy||i.value.length<l.n)return;busy=true;const code=i.value,c=lockGet();
  try{if(!c||!c.n)return askCode(next);
   const left=Math.min(c.until-Date.now(),300000);if(left>0){i.value="";return lockFail(T3(`Too many wrong codes. Try again in ${Math.ceil(left/1000)} seconds.`,`Te vaak een verkeerde code. Probeer het over ${Math.ceil(left/1000)} seconden opnieuw.`,`Demasiados códigos errados. Tenta outra vez daqui a ${Math.ceil(left/1000)} segundos.`))}
   // count the try before checking it, so closing the app doesn't give free tries. From the 5th on: 30 seconds, then up to 5 minutes
   const bad=c.bad+1;lockPut({...c,bad,until:bad>=5?Date.now()+Math.min(300000,30000*2**Math.min(bad-5,4)):0});
   const good=await lockHash(code,c.s)===c.h;
   if(good)lockPut({...c,bad:0,until:0});
   if(!f.isConnected||!dlg.open)return; // closed while checking
   if(good){dlg.close();return next()}
   i.value="";lockFail(T3("That code isn't right.","Die code klopt niet.","Esse código não está certo."));i.focus()}
  catch(e){lockFail(authMsg(e))}finally{busy=false}};
 i.oninput=()=>{digitsOnly(i);$("#lkErr").hidden=true;go1()};f.onsubmit=e=>{e.preventDefault();go1()}}
// forgotten: the manager's own password opens it and takes the code off
function askPassword(next){openDlg("",`<h2>${T3("Forgot the code?","Code vergeten?","Esqueceste o código?")}</h2><p class="hint">${T3("Type the password you sign in with. This takes the code off, so you can choose a new one. You need internet for this.","Typ het wachtwoord waarmee je inlogt. De code gaat er dan af, zodat je een nieuwe kunt kiezen. Hiervoor heb je internet nodig.","Escreve a palavra-passe com que entras. O código é retirado, para poderes escolher um novo. Precisas de internet.")}</p>
 <form id="lkForm" class="lockForm" novalidate><label class="field"><span>${T3("Your manager password","Je managerwachtwoord","A tua palavra-passe de gerente")}</span><input id="lkPw" type="password" autocomplete="off"></label><p class="hint badT" id="lkErr" role="alert" hidden></p><button class="btn" type="submit" id="lkGo">${T3("Take the code off","Code verwijderen","Retirar o código")}</button></form>`);
 const f=$("#lkForm"),i=$("#lkPw"),b=$("#lkGo");i.focus();
 f.onsubmit=async e=>{e.preventDefault();if(!i.value||b.disabled)return;b.disabled=true;$("#lkErr").hidden=true;
  try{const C=await cloudReady();await C.checkPassword(i.value);if(!f.isConnected||!dlg.open)return;localStorage.removeItem(lockKey());dlg.close();enterManager("setup");setTimeout(setCode,0)}
  catch(x){if(!f.isConnected)return;b.disabled=false;i.value="";lockFail(/invalid-credential|wrong-password/.test(String(x&&x.code))?T3("That password isn't right.","Dat wachtwoord klopt niet.","Essa palavra-passe não está certa."):authMsg(x))}}}
// choose a (new) code
function setCode(){let n=(lockGet()||{}).n||4;
 const paint=()=>{openDlg("",`<h2>🔒 ${T3("Lock the manager part","Managergedeelte vergrendelen","Bloquear a parte do gerente")}</h2><p class="hint">${T3("For a phone or tablet your baristas use too. They keep the barista view; everything of yours asks for this code.","Voor een telefoon of tablet die je barista's ook gebruiken. Zij houden de baristaweergave; alles van jou vraagt om deze code.","Para um telemóvel ou tablet que os teus baristas também usam. Eles ficam com a vista de barista; tudo o que é teu pede este código.")}</p>
 <div class="seg" role="group" aria-label="${T3("Length of the code","Lengte van de code","Tamanho do código")}">${LOCK_SIZES.map(x=>`<button type="button" data-lksize="${x}" aria-pressed="${x===n}">${T3(`${x} digits`,`${x} cijfers`,`${x} dígitos`)}</button>`).join("")}</div>
 <form id="lkForm" class="lockForm" novalidate>${lockInput("lkNew",n,T3("New code","Nieuwe code","Código novo"))}${lockInput("lkNew2",n,T3("Same code again","Nogmaals dezelfde code","O mesmo código outra vez"))}
 <p class="hint badT" id="lkErr" role="alert" hidden></p><button class="btn" type="submit" id="lkGo">${T3("Save the code","Code opslaan","Guardar o código")}</button></form>`);
 const a=$("#lkNew"),b=$("#lkNew2");a.focus();
 a.oninput=()=>{digitsOnly(a);$("#lkErr").hidden=true;if(a.value.length===n)b.focus()};b.oninput=()=>{digitsOnly(b);$("#lkErr").hidden=true};
 document.querySelectorAll("[data-lksize]").forEach(x=>x.onclick=()=>{n=+x.dataset.lksize;paint()});
 $("#lkForm").onsubmit=async e=>{e.preventDefault();const c=a.value,go1=$("#lkGo");
  if(c.length!==n)return lockFail(T3(`Type ${n} digits.`,`Typ ${n} cijfers.`,`Escreve ${n} dígitos.`));
  if(weakCode(c))return lockFail(T3("That one is easy to guess. Choose another code.","Die is makkelijk te raden. Kies een andere code.","Esse é fácil de adivinhar. Escolhe outro código."));
  if(c!==b.value){b.value="";b.focus();return lockFail(T3("The two codes are not the same.","De twee codes zijn niet hetzelfde.","Os dois códigos não são iguais."))}
  if(!isOwnerHere())return;go1.disabled=true;
  try{const s=hex(crypto.getRandomValues(new Uint8Array(16)));lockPut({n,s,h:await lockHash(c,s),bad:0,until:0});lockMark();dlg.close();go();toast(T3("The code is on","De code staat aan","O código está ativo"))}
  catch(x){go1.disabled=false;lockFail(authMsg(x))}}};
 paint()}

/* ---------- where it shows ---------- */
function lockPanel(){const l=lockGet();return `<div class="teamBox" id="lockBox"><h3 style="margin:12px 0 4px">🔒 ${T3("Manager code","Managercode","Código do gerente")}</h3><p class="hint" style="margin:0 0 8px">${l?(l.n?`<b>${T3(`On, ${l.n} digits.`,`Aan, ${l.n} cijfers.`,`Ativo, ${l.n} dígitos.`)}</b> `:"")+T3("It locks by itself after 5 minutes without use and when you close the app. The code works on this device only.","Vergrendelt vanzelf na 5 minuten zonder gebruik en als je de app sluit. De code geldt alleen op dit apparaat.","Bloqueia sozinho após 5 minutos sem uso e quando fechas a app. O código vale só neste aparelho."):T3("Do baristas use this phone or tablet too? Put a code of 4 or 6 digits on your part.","Gebruiken barista's deze telefoon of tablet ook? Zet een code van 4 of 6 cijfers op jouw gedeelte.","Os baristas também usam este telemóvel ou tablet? Põe um código de 4 ou 6 dígitos na tua parte.")}</p>
 <div class="row">${l?`<button type="button" class="btn" data-lock="now">${T3("Lock now","Nu vergrendelen","Bloquear agora")}</button><button type="button" class="ghost" data-lock="change">${T3("Change the code","Code wijzigen","Mudar o código")}</button><button type="button" class="ghost" data-lock="off">${T3("Switch off","Uitzetten","Desativar")}</button>`:`<button type="button" class="btn" data-lock="change">${T3("Set a code","Code instellen","Definir um código")}</button>`}</div></div>`}
// what the account screen shows on a locked device: nothing of the manager's account
const lockedPanel=()=>`<div class="panel" id="acctPanel"><h3 style="margin-top:0">🔒 ${T3("The manager's account","Het account van de manager","A conta do gerente")}</h3><p class="hint">${T3("This device is signed in by the manager. The account and its settings open with the manager code.","Op dit apparaat is de manager ingelogd. Het account en de instellingen openen met de managercode.","Neste aparelho entrou o gerente. A conta e as definições abrem com o código do gerente.")}</p><div class="row"><button type="button" class="btn" data-role="boss">${T3("Open with the code","Openen met de code","Abrir com o código")}</button></div>${legalPanel()}</div>`;
// the button in the header: lock now, or choose a code first
function paintLockBtn(){const b=$("#lockBtn");if(!b)return;b.hidden=!(isOwnerHere()&&S.role==="boss");if(b.hidden)return;const l=!!lockGet(),t=l?T3("Lock the manager part now","Managergedeelte nu vergrendelen","Bloquear já a parte do gerente"):T3("Put a code on the manager part","Code op het managergedeelte zetten","Pôr um código na parte do gerente");
 b.textContent=l?"🔒":"🔓";b.dataset.lock=l?"now":"change";b.setAttribute("aria-label",t);b.title=t}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-lock]");if(!b||!isOwnerHere()||S.role!=="boss")return;const a=b.dataset.lock;
 if(a==="now"&&lockGet())lockNow();else if(a==="change")askCode(setCode);
 else if(a==="off")askCode(()=>{localStorage.removeItem(lockKey());go();toast(T3("The code is off","De code staat uit","O código está desativado"))})});
