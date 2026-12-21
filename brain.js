/* Hadota's on-device brain. It answers in milliseconds, offline, and nothing leaves the phone.

   text -> embed() -> GATE  (a small softmax classifier trained by scripts/train_router.mjs) picks which experts should speak
                   -> ATTENTION over the knowledge base: four heads (words, letter patterns, rare key words, conversation so far) score every
                      known question; softmax turns the scores into weights, biased by the gate and by people's feedback
                   -> answer, or an order (parseOrder), or "I am not sure", in which case app.js asks the server model.
   This is a mixture of experts and attention in the plain sense of the words, sized for a phone. It is not a large language
   model: open-ended conversation is the job of supabase/functions/ask-hadota. */
const Brain=(()=>{
const D=1024,EXPERTS=["order","bean","brew","recipe","spice","culture","region","brand","place","fix","health","app","chat","off"];
const fold={roast:"bean",store:"brew"},xOf=k=>fold[k.x]||k.x;
const SYN={ازاي:"ازاى",كيف:"ازاى",طريقه:"ازاى",وصفه:"ازاى",عاوز:"عايز",عاوزه:"عايز",عايزه:"عايز",نفسي:"عايز",ابغي:"عايز",اريد:"عايز",قهوتي:"قهوه",القهوه:"قهوه",كوفي:"قهوه",ليش:"ليه",لماذا:"ليه",اين:"فين",وين:"فين",حبهان:"هيل",ميه:"مايه",مياه:"مايه",حليب:"لبن",مثلج:"ساقع",ساقعه:"ساقع",بارده:"ساقع",ايس:"ساقع",سخنه:"سخن",افضل:"احسن",شو:"ايه",ماهي:"ايه",الاسكندريه:"اسكندريه"};
const STOPS=new Set("يا في من علي على عن مع ده دي دا هو هي انا انت لو ممكن بس و او اوي جدا كده طب طيب بقي ال اللي ان".split(" "));
const clean=s=>normAr(String(s||"").toLowerCase()).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/(.)\1{2,}/g,"$1").replace(/[^\u0621-\u064Aa-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const stem=w=>{w=SYN[w]||w;if(w.length>5&&/^(بي|بت|هي|هت|هن|بن|مبي|مبت)/.test(w))w=w.replace(/^(مبي|مبت|بي|بت|هي|هت|هن|بن)/,"");if(w.length>5&&/(ها|هم|كم|لي|لك|ين)$/.test(w))w=w.slice(0,-2);if(w.length>4&&/^(وال|بال|لل|كال)/.test(w))w=w.replace(/^(وال|بال|لل|كال)/,"");else if(w.length>3&&w.startsWith("ال"))w=w.slice(2);return SYN[w]||w};
const words=s=>clean(s).split(" ").map(stem).filter(w=>w&&!STOPS.has(w));
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)%D};
const add=(m,k,v)=>m.set(k,(m.get(k)||0)+v);
const headW=s=>{const m=new Map();words(s).forEach(w=>add(m,hash("w"+w),1));return m};
const headC=s=>{const m=new Map();words(s).forEach(w=>{const p="#"+w+"#";for(let i=0;i<p.length-2;i++)add(m,hash("c"+p.slice(i,i+3)),1)});return m};
const embed=s=>{const m=new Map(),W=words(s);W.forEach((w,i)=>{add(m,hash("w"+w),1);if(i)add(m,hash("b"+W[i-1]+" "+w),.7);const p="#"+w+"#";for(let j=0;j<p.length-2;j++)add(m,hash("c"+p.slice(j,j+3)),.35)});let n=0;m.forEach(v=>n+=v*v);n=Math.sqrt(n)||1;m.forEach((v,k)=>m.set(k,v/n));return m};
const softmax=(a,t=1)=>{const M=Math.max(...a),e=a.map(x=>Math.exp((x-M)/t)),s=e.reduce((p,c)=>p+c,0);return e.map(x=>x/s)};

/* ---- the gate ---- */
let W=null;function weights(){if(W)return W;const M=typeof BRAIN_MODEL!=="undefined"?BRAIN_MODEL:null;if(!M)return null;const b=atob(M.w);W=new Float32Array(b.length);for(let i=0;i<b.length;i++)W[i]=((b.charCodeAt(i)<<24)>>24)*M.scale;return W}
function gate(text,ctx){const w=weights(),e=embed(text),z=EXPERTS.map((_,c)=>{if(!w)return 0;let s=BRAIN_MODEL.bias[c];e.forEach((v,k)=>{s+=w[c*D+k]*v});return s});if(ctx&&ctx.x){const i=EXPERTS.indexOf(ctx.x);if(i>=0)z[i]+=ctx.follow?2.2:.25}return softmax(z)}

/* ---- the memory he attends to: every known question is one key ---- */
let KEYS=[],IDF=null,ALL=[],VOC=null;
function build(entries){ALL=entries;KEYS=[];const df=new Map(),all=[];for(const k of entries)for(const t of[...(k.q||[]),(k.t||"")+" "+(k.k||"")]){const h=headW(t);all.push([k,t,h]);h.forEach((_,i)=>add(df,i,1))}
 IDF=i=>Math.log(1+all.length/(1+(df.get(i)||0)));
 const norm=(m,idf)=>{let n=0;const o=new Map();m.forEach((v,i)=>{const x=v*(idf?IDF(i):1);o.set(i,x);n+=x*x});n=Math.sqrt(n)||1;o.forEach((v,i)=>o.set(i,v/n));return o};build.norm=norm;
 VOC=new Map();for(const k of entries){const s=new Set();for(const t of[k.t,k.k,k.k,...(k.q||[])])words(t).forEach(w=>s.add(hash("w"+w)));words(k.a).forEach(w=>{const h=hash("w"+w);if(!s.has(h))s.add(-h-1)});VOC.set(k,s)}
 KEYS=all.map(([k,t,h],j)=>({k,w:norm(h,1),c:norm(headC(t)),topic:t.startsWith(k.t||"\0")}))}
const dot=(a,b)=>{let s=0;(a.size<b.size?a:b).forEach((v,i)=>{const o=(a.size<b.size?b:a).get(i);if(o)s+=v*o});return s};
const HEADS={w:4.6,c:3.0,rare:4.2,ctx:1.6,gate:.6};
/* rare head: how much of what the user said (weighted by how rare each word is) does this entry know about? */
const cover=(q,k)=>{const s=VOC.get(k);let a=0,b=0;q.forEach((v,i)=>{const w=IDF(i);b+=w;a+=s.has(i)?w:s.has(-i-1)?w*.45:0});return b?a/b:0};
function attend(text,ctx,g,bias={}){if(!KEYS.length)build(KB);const qh=headW(text),cv=new Map(),qw=build.norm(qh,1),qc=build.norm(headC(text)),cw=ctx&&ctx.follow&&ctx.kb?build.norm(headW(ctx.kb.t+" "+ctx.kb.k),1):null;
 const best=new Map();for(const K of KEYS){if(!cv.has(K.k))cv.set(K.k,cover(qh,K.k));const C=cv.get(K.k),raw=.36*dot(qw,K.w)+.26*dot(qc,K.c)+.38*C,s=HEADS.rare*C+HEADS.w*dot(qw,K.w)+HEADS.c*dot(qc,K.c)+(cw?HEADS.ctx*dot(cw,K.w)*2:0)+HEADS.gate*Math.log(1e-3+g[EXPERTS.indexOf(xOf(K.k))])+(bias[K.k.id]||0);const o=best.get(K.k);if(!o||s>o.s)best.set(K.k,{k:K.k,s,raw:Math.max(raw,o?o.raw:0)})}
 const l=[...best.values()].sort((a,b)=>b.s-a.s).slice(0,8),p=softmax(l.map(x=>x.s),.9);return l.map((x,i)=>({...x,p:p[i]}))}

/* ---- orders in plain Egyptian: "عايز حاجة ساقعة بالكراميل من غير سكر" -> answers the blend maker understands ---- */
const DR=[["turkish",/تركي|تركى|كنكه|محوج/],["arabic",/قهوه عربي|عربيه?\b.*هيل|سعودي|شقرا/],["spanish-latte",/سبانش|اسبانش|مكثف/],["caramel-macchiato",/كراميل ماكياتو/],["latte-macchiato",/لاتيه ماكياتو/],["white-mocha",/موكا (بيضا|وايت)|وايت موكا/],["cinnamon-latte",/لاتيه.*قرفه/],["cold-brew-latte",/كولد ?برو.*(لاتيه|لبن)/],["cold-brew",/كولد ?برو/],["flat-white",/فلات ?وايت/],["cappuccino",/كابتشينو|كابوتشينو|كابتشيتو/],["moka-pot",/موكا ?بوت/],["mocha",/موكا/],["cortado",/كورتادو/],["americano",/امريكان/],["affogato",/افوجاتو/],["blended-iced",/فرابيه|فرابتشينو|مخفوق/],["pour-over",/v ?60|بور ?اوفر/],["french-press",/فرنش ?بريس/],["aeropress",/اير?و?بريس/],["filter",/فلتر/],["iced-coffee",/ايس ?كوفي/],["phin",/فيتنامي/],["ristretto",/ريستريتو/],["lungo",/لونجو/],["doppio",/دوبيو|دبل/],["espresso-macchiato",/ماكياتو/],["espresso",/اسبر?يسو|اسبرسو/],["latte",/لاتيه/]];
const NEG="(?:من غير|بدون|بلاش|مش عايز|مش عاوز|مبحبش|ما بحبش|بكره|مش بحب|ولا)";
const MW=[["oat",/شوفان/],["almond",/لبن لوز|حليب لوز/],["coconut",/لبن جوز هند/],["soy",/صويا/],["skim",/خالي الدسم/],["lactosefree",/(خالي|من غير) لاكتوز/]];
function parseOrder(text){const t=clean(text),a={},no=w=>new RegExp(NEG+" (?:ال)?(?:اي )?"+w).test(t),said=[];let nomilk=no("(?:لبن|حليب)");
 for(const[id,r]of DR)if(r.test(t)&&DRINKS.some(d=>d.id===id)){a.drink=id;break}
 if(/ساقع|مثلج|تلج|ايس|بارد|كولد/.test(t)&&!no("(?:ساقع|تلج)"))a.serve="iced";else if(/سخن|دافي|حار/.test(t))a.serve="hot";
 const d=a.drink&&drinkById(a.drink);if(d){if(!a.serve&&d.serve.length===1)a.serve=d.serve[0];if(a.serve&&!d.serve.includes(a.serve)){a.swap=a.drink;delete a.drink}}
 if(/عالريحه|علي الريحه|(سكر|حلوه?) (خفيف|قليل)|سكر بسيط|قليل(?:ه)? السكر|مش مسكره|مش حلوه اوي/.test(t))a.sweetness="light";else if(/ساده|(من غير|بدون|بلاش|ولا) (?:اي )?سكر|دايت|سكر صفر/.test(t))a.sweetness="none";else if(/مظبوط|سكر وسط/.test(t))a.sweetness="medium";else if(/زياده|سكر كتير|مسكره|حلوه|مسكر/.test(t))a.sweetness="sweet";
 for(const[id,r]of MW)if(r.test(t)&&MILKS.some(m=>m.id===id)){a.milk=id;break}
 const fl=[],bad=[];for(const f of FLAVORS){const n=clean(f.name.ar).split(" ")[0].replace(/^ال/,"");if(n.length<3)continue;if(new RegExp("(?:^| |ال|ب)"+n).test(t)){(no("(?:ب|طعم )?(?:ال)?"+n)?bad:fl).push(f)}}
 if(/شوكولا|شيكولا|كاكاو/.test(t)&&!fl.some(f=>f.family==="nutty-cocoa")&&!no("(?:ال)?(?:شوكولا|شيكولا)"))fl.push(FLAVORS.find(f=>f.id==="chocolate"));
 const R=extractRules(text);if(R.caf)a.caffeine=R.caf;else if(/ديكاف|كافيين خفيف/.test(t))a.caffeine="gentle";else if(/تصحص|تفوق|صاحي|مصحصح|اسهر|مذاكره/.test(t))a.caffeine="kick";
 if(/حموضه (عاليه|كتير)|حامضه شويه|منعش/.test(t))a.acidity="bright";else if(/(من غير|بدون|مش عايز|بلاش|مبحبش|قليل\w*) (?:ال)?حموضه|حموضه (قليله|هاديه)|مش حامض/.test(t))a.acidity="soft";
 if(/تقيل|قويه|مركز|جامده/.test(t))a.strength="strong";else if(/قهوه خفيفه|خفيفه/.test(t)&&a.sweetness!=="light")a.strength="light";
 if(/تحميص(?:ه|ها)? (فاتح)|بن فاتح|محمصه فاتح/.test(t))a.roast="light";else if(/تحميص(?:ه|ها)? وسط|بن وسط/.test(t))a.roast="medium";else if(/غامق/.test(t))a.roast="dark";
 if(fl.length){a.aroma=[...new Set(fl.map(f=>f.family))].slice(0,3);a.flavor=fl.map(f=>f.id).slice(0,4)}
 const want=/عايز|عاوز|نفسي|اعملي|اعمللي|هات|محتاج|اطلب|ممكن (?:كوبايه|فنجان|حاجه)|ظبطلي|خلطه|ارشحلي|رشحلي|اقترح/.test(t),n=["drink","serve","sweetness","milk","flavor","strength","caffeine","roast","acidity"].filter(k=>a[k]!==undefined).length;
 return{a,n,want,nomilk,bad:bad.map(f=>f.id),milky:!nomilk&&/لبن|حليب|كريم/.test(t)}}
/* no drink named? choose the one that fits what was said */
function pickDrink(o,last){const a=o.a,f=a.aroma||[],has=x=>f.includes(x);let d;
 if(a.serve==="iced")d=o.nomilk||a.sweetness==="none"&&!o.milky&&!a.milk?"cold-brew":has("nutty-cocoa")?"mocha":a.milk||has("sweet")||a.sweetness==="sweet"||o.milky?"spanish-latte":a.strength==="strong"||a.caffeine==="kick"?"cold-brew":"latte";
 else if(has("spices"))d=o.milky?"cinnamon-latte":"turkish";else if(has("fruity")||has("floral")||a.acidity==="bright")d="pour-over";
 else if(a.milk||o.milky)d=has("nutty-cocoa")?"mocha":has("sweet")?"caramel-macchiato":a.strength==="strong"?"cortado":"latte";
 else if(a.caffeine==="kick"||a.strength==="strong")d=o.nomilk||a.sweetness==="none"?"doppio":"turkish";else if(has("nutty-cocoa")||has("sweet"))d=o.nomilk?"turkish":"mocha";else d=last&&drinkById(last)&&(!a.serve||drinkById(last).serve.includes(a.serve))?last:"turkish";
 const D0=drinkById(d);return D0&&(!a.serve||D0.serve.includes(a.serve))?d:(DRINKS.find(x=>x.serve.includes(a.serve||"hot"))||{}).id}
/* keep only answers the blend maker would really offer, in its own order; fill() completes the rest with sensible defaults */
function toAnswers(o,last){const w={...o.a};delete w.swap;w.drink=w.drink||pickDrink(o,last);w.serve=w.serve||drinkById(w.drink).serve[0];let a={};for(let i=0;i<24;i++){const r=nextQuestion(a);a=r.answers;const q=r.question;if(!q)break;const ids=q.options(a).map(x=>x.id);let v=w[q.id];if(Array.isArray(v)){v=v.filter(x=>ids.includes(x)).slice(0,q.max||9);if(!v.length)v=undefined}else if(v!==undefined&&!ids.includes(v))v=undefined;if(v===undefined){const rest={};let any=false;for(const k of Object.keys(w))if(a[k]===undefined&&k!==q.id&&k!=="serve"&&k!=="drink"){rest[k]=w[k];any=true}return{answers:a,wish:any?rest:null}}a={...a,[q.id]:v}}return{answers:a,wish:null}}
/* wishes the drink has no question for (a dark roast in a Turkish coffee) still count */
const rest=(a,w)=>{const o={...a};for(const k of["roast","strength","acidity","aroma","flavor"])if(w&&w[k]!==undefined&&o[k]===undefined)o[k]=w[k];return o};
const DEF={strength:"medium",acidity:"any",body:"any",aroma:["any"],milk:"whole",sweetness:"light",addons:["none"],roast:"auto",caffeine:"normal"};
function fill(start,wish={},soft={}){let a={...start};for(let i=0;i<24;i++){const r=nextQuestion(a);a=r.answers;const q=r.question;if(!q)return rest(a,wish);const ids=q.options(a).map(x=>x.id);let v=wish&&wish[q.id]!==undefined?wish[q.id]:soft[q.id]!==undefined?soft[q.id]:DEF[q.id];if(Array.isArray(v)){v=v.filter(x=>ids.includes(x)).slice(0,q.max||9);if(!v.length)v=undefined}else if(!ids.includes(v))v=undefined;if(v===undefined)v=q.multi?ids.slice(0,2):ids[0];if(q.multi&&!Array.isArray(v))v=[v];a={...a,[q.id]:v}}return a}

/* ---- one turn of conversation ---- */
const OUT=/انتخاب|سياس|رئيس|حكوم|برلمان|ماتش|مباراه|الدوري|كوره|بورصه|دولار|اسهم|بيتكوين|موبايل|لابتوب|عربيه مستعمل|فيلم|مسلسل|اغنيه|طقس|مواصلات/;
const SMALL=[["thanks",/^(?:متشكر|شكرا|تسلم|الف شكر)/],["who",/مين انت|انت مين|بنفسك|اسمك ايه/],["joke",/نكته|تضحك/],["hi",/^(?:يا )?(?:ازيك|ازي ال|اهلا|السلام|سلام|صباح|مساء|هاي|هالو)/]];
const FOLLOW=/^(?:طب|طيب|و)?\s*(?:و?(?:ازاي|طريقتها|طريقته|بتتعمل|بيتعمل|اعملها|اعمله|فين|منين|ليه|كام|قد ايه|غيره|غيرها|كمان|تاني|زي ايه|المقادير|مقاديرها|والمقادير|وبعدين))/;
function think(text,mem={},bias={}){const t=clean(text),W0=words(text),follow=!!mem.kb&&W0.length<=4&&(FOLLOW.test(t)||W0.length<=1&&!/سلام|شكر|اهلا/.test(t)),ctx={x:mem.x,kb:mem.kb,follow},g=gate(text,ctx),top=g.indexOf(Math.max(...g)),x=EXPERTS[top],o=parseOrder(text);
 /* safety first: these never depend on a score */
 const care=/(?:^| )(?:وانا |انا )?(?:حامل|الحمل|رضاعه|بترضع|برضع)(?: |$)/.test(t)?"pregnant":/(قلب|صدر|معدتي|نفسي ضيق|دوخه|ضغط|رعشه|بترعش).*(قهو|كافيين|فنجان)|(قهو|كافيين|فنجان).*(قلبي|صدري|معدتي|دوخه|ضغطي|رعشه|بترعش)/.test(t)?"heart":"";
 if(care){if(!ALL.length)build(KB);const kb=ALL.find(z=>z.id===care);if(kb)return{type:"kb",expert:"health",gate:1,kb,conf:1,facts:[kb],more:[]}}
 const isQ=/(?:^| )(?:علمني|عرفني|اشرحلي|فهمني|ايه|ازاي|ليه|يعني|فين|مين|امتي|كام|هل|الفرق|طريقه|وصفه|خطوات|مقادير|قد ايه|بيقعد|اسيب|بدأ|بيبقي|تبقي|ينفع|طالعه?|اتعلم|اعرف|اطحن|اقعد|طعمها|طعمه|بينزل|بتفور|بيختفي|درجه|نسبه)(?: |$)|^احسن/.test(t)||/[?؟]\s*$/.test(String(text).trim());
 const place=/كافيه|محمصه|مكان|فين|ماركه|بن (?:تركي|كويس|حلو)$/.test(t);
 const thing=/قهوه|مشروب|خلطه|حاجه|فنجان|كوبايه|كوبايا/.test(t);
 if(!place&&!isQ&&(o.n>=1&&o.want||x==="order"&&g[0]>.45&&(o.n>=1||o.want&&thing)||o.n>=2))return{type:"order",expert:"order",gate:g[0],order:o,conf:Math.min(.95,.55+.12*o.n)};
 if(!W0.length)return{type:"unsure",expert:"chat",conf:0,facts:[]};
 const coffee=/قهو|بن |كافي|كوفي|خلط|لاتيه|تركي|كافيه|مشروب/.test(t+" "),small=!coffee&&SMALL.find(z=>z[1].test(t));if(small){if(!ALL.length)build(KB);const kb=ALL.find(z=>z.id===small[0]);if(kb)return{type:"kb",expert:"chat",gate:1,kb,conf:1,facts:[kb],more:[]}}
 /* clearly not about coffee, and no coffee word next to it */
 if(OUT.test(t)&&!coffee)return{type:"off",expert:"off",gate:g[top],conf:.9,facts:[]};
 const hits=attend(text,ctx,g,/اسكندري/.test(t)&&!/اسكندراني/.test(t)?{...bias,"p-alex":3}:bias),h=hits[0],conf=Math.min(1,Math.max(0,(h.raw-.14)/.40))*(.45+.55*h.p)*(follow?1.6:1),facts=hits.slice(0,3).map(z=>z.k);
 if(x==="off"&&g[top]>.45&&h.raw<.42)return{type:"off",expert:"off",gate:g[top],conf:g[top],facts:[]};
 const kn=[...headW(text)].reduce((o,[i,v])=>{const w=IDF(i)*v;o[1]+=w;for(const e of VOC.values())if(e.has(i)){o[0]+=w;break}return o},[0,0]);
 if(conf<.27||conf<.7&&kn[0]<.34*kn[1])return{type:"unsure",expert:x,gate:g[top],conf,facts};
 return{type:"kb",expert:xOf(h.k),gate:g[EXPERTS.indexOf(xOf(h.k))],kb:h.k,conf:Math.min(1,conf),facts,more:hits.slice(1,4).filter(z=>z.p>.03).map(z=>z.k)}}
const OFF="ده برّه الأهوة شوية! أنا شاطر في البن والتحميص والوصفات والأماكن. اسألني فيهم وأنا تحت أمرك.";
return{think,gate,attend,parseOrder,pickDrink,toAnswers,fill,rest,build,embed,clean,words,EXPERTS,D,OFF,xOf,entries:()=>ALL}})();
