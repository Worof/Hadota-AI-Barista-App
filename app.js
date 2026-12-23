


const CAFE="url:assets/cafe.mp3";
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const f=(s,v={})=>String(s).replace(/\{\{(\w+)\}\}/g,(_,k)=>v[k]??"");
const A=x=>x&&x.ar!==undefined?x.ar:x;
const KEY="hadota.users.v1";
const SID=Math.random().toString(36).slice(2,10),HOLDOUT=0.1;
/* A/B arm: 10% of accounts are a "control" group with no personalisation, so we can measure how much the learning really helps. Set HOLDOUT=0 to switch it off. */
const armOf=u=>{if(!u.arm){let h=0;const k=u.name+"|"+u.createdAt;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;u.arm=(h%100)<HOLDOUT*100?"control":"learner"}return u.arm};
function track(name,props){const u=me(),ev={t:Date.now(),name,sid:SID,arm:u?armOf(u):null,props:props||{}};DB.log=[...(DB.log||[]),ev].slice(-300);try{Backend.track&&Backend.track(ev)}catch(e){}}
const FB_ACT={"too-acidic":"هقلّل الحموضة","not-bright":"هزوّد الحموضة شوية","too-heavy":"هخفّف القوام","too-light":"هقوّي القوام","too-bitter":"هفتّح التحميص","too-pale":"هغمّق التحميص","too-sweet":"هقلّل الحلاوة","not-sweet":"هزوّد الحلاوة","perfect":"هفضل على نفس الخط"};
const PREFTXT={pa:["بتحب الحموضة أهدى","بتحب الحموضة أعلى"],pb:["بتحب القوام أخف","بتحب القوام أتقل"],pr:["التحميص الأفتح أنسبلك","التحميص الأغمق أنسبلك"],ps:["بتحب الحلاوة أقل","بتحب الحلاوة أكتر"]};
function ld(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.users)return d}catch(e){}return{users:{}}}
let DB=ld(),cdb=null,uid=null,posts=[];
function sv(){DB.ts=Date.now();if(typeof ACCT!=="undefined"&&ACCT&&Backend.kind==="supabase"&&me()){clearTimeout(sv.t);sv.t=setTimeout(()=>Backend.saveData(me()).catch(()=>{}),1200)}try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}if(cdb&&uid)cdb.doc("data/users/"+uid+"/profile").set({blob:JSON.stringify(DB)}).catch(()=>{})}
const me=()=>DB.current?DB.users[DB.current]:null,nm=()=>me()?esc(me().name):"يا باشا",rn=()=>me()?me().name:"يا باشا";
/* he asks once whether to speak as to a man or a woman (u.g: "m" | "f"); gender.js turns his words feminine. What members wrote themselves is marked data-raw and never touched */
const gv=t=>me()&&me().g==="f"?fem(t):t;
function signIn(n){n=n.replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim().slice(0,30);if(!n)return false;const k=n.toLowerCase();DB.users[k]=DB.users[k]||{name:n,createdAt:Date.now(),history:[],model:newModel(12),bag:[]};DB.current=k;sv();return true}
(async()=>{try{if(!window.claude)return;const u=await claude.use("user");uid=u&&u.id?await u.id():null;cdb=await claude.use("db");if(cdb&&uid){const s=await cdb.doc("data/users/"+uid+"/profile").get();if(s.exists){const c=JSON.parse(s.data().blob);if((c.ts||0)>(DB.ts||0)){DB=c;try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}render()}}}
}catch(e){}})();

/* ---- sound: typed caption starts with the voice ---- */
/* ---- device settings (theme, text size, sound): remembered between visits ---- */
const UIK="hadota.ui";let UI={};try{UI=JSON.parse(localStorage.getItem(UIK))||{}}catch(e){}
const uiSave=()=>{try{localStorage.setItem(UIK,JSON.stringify(UI))}catch(e){}};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==="dark":matchMedia("(prefers-color-scheme:dark)").matches};
if(UI.theme)document.documentElement.dataset.theme=UI.theme;
if(UI.big)document.body.classList.add("big");
/* ---- one line-icon set, drawn for this app ---- */
const IP={home:'<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.200a3 3 0 0 1 0 5.600M18 14.500c2 .8 3 2.700 3 5.500"/>',bag:'<path d="M7 4h10l1 4c1.200 4 1.200 8-.5 12h-11C4.800 16 4.800 12 6 8zM7 8h10"/><ellipse cx="12" cy="14" rx="2.200" ry="3"/><path d="M12 11c-.8 2 .8 4 0 6"/>',book:'<path d="M12 6c-2-1.500-5-2-8-1.500v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6zM12 6v13.500"/>',pot:'<path d="M9 8h8l-1 3.500c1.800 1.500 2.500 3.500 2 6L17 20H9l-1-2.500c-.5-2.500.2-4.500 2-6zM9.500 10 2 6M11.500 5c-1-1 1-1.700 0-3M14.500 5c-1-1 1-1.700 0-3"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3-7 8-7s8 2.500 8 7"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',sound:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',muted:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',heart:'<path d="M12 20C5 15 3 11.500 3.500 8.500 4.200 4.500 9.500 3.500 12 7.500c2.500-4 7.800-3 8.500 1 .5 3-1.500 6.500-8.500 11.500z"/>',talk:'<path d="M4 5h16v11h-8l-5 4v-4H4z"/>',repeat:'<path d="M5 11V8.500A2.500 2.500 0 0 1 7.500 6H18M15 3l3 3-3 3M19 13v2.500a2.500 2.500 0 0 1-2.500 2.500H6M9 21l-3-3 3-3"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10" r="1.600"/><path d="m4 18 5.500-5 3.500 3 3-2.500 5 4"/>',film:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-3.500v9L15 13"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V21"/>',back:'<path d="m9 5 7 7-7 7"/>',go:'<path d="m15 5-7 7 7 7"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',chart:'<path d="M4 4v16h16M8 15l4-5 3 3 5-6"/>',share:'<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v8h14v-8"/>',check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',hot:'<path d="M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 11.500h1.500a2.500 2.500 0 0 1 0 5H17M9 7c-1.200-1.300 1.200-2.200 0-4M13 7c-1.200-1.300 1.200-2.200 0-4"/>',iced:'<path d="M6 8h12l-1.500 13h-9zM5 8h14M13 8l2-6M9 12h3v3H9zM12.500 15.500h3v3h-3"/>',plus:'<path d="M12 5v14M5 12h14"/>',star:'<path d="m12 2.500 2.900 6.100 6.700.8-4.900 4.600 1.300 6.600-6-3.300-6 3.300 1.300-6.600L2.400 9.400l6.700-.8z"/>',bell:'<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>',up:'<path d="M7 11v9H4v-9zM7 11l4-7c1.700 0 2.500 1.200 2.200 2.800L12.500 10H19a1.800 1.800 0 0 1 1.700 2.200l-1.500 6.300A2 2 0 0 1 17.200 20H7"/>',down1:'<path d="M7 13V4H4v9zM7 13l4 7c1.700 0 2.500-1.200 2.200-2.800L12.500 14H19a1.800 1.800 0 0 0 1.700-2.200l-1.500-6.300A2 2 0 0 0 17.200 4H7"/>',down:'<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IP[n]}</svg>`;
const backTo=(href,label,at="")=>`<a class="back" href="${href}" ${at}>${ic("back")}${label}</a>`;
const FACE='<span class="face" data-h></span>';
const calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;

/* say(): speaks `t`; the caption types `shown` (the question itself is always on screen at once, nobody waits for it) */
let speaking=false;let mute=!!UI.mute,vol=typeof UI.vol==="number"?UI.vol:.35,ac,gain,tk=0;const talk=o=>Hadota.talk(o||speaking);
function say(t,el,shown){if(!el)return;t=gv(t);const my=++tk,c=shown===undefined?t:gv(shown);if(!mute)speak(t);if(calm()){el.textContent=c;return}el.textContent="";talk(true);let i=0;const iv=setInterval(()=>{if(my!==tk||!el.isConnected){clearInterval(iv);return}el.textContent=c.slice(0,++i);if(i>=c.length){clearInterval(iv);if(my===tk)talk(false)}},32)}
async function cafe(){try{ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);const raw=CAFE.startsWith("url:")?await (await fetch(CAFE.slice(4))).arrayBuffer():Uint8Array.from(atob(CAFE),c=>c.charCodeAt(0)).buffer;const b=await ac.decodeAudioData(raw);const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();gain.gain.setTargetAtTime(mute?0:vol,ac.currentTime,.6)}catch(e){try{const a=new Audio(CAFE.startsWith("url:")?CAFE.slice(4):"data:audio/mpeg;base64,"+CAFE);a.loop=true;a.volume=mute?0:vol;a.play();window._a=a}catch(_){}}}
function audio(){if(gain)gain.gain.setTargetAtTime(mute?0:vol,ac.currentTime,.2);if(window._a)window._a.volume=mute?0:vol;if(mute)stopVoice();UI.mute=mute;UI.vol=vol;uiSave();soundBtn()}
function soundBtn(){const b=$("#mb");b.innerHTML=ic(mute?"muted":"sound");b.setAttribute("aria-label",mute?T.app.unmute:T.app.mute)}

/* ---- tahweeg: spices ground WITH the beans, suggested from the flavours chosen ---- */
const SP={cardamom:["هيل",4],cinnamon:["قرفة",.5],clove:["قرنفل",.3],nutmeg:["جوزة الطيب",.3],anise:["يانسون",1],pepper:["فلفل أسود",.4],mastic:["مستكة",.2],ginger:["زنجبيل",1],saffron:["زعفران",.1]};
function tahweeg(R,a){const fl=many(a,"flavor"),d=R.drink.id,out=new Map(),add=(k,w)=>out.set(k,Math.max(out.get(k)||0,w));
 if(d==="arabic")return[];   // Gulf coffee: the cardamom goes into the pot, it is not ground with the beans
 fl.forEach(x=>{if(SP[x])add(x,1)});const fam=fl.map(x=>(FLAVORS.find(y=>y.id===x)||{}).family);
 if(fam.some(x=>x==="nutty-cocoa"))add("cinnamon",1),add("cardamom",.6);
 if(fam.some(x=>x==="sweet"))add("mastic",1),add("cinnamon",.6);
 if(fam.some(x=>x==="roasted"))add("cardamom",1),add("clove",.6);
 if(d==="turkish"&&!out.size)add("cardamom",.8);
 return fmt(out);
 function fmt(m){return[...m.keys()].slice(0,3).map(k=>({n:SP[k][0],g:Math.round(SP[k][1]*(m.get(k)>5?1:Math.min(1,m.get(k)))*10)/10}))}}

/* ---- state ---- */
let S={ans:{},stack:[],q:null,sel:[],R:null,e:null,started:false};
const page=()=>(location.hash||"#home").slice(1).split("/")[0];
const lab=(q,o)=>o.key?o.key.split(".").reduce((a,k)=>a&&a[k],T):A(o.label);
/* a new user starts from what people liked on average (worth 3 ratings), and his own ratings take over from there */
const warm=m=>{const p=PRIOR;if(!p||!p.n||m.n>=5||!p.A||p.A.length!==12)return m;const k=3/p.n;return{n:Math.max(m.n,1.5),A:m.A.map((r,i)=>r.map((v,j)=>v+k*p.A[i][j])),b:m.b.map((v,i)=>v+k*p.b[i])}};
let PRIOR=null;
/* answers he already gave in his own words are used when their question comes up, so nobody is asked twice */
function stepAll(a,wish){let r=nextQuestion(a);while(r.question&&wish&&wish[r.question.id]!==undefined){const q=r.question,ids=q.options(r.answers).map(o=>o.id);let v=wish[q.id];delete wish[q.id];if(q.multi)v=[].concat(v).filter(x=>ids.includes(x)).slice(0,q.max);if(q.multi?!v.length:!ids.includes(v))break;r=nextQuestion({...r.answers,[q.id]:v})}return r}
function nxt(){const r=stepAll(S.ans,S.wish);S.ans=r.answers;S.q=r.question||null;if(!S.q&&S.wish)S.ans=Brain.rest(S.ans,S.wish);S.sel=[];S.R=null;S.fbSel=[];if(!S.q&&S.ans.drink){const m=me(),lr=armOf(m)==="learner";S.R=recommend(S.ans,lr?warm(m.model):newModel(12),lr?m.prefs:undefined);S.e={id:uid2(),at:Date.now(),recipe:snap(S.R),drink:S.ans.drink,answers:S.ans,blend:S.R.blend.map(p=>({bean:p.bean.id,percent:p.percent})),x:S.R.x,explored:S.R.explored,roast:S.R.roast,method:S.R.method,pred:lr&&m.model.n?Math.round(stats(m.model,S.R.x,0).mean*100)/100:null};m.history=[...m.history,S.e].slice(-50);sv();track("result_shown",{drink:S.e.drink,method:S.e.method,roast:S.e.roast,beans:S.e.blend.map(b=>b.bean),explored:S.R.explored,pred:S.e.pred,n_rated:m.model.n})}}
function reset(){S={ans:{},stack:[],q:null,sel:[],R:null,e:null,started:true};nxt()}
/* a place for Hadota to stand (hadota.js puts the one living character in it) */
const SPOT='<div class="hs" data-h></div><div class="floor" aria-hidden="true"></div>';
const stage=(cls="",line="")=>`<aside class="stage room ${cls}" aria-label="${T.hadota.alt}"><div class="bub" id="hb" aria-live="polite">${line}</div>${SPOT}</aside>`;
const split=(main,side=stage(),cls="")=>`<div class="split ${cls}"><div>${main}</div>${side}</div>`;
const head=(t,sub="",act="")=>`<div class="ph"><div><h2>${t}</h2>${sub?`<p class="lead">${sub}</p>`:""}</div>${act}</div>`;
const wide=()=>matchMedia("(min-width:1024px)").matches;
const lvl=(k,i)=>T.result.levels[k][i];

/* ---- views ---- */
const V={};
const QUICK=[["hot","turkish"],["hot","latte"],["hot","cappuccino"],["hot","pour-over"],["iced","spanish-latte"],["iced","cold-brew"]];
const gBtns=()=>`<div class="acts"><button class="btn" data-a="gset" data-g="m">راجل</button><button class="btn" data-a="gset" data-g="f">ست</button><button class="btn alt" data-a="gset" data-g="m">مش فارقة</button></div>`;
V.home=()=>{const c=[...new Set(BEANS.map(b=>A(b.origin)))].length,u=me(),last=u&&u.history[u.history.length-1],mid=S.started&&S.q&&S.stack.length;
return`<section class="hero room"><div class="tx"><h1>${T.site.hero.title}</h1>
${u?`<p>${f(T.site.hero.welcomeBack,{name:nm()})} نعمل قهوة إيه النهارده؟</p><div class="go">${mid?`<a class="btn" href="#ask">كمّل خلطتك</a><button class="txtbtn" data-a="fresh">ابدأ من الأول</button>`:`<button class="btn" data-a="fresh">${ic("pot")}اعمل خلطة جديدة</button>`}</div>`
:`<p>${T.site.hero.sub}</p><label for="nm">${T.site.hero.nameLabel}</label><div class="go"><input type="text" id="nm" maxlength="30" autocomplete="given-name" enterkeyhint="go" placeholder="${T.site.hero.namePlaceholder}"><button class="btn" data-a="start">${T.site.hero.start}</button></div>`}</div>
<div class="cast"><div class="bub" id="hb" aria-live="polite"></div>${SPOT.split("<div class=\"floor")[0]}</div><div class="floor" aria-hidden="true"></div></section>
${u&&!u.g?`<section class="card gask"><h2>أكلمك كراجل ولا كست؟</h2>${gBtns()}</section>`:""}<div class="pushask">${askPush()}</div>
${last?`<section class="sec"><h2>آخر خلطة ليك</h2><div class="list">${recipeRow(last)}${u.history.length>1?`<a class="row" href="#usage"><span>كل وصفاتك</span><span class="n">${u.history.length}</span>${ic("go")}</a>`:""}</div></section>`:""}
<section class="sec"><h2>عارف عايز إيه؟ ابدأ من مشروبك</h2><div class="quick">${QUICK.map(([sv,id])=>`<button data-a="quick" data-s="${sv}" data-id="${id}">${ic(sv)}<span>${A(drinkById(id).name).replace(/\s*\(.*\)/,"")}</span></button>`).join("")}</div></section>
<section class="sec duo"><a class="card" href="#chat">${ic("talk")}<h3>اسأل حدوتة</h3><p class="mute">اسأله عن أي حاجة، أو قوله نفسك في إيه وهو يظبطهالك.</p></a><a class="card" href="#guide">${ic("book")}<h3>دليل القهوة</h3><p class="mute">${KB.filter(k=>k.sec).length} موضوع عن قهوة مصر والعالم العربي: وصفات وماركات وأماكن.</p></a></section>
<section class="sec"><h2>${T.site.how.title}</h2><ol class="steps3">${T.site.how.steps.map(x=>`<li><div><h3>${x.title}</h3><p class="mute">${x.text}</p></div></li>`).join("")}</ol></section>
<section class="sec band"><p class="count"><b>${BEANS.length}</b> نوع بن من <b>${c}</b> بلد، و<b>${DRINKS.length}</b> مشروب، و<b>${FLAVORS.length}</b> نكهة.</p><a class="btn" href="#shop">اتفرج على أنواع البن</a></section>
<footer>${T.site.footer.tagline} ${T.site.footer.privacy}<br>${f(T.site.footer.rights,{year:2026,brand:"حدوتة"})}</footer>`};

let ACCT=null,TB=[],MS=[],unsubs=[];
const unwatch=()=>unsubAll(),tid=()=>location.hash.split("/")[1]||"",seats=t=>t.cap-t.n,mine=t=>ACCT&&t.members.some(m=>m.id===ACCT.id);
/* what the user sees; the technical cause goes to the console for the developer */
const errMsg=e=>{const m=String(e&&e.message||e),code=String(e&&e.code||""),all=code+" "+m;console.error("Hadota:",e);return/table_full/.test(m)?"الترابيزة كملت.":/confirm-email/.test(m)?"بعتنالك إيميل تأكيد. افتحه ودوس على الرابط، وبعدين سجّل دخول.":/Invalid login/i.test(m)?"الإيميل أو كلمة السر غلط.":/already registered/i.test(m)?"الإيميل ده ليه حساب بالفعل. دوس «عندي حساب».":/password/i.test(m)?"كلمة السر ضعيفة. اكتب ٨ حروف على الأقل.":/valid(ate)?.*email|email.*invalid/i.test(m)?"الإيميل مش مكتوب صح.":/rate limit|429/i.test(all)?"محاولات كتير ورا بعض. استنى دقيقة وجرّب تاني.":/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m)?"مفيش اتصال. اتأكد من النت وجرّب تاني.":/PGRST|42P01|42703|42883|schema cache|could not find/i.test(all)?"الحكواتية فيها عطل عندنا دلوقتي. جرّب بعد شوية.":/no-server|no-preview-db|no-account/.test(m)?"مش قادرين نوصل للحكواتية دلوقتي. أعد تحميل الصفحة وجرّب تاني.":/row-level|permission|policy|42501/i.test(all)?"مش مسموحلك تعمل ده.":"حصلت مشكلة. جرّب تاني."};
function toast(m){const e=$("#toast");e.textContent=m;e.classList.remove("hide");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.add("hide"),3200)}
const TOPICS=["هيل","تركي","كولد برو","إسبريسو","V60","فرنش بريس","يرجاتشيف","كولومبيا","مستكة","قرفة","تحويجة","كابتشينو","لاتيه","فلات وايت","موكا","تحميص","طحن","حموضة","أرابيكا","روبوستا","كراميل","شوكولاتة","فانيليا","سادة","كبّينج"];
let TP=[],FT="";
const chall=()=>`<div class="warn">${ic("pot")}<div><b>${T.community.challenge.title}</b><p>${T.community.challenges[Math.floor(Date.now()/6048e5)%T.community.challenges.length]}</p></div></div>`;
const acctNote=()=>Backend.kind==="supabase"?"بالحساب خلطاتك تتحفظ وتلاقيها على أي جهاز، وتقدر تنشر وتقعد على ترابيزة في الحكواتية.":Backend.kind==="preview"?"اكتب اسمك وفعّل حسابك، وبعدها تدخل الحكواتية.":"خلطاتك محفوظة على الجهاز ده. الحكواتية مش متاحة دلوقتي.";
const setupCard=()=>split(`${head(T.nav.community,T.community.tagline)}<div class="stack"><div class="card empty"><h3>الحكواتية مش متاحة دلوقتي</h3><p class="mute">مش قادرين نوصل للترابيزات والمنشورات. اتأكد من النت وأعد تحميل الصفحة. خلطاتك ووصفاتك شغالة عادي.</p><a class="btn" href="#ask">اعمل خلطة</a></div>${chall()}</div>`);
V.account=()=>{const em=Backend.needsEmail;if(ACCT)return split(`${head("حسابك")}<div class="stack"><div class="card"><div class="phd">${avatar(ACCT.name,ACCT.id)}<div><b>${esc(ACCT.name)}</b><span class="mute">خلطاتك وتقييماتك محفوظة على حسابك.</span></div></div></div><div class="list"><a class="row" href="#usage">${ic("chart")}<span>وصفاتي وذوقي</span>${ic("go")}</a><a class="row" href="#community">${ic("people")}<span>${T.nav.community}</span>${ic("go")}</a></div><button class="btn alt" data-a="logout">تسجيل خروج</button></div>`);
return split(`${head("حسابك في حدوتة",acctNote())}<div class="card form"><label class="fl" for="an">اسمك</label><input type="text" id="an" maxlength="30" autocomplete="given-name" value="${me()?esc(me().name):""}">${em?`<label class="fl" for="ae">الإيميل</label><input type="email" id="ae" dir="ltr" autocomplete="email" inputmode="email"><label class="fl" for="ap">كلمة السر</label><input type="password" id="ap" dir="ltr" autocomplete="current-password" aria-describedby="aph"><p class="mute" id="aph">٨ حروف على الأقل</p>`:""}<button class="btn" data-a="signup">${em?"اعمل حساب":"فعّل حسابي"}</button>${em?`<button class="btn alt" data-a="signin">عندي حساب، دخّلني</button>`:""}</div>`,stage("","سيبلي اسمك وأنا أفتكر قهوتك"))};
async function afterAuth(a){ACCT=a;watchA();syncPush();learnShared();if(!me()||me().name!==a.name)signIn(a.name);try{const d=await Backend.loadData();if(d&&d.history&&d.history.length>=me().history.length){DB.users[DB.current]={...d,g:d.g||me().g,name:a.name};sv()}else if(d&&d.g&&!me().g){me().g=d.g;sv()}}catch(e){}render()}

/* ---- "Ask Hadota": for signed-in people the real language model answers everything, with the whole chat, his knowledge and the person's taste in front of it.
   His own small brain on the phone answers when there is no account, no internet, or the model is busy, and always answers pregnancy and heart questions with the reviewed text ---- */
let CH=[],BIAS={},WAIT=false,SRV=0;
const ASKS=["أطحن البن إزاي للكنكة؟","عايز حاجة ساقعة ومش مسكرة","يعني إيه قهوة مظبوط؟","أقعد فين في وسط البلد؟","القهوة طالعة مُرّة ليه؟"];
const whoL=()=>me()&&me().g==="f"?"العميل ست، كلّمها بصيغة المؤنث. ":"";
const SURE=.42,lastR=()=>{const u=me(),h=u&&u.history[u.history.length-1];return h||null};
const orderText=a=>{const d=drinkById(a.drink),p=[a.serve==="iced"?"ساقعة":"سخنة"],L=(k,m)=>m[a[k]]&&p.push(m[a[k]]);L("sweetness",{none:"من غير سكر",light:"سكر خفيف",medium:"مظبوط",sweet:"مسكرة"});L("strength",{light:"خفيفة",strong:"تقيلة"});L("caffeine",{gentle:"كافيين هادي",kick:"تصحصح"});many(a,"flavor").forEach(x=>{const o=FLAVORS.find(y=>y.id===x);if(o)p.push("طعم "+A(o.name))});return A(d.name).replace(/\s*\(.*\)/,"")+"، "+p.join("، ")};
const orderReply=(o,lead)=>{const l=lastR(),r=Brain.toAnswers(o,l&&l.drink),all={...r.answers,...(r.wish||{})};if(!drinkById(r.answers.drink))return null;return{text:(lead||"فهمتك.")+(lead?"":" اللي يليق على كلامك: "+orderText(all)+"."),order:{ans:r.answers,wish:r.wish}}};
const cardOf=k=>({text:k.a,kb:k.id,steps:k.steps||null,src:(k.s||[]).map(i=>KB_SRC[i]).filter(Boolean),drink:k.go||null});
/* the last blends and how he liked them, for the model */
const tasteCtx=()=>((me()||{}).history||[]).slice(-6).reverse().map(e=>recipeTitle(e)+(e.rating?` (${e.rating} من 5)`:"")+(e.fb&&e.fb.text?`: «${e.fb.text.slice(0,80)}»`:"")).join("، ");
async function askModel(q,past,x){if(!Backend.ask||!ACCT||Date.now()<SRV||navigator.onLine===false)return null;
 try{const r=await Promise.race([new Promise(k=>setTimeout(k,45e3)),Backend.ask({q,expert:x,ctx:tasteCtx(),rules:whoL()+ruleLines(me()&&me().prefs).join("، "),history:past.slice(-20).map(m=>({role:m.u?"user":"assistant",text:m.text+(m.steps?" "+m.steps.join(" "):"")}))})]);
  if(r&&r.text){const o=r.order&&orderReply({a:r.order,milky:false,nomilk:false},r.text),src=new Map();for(const id of r.kb||[]){const k=KBX().find(z=>z.id===id);for(const i of k&&k.s||[])if(KB_SRC[i])src.set(i,KB_SRC[i])}
   return{text:r.text,steps:r.steps||null,order:o?o.order:null,map:r.map||undefined,src:[...src.values()].slice(0,4),chips:r.next||[],x,eng:"model"}}
  if(r&&r.reason==="quota"){SRV=Date.now()+36e5;if(!QUOTA){QUOTA=true;toast("خلصت أسئلتك الذكية النهارده. هجاوبك من معلوماتي لحد بكره.")}}
  else SRV=Date.now()+(r&&r.reason==="no-model"?6e5:3e4)}catch(e){SRV=Date.now()+3e4}return null}
let QUOTA=false;
/* one question in, one reply out */
async function answer(q){const past=CH.filter(m=>m.text),lb=[...past].reverse().find(m=>!m.u&&m.kb),la=[...past].reverse().find(m=>!m.u),lq=past.filter(m=>m.u).slice(-2,-1)[0],mem={x:la&&la.x||lb&&lb.x,kb:lb&&KBX().find(k=>k.id===lb.kb),kbLast:la&&(la.kb||la.x),where:!!la&&la.map!==undefined,q:lq&&lq.text},t=Brain.think(q,mem,BIAS),more=(t.more||[]).map(k=>(k.q||[])[0]).filter(Boolean).slice(0,2),x=t.expert;
 const care=t.type==="kb"&&["pregnant","heart"].includes(t.kb.id)&&mem.kbLast!==t.kb.id;
 if(!care){const r=await askModel(q,past.slice(0,-1),x);if(r)return r}
 if(t.type==="order"){const r=orderReply(t.order);if(r)return{...r,x,eng:"device"}}
 if(t.type==="off")return{text:Brain.OFF,clip:"off",x,eng:"device",chips:ASKS.slice(0,2)};
 const sorry=t.fixed?"معاك حق، فهمتك غلط. ":"";
 if(t.type==="where")return{text:sorry+(t.city?`معنديش أماكن متأكد منها في ${t.city}، ومش هخترعلك اسم من دماغي. دوّر على الخريطة، وابدأ باللي تقييمه عالي وبيقولك البن بتاعه منين ومحمص إمتى.`:"معرفش انت فين دلوقتي. الخريطة هتوريك اللي حواليك، أو قولّي اسم مدينتك وأشوف عندي إيه."),map:t.city,x,eng:"device",chips:["ارشحلي كافيه في القاهرة","اشرب قهوة فين في اسكندرية"]};
 if(t.type==="noinfo")return{text:`معنديش معلومة مؤكدة عن «${t.name}»، ومش هقول رأي من غير مصدر. جرّب مية جرام الأول، وشوف تاريخ التحميص على الكيس.`,x,eng:"device",chips:["ماركات البن المصرية"]};
 if(t.type==="again")return{text:"معلش، فهمتك غلط. قولهالي بكلمة تانية، أو اختار أقرب واحدة لقصدك:",x,eng:"unsure",chips:t.facts.map(k=>(k.q||[])[0]).filter(Boolean)};
 if(t.type==="kb"&&t.conf>=SURE){const c=cardOf(t.kb);return{...c,text:sorry+c.text,x,eng:"device",chips:more}}
 if(t.type==="kb")return{...cardOf(t.kb),x,eng:"device",chips:more};
 return{text:"مش متأكد إني فهمتك صح. قولها بطريقة تانية، أو اختار سؤال قريب:",x,eng:"unsure",chips:(t.facts||[]).map(k=>(k.q||[])[0]).filter(Boolean).slice(0,3).concat(t.facts&&t.facts.length?[]:ASKS.slice(0,3))}}
const KBX=()=>{const l=Brain.entries();return l.length?l:KB};
const orderBtns=i=>`<div class="mb"><button class="btn sm" data-a="make" data-i="${i}">${ic("pot")}اعملهالي على طول</button><button class="btn alt sm" data-a="tune" data-i="${i}">أكمّل الأسئلة بنفسي</button></div>`;
/* how sure we are, from the number of independent websites (scores: scripts/score_facts.mjs) */
const trust1=l=>{const n=new Set(l.map(s=>s[1].split("/")[2].split(".").slice(-2).join("."))).size;return n>=3?`مؤكدة من ${n} مصادر`:n===2?"مؤكدة من مصدرين":"من مصدر واحد"};
const srcHTML=(l,free)=>l&&l.length?`<p class="src">${free?"استعان بمعلومات من":trust1(l)}: ${l.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`).join("، ")}</p>`:"";
const stepsHTML=l=>l?`<ol>${l.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:"";
const bubble=(m,i)=>m.u?`<div class="m me">${esc(m.text)}</div>`:`<div class="m"><p class="ans">${esc(m.text)}</p>${stepsHTML(m.steps)}${m.order?orderBtns(i):m.drink?`<div class="mb"><button class="btn sm" data-a="quick" data-s="${drinkById(m.drink).serve[0]}" data-id="${m.drink}">${ic("pot")}ظبّطهالي على ذوقي</button></div>`:""}${m.map!==undefined?`<div class="mb"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("كافيه قهوة "+m.map)}">${ic("go")}افتح الخريطة</a></div>`:""}${srcHTML(m.src,m.eng==="model")}${m.eng==="unsure"?"":`<div class="mf">${canSay(m.kb?"kb:"+m.kb:m.clip)?`<button data-a="hear" data-i="${i}" aria-label="اسمع الرد">${ic("sound")}</button>`:""}<button data-a="aup" data-i="${i}" aria-label="رد مفيد" aria-pressed="${m.vote===1}">${ic("up")}</button><button data-a="adown" data-i="${i}" aria-label="رد مش مفيد" aria-pressed="${m.vote===-1}">${ic("down1")}</button></div>`}</div>`;
const chips=l=>l&&l.length?`<div class="tags">${l.map(a=>`<button class="tag" data-a="askq">${esc(a)}</button>`).join("")}</div>`:"";
V.chat=()=>{const l=CH[CH.length-1];return split(`${head("اسأل حدوتة","",`<a class="btn alt sm" href="#guide">${ic("book")}دليل القهوة</a>`)}<div class="say sm-only">${FACE}<div><p>اسألني في أي حاجة عن القهوة${me()?" يا "+nm():""}، أو قولّي نفسك في إيه.</p></div></div>
${CH.length?`<div class="chat" id="chl" role="log" aria-live="polite">${CH.map(bubble).join("")}${WAIT?`<div class="m dots" aria-label="حدوتة بيفكر"><i></i><i></i><i></i></div>`:""}</div>${WAIT?"":chips(l&&l.chips)}`:chips(ASKS)}
<div class="crow"><textarea id="ci" rows="1" maxlength="1000" placeholder="اكتب سؤالك أو طلبك" aria-label="سؤالك"></textarea><button class="btn alt" data-a="mic" aria-label="اتكلم بدل ما تكتب">${ic("mic")}</button><button class="btn" data-a="send" id="sb" ${WAIT?"disabled":""}>ابعت</button></div>${!Backend.ask?"":ACCT?`<p class="mute fine">كلامك هنا بيتبعت من غير اسمك لذكاء جوجل عشان نرد عليك. ماتكتبش بيانات خاصة.</p>`:`<p class="mute fine">حدوتة دلوقتي بيجاوب من معلوماته بس. <a href="#account">سجّل دخول</a> عشان يفهم أي كلام ويرد عليك أذكى.</p>`}`,stage("",CH.length?"":"اسألني في أي حاجة عن القهوة"))};

/* ---- router ---- */
const NAV=[["home",T.nav.home,"home"],["community","الحكواتية","people"],["ask","خلطتك","pot"],["shop","البن","bag"],["blog",T.nav.blog,"book"]];

/* ---- actions ---- */
const ACT={
tf(t){FT=t.dataset.w;const l=$("#tl");if(l)l.innerHTML=tl();const p=$("#tp");if(p)p.innerHTML=tph()},
seed(t){const i=$("#tt");if(i){i.value=t.dataset.w+" ";i.focus()}},
mic(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){toast("المتصفح ده مش بيدعم الميكروفون. جرّب Chrome.");return}const r=new R();r.lang="ar-EG";r.onresult=e=>{$("#ci").value=e.results[0][0].transcript};r.onerror=()=>toast("مسمعتش حاجة، جرّب تاني");r.start();toast("اتكلم دلوقتي…")},
async signup(){const n=$("#an").value.trim();if(!n){$("#an").focus();return}try{const em=Backend.needsEmail;await afterAuth(await Backend.signUp(em?$("#ae").value.trim():"",em?$("#ap").value:"",n));location.hash="#community"}catch(e){toast(errMsg(e))}},
async signin(){try{await afterAuth(await Backend.signIn($("#ae").value.trim(),$("#ap").value));location.hash="#community"}catch(e){toast(errMsg(e))}},
async logout(){await Backend.signOut();ACCT=null;unwatch();location.hash="#home";render()},
hop(){const l=Hadota.poke(),b=$("#hb");if(b)say(l,b)},
async mk(){const t=$("#tt").value.trim();if(t.length<2){$("#tt").focus();return}try{const id=await Backend.create({title:t,vibe:$("#tv").value,when:$("#tw").value.trim(),cap:+$("#tc").value});if(!id)throw new Error("table-create-no-id");$("#tt").value="";clearCommunityError("tables");TT="feed";LASTT=id;location.hash="#table/"+id;toast("الترابيزة اتفتحت")}catch(e){toast(errMsg(e))}},
async join(t){try{await Backend.join(t.dataset.id);location.hash="#table/"+t.dataset.id}catch(e){toast(errMsg(e));watchT()}},
async leave(t){try{await Backend.leave(t.dataset.id);watchT()}catch(e){toast(errMsg(e))}},
async rmtable(t){if(!confirm(gv("تمسح الترابيزة؟")))return;try{await Backend.remove(t.dataset.id);watchT()}catch(e){toast(errMsg(e))}},
async sendm(){const v=$("#mi").value.trim();if(!v)return;$("#mi").value="";try{await Backend.say(tid(),v.slice(0,500));unwatch();watchT();watchM()}catch(e){toast(errMsg(e))}},
start(){const v=$("#nm").value;if(!signIn(v)){$("#nm").focus();return}if(PEND){const p=PEND;PEND=null;startOrder(p.o,p.now);return}reset();location.hash="#ask";render()},
go(){if(!S.started)reset()},
cont(){if(!S.sel.length)return;S.stack.push(JSON.stringify(S.ans));S.ans={...S.ans,[S.q.id]:S.sel};nxt();render()},
back(){if(!S.stack.length)return;if(S.e&&S.R){const m=me();m.history=m.history.filter(h=>h!==S.e)}S.ans=JSON.parse(S.stack.pop());nxt();render()},
again(){const m=me();if(S.e&&!S.e.rating&&S.e.reward===undefined){if(armOf(m)==="learner"){m.model=learn(m.model,S.e.x,-.25);S.e.reward=-.25}track("skipped",{drink:S.e.drink});sv()}reset();render()},
rate(t){const n=+t.dataset.n,m=me(),r=rewardOfRating(n);if(armOf(m)==="learner")m.model=learn(m.model,S.e.x,r,S.e.reward);const again=S.e.rated?1:0;S.e.rating=n;S.e.reward=r;S.e.rated=1;sv();if(Backend.rateRecipe&&ACCT)Backend.rateRecipe({recipe:rid(S.e),drink:S.e.drink,roast:S.e.roast,x:S.e.x,reward:r}).catch(()=>{});if(!mute)speak(T.extras[n>=4?"thanksHigh":"thanksLow"]);track("rated",{rating:n,drink:S.e.drink,roast:S.e.roast,beans:S.e.blend.map(b=>b.bean),explored:S.e.explored,pred:S.e.pred,rerate:again});render()},
ftag(t){const id=t.dataset.id;S.fbSel=S.fbSel||[];S.fbSel=S.fbSel.includes(id)?S.fbSel.filter(x=>x!==id):[...S.fbSel,id];t.classList.toggle("on")},
fbsend(){const e=S.e,m=me();if(!e)return;const txt=($("#fbt").value||"").trim().slice(0,400),tags=[...new Set([...(S.fbSel||[]),...tagsFromText(txt)])];if(!tags.length&&!txt){toast("اختار حاجة أو اكتب كلمتين عن تجربتك");return}
e.fb={tags,text:txt,at:Date.now()};if(armOf(m)==="learner"){m.prefs=applyFeedback(m.prefs,tags);e.fbActs=tags.map(x=>FB_ACT[x]).filter(Boolean)}else e.fbActs=[];sv();track("feedback_sent",{tags,chars:txt.length,rating:e.rating||null});try{Backend.sendFeedback&&Backend.sendFeedback({tags,rating:e.rating||null,drink:e.drink,roast:e.roast})}catch(x){}render()},
share(){const R=S.R,txt=T.extras.cardTitle+": "+A(R.drink.name)+" — "+R.blend.map(p=>A(p.bean.name)+" "+p.percent+"%").join("، ")+" — "+A(ROAST_NAMES[R.roast])+" / "+A(GRIND_NAMES[R.grind]);cp(txt)},
order(){track("order_started",{});const m=me();if(S.R)m.bag=[...new Set([...(m.bag||[]),...S.R.blend.map(p=>p.bean.id)])];sv()},
bag(t){const m=me();if(!m)return;m.bag=[...new Set([...(m.bag||[]),t.dataset.id])];sv();render()},
unbag(t){const m=me();m.bag=m.bag.filter(x=>x!==t.dataset.id);sv();render()},
copy(){const m=me();cp(T.shop.orderHeader+"\n"+m.bag.map(id=>"- "+A(BEANS.find(b=>b.id===id).name)).join("\n"))},
mute(){mute=!mute;audio();if(page()==="more")render()},theme(){document.documentElement.dataset.theme=UI.theme=isDark()?"light":"dark";uiSave();if(page()==="more")render()},big(){UI.big=document.body.classList.toggle("big");uiSave();if(page()==="more")render()},
quick(t){if(!me()){toast("اكتب اسمك الأول، وحدوتة هيبدأ معاك على طول");const n=$("#nm");if(n)n.focus();return}S={ans:{serve:t.dataset.s,drink:t.dataset.id},stack:["{}"],q:null,sel:[],R:null,e:null,started:true};nxt();location.hash="#ask"},
fresh(){reset();if(page()==="ask")render();else location.hash="#ask"},
askq(t){const c=$("#ci");if(c){c.value=t.textContent;ACT.send()}},
async install(){if(!window._ip)return;window._ip.prompt();window._ip=null;render()},
out(){delete DB.current;S.started=false;sv();location.hash="#home";render()},
async wipe(){if(!confirm("هنمسح وصفاتك وتقييماتك وكل اللي حدوتة اتعلمه عن ذوقك"+(ACCT?"، من الجهاز ده ومن حسابك":" من الجهاز ده")+". منشوراتك في الحكواتية هتفضل. مفيش رجوع بعد المسح."))return;
clearTimeout(sv.t);if(ACCT)try{await Backend.deleteData()}catch(e){console.error("Hadota:",e);toast("مقدرناش نمسح بياناتك من حسابك، فممسحناش حاجة. جرّب تاني.");return}
try{localStorage.removeItem(KEY)}catch(e){}DB={users:{}};S.started=false;sv();toast("اتمسحت كل وصفاتك وبيانات ذوقك");location.hash="#home";render()},
async send(){const ta=$("#ci"),q=ta.value.trim().slice(0,1000);if(!q||WAIT)return;CH.push({u:1,text:q});CH=CH.slice(-60);WAIT=true;render();Hadota.react("think");const t0=Date.now();
let r;try{r=await answer(q)}catch(e){console.error("Hadota:",e);r={text:"حصلت مشكلة وأنا بفكر. ابعتها تاني.",eng:"unsure"}}
const w=calm()?0:450-(Date.now()-t0);if(w>0)await new Promise(k=>setTimeout(k,w));   // a beat, so his thinking face is seen
r.q=q;CH.push(r);WAIT=false;track("chat_answered",{expert:r.x,engine:r.eng,kb:r.kb||null,order:!!r.order});if(page()==="chat"){render();Hadota.react(r.eng==="unsure"?"no":"yes");if(!mute&&r.eng!=="unsure")speak(r.order&&r.eng==="device"?"فهمتك. الخلطة دي على كلامك بالظبط.":r.text,r.kb?"kb:"+r.kb:r.clip)}},
hear(t){const m=CH[+t.dataset.i];if(m)speak(m.text,m.kb?"kb:"+m.kb:m.clip,true)},
aup(t){voteA(t,1)},adown(t){voteA(t,-1)},
make(t){const o=CH[+t.dataset.i].order;startOrder(o,true)},tune(t){startOrder(CH[+t.dataset.i].order,false)},
async wish(){const i=$("#wi"),q=i.value.trim().slice(0,300);if(!q||WAIT){i.focus();return}const o=Brain.parseOrder(q);let r=o.n||o.milky||o.nomilk?orderReply(o):null;
if(!r&&Backend.ask&&ACCT&&Date.now()>SRV){WAIT=true;Hadota.react("think");try{const m=await Backend.ask({q,expert:"order",ctx:"",rules:whoL()+ruleLines(me().prefs).join("، ")});if(m&&m.order)r=orderReply({a:m.order,milky:false,nomilk:false})}catch(e){}WAIT=false;Hadota.react("")}
track("wish",{ok:!!r,n:o.n});if(!r){toast("مفهمتش نفسك في إيه. جرّب مثلاً: ساقعة بالكراميل وسكر خفيف");return}startOrder(r.order,true)}};
/* a wish becomes a blend: either finished at once (his usual taste fills the gaps), or with only the unanswered questions left */
function startOrder(o,now){if(!me()){PEND={o,now};toast("اكتب اسمك الأول عشان أحفظلك الخلطة");location.hash="#ask";return}
const l=lastR(),la=l&&l.answers||{},soft={};for(const k of["sweetness","milk","strength","caffeine"])if(la[k]!==undefined)soft[k]=la[k];
S={ans:now?Brain.fill(o.ans,o.wish||{},soft):{...o.ans},wish:now?null:{...(o.wish||{})},stack:["{}"],q:null,sel:[],R:null,e:null,started:true};nxt();track("wish_started",{now});if(page()==="ask")render();else location.hash="#ask"}
let PEND=null;
function voteA(t,v){const m=CH[+t.dataset.i];if(!m||m.vote===v)return;m.vote=v;if(m.kb){BIAS[m.kb]=Math.max(-1.2,Math.min(1,(BIAS[m.kb]||0)+v*.35))}t.parentNode.querySelectorAll("[data-a=aup],[data-a=adown]").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.a==="aup")===(v===1)));
if(Backend.voteAnswer&&ACCT)Backend.voteAnswer({q:m.q,a:m.text,kb:m.kb,expert:m.x,engine:m.eng,vote:v}).catch(()=>{});track("answer_vote",{vote:v,engine:m.eng,kb:m.kb||null});toast(v===1?"تسلم، هفتكر إن ده نفعك":"شكراً، هحسّن الرد ده")}
function cp(t){const no=()=>toast("المتصفح منع النسخ. جرّب تاني.");try{navigator.clipboard.writeText(t).then(()=>toast("اتنسخت. الصقها وابعتها."),no)}catch(e){no()}}
document.addEventListener("click",e=>{const t=e.target.closest("[data-a]");if(t&&ACT[t.dataset.a]&&!t.disabled){Hadota.on(t.dataset.a,t);ACT[t.dataset.a](t)}});
$("#enter").textContent="ادخل القهوة";soundBtn();
const enter=()=>{$("#splash").classList.add("hide");cafe();Hadota.react("wave");window._greet=T.hadota.greeting+(me()?` يا ${rn()}! `+(me().g?T.lines.welcomeBack.replace(" يا {{name}}",""):"أكلمك كراجل ولا كست؟"):"");render()};
$("#enter").onclick=()=>{if(mute){mute=false;audio()}enter()};$("#quiet").onclick=()=>{mute=true;audio();enter()};
/* ================= v2 features: recipes, favourites, usage, shop pages, articles, community news feed, voice =================
   This block is appended to app.js. It re-defines views (V.*) and adds actions (ACT.*). */

/* ---- sound: one Egyptian male voice, and silence when you leave the app ---- */
/* recordings are found by their words, so "أيوة جاااي" and "أيوة جاااي!" are the same line */
let VM=null;const vkey=t=>t.startsWith("kb:")?t:t.replace(/[.!؟?،\s]+$/,"");
const VMP=fetch("assets/voice/manifest.json").then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>{VM=Object.fromEntries(Object.entries(j).map(([k,v])=>[vkey(k),v]))});
/* "f:..." is the same sentence said to a woman when only the sound differs ("نفسك" is "nafsak" or "nafsik") */
const clip1=k=>me()&&me().g==="f"&&VM["f:"+k]||VM[k],clipOf=t=>VM&&(clip1(vkey(t))||clip1(vkey(t.replace(/^(طيب|تمام|حلو|قولّي|قوليلي)، /,""))));
/* one player for everything he says. Phones allow sound only from a player that was started by a tap, so the first tap anywhere starts it, silently */
const VOICE=new Audio();VOICE.preload="auto";
const unlock=()=>{VOICE.src="data:audio/wav;base64,"+btoa("RIFF\x2c\x04\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x08\x04\0\0"+"\x80".repeat(1032));const p=VOICE.play();if(p)p.catch(()=>{})};
document.addEventListener("click",()=>{if(!speaking)unlock()},{capture:true,once:true});
/* he calls people by name: one recording per first name, under "@name" in the manifest. A name without a recording stays in the caption only */
const LATIN={mohamed:"محمد",mohammed:"محمد",muhammad:"محمد",mohammad:"محمد",mohamad:"محمد",ahmed:"أحمد",ahmad:"أحمد",mahmoud:"محمود",mahmood:"محمود",mostafa:"مصطفى",mustafa:"مصطفى",moustafa:"مصطفى",ali:"علي",aly:"علي",hassan:"حسن",hasan:"حسن",hussein:"حسين",ibrahim:"إبراهيم",youssef:"يوسف",yousef:"يوسف",yusuf:"يوسف",omar:"عمر",khaled:"خالد",khalid:"خالد",karim:"كريم",kareem:"كريم",tarek:"طارق",tariq:"طارق",amr:"عمرو",amro:"عمرو",hisham:"هشام",hesham:"هشام",walid:"وليد",waleed:"وليد",sameh:"سامح",sherif:"شريف",yasser:"ياسر",ayman:"أيمن",ashraf:"أشرف",islam:"إسلام",eslam:"إسلام",abdallah:"عبدالله",abdullah:"عبدالله",abdelrahman:"عبدالرحمن",abdulrahman:"عبدالرحمن",marwan:"مروان",ziad:"زياد",zeyad:"زياد",adam:"آدم",seif:"سيف",hamza:"حمزة",yassin:"ياسين",yaseen:"ياسين",mazen:"مازن",bassem:"باسم",ramy:"رامي",rami:"رامي",hany:"هاني",hani:"هاني",wael:"وائل",tamer:"تامر",ehab:"إيهاب",emad:"عماد",adel:"عادل",saeed:"سعيد",said:"سعيد",salah:"صلاح",gamal:"جمال",kamal:"كمال",magdy:"مجدي",samir:"سمير",nabil:"نبيل",fouad:"فؤاد",mina:"مينا",george:"جورج",peter:"بيتر",michael:"مايكل",fady:"فادي",fadi:"فادي",belal:"بلال",bilal:"بلال",anas:"أنس",moaz:"معاذ",worof:"وروف",youmna:"يمنى",yomna:"يمنى",yumna:"يمنى",ola:"علا",anwar:"أنور",anwer:"أنور",samah:"سماح",fatma:"فاطمة",fatima:"فاطمة",mariam:"مريم",maryam:"مريم",sara:"سارة",sarah:"سارة",nour:"نور",noor:"نور",aya:"آية",heba:"هبة",hiba:"هبة",mona:"منى",salma:"سلمى",yasmin:"ياسمين",yasmine:"ياسمين",nada:"ندى",dina:"دينا",rania:"رانيا",reham:"ريهام",riham:"ريهام",shaimaa:"شيماء",shimaa:"شيماء",eman:"إيمان",iman:"إيمان",asmaa:"أسماء",hoda:"هدى",huda:"هدى",amira:"أميرة",nourhan:"نورهان",norhan:"نورهان",rana:"رنا",mai:"مي",may:"مي",hagar:"هاجر",jana:"جنى",malak:"ملك",farah:"فرح",laila:"ليلى",layla:"ليلى",habiba:"حبيبة",menna:"منة",mennah:"منة",esraa:"إسراء",israa:"إسراء",alaa:"آلاء",zeinab:"زينب",zainab:"زينب",noha:"نهى",nadia:"نادية",soad:"سعاد",abeer:"عبير",marwa:"مروة",ghada:"غادة",hala:"هالة",radwa:"رضوى",rawan:"روان",bassant:"بسنت",basant:"بسنت",shahd:"شهد",yara:"يارا",lina:"لينا",reem:"ريم",dalia:"داليا",engy:"إنجي",maria:"ماريا",marina:"مارينا",christine:"كريستين",hanan:"حنان",wafaa:"وفاء",safaa:"صفاء",naglaa:"نجلاء",rahma:"رحمة",khadija:"خديجة",aisha:"عائشة",soha:"سهى",lamia:"لمياء",jihan:"جيهان",gihan:"جيهان"};
const nkey=n=>normAr(n).replace(/[^ء-يa-z]/gi,"");
let NCL=null,NCV=null;function nameClip(){if(!VM||!me())return"";if(NCV!==VM){NCV=VM;NCL=new Map(Object.keys(VM).filter(k=>k[0]==="@").map(k=>[nkey(k.slice(1)),VM[k]]))}
 const w=rn().trim().split(/\s+/),a=x=>NCL.get(nkey(LATIN[x.toLowerCase().replace(/[^a-z]/g,"")]||x));return w.length>1&&/^(عبد|abd|abdel|abdul|abdal)$/i.test(w[0])?a(w[0]+w[1])||"":a(w[0])||""}
const spoken=t=>{const n=rn();return t.split("يا "+n).join("").split(n).join("").replace(/\s+/g," ").replace(/\s([!،.؟?])/g,"$1").replace(/^[\s،,]+/,"").trim()};
const sentences=t=>spoken(t).split(/(?<=[.!؟?])\s+/).map(x=>x.trim()).filter(Boolean);
/* "نورتنا تاني يا محمد!" = the line, then the name; "طيب يا محمد، ..." = the name, then the line */
function withName(t){const n="يا "+rn(),c=nameClip(),out=[];for(const raw of t.split(/(?<=[.!؟?])\s+/)){const i=c?raw.indexOf(n):-1,b=spoken(raw).replace(/^[!،.\s]+$/,""),first=i>=0&&!raw.slice(0,i).replace(/طيب|تمام|حلو|قولّي|قوليلي/,"").trim();if(first)out.push(c);if(b)out.push(clipOf(b));if(i>=0&&!first)out.push(c)}return out}
function stopVoice(){vk++;VOICE.onended=VOICE.onerror=null;try{VOICE.pause()}catch(e){}try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}if(speaking)hold(false)}
function playClips(l,my){let i=0;const nx=()=>{if(my!==vk)return;if(i>=l.length){hold(false);return}VOICE.onended=nx;VOICE.onerror=()=>my===vk&&hold(false);VOICE.src=l[i++];hold(true);const p=VOICE.play();if(p)p.catch(()=>my===vk&&hold(false))};nx()}
/* One man speaks: (1) his recorded clips, (2) the same kind of Egyptian male voice from the server for new sentences, (3) only when there are no
   recordings at all, the device's Egyptian male voice if it has one. No other voice is ever used; without one of these the caption is enough. */
const SHAKIR=()=>{if(VM&&Object.keys(VM).length)return null;try{return speechSynthesis.getVoices().find(v=>/^ar[-_]EG/i.test(v.lang)&&/shakir/i.test(v.name))||null}catch(e){return null}};
let vk=0,VOFF=0;
/* a "listen" button is shown only when he really has a voice for it */
const canSay=key=>!!(VM&&key&&VM[key]||SHAKIR()||Backend.voice&&ACCT&&Date.now()>VOFF);
function hold(on){speaking=on;Hadota.talk(on);if(gain&&!mute)gain.gain.setTargetAtTime(on?vol*.3:vol,ac.currentTime,.25)}
async function speak(t,key,forced){t=gv(t);
 stopVoice();const my=vk,go=l=>playClips(l,my);
 if(!VM){await VMP;if(my!==vk)return}
 if(key&&VM[key])return go(["assets/voice/"+VM[key]]);
 const GQL="أكلمك كراجل ولا كست؟";if(t.includes(GQL)&&!clipOf(GQL))t=t.replace(GQL,"").trim();   // not recorded yet: greet anyway, the question is on the screen
 const ss=withName(t);if(ss.length&&ss.every(Boolean))return go(ss.map(x=>"assets/voice/"+x));   // "طيب، ..." uses the plain question's recording
 if(Backend.voice&&ACCT&&Date.now()>VOFF)try{const b=await Backend.voice(spoken(t));if(my!==vk)return;if(b)return go([URL.createObjectURL(b)]);VOFF=Date.now()+6e5}catch(e){VOFF=Date.now()+6e5}
 const v=SHAKIR();if(v&&my===vk){const u=new SpeechSynthesisUtterance(spoken(t));u.voice=v;u.lang=v.lang;u.pitch=.95;u.onstart=()=>my===vk&&hold(true);u.onend=u.onerror=()=>my===vk&&hold(false);speechSynthesis.speak(u);return}
 if(forced)toast("الرد ده لسه مالوش تسجيل صوتي")}
function hushAudio(hide){try{if(hide){if(ac&&ac.state==="running")ac.suspend();if(window._a)window._a.pause();stopVoice()}else{if(ac&&ac.state==="suspended")ac.resume();if(window._a&&!mute)window._a.play().catch(()=>{})}}catch(e){}}
document.addEventListener("visibilitychange",()=>hushAudio(document.hidden));
addEventListener("pagehide",()=>hushAudio(true));addEventListener("pageshow",()=>hushAudio(false));

/* ---- helpers ---- */
const uid2=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const rid=e=>e.id||(e.id=String(e.at));
const findE=id=>{const u=me();return u?u.history.find(e=>rid(e)===id):null};
const dstr=ts=>new Date(ts).toLocaleDateString("ar-EG-u-nu-latn",{day:"numeric",month:"short"});
const tstr=ts=>new Date(ts).toLocaleString("ar-EG-u-nu-latn",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const beanName=id=>{const b=BEANS.find(x=>x.id===id);return b?A(b.name):id};
const recipeTitle=e=>{const d=drinkById(e.drink);return(d?A(d.name):"قهوة")+(e.blend&&e.blend[0]?" ببن "+beanName(e.blend[0].bean):"")};
const snap=R=>({drink:R.drink.id,serve:R.serve,method:R.method,blend:R.blend.map(p=>({bean:p.bean.id,percent:p.percent})),roast:R.roast,grind:R.grind,dose:R.dose,milk:R.milk,sweetness:R.sweetness,addons:R.addons,profile:R.profile,aroma:R.aroma,notes:R.notes});
const hydrate=e=>{let s=e.recipe;if(!s){const r=recommend(e.answers||{},null);if(!r)return null;s=snap(r)}return{drink:drinkById(s.drink),serve:s.serve,method:s.method,blend:s.blend.map(p=>({bean:BEANS.find(b=>b.id===p.bean),percent:p.percent})),roast:s.roast,grind:s.grind,dose:s.dose,milk:s.milk,sweetness:s.sweetness,addons:s.addons,profile:s.profile,aroma:s.aroma,notes:s.notes}};
const errM=e=>{const m=String(e&&e.message||e);return/table-create-no-id|post-create-no-id/.test(m)?"قاعدة البيانات ما أكدتش حفظ العملية، فمش هنعرضها كنجاح. جرّب مرة تانية.":/media-too-big/.test(m)?"الصورة كبيرة على المعاينة. جرّب صورة أصغر.":/video-unsupported/.test(m)?"الفيديو مش مدعوم في المعاينة (شغّال على النسخة المنشورة).":/not-member/.test(m)?"الأعضاء بس يقدروا يصوّتوا.":/repost_private/.test(m)?"مينفعش تعيد نشر منشور ترابيزة برّا الترابيزة.":/duplicate key|already exists|23505/.test(m)?"انت بعت الطلب ده قبل كده.":errMsg(e)};
let COMMUNITY_ERRORS={};
const communityErrorsHTML=()=>Object.values(COMMUNITY_ERRORS).map(m=>"<p>"+esc(m)+"</p>").join("");
const communityStatus=()=>'<div id="community-errors" class="card warn '+(Object.keys(COMMUNITY_ERRORS).length?"":"hide") + '" role="alert">'+communityErrorsHTML()+"</div>";
function updateCommunityErrors(){const el=$("#community-errors");if(!el)return;el.innerHTML=communityErrorsHTML();el.classList.toggle("hide",Object.keys(COMMUNITY_ERRORS).length===0)}
function showCommunityError(key,e){const message=errMsg(e);COMMUNITY_ERRORS[key]=message;if($("#community-errors"))updateCommunityErrors();else toast(message)}
function clearCommunityError(key){if(COMMUNITY_ERRORS[key]){delete COMMUNITY_ERRORS[key];updateCommunityErrors()}}
const favBtn=e=>{const on=(me().favs||[]).includes(rid(e));return`<button class="btn alt" data-a="fav" data-id="${rid(e)}" aria-pressed="${on}">${ic("heart")}${on?"شيل من المفضلة":"ضيف للمفضلة"}</button>`};

/* ---- the recipe (shared by the result page and the recipe page) ---- */
/* these ingredients meet the hot coffee before the milk */
const FIRST=["mocha","white-mocha","cinnamon-latte","spanish-latte","shaken-espresso"];
function recipeCards(R,a){const d=R.dose,tw=tahweeg(R,a);
const steps=(T.steps[R.method]||[]).map(s=>f(s,{water:d.waterMl,g:d.grams,grind:A(GRIND_NAMES[R.grind]),min:d.minutes,temp:d.tempC,shots:d.shots}));
const fin=finishOf(R.drink.id,R.serve);
const mk=R.milk&&!["blended-iced"].includes(R.drink.id)?f(R.serve==="hot"?T.extra.milkHot:T.extra.milkIced,{ml:R.milk.ml,milk:A(MILKS.find(x=>x.id===R.milk.id).name)}):"";
const sw=R.sweetness.tsp?f(T.result.sugarSome,{tsp:R.sweetness.tsp,type:R.sweetness.sweetener?A(SWEETENERS.find(x=>x.id===R.sweetness.sweetener).name):""}):T.result.sugarNone;
const adn=R.addons.map(x=>A(ADDONS.find(y=>y.id===x).name));
const meter=(k,v)=>`<div class="lv"><span>${T.result[k]}</span><span class="mt" aria-hidden="true">${[0,1,2,3].map(i=>`<i class="${i<=v?"f":""}"></i>`).join("")}</span><b>${lvl(k,v)}</b></div>`;
const tags=l=>`<div class="tags">${l.map(x=>`<span class="tag">${x}</span>`).join("")}</div>`;
return`<div class="stack"><section class="slip"><div class="hd0"><h2>${A(R.drink.name)}</h2><p>${R.serve==="hot"?T.result.hot:T.result.iced}</p></div><div class="bd">
<h3>${T.result.blend}</h3><div class="mix" aria-hidden="true">${R.blend.map(p=>`<i style="flex:${p.percent}"></i>`).join("")}</div>${R.blend.map((p,i)=>`<div class="pct k${i}"><i class="sq"></i><span>${A(p.bean.name)} <span class="mute">${T.result.species[p.bean.species]}</span></span><b>${p.percent}%</b></div>`).join("")}
<dl class="facts"><div><dt>${T.result.roast}</dt><dd>${A(ROAST_NAMES[R.roast])}</dd></div><div><dt>${T.result.grind}</dt><dd>${A(GRIND_NAMES[R.grind])}</dd></div><div><dt>المقدار</dt><dd>${d.grams} ${T.result.unit.g} بن<br>${d.waterMl} ${T.result.unit.ml} ميّه</dd></div></dl>
<h3>طعمها</h3>${meter("acidity",R.profile.acidity)}${meter("body",R.profile.body)}${meter("sweet",R.profile.sweet)}
<p class="kv"><span>${T.result.aroma}:</span> ${R.aroma.map(x=>A(FAMILIES.find(y=>y.id===x).name)).join("، ")}</p><p class="kv"><span>${T.result.notes}:</span> ${R.notes.map(x=>{const o=FLAVORS.find(y=>y.id===x);return o?A(o.name):x}).join("، ")}</p>
${R.drink.id==="arabic"?`<h3>البهارات</h3><p class="mute">هيل مجروش حوالي ٨ جم للكمية دي، وزعفران أو قرنفل لو بتحب. بتتحط في الآخر، مش بتتطحن مع البن.</p>`:`<h3>التحويجة اللي بتتطحن مع البن</h3>`}${R.drink.id==="arabic"?"":tw.length?tags(tw.map(t=>`${t.n} ${t.g} جم`))+`<p class="mute">المقادير لكل ١٠٠ جم بن، وبتتطحن معاه قبل التحضير.</p>`:`<p class="mute">من غير تحويجة المرة دي. الطعم اللي اخترته أحلى مع بن صافي.</p>`}</div></section>
<section class="card"><h3>${T.result.recipe}</h3><ol class="make">${[...steps,...(FIRST.includes(R.drink.id)&&fin?[fin]:[]),...(mk?[mk]:[]),...(!FIRST.includes(R.drink.id)&&fin?[fin]:[]),R.drink.id==="arabic"?"":sw,...(adn.length?[f(T.extra.addons,{list:adn.join("، ")})]:[])].filter(Boolean).map(x=>`<li><span>${x}</span></li>`).join("")}</ol></section></div>`}

/* ---- opinions: anything the user wants to say, any time; Hadota turns it into taste rules ---- */
const noteHTML=n=>`<div class="note"><small>${tstr(n.at)}</small>${n.recipe&&findE(n.recipe)?` <a href="#recipe/${n.recipe}"><small>${esc(recipeTitle(findE(n.recipe)))}</small></a>`:""}${n.text?`<p data-raw>${esc(n.text)}</p>`:""}${(n.tags||[]).length?`<div class="tags">${n.tags.map(x=>`<span class="tag">${(FEEDBACK_TAGS.find(t=>t.id===x)||{}).ar||x}</span>`).join("")}</div>`:""}${n.acts&&n.acts.length?`<p class="mute">حدوتة سجّل: ${n.acts.map(esc).join("، ")}</p>`:""}</div>`;
function opinionBox(e){const notes=e?(me().notes||[]).filter(n=>n.recipe===rid(e)):[];
return`<section class="card" id="ob"><h3>${e?"رأيك وتجربتك في الوصفة دي":"قول لحدوتة رأيك أو ذوقك"}</h3><p class="mute">اختار اللي ينطبق أو اكتب بكلامك، وحدوتة هيظبط خلطاتك الجاية عليه.</p>
<div id="ft" class="tags">${FEEDBACK_TAGS.map(t=>`<button class="tag ${S.fbSel&&S.fbSel.includes(t.id)?"on":""}" data-a="ftag" data-id="${t.id}">${t.ar}</button>`).join("")}</div>
<textarea id="fbt" rows="3" maxlength="600" placeholder="مثلاً: كانت حامضة شوية، وأنا بحب الشوكولاتة ومبحبش الفواكه" aria-label="رأيك"></textarea>
<button class="btn" data-a="fbsend" ${e?`data-id="${rid(e)}"`:""}>ابعت رأيي</button>${notes.length?`<h4>آراؤك في الوصفة دي</h4>${notes.map(noteHTML).join("")}`:""}</section>`}
function learnFrom(text,tags,e){const m=me(),lr=armOf(m)==="learner",rules=extractRules(text);tags=[...new Set([...tags,...rules.tags])];let acts=[];
 if(lr){m.prefs=applyRules(applyFeedback(m.prefs,tags),rules);acts=[...tags.map(x=>FB_ACT[x]).filter(Boolean),...rules.lines]}
 const n={id:uid2(),at:Date.now(),text,tags,recipe:e?rid(e):null,acts};m.notes=[...(m.notes||[]),n].slice(-200);if(e){e.fb={tags,text,at:n.at};e.fbActs=acts}
 sv();track("opinion_sent",{tags,chars:text.length,likes:Object.keys(rules.pf),caf:rules.caf||null,recipe:!!e,rating:e&&e.rating||null});
 try{Backend.sendFeedback&&Backend.sendFeedback({tags,rating:e&&e.rating||null,drink:e&&e.drink,roast:e&&e.roast})}catch(x){}return n}

/* ---- ask flow: one spoken line per question; spoken answers ---- */
const DGROUP=[["بلدي",d=>d.family==="traditional"],["إسبريسو باللبن",d=>d.family==="espresso"&&d.milkMl>0],["إسبريسو من غير لبن",d=>d.family==="espresso"],["فلتر وكولد برو",()=>true]];
const optBtn=(q,o)=>`<button class="opt ${S.sel.includes(o.id)?"on":""}" data-a="pick" data-id="${esc(o.id)}" ${q.multi?`aria-pressed="${S.sel.includes(o.id)}"`:""}>${q.id==="serve"?ic(o.id):""}<span>${esc(lab(q,o).replace(/\s*[☕🧊]/gu,""))}</span>${q.multi?ic("check"):""}</button>`;
/* 30+ drinks in one flat list are hard to scan, so they are shown in groups */
const optsHTML=q=>{const os=q.options(S.ans);if(q.id!=="drink")return os.map(o=>optBtn(q,o)).join("");const g=DGROUP.map(()=>[]);os.forEach(o=>g[DGROUP.findIndex(x=>x[1](drinkById(o.id)))].push(o));return g.map((l,i)=>l.length?`<div class="gh">${DGROUP[i][0]}</div>${l.map(o=>optBtn(q,o)).join("")}`:"").join("")};
V.ask=()=>{if(!me())return split(`${head(T.site.hero.nameLabel,T.site.hero.nameRequired)}<div class="form"><input type="text" id="nm" maxlength="30" autocomplete="given-name" enterkeyhint="go" placeholder="${T.site.hero.namePlaceholder}" aria-label="${T.site.hero.nameLabel}"><button class="btn" data-a="start">${T.site.hero.start}</button></div>`);
if(!S.started)reset();
if(!me().g)return split(`<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">أكلمك كراجل ولا كست؟</h2></div></div><div class="gask">${gBtns()}</div><p class="mute">عشان حدوتة يكلمك صح. ممكن تتغيّر من القايمة في أي وقت.</p>`);
if(!S.q)return res();
const q=S.q,n=S.stack.length+1,pc=Math.min(95,n*8);
return split(`<div class="qtop">${S.stack.length?`<button class="back" data-a="back">${ic("back")}رجوع</button>`:""}<div class="bar" role="progressbar" aria-label="تقدمك في الأسئلة" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div><span class="mute">${f(T.app.progress,{n})}</span></div>
<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">${T.q[q.id].ask}</h2></div></div>
<div class="opts ${q.id==="serve"?"two":""}" id="ops">${optsHTML(q)}</div>
${S.stack.length?"":`<div class="wish"><label for="wi">أو قولها بكلامك</label><div class="crow"><input type="text" id="wi" maxlength="300" enterkeyhint="go" placeholder="مثلاً: ساقعة بالكراميل ومش مسكرة"><button class="btn" data-a="wish">ظبّطها</button></div></div>`}<div class="qfoot">${q.multi?`<button class="btn" id="ct" data-a="cont" ${S.sel.length?"":"disabled"}>${T.app.continue} <span id="pk">(${S.sel.length} من ${q.max})</span></button>`:""}<button class="btn alt" data-a="vans" ${q.multi?`aria-label="جاوب بصوتك"`:""}>${ic("mic")}${q.multi?"":"جاوب بصوتك"}</button></div>`)};
function uiSel(){document.querySelectorAll("#ops .opt").forEach(b=>{const on=S.sel.includes(b.dataset.id);b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});const pk=$("#pk"),ct=$("#ct");if(pk&&S.q)pk.textContent=`(${S.sel.length} من ${S.q.max})`;if(ct)ct.disabled=!S.sel.length}
function togglePick(q,id){const ex=["any","none"];if(ex.includes(id))S.sel=[id];else{S.sel=S.sel.filter(x=>!ex.includes(x));if(S.sel.includes(id))S.sel=S.sel.filter(x=>x!==id);else if(S.sel.length<q.max)S.sel=[...S.sel,id];else toast(`آخرك ${q.max}. شيل واحدة عشان تختار دي.`)}uiSel()}
function listen(cb){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){toast("المتصفح ده مش بيدعم تسجيل الصوت. جرّب Chrome أو Edge.");return}const r=new R();r.lang="ar-EG";r.interimResults=false;r.maxAlternatives=3;
 r.onresult=e=>cb([...e.results[0]].map(x=>x.transcript));r.onerror=e=>toast(e.error==="not-allowed"?"اسمح للمتصفح باستخدام الميكروفون.":"مسمعتش حاجة، جرّب تاني");try{r.start();toast("سامعك… قول إجابتك")}catch(e){}}

/* ---- result page ---- */
function res(){const R=S.R;if(!R)return`<p>…</p>`;const m=me(),e=S.e,rt=e.rating||0;
return`<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">قهوتك جاهزة</h2></div></div><div class="split"><div>${recipeCards(R,S.ans)}</div><div class="stack">${stage("mini lg")}
<section class="card"><h3>${T.extras.rate}</h3><div class="stars" role="group" aria-label="${T.extras.rate}">${[1,2,3,4,5].map(n=>`<button class="star ${n<=rt?"on":""}" data-a="rate" data-n="${n}" aria-label="${n} من 5" aria-pressed="${n===rt}">${ic("star")}</button>`).join("")}</div>${rt?`<p role="status">${T.extras[rt>=4?"thanksHigh":"thanksLow"]}</p>`:""}
<p class="mute">${R.explored?T.learn.explored+" ":""}${m.model.n?f(T.learn.n,{n:m.model.n}):T.learn.none}</p></section>
<div class="acts">${favBtn(e)}<button class="btn alt" data-a="share">${ic("share")}${T.extras.share}</button><a class="btn alt" href="#shoplist" data-a="order">${ic("list")}ضيف البن لقايمة التسوق</a><button class="btn" data-a="again">${ic("pot")}جرّب خلطة تانية</button></div>${opinionBox(e)}</div></div>`}

/* ---- favourites and recipe pages ---- */
const recipeRow=e=>`<a class="rrow" href="#recipe/${rid(e)}"><span><b>${esc(recipeTitle(e))}</b><span class="mute">${dstr(e.at)}${e.roast?"، تحميص "+A(ROAST_NAMES[e.roast]):""}${e.rating?`، قيّمتها ${e.rating} من 5`:""}</span></span><span class="chev">${ic("go")}</span></a>`;
V.favorites=()=>{const u=me();if(!u)return V.ask();const l=(u.favs||[]).map(findE).filter(Boolean).reverse();
return split(`${backTo("#more","القايمة")}${head("المفضلة")}${l.length?`<div class="list">${l.map(recipeRow).join("")}</div>`:`<div class="card empty"><h3>لسه مفيش وصفات في المفضلة</h3><p class="mute">لما تعجبك خلطة، دوس «ضيف للمفضلة» وهتلاقيها هنا.</p><a class="btn" href="#ask">اعمل خلطة</a></div>`}`)};
V.recipe=()=>{const u=me();if(!u)return V.ask();const e=findE(tid());if(!e)return`<div class="card empty"><h3>الوصفة دي مش موجودة</h3><a class="btn" href="#usage">وصفاتي</a></div>`;const R=hydrate(e);
return`${backTo("#usage","وصفاتي")}<p class="mute">اتعملت ${tstr(e.at)}</p><div class="split"><div>${R?recipeCards(R,e.answers||{}):"<p>مقدرتش أرجّع تفاصيل الوصفة.</p>"}</div><div class="stack">
<div class="acts">${favBtn(e)}<a class="btn alt" href="#shoplist" data-a="orderE" data-id="${rid(e)}">${ic("list")}ضيف البن لقايمة التسوق</a></div>${opinionBox(e)}</div></div>`};

/* ---- usage page (replaces the old profile) ---- */
function curve(u){const r=u.history.filter(h=>h.rating);if(r.length<2)return`<p class="mute">محتاج وصفتين متقيّمتين على الأقل عشان يظهر المنحنى.</p>`;
const W=300,H=130,px=i=>20+i*(W-40)/(r.length-1),py=v=>H-20-(v-1)*(H-40)/4;
return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="منحنى رضاك عن الخلطات">${[1,2,3,4,5].map(v=>`<line x1="20" x2="${W-20}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"/><text x="4" y="${py(v)+4}" font-size="9" fill="var(--mute)">${v}</text>`).join("")}<polyline fill="none" stroke="var(--link)" stroke-width="2.5" points="${r.map((h,i)=>px(i).toFixed(1)+","+py(h.rating).toFixed(1)).join(" ")}"/>${r.map((h,i)=>`<circle cx="${px(i).toFixed(1)}" cy="${py(h.rating).toFixed(1)}" r="3.5" fill="var(--link)"/>`).join("")}</svg>`}
V.usage=()=>{const u=me();if(!u)return V.ask();const rl=ruleLines(u.prefs),notes=[...(u.notes||[])].reverse(),hist=[...u.history].reverse();
return`${head("وصفاتي وذوقي","",`<a class="btn sm" href="#ask" data-a="fresh">${ic("pot")}اعمل خلطة جديدة</a>`)}<div class="stats"><div><b>${u.history.length}</b>وصفة</div><div><b>${notes.length}</b>رأي</div><div><b>${(u.favs||[]).length}</b>مفضلة</div></div>
<div class="split"><div><h3>وصفاتك</h3>${hist.length?`<div class="list">${hist.map(recipeRow).join("")}</div>`:`<div class="card empty"><p class="mute">لسه مفيش وصفات.</p></div>`}
<section class="sec"><h3>آراؤك وتعليقاتك</h3>${notes.length?notes.map(noteHTML).join(""):`<p class="mute">لسه مكتبتش آراء.</p>`}</section><div id="act"></div></div>
<div class="stack"><section class="card"><h3>حدوتة لاحظ إيه على ذوقك</h3>${rl.length?`<ul>${rl.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p class="mute">لسه مفيش ملاحظات. قيّم خلطة أو اكتب رأيك، وهتلاقي هنا اللي حدوتة فهمه.</p>`}</section>
<section class="card"><h3>منحنى رضاك عن الخلطات</h3>${curve(u)}</section>${opinionBox(null)}</div></div>`};
V.profile=V.usage;
function loadAct(){const el=$("#act");if(!el||!ACCT)return;Backend.myActivity().then(a=>{const e2=$("#act");if(!e2)return;
 e2.innerHTML=`<h3>نشاطك في المجتمع</h3>`+(a.posts.length||a.comments.length?(a.posts.length?`<h4>منشوراتك</h4>${a.posts.map(p=>`<div class="note"><small>${tstr(p.at)}</small><p data-raw>${esc(p.text||"(صورة أو فيديو)")}</p></div>`).join("")}`:"")+(a.comments.length?`<h4>تعليقاتك</h4>${a.comments.map(p=>`<div class="note"><small>${tstr(p.at)}</small><p data-raw>${esc(p.text)}</p></div>`).join("")}`:""):`<p class="mute">لسه معملتش منشورات أو تعليقات في المجتمع.</p>`)}).catch(()=>{})}

/* ---- menu ---- */
V.more=()=>{const u=me(),row=(h,i,l,n)=>`<a class="row" href="${h}">${ic(i)}<span>${l}</span>${n?`<span class="n">${n}</span>`:""}${ic("go")}</a>`,sw=(a,l,on)=>`<button class="row" role="switch" aria-checked="${on}" data-a="${a}"><span>${l}</span><i class="sw"></i></button>`;
return`${head("القايمة")}<div class="split even"><div class="list">${row("#favorites","heart","المفضلة",u&&(u.favs||[]).length)}${row("#shoplist","list","قايمة التسوق",u&&(u.bag||[]).length)}${row("#usage","chart","وصفاتي وذوقي <span class='mute'>استخدامي ونشاطي</span>")}${row("#chat","talk","اسأل حدوتة عن القهوة")}${row("#guide","book","دليل القهوة <span class='mute'>مصر والعالم العربي: وصفات وماركات وأماكن</span>")}${row("#alerts","bell","الإشعارات",unread()||"")}${row("#account","user",ACCT?esc(ACCT.name):"سجّل دخول أو اعمل حساب")}</div>
<div><h3>${T.app.settings}</h3><div class="stack"><div class="list">${sw("mute","الصوت"+`<span class="mute">${VM&&Object.keys(VM).length?"صوت حدوتة والقهوة حواليه":"صوت القهوة. كلام حدوتة بيظهر مكتوب"}</span>`,!mute)}<div class="row"><span><label for="vl">${T.app.ambience}</label><input type="range" min="0" max="100" value="${vol*100}" id="vl"></span></div>${sw("theme","الوضع الليلي",isDark())}${sw("big",T.app.largeText,!!UI.big)}${window._ip?`<button class="row" data-a="install">${ic("down")}<span>ثبّت حدوتة على جهازك</span></button>`:""}</div>
${u?`<div class="list"><button class="row" data-a="out">${ic("user")}<span>مش ${nm()}؟ غيّر الاسم<span class="mute">وصفات ${nm()} هتفضل محفوظة على الجهاز</span></span></button>${u.g?`<button class="row" data-a="gflip">${ic("talk")}<span>${u.g==="f"?"حدوتة بيكلمك كست":"حدوتة بيكلمك كراجل"}<span class="mute">دوس عشان تغيّرها</span></span></button>`:""}<button class="row" data-a="wipe">${ic("trash")}<span>امسح وصفاتي وبيانات ذوقي<span class="mute">${ACCT?"من الجهاز ومن حسابك":"من الجهاز ده"}</span></span></button></div>`:""}</div><p class="mute" style="margin-top:1rem">صوت حدوتة معمول بـ <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">ElevenLabs</a> (elevenlabs.io)</p></div></div>`};

/* ---- shop: browse, product pages, shopping list (the shop itself is not open yet) ---- */
const SHOPWARN=`<div class="warn">${ic("info")}<div><b>المتجر لسه مش جاهز للشراء</b><p>اتفرج على البن وضيف اللي يعجبك لقايمة التسوق، وانسخها وخدها معاك لأي محل بن.</p></div></div>`;
const roasts=b=>`<div class="rst" aria-label="التحميص المتاح">${b.roasts.map(r=>`<span class="r-${r}"><i aria-hidden="true"></i>${A(ROAST_NAMES[r])}</span>`).join("")}</div>`;
const noteTags=l=>`<div class="tags">${l.map(x=>{const o=FLAVORS.find(y=>y.id===x);return`<span class="tag">${o?A(o.name):x}</span>`}).join("")}</div>`;
let SPF="arabica";
V.shop=()=>{const u=me(),bag=u?u.bag||[]:[];
return`${head("أنواع البن","",`<a class="btn alt sm" href="#shoplist">${ic("list")}قايمة التسوق (${bag.length})</a>`)}
<div class="tabs" role="group" aria-label="نوع البن">${["arabica","robusta","liberica","excelsa"].map(sp=>`<button class="tab ${SPF===sp?"on":""}" data-a="spf" data-t="${sp}" aria-pressed="${SPF===sp}">${T.result.species[sp]}</button>`).join("")}</div>
<div class="grid">${BEANS.filter(b=>b.species===SPF).map(b=>`<div class="card bean"><h3><a href="#product/${b.id}">${A(b.name)}</a></h3><span class="mute">${A(b.origin)}</span>${roasts(b)}${noteTags(b.notes.slice(0,3))}<div class="acts"><a class="btn alt sm" href="#product/${b.id}">التفاصيل</a>${bagBtn(b,bag,"sm")}</div></div>`).join("")}</div><div class="sec">${SHOPWARN}</div>`};
const bagBtn=(b,bag,c="")=>bag.includes(b.id)?`<button class="btn alt ${c}" data-a="unbag" data-id="${b.id}">${ic("check")}في القايمة</button>`:`<button class="btn ${c}" data-a="bag" data-id="${b.id}">${ic("plus")}ضيف للقايمة</button>`;
V.product=()=>{const b=BEANS.find(x=>x.id===tid());if(!b)return`<div class="card empty"><h3>البن ده مش موجود</h3><a class="btn" href="#shop">كل أنواع البن</a></div>`;const bag=(me()&&me().bag)||[],m=(l,v,t)=>`<div class="lv"><span>${l}</span><span class="mt" aria-hidden="true">${[0,1,2,3].map(i=>`<i class="${i<=v?"f":""}"></i>`).join("")}</span><b>${t}</b></div>`;
const more=BEANS.filter(x=>x.id!==b.id&&x.species===b.species&&x.aroma.some(y=>b.aroma.includes(y))).slice(0,3);
return`${backTo("#shop","أنواع البن")}<div class="split"><section class="slip"><div class="hd0"><h2>${A(b.name)}</h2><p>${A(b.origin)}، ${T.result.species[b.species]}</p></div><div class="bd">
<h3>طعمه</h3>${m(T.result.acidity,b.acidity,lvl("acidity",b.acidity))}${m(T.result.body,b.body,lvl("body",b.body))}${m(T.result.sweet,b.sweet,lvl("sweet",b.sweet))}${m("الكافيين",b.caffeine,["قليل","متوسط","عالي","عالي جداً"][b.caffeine]||"—")}
${noteTags(b.notes)}<p class="kv"><span>${T.result.aroma}:</span> ${b.aroma.map(x=>A(FAMILIES.find(y=>y.id===x).name)).join("، ")}</p><h3>التحميص المتاح</h3>${roasts(b)}</div></section><div class="stack">${bagBtn(b,bag)}<div class="warn">${ic("info")}<div><b>المتجر لسه مش جاهز للشراء</b><p>الوصف الكامل: لسه جاي، ومعاه الصور والأسعار.</p></div></div>${more.length?`<div><h3>أنواع قريبة منه</h3><div class="list">${more.map(x=>`<a class="rrow" href="#product/${x.id}"><span><b>${A(x.name)}</b><span class="mute">${A(x.origin)}</span></span><span class="chev">${ic("go")}</span></a>`).join("")}</div></div>`:""}</div></div>`};
V.shoplist=()=>{const u=me(),bag=u?u.bag||[]:[];
return split(`${backTo("#shop","أنواع البن")}${head("قايمة التسوق")}${bag.length?`<div class="stack"><div class="list">${bag.map(id=>`<div class="rrow"><span><a href="#product/${id}"><b>${beanName(id)}</b></a></span><button class="btn alt sm" data-a="unbag" data-id="${id}" aria-label="شيل ${beanName(id)}">${T.shop.remove}</button></div>`).join("")}</div><button class="btn" data-a="copy">انسخ القايمة</button>${SHOPWARN}</div>`:`<div class="card empty"><h3>القايمة فاضية</h3><p class="mute">ضيف البن اللي يعجبك وارجعله هنا.</p><a class="btn" href="#shop">اتفرج على البن</a></div>`}`)};

/* ---- blog: every article has its own page ---- */
const APIC=["bag","star","pot","list","hot"];
V.blog=()=>`${head(T.blog.title,T.blog.sub,`<a class="btn alt sm" href="#guide">${ic("book")}دليل القهوة</a>`)}<div class="arts">${ARTICLES.map((a,i)=>`<a class="art" href="#article/${a.id}"><span class="pic">${ic(APIC[i%APIC.length])}</span><span class="t"><h3>${A(a.title)}</h3><span class="mute">${f(T.blog.min,{n:a.minutes})}</span></span></a>`).join("")}</div>`;
V.article=()=>{const i=ARTICLES.findIndex(x=>x.id===tid()),a=ARTICLES[i];if(!a)return`<div class="card empty"><h3>المقال مش موجود</h3><a class="btn" href="#blog">كل المقالات</a></div>`;
return`${backTo("#blog",T.blog.title)}<div class="split"><article class="card read"><h2>${A(a.title)}</h2><p class="mute">${f(T.blog.min,{n:a.minutes})}</p>${a.body.ar.map(p=>`<p>${f(p)}</p>`).join("")}</article><div class="sticky"><h3>مقالات تانية</h3><div class="list">${ARTICLES.filter(x=>x!==a).map(x=>`<a class="rrow" href="#article/${x.id}"><span><b>${A(x.title)}</b><span class="mute">${f(T.blog.min,{n:x.minutes})}</span></span><span class="chev">${ic("go")}</span></a>`).join("")}</div></div></div>`};

/* ---- community: news feed (آخر الأخبار) for everybody + member-approved tables ---- */

const tx=t=>t.title+" "+(t.vibe||"");
const topicsLocal=()=>TOPICS.map(w=>({word:w,n:TB.filter(t=>tx(t).includes(w)).reduce((a,t)=>a+1+t.n,0)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,10);
const taste=()=>{const u=me(),h=u&&u.history.length?u.history[u.history.length-1]:null;if(!h)return[];const a=h.answers||{},nn=[A(drinkById(h.drink).name),...many(a,"flavor").map(x=>{const o=FLAVORS.find(y=>y.id===x);return o?A(o.name):""})];return nn.join(" ").split(/\s+/).filter(w=>w.length>2)};
const scoreT=t=>taste().filter(w=>tx(t).includes(w)).length;
const tph=()=>TP.length?`<div class="tags">`+TP.map(x=>`<button class="tag ${FT===x.word?"on":""}" data-a="tf" data-w="${esc(x.word)}" aria-pressed="${FT===x.word}">${esc(x.word)} <small>${x.n}</small></button>`).join("")+(FT?`<button class="tag" data-a="tf" data-w="">الكل</button>`:"")+"</div>":"";
const loadTopics=()=>{if(!Backend.topics)return;Backend.topics().then(r=>{TP=r;const p=$("#tp");if(p)p.innerHTML=tph()}).catch(()=>{})};
const HUES=["#3f4a2b","#b8322a","#8a4b22","#7b6554","#2a170d"];
const avatar=(n,id)=>`<span class="av" aria-hidden="true" style="background:${HUES[[...String(id||n)].reduce((a,c)=>a+c.charCodeAt(0),0)%HUES.length]}">${esc([...String(n||"؟")][0]||"؟")}</span>`;
const seatDots=t=>`<div class="seats" aria-hidden="true">${Array.from({length:t.cap},(_,i)=>`<i class="${i<t.n?"f":""}"></i>`).join("")}</div>`;
const reqBtns=t=>t.myReq==="pending"?`<p>طلبك مستني موافقة كل الأعضاء.</p><button class="btn alt sm" data-a="creq" data-id="${t.id}">الغي الطلب</button>`:t.myReq==="rejected"?`<p>الطلب اترفض.</p><button class="btn alt sm" data-a="creq" data-id="${t.id}">امسح الطلب</button>`:`<button class="btn sm" data-a="rjoin" data-id="${t.id}" ${t.cap-t.n>0?"":"disabled"}>اطلب الانضمام</button>`;
const tcard=t=>{const m=mine(t),free=t.cap-t.n;
return`<div class="card tcard"><h3 data-raw>${esc(t.title)}</h3><span class="mute">${[t.vibe,t.when].filter(Boolean).map(esc).join("، ")}</span>${!m&&scoreT(t)>0?` <span class="tag">قريبة من ذوقك</span>`:""}${seatDots(t)}<p>${free>0?(free===1?"فاضل مكان واحد":"فاضل "+free+" أماكن")+" من "+t.cap:"الترابيزة كاملة"}</p>
${m?`<p class="mute">${t.members.map(x=>esc(x.name)).join("، ")}</p>${t.pending.length?`<p><span class="dot">${t.pending.length}</span> طلب انضمام مستني ردك</p>`:""}<div class="acts"><a class="btn sm" href="#table/${t.id}">افتح الترابيزة</a><button class="btn alt sm" data-a="leave" data-id="${t.id}">سيب الترابيزة</button></div>`:reqBtns(t)}
${t.host===ACCT.id?`<button class="btn alt sm danger" data-a="rmtable" data-id="${t.id}">امسح الترابيزة</button>`:""}</div>`};
const tsec=(h,l)=>l.length?`<section class="sec"><h3>${h}</h3><div class="grid">${l.map(tcard).join("")}</div></section>`:"";
const tl=()=>{const ok=t=>!FT||tx(t).includes(FT),open=TB.filter(t=>!mine(t)&&t.cap-t.n>0&&ok(t)).sort((a,b)=>scoreT(b)-scoreT(a)||(b.cap-b.n)-(a.cap-a.n)),my=TB.filter(mine),full=TB.filter(t=>!mine(t)&&t.cap-t.n<=0&&ok(t));
 return TB.length?tsec("ترابيزاتك",my)+tsec("ترابيزات تقدر تنضم ليها",open)+(open.length?"":`<p class="mute" style="margin-top:.6rem">${FT?"مفيش ترابيزات مفتوحة عن «"+esc(FT)+"». افتح انت واحدة!":"مفيش ترابيزات مفتوحة دلوقتي. افتح انت واحدة!"}</p>`)+tsec("كاملة",full):`<div class="card empty"><h3>لسه مفيش ترابيزات</h3><p class="mute">افتح أول واحدة وصحابك هينضموا ليك.</p></div>`};
let LASTT="",CT="feed",TT="chat",TBK="",FEED=[],FS={table:null},FW=null,CMW={},OC={},CM={},PF=null,PICK="image",SUB={};
const msgsHTML=()=>MS.length?MS.map(m=>`<div class="m ${m.uid===ACCT.id?"me":""}"><small>${m.uid===ACCT.id?"":esc(m.name)+"، "}${new Date(m.at).toLocaleTimeString("ar-EG-u-nu-latn",{hour:"numeric",minute:"2-digit"})}</small><span data-raw>${esc(m.text)}</span></div>`).join(""):`<p class="mute" style="margin:auto">لسه مفيش كلام. ابدأ انت.</p>`;
const mh=msgsHTML;
const body1=x=>`${x.text?`<p class="ptxt">${esc(x.text)}</p>`:""}${x.mediaUrl?(x.mediaType==="video"?`<video src="${esc(x.mediaUrl)}" controls preload="metadata" class="pmed"></video>`:`<img src="${esc(x.mediaUrl)}" class="pmed" alt="صورة من المنشور" loading="lazy">`):""}`;
const cmList=id=>(CM[id]||[]).map(c=>`<div class="cm"><b>${esc(c.name)}</b> <small>${tstr(c.at)}</small><br>${esc(c.text)}</div>`).join("")||`<p class="mute">لسه مفيش تعليقات.</p>`;
const cmBox=id=>`<div class="cms"><div id="cl-${id}">${cmList(id)}</div><div class="crow"><input type="text" id="ci-${id}" maxlength="500" placeholder="اكتب تعليق" aria-label="تعليق"><button class="btn sm" data-a="pcsend" data-id="${id}">ابعت</button></div></div>`;
const postHTML=p=>{const o=p.repostOf;return`<article class="card pst" id="po-${p.id}"><div class="phd">${avatar(p.name,p.uid)}<div><b>${esc(p.name)}</b><small>${tstr(p.at)}${p.table?"، للترابيزة بس":""}</small></div></div>${o?(o.missing?`<p class="mute">أعاد نشر منشور اتمسح</p>`:`<p class="mute">أعاد النشر</p><div class="quote"><b>${esc(o.name)}</b>${body1(o)}</div>`):""}${body1(p)}
<div class="pact"><button class="pb ${p.liked?"on":""}" data-a="plike" data-id="${p.id}" aria-label="لايك" aria-pressed="${p.liked}">${ic("heart")}${p.likes}</button><button class="pb" data-a="pcm" data-id="${p.id}" aria-label="تعليقات" aria-expanded="${!!OC[p.id]}">${ic("talk")}${p.comments}</button><button class="pb" data-a="prepost" data-id="${p.id}" aria-label="إعادة نشر">${ic("repeat")}${p.reposts}</button>${ACCT&&p.uid===ACCT.id?`<button class="pb end" data-a="pdel" data-id="${p.id}" aria-label="امسح المنشور">${ic("trash")}</button>`:""}</div>${OC[p.id]?cmBox(p.id):""}</article>`};
const feedHTML=()=>FEED.length?FEED.map(postHTML).join(""):`<div class="empty"><h3>لسه مفيش منشورات</h3><p class="mute">اكتب أول واحد: وصفة، سؤال، أو صورة فنجانك.</p></div>`;
function updF(force){const fd=$("#fd");if(!fd)return;const a=document.activeElement;if(!force&&(fd.contains(a)&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA")||[...fd.querySelectorAll("input,textarea")].some(i=>i.value)))return;fd.innerHTML=feedHTML()}
function patchPost(id){const p=FEED.find(x=>x.id===id),el=$("#po-"+id);if(p&&el)el.outerHTML=postHTML(p)}
function updC(id){const l=$("#cl-"+id);if(l)l.innerHTML=cmList(id)}
const composer=tbl=>`<div class="card compose"><textarea id="pt" rows="2" maxlength="1000" placeholder="${tbl?"اكتب حاجة للترابيزة":"شارك فكرة أو وصفة أو سؤال"}" aria-label="منشور جديد"></textarea><div id="pv" class="mute"></div>
<div class="crow"><button class="pb" data-a="pimg" aria-label="ضيف صورة">${ic("photo")}</button><button class="pb" data-a="pvid" aria-label="ضيف فيديو">${ic("film")}</button>${tbl?`<span style="flex:1"></span>`:`<select id="pa" aria-label="مين يشوف المنشور">${paOpts()}</select>`}<button class="btn sm" data-a="ppost" data-t="${tbl||""}">انشر</button></div><input type="file" id="pfile" class="hide"></div>`;
const paOpts=()=>`<option value="">للكل</option>${TB.filter(mine).map(t=>`<option value="${t.id}" data-raw>ترابيزة: ${esc(t.title)}</option>`).join("")}`;
const tabs=(cur,list,act)=>`<div class="tabs" role="group">${list.map(([k,l])=>`<button class="tab ${cur===k?"on":""}" data-a="${act}" data-t="${k}" aria-pressed="${cur===k}">${l}</button>`).join("")}</div>`;
let NT=false;
function newTable(){return`<details class="card" id="nt" ${NT||!TB.length||wide()?"open":""}><summary>افتح ترابيزة جديدة</summary><label class="fl" for="tt">اسم الترابيزة</label><input type="text" id="tt" maxlength="60" placeholder="مثلاً: تركي بالهيل"><label class="fl" for="tv">نوع القعدة</label><select id="tv"><option>قعدة هادية</option><option>قهوة مختصة</option><option>تذوق وكبّينج</option><option>تركي وتحويجة</option><option>شباب وألعاب</option></select><label class="fl" for="tw">الميعاد</label><input type="text" id="tw" maxlength="60" placeholder="مثلاً: الخميس 9 مساءً"><label class="fl" for="tc">عدد الأماكن</label><select id="tc">${[2,3,4,5,6,8,10,12].map(n=>`<option ${n===6?"selected":""}>${n}</option>`).join("")}</select><button class="btn" data-a="mk">افتح الترابيزة</button></details>`}
V.community=()=>{const C=T.community;if(Backend.kind==="local"||(ACCT&&ACCT.id==="local"))return setupCard();if(!ACCT)return split(`${head(T.nav.community,C.tagline)}<div class="stack"><div class="card empty"><h3>ادخل بحسابك</h3><p class="mute">الحساب بيخلي باقي الأعضاء يعرفوا اسمك لما تنشر أو تقعد على ترابيزة.</p><a class="btn" href="#account">سجّل دخول أو اعمل حساب</a></div>${chall()}</div>`);
const ct=tabs(CT,[["feed","آخر الأخبار"],["tables","الترابيزات"]],"ctab");
return`${communityStatus()}${head(T.nav.community)}<div class="pushask">${askPush()}</div><div class="split">${CT==="feed"?`<div>${ct}${composer(null)}<div class="sm-only" style="margin-top:1rem">${chall()}</div><div id="fd">${feedHTML()}</div></div><aside class="lg sticky"><div class="stack">${chall()}<div><h3>ترابيزاتك</h3><div id="myt">${myTables()}</div></div></div></aside>`
:`<div>${ct}<div class="sm-only" style="margin-bottom:1.500rem">${wide()?"":newTable()}</div><div id="tp">${tph()}</div><div id="tl">${tl()}</div></div><aside class="lg sticky">${wide()?newTable():""}</aside>`}</div>`};
const myTables=()=>{const l=TB.filter(mine);return l.length?`<div class="list">${l.map(t=>`<a class="rrow" href="#table/${t.id}"><span><b data-raw>${esc(t.title)}</b><span class="mute">${t.n} من ${t.cap}</span></span>${t.pending.length?`<span class="dot">${t.pending.length}</span>`:""}<span class="chev">${ic("go")}</span></a>`).join("")}</div>`:`<div class="card"><p class="mute">لسه مش قاعد على ترابيزة.</p><button class="btn alt sm" data-a="ctab" data-t="tables">شوف الترابيزات</button></div>`};
const mpInner=t=>`<h3>الأعضاء (${t.n} من ${t.cap})</h3><div class="list">${t.members.map(m=>`<div class="row">${avatar(m.name,m.id)}<span>${esc(m.name)}</span>${m.id===t.host?`<span class="n">صاحب الترابيزة</span>`:""}</div>`).join("")}</div><section class="sec"><h3>طلبات الانضمام</h3><p class="mute">أي حد جديد لازم كل الأعضاء يوافقوا عليه.</p>${t.pending.length?t.pending.map(r=>{const yes=Object.values(r.votes).filter(v=>v===true).length,my=r.votes[ACCT.id];return`<div class="card"><div class="phd">${avatar(r.name,r.uid)}<div><b>${esc(r.name)}</b><small>وافق ${yes} من ${t.n}</small></div></div>${my===undefined?`<div class="acts" style="margin-top:.8rem"><button class="btn sm" data-a="vote" data-id="${t.id}" data-u="${r.uid}" data-v="1">أوافق</button><button class="btn alt sm" data-a="vote" data-id="${t.id}" data-u="${r.uid}" data-v="0">أرفض</button></div>`:`<p class="mute">${my?"انت وافقت.":"انت رفضت."}</p>`}</div>`}).join(""):`<p class="mute">مفيش طلبات دلوقتي.</p>`}</section>`;
const tableHead=t=>`<h2 data-raw>${esc(t.title)}</h2><p class="mute" data-raw>${[t.vibe,t.when].filter(Boolean).map(esc).join("، ")}</p>`;
const tside=t=>`<h3>${t.n} من ${t.cap} قاعدين</h3>${seatDots(t)}${t.members.map(m=>`<div class="phd" style="margin-top:.750rem">${avatar(m.name,m.id)}<div><b>${esc(m.name)}</b>${m.id===t.host?`<small>صاحب الترابيزة</small>`:""}</div></div>`).join("")}`;
V.table=()=>{if(!ACCT)return V.community();const t=TB.find(x=>x.id===tid()),back=backTo("#community","الترابيزات",'data-a="ctab" data-t="tables"'),status=communityStatus();
 if(!t){TBK="n";return split(`${back}${status}<p class="mute">بندوّر على الترابيزة…</p>`)}
 const hd=`<div id="th" class="ph"><div>${tableHead(t)}</div></div>`;
 if(!mine(t)){TBK="o";return split(`${back}${status}${hd}${seatDots(t)}<div class="card"><h3>الترابيزة دي للأعضاء بس</h3><p class="mute">الشات والمنشورات بيظهروا للأعضاء. ابعت طلب انضمام، ولما كل الأعضاء يوافقوا هتقعد معاهم.</p>${reqBtns(t)}</div>`)}
 TBK="m";const body=TT==="chat"?`<div class="chat" id="msgs">${msgsHTML()}</div><div class="crow"><textarea id="mi" rows="1" maxlength="500" placeholder="اكتب رسالتك" aria-label="رسالتك"></textarea><button class="btn" data-a="sendm">ابعت</button></div>`:TT==="feed"?`${composer(t.id)}<div id="fd">${feedHTML()}</div>`:`<div id="mp">${mpInner(t)}</div>`;
 return`${back}${status}${hd}<div class="split"><div>${tabs(TT,[["chat","الشات"],["feed","المنشورات"],["members",`الأعضاء${t.pending.length?` <span class="dot">${t.pending.length}</span>`:""}`]],"ttab")}${body}</div><aside class="lg card sticky" id="tha">${tside(t)}</aside></div>`};

/* subscriptions: one slot per kind, so re-subscribing one never kills another */
function sub(k,un){SUB[k]&&SUB[k]();SUB[k]=un}
function unsubAll(){Object.values(SUB).forEach(u=>u&&u());SUB={};Object.values(CMW).forEach(u=>u&&u());CMW={};OC={};FW&&FW();FW=null}
const watchT=()=>sub("t",Backend.watchTables(l=>{clearCommunityError("tables");TB=l;
 if(page()==="table"){const t=TB.find(x=>x.id===tid()),key=t?(mine(t)?"m":"o"):"n";if(key!==TBK){render();return}if(t){const h=$("#th");if(h)h.innerHTML=`<div>${tableHead(t)}</div>`;const mp=$("#mp");if(mp)mp.innerHTML=mpInner(t)}}
 const e=$("#tl");if(e)e.innerHTML=tl();const my=$("#myt");if(my)my.innerHTML=myTables();const ta=$("#tha");if(ta&&page()==="table"){const t=TB.find(x=>x.id===tid());if(t)ta.innerHTML=tside(t)}if(!Backend.topics)TP=topicsLocal();const pp=$("#tp");if(pp)pp.innerHTML=tph();
 const sel=$("#pa");if(sel&&page()==="community"){const v=sel.value;sel.innerHTML=paOpts();sel.value=v}},e=>showCommunityError("tables",e)));
const watchM=()=>sub("m",Backend.watchMessages(tid(),l=>{clearCommunityError("messages");MS=l;const e=$("#msgs");if(e){const at=!e.dataset.r||e.scrollTop+e.clientHeight>=e.scrollHeight-40;e.dataset.r=1;e.innerHTML=msgsHTML();if(at)e.scrollTop=e.scrollHeight}},e=>showCommunityError("messages",e)));
const watchF=scope=>{FS=scope;FW&&FW();FW=Backend.watchFeed(scope,l=>{clearCommunityError("feed");FEED=l;updF()},e=>showCommunityError("feed",e))};

function shrink(file,max,q){return new Promise((ok,no)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext("2d").drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(url);b?ok(b):no(new Error("shrink"))},"image/jpeg",q)};img.onerror=()=>no(new Error("shrink"));img.src=url})}
document.addEventListener("change",async e=>{if(e.target.id!=="pfile"||!e.target.files[0])return;const f0=e.target.files[0];
 if(PICK==="video"){if(f0.size>15*1024*1024){toast("الفيديو أكبر من ١٥ ميجا");return}PF={blob:f0,kind:"video"};$("#pv").textContent="فيديو: "+f0.name;return}
 try{const pv=Backend.kind==="preview",b=await shrink(f0,pv?640:1280,pv?.6:.82);PF={blob:b,kind:"image"};$("#pv").innerHTML=`<img src="${URL.createObjectURL(b)}" class="pmed" alt="">`}catch(x){toast("مقدرتش أفتح الصورة دي")}});
function pickFile(kind){const i=$("#pfile");if(!i)return;PICK=kind;i.accept=kind==="video"?"video/*":"image/*";i.value="";i.click()}

/* ---- one post on its own page (where a notification leads) ---- */
V.post=()=>{if(!ACCT)return V.community();const id=tid();if(FEED.length!==1||FEED[0].id!==id)FEED=FEED.filter(p=>p.id===id);return split(`${backTo("#community",T.nav.community)}${communityStatus()}<div id="fd">${FEED.length?feedHTML():`<p class="mute">بنجيب المنشور…</p>`}</div>`)};

/* ---- notifications ---- */
const NEWS=[["2026-12-23","حدوتة بقى ينادي عليك باسمك، ويكلم الستات بصيغة الستات."],["2026-12-22","حدوتة بقى يفهمك أحسن، حتى لو كتبت فرانكو، وكل معلومة في الدليل اتراجعت على مصادرها."]];
let AL=[],MUTED=[],PUSH=null,ALERR=false,alSeen=null;
const KINDS=[["like","لايك على منشوري"],["comment","تعليق على منشوري"],["reply","رد في كلام أنا مشارك فيه"],["repost","إعادة نشر لمنشوري"],["join","طلبات الانضمام لترابيزتي"],["table_post","منشور جديد في ترابيزتي"],["update","أخبار التطبيق"]];
const newsNew=()=>NEWS.filter(n=>n[0]>(UI.news||"")).length;
const unread=()=>AL.filter(a=>!a.read).length+(newsNew()?1:0);
const alertText=a=>{const w=a.name||"حد",m=a.n>2?` و${a.n-1} كمان`:a.n===2?" وواحد كمان":"";return{like:a.n>1?w+m+" عجبهم منشورك":w+" عجبه منشورك",comment:w+" علّق على منشورك",reply:w+" علّق على منشور انت معلّق عليه",repost:w+" أعاد نشر منشورك",join:w+" عايز ينضم للترابيزة، ومستني موافقتك",joined:"اتقبلت في الترابيزة، اتفضل اقعد",declined:"طلب الانضمام ماتقبلش",table_post:w+" نشر في ترابيزتك",update:"جديد في حدوتة"}[a.kind]||"إشعار جديد"};
const alertHref=a=>a.post?"#post/"+a.post:a.table?"#table/"+a.table:"#alerts";
const AIC={like:"heart",comment:"talk",reply:"talk",repost:"repeat",join:"people",joined:"check",declined:"people",table_post:"people",update:"star"};
function bellUI(){const n=unread(),b=$("#bn");if(!b)return;b.textContent=n>9?"9+":n;b.classList.toggle("hide",!n);$("#bell").setAttribute("aria-label",n?`الإشعارات، ${n} جديد`:"الإشعارات");try{if(navigator.setAppBadge)n?navigator.setAppBadge(n):navigator.clearAppBadge()}catch(e){}}
let unA=null;function watchA(){unA&&unA();unA=null;AL=[];MUTED=[];alSeen=null;ALERR=false;bellUI();if(!ACCT||!Backend.watchAlerts)return;
 unA=Backend.watchAlerts(l=>{const top=l.length?Math.max(...l.map(a=>Date.parse(a.at))):0,fresh=alSeen!==null&&l.find(a=>!a.read&&Date.parse(a.at)>alSeen);AL=l;alSeen=Math.max(alSeen||0,top);ALERR=false;bellUI();if(fresh){toast(alertText(fresh));Hadota.react(fresh.kind==="like"?"love":"wave")}if(page()==="alerts"){const e=$("#al");if(e)e.innerHTML=alList();if(fresh)openAlerts()}},()=>{ALERR=true;const e=$("#al");if(e)e.innerHTML=alList()});
 Backend.mutedAlerts().then(m=>{MUTED=m||[]}).catch(()=>{})}
const alRow=(href,i,h,t,at,isNew)=>`<a class="rrow al ${isNew?"new":""}" href="${href}"><span class="aic">${ic(i)}</span><span><b>${esc(h)}</b>${t?`<span class="mute" data-raw>${esc(t)}</span>`:""}<small>${at}</small></span>${isNew?`<span class="vh">جديد</span>`:""}</a>`;
const alList=()=>{const l=AL.map(a=>({at:Date.parse(a.at),h:alRow(alertHref(a),AIC[a.kind]||"bell",alertText(a),a.text,tstr(a.at),!a.read)})).concat(NEWS.map(n=>({at:Date.parse(n[0])-864e5,h:alRow("#home","star","جديد في حدوتة",gv(n[1]),dstr(n[0]),n[0]>(SAWNEWS||""))}))).sort((a,b)=>b.at-a.at);
 return(ALERR?`<div class="warn" style="margin-bottom:1rem">${ic("info")}<p>إشعارات الحكواتية مش واصلة دلوقتي. هنجرّب تاني لوحدنا.</p></div>`:"")+`<div class="list">${l.map(x=>x.h).join("")}</div>`};
let SAWNEWS=UI.news||"";
function openAlerts(){SAWNEWS=UI.news||"";const e=$("#al");if(e)e.innerHTML=alList();setTimeout(()=>{if(page()!=="alerts")return;UI.news=NEWS[0][0];uiSave();if(ACCT&&Backend.readAlerts&&AL.some(a=>!a.read))Backend.readAlerts().then(()=>{AL.forEach(a=>{a.read=true});bellUI()}).catch(()=>{});bellUI()},1200);pushState().then(()=>{const p=$("#pushb");if(p)p.innerHTML=pushHTML()})}
/* push: works with the app closed. "off" | "on" | "blocked" | "install" (iPhone needs the app on the home screen first) | "none" */
async function pushState(){try{if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window))return PUSH=/iP(hone|ad|od)/.test(navigator.userAgent)?"install":"none";if(Notification.permission==="denied")return PUSH="blocked";const r=await navigator.serviceWorker.getRegistration();const s=r&&await r.pushManager.getSubscription();return PUSH=s&&Notification.permission==="granted"?"on":"off"}catch(e){return PUSH="none"}}
const b64u=s=>Uint8Array.from(atob((s+"=".repeat((4-s.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const swReady=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error("no-service-worker")),1e4))]);
async function takePush(){const r=await swReady(),s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(await Backend.pushKey())});await Backend.savePush(s)}
/* phones drop a registration now and then, and an account can move to another phone: whoever allowed it once is registered again on every visit */
async function syncPush(){await pushState();if(ACCT&&Backend.savePush&&UI.push!=="off"&&(PUSH==="on"||PUSH==="off"&&Notification.permission==="granted")){try{await takePush()}catch(e){console.error("Hadota:",e)}await pushState()}askUI()}
/* the invitation on the home and community pages: only to someone signed in who has not answered yet. "Later" hides it for two weeks */
const askPush=()=>!ACCT||!Backend.savePush||UI.push==="off"||(UI.pushLater||0)>Date.now()||!(PUSH==="off"&&Notification.permission==="default"||PUSH==="install")?"":`<div class="warn pask">${ic("bell")}<div><b>تحب نقولك لما حد يعلّق أو يعمل لايك؟</b>${PUSH==="install"?`<p>على الآيفون: دوس مشاركة في المتصفح، واختار «إضافة إلى الشاشة الرئيسية»، وافتح حدوتة من هناك.</p><div class="acts"><button class="btn alt sm" data-a="pushlater">فهمت</button></div>`:`<p>هيوصلك إشعار حتى لو حدوتة مقفول، وتقدر تقفله في أي وقت.</p><div class="acts"><button class="btn sm" data-a="pushon">شغّل الإشعارات</button><button class="btn alt sm" data-a="pushlater">بعدين</button></div>`}</div></div>`;
function askUI(){document.querySelectorAll(".pushask").forEach(e=>{e.innerHTML=askPush()});const p=$("#pushb");if(p)p.innerHTML=pushHTML()}
async function dropPush(){try{const r=await navigator.serviceWorker.getRegistration(),s=r&&await r.pushManager.getSubscription();if(s){if(Backend.dropPush)await Backend.dropPush(s.endpoint).catch(()=>{});await s.unsubscribe()}}catch(e){}}
const pushHTML=()=>!ACCT||!Backend.savePush?"":PUSH==="install"?`<p class="mute">عشان الإشعارات توصلك على الآيفون: دوس مشاركة في المتصفح، واختار «إضافة إلى الشاشة الرئيسية»، وافتح حدوتة من هناك.</p>`:PUSH==="none"?`<p class="mute">المتصفح ده مش بيدعم الإشعارات. هتلاقيها هنا كل ما تفتح حدوتة.</p>`:PUSH==="blocked"?`<p class="mute">الإشعارات مقفولة من إعدادات المتصفح. افتحها من هناك لو عايزها توصلك.</p>`:`<div class="list"><button class="row" role="switch" aria-checked="${PUSH==="on"}" data-a="${PUSH==="on"?"pushoff":"pushon"}"><span>ابعتلي إشعار على الجهاز ده<span class="mute">يوصلك حتى لو حدوتة مقفول</span></span><i class="sw"></i></button>${PUSH==="on"&&Backend.testPush?`<button class="row" data-a="pushtest">${ic("bell")}<span>ابعتلي إشعار تجربة</span></button>`:""}</div>`;
const muteHTML=()=>!ACCT||!Backend.muteAlerts?"":`<h3 class="sec">عايز تعرف بإيه؟</h3><div class="list">${KINDS.map(([k,l])=>`<button class="row" role="switch" aria-checked="${!MUTED.includes(k)}" data-a="amute" data-k="${k}"><span>${l}</span><i class="sw"></i></button>`).join("")}</div>`;
V.alerts=()=>`${head("الإشعارات")}<div class="split"><div id="al">${alList()}</div><div class="stack">${ACCT?`<div id="pushb">${pushHTML()}</div><div>${muteHTML()}</div>`:`<div class="card"><h3>ادخل بحسابك</h3><p class="mute">بالحساب هتعرف لما حد يعلّق على منشورك، أو يعجبه، أو يقبلك في ترابيزة.</p><a class="btn" href="#account">سجّل دخول أو اعمل حساب</a></div>`}</div></div>`;
if("serviceWorker"in navigator)navigator.serviceWorker.addEventListener("message",e=>{const g=e.data&&e.data.go;if(typeof g==="string"&&/^#[a-z]/.test(g))location.hash=g});

/* ---- the coffee guide ---- */
let GQ="";
const gCard=k=>`<details class="card gd" id="g-${k.id}"><summary>${esc(k.t)}</summary><p>${esc(k.a)}</p>${stepsHTML(k.steps)}<div class="acts">${canSay("kb:"+k.id)?`<button class="btn alt sm" data-a="ghear" data-id="${k.id}">${ic("sound")}اسمعها من حدوتة</button>`:""}${k.go&&drinkById(k.go)?`<button class="btn sm" data-a="quick" data-s="${drinkById(k.go).serve[0]}" data-id="${k.go}">${ic("pot")}ظبّطها على ذوقي</button>`:""}</div>${srcHTML((k.s||[]).map(i=>KB_SRC[i]).filter(Boolean))}</details>`;
const gList=()=>{const w=Brain.words(GQ),cur=tid()||"eg",l=KBX().filter(k=>k.sec&&(w.length?w.every(x=>Brain.words([k.t,k.k,(k.q||[]).join(" "),k.a].join(" ")).some(y=>y.startsWith(x))):k.sec===cur));return l.length?`<div class="gl">${l.map(gCard).join("")}</div>`:`<div class="card empty"><h3>ملقيتش «${esc(GQ)}» في الدليل</h3><p class="mute">اسأل حدوتة عنها، يمكن يعرف.</p><a class="btn" href="#chat">اسأل حدوتة</a></div>`};
V.guide=()=>{const cur=tid()||"eg";return`${head("دليل القهوة","قهوة مصر والعالم العربي: حكايات ووصفات وماركات وأماكن. الأسعار والمواعيد بتتغير، فاسأل المكان قبل ما تنزل.")}<div class="gs"><label class="vh" for="gq">دوّر في الدليل</label><input type="text" id="gq" value="${esc(GQ)}" placeholder="دوّر: هيل، الفيشاوي، قهوة سعودي" enterkeyhint="search"></div><nav class="tabs" aria-label="أقسام الدليل">${KB_SEC.map(([k,l])=>`<a class="tab ${k===cur&&!GQ?"on":""}" href="#guide/${k}" ${k===cur&&!GQ?`aria-current="page"`:""}>${l}</a>`).join("")}</nav><div id="gl">${gList()}</div>`};
/* what the server knows that this copy of the app does not: edited answers, votes, and everybody's average taste */
function learnShared(){if(Backend.knowledge)Backend.knowledge().then(r=>{if(!r||r.length<20)return;const own=new Map(KB.map(k=>[k.id,k]));Brain.build(r.map(k=>{const o=own.get(k.id);return{...(o||{}),id:k.id,x:k.expert,sec:k.section,t:k.title,k:k.keywords,q:k.questions,a:k.answer,steps:k.steps||undefined,edited:!!o&&o.a!==k.answer}}))}).catch(()=>{});
 if(Backend.answerScores)Backend.answerScores().then(b=>{BIAS={...b,...BIAS}}).catch(()=>{});if(Backend.tastePrior)Backend.tastePrior().then(p=>{PRIOR=p}).catch(()=>{})}

/* ---- speaking to a woman: every text that appears on the screen passes here, except what people wrote themselves ---- */
let SAIDG=null;
const RAW="[data-raw],.ptxt,.quote,.cm,.m.me,.bub,#bb,[data-a=askq],script,style,textarea";
function femDOM(n){if(!me()||me().g!=="f")return;if(n.nodeType===3){const p=n.parentElement;if(p&&!p.closest(RAW)){const t=fem(n.data);if(t!==n.data)n.data=t}return}
 if(n.nodeType!==1||n.closest(RAW))return;for(const e of[n,...n.querySelectorAll("[placeholder],[aria-label]")])for(const a of["placeholder","aria-label"]){const v=e.getAttribute(a);if(v&&fem(v)!==v)e.setAttribute(a,fem(v))}
 const w=document.createTreeWalker(n,4),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(femDOM)}
new MutationObserver(l=>l.forEach(m=>m.type==="characterData"?femDOM(m.target):m.addedNodes.forEach(femDOM))).observe(document.body,{childList:true,subtree:true,characterData:true});
femDOM(document.body);

/* the name is for the start and for the moments that are about the person: meeting him, the taste he dreams of, the finished cup. Not in every sentence */
const PERSONAL=["flavor"],NEUTRAL=["طيب،","تمام،","حلو،"];let NTI=0;
const callOf=(id,first)=>first?((me().history||[]).length?T.lines.intro.split(". ").slice(1).join(". "):f(T.lines.intro,{name:rn()})):PERSONAL.includes(id)?`قولّي يا ${rn()}،`:NEUTRAL[NTI++%NEUTRAL.length];
/* ---- render: routing, say-once, subscriptions ---- */
function render(){const p=page(),k=V[p]?p:"home";bellUI();
 const nav=k==="table"?"community":["product","shoplist"].includes(k)?"shop":k==="article"?"blog":k==="post"?"community":k==="guide"?"blog":["recipe","favorites","usage","profile","more","account","chat","alerts"].includes(k)?"":k;
 $("#top").innerHTML=NAV.map(n=>`<a href="#${n[0]}" class="${n[0]===nav?"on":""}" ${n[0]===nav?`aria-current="page"`:""}>${n[1]}</a>`).join("");
 $("#tabs").innerHTML=NAV.map(n=>`<a href="#${n[0]}" class="${n[0]===nav?"on":""} ${n[0]==="ask"?"mid":""}" ${n[0]===nav?`aria-current="page"`:""}><span>${ic(n[2])}</span>${n[1]}</a>`).join("");
 if(k==="table"&&tid()!==LASTT){LASTT=tid();TT="chat"}
 unsubAll();$("#view").innerHTML=V[k]();talk(false);Hadota.place();
 if(ACCT&&k==="community"){watchT();loadTopics();if(CT==="feed")watchF({table:null})}
 if(ACCT&&k==="table"){watchT();const t=TB.find(x=>x.id===tid());if(t&&mine(t)){if(TT==="chat")watchM();if(TT==="feed")watchF({table:t.id})}}
 if(ACCT&&k==="post"){const id=tid();OC[id]=1;watchF({post:id});CMW[id]=Backend.watchComments(id,l=>{CM[id]=l;updC(id)})}
 if(k==="alerts")openAlerts();
 if(k==="usage")loadAct();
 for(const[id,go]of[["#mi","sendm"],["#ci","send"],["#wi","wish"],["#nm","start"],["#ap","signin"]]){const el=$(id);if(el)el.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();ACT[go]()}}}
 const nt=$("#nt");if(nt)nt.ontoggle=()=>{NT=nt.open};const cl=$("#chl");if(cl)cl.scrollTop=cl.scrollHeight;
 const b=wide()&&["ask"].includes(k)&&$("#hb")||$("#bb");   // on wide screens he says it himself
 const asked=k!=="ask"||!me()||me().g;if(!asked&&b){const l=`يا ${rn()}، أكلمك كراجل ولا كست؟`;if(SAIDG!==rn()){SAIDG=rn();say(l,b,`أهلاً يا ${rn()}!`)}else b.textContent=`أهلاً يا ${rn()}!`}
 if(asked&&b&&S.q&&k==="ask"){const q=S.q;if(S.saidQ!==q.id){const first=!S.saidQ;S.saidQ=q.id;const ask=T.q[q.id].ask;S.line=callOf(q.id,first);say(S.line+" "+ask,b,S.line.replace(/،$/,""));newStep()}else b.textContent=gv(S.line.replace(/،$/,""))}
 if(asked&&b&&!S.q&&S.R&&k==="ask"){if(S.saidR!==S.e.id){S.saidR=S.e.id;S.line=T.cheers[Math.floor(Math.random()*2)];say(f(T.result.intro,{name:rn()})+" "+S.line,b,S.line);newStep()}else b.textContent=gv(S.line)}
 const hb=$("#hb");if(hb&&hb!==b&&!hb.textContent&&window._greet){say(window._greet,hb);window._greet=0}
 const gq=$("#gq");if(gq)gq.oninput=()=>{GQ=gq.value.trim();$("#gl").innerHTML=gList();document.querySelectorAll("#view .tabs .tab").forEach(b=>{const on=!GQ&&b.getAttribute("href")==="#guide/"+(tid()||"eg");b.classList.toggle("on",on)})};
 const vl=$("#vl");if(vl)vl.oninput=()=>{vol=vl.value/100;audio()}}
/* a new question or a result starts at the top, with focus on its heading (keyboard and screen readers) */
function newStep(){const h=$("#qh");scrollTo(0,0);if(S.R&&!S.q)Hadota.react("party");if(h)h.focus({preventScroll:true})}
let RT=location.hash;addEventListener("hashchange",()=>{if(page()!=="guide"||RT.startsWith("#guide"))GQ="";if(page()!=="ask")stopVoice();if(location.hash==="#ask"&&RT==="#ask")return;RT=location.hash;render();scrollTo(0,0)});

/* ---- actions ---- */
Object.assign(ACT,{
gset(t){const m=me();if(!m)return;m.g=t.dataset.g;sv();Hadota.react("yes");render();if(page()!=="ask")toast("تمام يا باشا")},
gflip(){const m=me();m.g=m.g==="f"?"m":"f";sv();render()},
ghear(t){const k=KBX().find(x=>x.id===t.dataset.id);if(k)speak(k.a,k.edited?"":"kb:"+k.id,true)},
async amute(t){const k=t.dataset.k,m=MUTED.includes(k)?MUTED.filter(x=>x!==k):[...MUTED,k];try{await Backend.muteAlerts(m);MUTED=m;t.setAttribute("aria-checked",!m.includes(k))}catch(e){toast(errM(e))}},
async pushon(){try{if(await Notification.requestPermission()!=="granted"){await pushState();askUI();if(PUSH==="blocked")toast("الإشعارات مقفولة من إعدادات المتصفح");return}UI.push="on";uiSave();await takePush();track("push_on",{});toast("تمام، الإشعارات هتوصلك على الجهاز ده");if(Backend.testPush)Backend.testPush().catch(()=>{})}catch(e){console.error("Hadota:",e);await dropPush();toast("مقدرناش نشغّل الإشعارات دلوقتي. جرّب بعد شوية.")}await pushState();askUI()},
async pushoff(){UI.push="off";uiSave();await dropPush();await pushState();askUI();toast("مش هنبعت إشعارات للجهاز ده")},
pushlater(){UI.pushLater=Date.now()+12096e5;uiSave();askUI()},
async pushtest(){try{toast(await Backend.testPush()?"بعتنالك إشعار. هيوصلك كمان ثواني.":"جرّبت كتير النهارده. جرّب تاني بكره.")}catch(e){console.error("Hadota:",e);toast("مقدرناش نبعت الإشعار دلوقتي. جرّب بعد شوية.")}},
pick(t){const q=S.q,id=t.dataset.id;if(q.multi){togglePick(q,id);return}S.stack.push(JSON.stringify(S.ans));S.ans={...S.ans,[q.id]:id};nxt();render()},
vans(){const q=S.q;if(!q)return;listen(alts=>{const os=q.options(S.ans),opts=os.map(o=>({id:o.id,label:lab(q,o)}));let m=[];for(const t of alts){m=matchOptions(t,opts);if(m.length)break}
 if(!m.length){toast("مفهمتش «"+alts[0]+"». قولها تاني أو اختار من القايمة.");track("voice_answer",{q:q.id,ok:false});return}
 const L=id=>(opts.find(o=>o.id===id)||{}).label;track("voice_answer",{q:q.id,ok:true});
 if(q.multi){S.sel=m.slice(0,q.max).map(x=>x.id);uiSel();toast("فهمت: "+S.sel.map(L).join("، ")+". دوس «كمّل» لو تمام.");return}
 if(m[1]&&m[1].score===m[0].score){toast("مش متأكد قصدك أنهي واحدة. قولها تاني.");return}
 toast("فهمت: "+L(m[0].id));S.stack.push(JSON.stringify(S.ans));S.ans={...S.ans,[q.id]:m[0].id};nxt();render()})},
fav(t){const m=me(),id=t.dataset.id;if(!id)return;m.favs=m.favs||[];m.favs=m.favs.includes(id)?m.favs.filter(x=>x!==id):[...m.favs,id];sv();track("fav_toggled",{on:m.favs.includes(id)});toast(m.favs.includes(id)?"اتضافت للمفضلة":"اتشالت من المفضلة");render()},
fbsend(t){const id=t&&t.dataset?t.dataset.id:"",e=id?findE(id):null,txt=($("#fbt").value||"").trim().slice(0,600),tags=[...(S.fbSel||[])];if(!tags.length&&!txt){toast("اختار حاجة أو اكتب رأيك");return}learnFrom(txt,tags,e);S.fbSel=[];toast("اتسجّل رأيك يا "+rn());render()},
orderE(t){const m=me(),e=findE(t.dataset.id);if(e){m.bag=[...new Set([...(m.bag||[]),...e.blend.map(p=>p.bean)])];sv()}},
order(){track("order_started",{});const m=me();if(S.R)m.bag=[...new Set([...(m.bag||[]),...S.R.blend.map(p=>p.bean.id)])];sv()},
bag(t){const m=me();if(!m){toast("اكتب اسمك الأول عشان نحفظلك القايمة");location.hash="#ask";return}m.bag=[...new Set([...(m.bag||[]),t.dataset.id])];sv();toast("اتضاف لقايمة التسوق");render()},
spf(t){SPF=t.dataset.t;render()},
ctab(t){CT=t.dataset.t||CT;if(page()==="community")render()},
ttab(t){TT=t.dataset.t;render()},
async rjoin(t){try{await Backend.request(t.dataset.id);toast("الطلب اتبعت. لازم كل الأعضاء يوافقوا عليه.");track("join_requested",{});watchT()}catch(e){toast(errM(e))}},
async creq(t){try{await Backend.cancelRequest(t.dataset.id);watchT()}catch(e){toast(errM(e))}},
async vote(t){const tb=TB.find(x=>x.id===t.dataset.id),req=tb&&tb.pending.find(r=>r.uid===t.dataset.u);if(!req)return;try{await Backend.vote(tb.id,req,t.dataset.v==="1");track("join_vote",{approve:t.dataset.v==="1"});watchT()}catch(e){toast(errM(e))}},
async leave(t){try{await Backend.leave(t.dataset.id);watchT()}catch(e){toast(errM(e))}},
pimg(){pickFile("image")},pvid(){pickFile("video")},
async ppost(t){const txt=($("#pt").value||"").trim(),tbl=t.dataset.t||($("#pa")?$("#pa").value:"")||null;if(!txt&&!PF){toast("اكتب حاجة أو اختار صورة أو فيديو");return}
 try{const postId=await Backend.post({text:txt,table:tbl,file:PF&&PF.blob,kind:PF&&PF.kind});if(!postId)throw new Error("post-create-no-id");track("post_created",{table:!!tbl,media:PF?PF.kind:null});$("#pt").value="";PF=null;const pv=$("#pv");if(pv)pv.textContent="";
  if(tbl&&page()==="community"){TT="feed";LASTT=tbl;location.hash="#table/"+tbl;toast("اتنشر في الترابيزة، وفتحنا منشوراتها")}else{watchF({table:tbl||null});toast(tbl?"اتنشر في الترابيزة":"اتنشر")}}catch(e){toast(errM(e))}},
async plike(t){const p=FEED.find(x=>x.id===t.dataset.id);if(!p)return;const was=p.liked;p.liked=!was;p.likes+=was?-1:1;patchPost(p.id);try{await (was?Backend.unlike:Backend.like)(p.id)}catch(e){toast(errM(e));watchF(FS)}},
pcm(t){const id=t.dataset.id;if(OC[id]){delete OC[id];CMW[id]&&CMW[id]();delete CMW[id]}else{OC[id]=1;CMW[id]=Backend.watchComments(id,l=>{CM[id]=l;updC(id)})}patchPost(id)},
async pcsend(t){const id=t.dataset.id,i=$("#ci-"+id),v=(i&&i.value||"").trim();if(!v)return;try{await Backend.comment(id,v.slice(0,500));i.value="";track("comment_created",{})}catch(e){toast(errM(e))}},
async prepost(t){const p=FEED.find(x=>x.id===t.dataset.id);if(!p)return;const src=p.repostOf&&!p.repostOf.missing?p.repostOf.id:p.id;try{await Backend.post({text:"",table:p.table||null,repostOf:src});track("repost",{});watchF(FS);toast("اتعاد نشره")}catch(e){toast(errM(e))}},
async pdel(t){if(!confirm(gv("تمسح المنشور؟")))return;try{await Backend.deletePost(t.dataset.id);watchF(FS)}catch(e){toast(errM(e))}},
async sendm(){const v=($("#mi").value||"").trim();if(!v)return;$("#mi").value="";try{await Backend.say(tid(),v.slice(0,500));watchM()}catch(e){toast(errM(e))}},
async logout(){await dropPush();await Backend.signOut();ACCT=null;watchA();unsubAll();location.hash="#home";render()}
});
["vtest","export","cups","post","invite","art"].forEach(k=>{delete ACT[k]});

Backend.init().then(a=>{if(a)afterAuth(a)}).catch(()=>{});
render();
