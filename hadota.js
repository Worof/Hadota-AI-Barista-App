/* Hadota, the character. One living element that moves from page to page, so his pose and mood survive navigation.
   His layers come from scripts/cut_hadota.py. Poses are CSS classes (style.css, "Hadota moves"); this file decides when.
   Any element with [data-h] is a place he can stand; the first visible one gets him. */
const Hadota=(()=>{
const DIR="assets/hadota/",PARTS={head:[36.905,0.0,23.175],jaw:[38.73,19.603,14.286],brows:[38.492,7.475,14.048],"arm-r":[67.302,42.258,32.698],"arm-l":[0.476,18.917,24.444],"leg-l":[20.0,81.465,19.206],"leg-r":[55.635,81.236,16.587],back:[18.968,19.603,54.762],stream:[17.302,31.274,5.952],body:[0.0,17.773,76.032]};
const img=n=>`<img class="p p-${n}" src="${DIR}${n}.webp" alt="" draggable="false" style="left:${PARTS[n][0]}%;top:${PARTS[n][1]}%;width:${PARTS[n][2]}%">`;
const EYE=[["168,54 171,50 176,50 180,54 181,58 178,60 172,60 169,57",174,55.500],["195,59 198,56 204,54 209,57 212,62 206,64 200,64",202.500,59.500]];
const el=document.createElement("button");el.type="button";el.className="chr";el.dataset.a="hop";
el.innerHTML=`<span class="sh"></span><span class="walker"><span class="legs">${img("leg-l")}${img("leg-r")}</span><span class="up">${img("back")}${img("arm-l")}${img("stream")}${img("arm-r")}${img("body")}<i class="st s1"></i><i class="st s2"></i><i class="st s3"></i>
<span class="hd">${img("head")}${img("jaw")}<svg class="p eyes" viewBox="0 0 420 437"><defs>${EYE.map((e,i)=>`<clipPath id="hdE${i}"><polygon points="${e[0]}"/></clipPath>`).join("")}</defs>${EYE.map((e,i)=>`<g clip-path="url(#hdE${i})"><g class="pu"><circle cx="${e[1]}" cy="${e[2]}" r="4.300" fill="#20120c"/><circle cx="${e[1]-1.400}" cy="${e[2]-1.600}" r="1.250" fill="#fff"/></g></g><polygon class="lid" points="${e[0]}" fill="#b8622a" stroke="#b8622a" stroke-width="2"/><path class="lash" d="${i?"M195 61Q203 66 212 62":"M168 57Q174 62 181 58"}" fill="none" stroke="#2b1710" stroke-width="1.800" stroke-linecap="round"/>`).join("")}</svg>${img("brows")}</span></span></span><span class="beans" aria-hidden="true"></span><span class="hit"></span>`;
const still=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
let slot=null,mood="",mt=0,x=0,wt=0,lastSeen=0,last="";

/* ---- where he stands ---- */
function place(){const s=[...document.querySelectorAll("[data-h]")].find(e=>e.offsetParent!==null||e.closest("#splash:not(.hide)"));
 if(!s){el.remove();slot=null;return}
 if(s!==slot||!s.contains(el)){slot=s;s.appendChild(el);el.classList.toggle("bust",s.classList.contains("face"));el.tabIndex=s.classList.contains("face")?-1:0;stop();x=0;el.style.setProperty("--x","0px")}}
const bust=()=>el.classList.contains("bust");

/* ---- looking: eyes and head follow the pointer, a tapped spot, or the field being typed in ---- */
function lookAt(px,py){if(!slot)return;const r=el.getBoundingClientRect();if(!r.width)return;const dx=px-(r.left+r.width*.460),dy=py-(r.top+r.height*.140),d=Math.hypot(dx,dy)||1,k=Math.min(1,d/160);
 el.style.setProperty("--ex",(dx/d*k*3.600).toFixed(2)+"px");el.style.setProperty("--ey",(dy/d*k*2.600).toFixed(2)+"px");el.style.setProperty("--hr",(Math.max(-1,Math.min(1,dx/420))*6+Math.max(-1,Math.min(1,dy/500))*(dx<0?-2:2)).toFixed(2)+"deg")}
function lookFront(){for(const v of["--ex","--ey","--hr"])el.style.removeProperty(v)}
function lookEl(e){const r=e.getBoundingClientRect(),rtl=getComputedStyle(e).direction==="rtl",n=Math.min(1,(e.value||"").length/28);lookAt(rtl?r.right-r.width*n:r.left+r.width*n,r.top+r.height/2)}
let raf=0;addEventListener("pointermove",e=>{lastSeen=Date.now();if(raf||still())return;raf=requestAnimationFrame(()=>{raf=0;lookAt(e.clientX,e.clientY)})},{passive:true});
addEventListener("pointerdown",e=>{lastSeen=Date.now();if(!still())lookAt(e.clientX,e.clientY)},{passive:true});
addEventListener("input",e=>{if(e.target.matches("input[type=text],input[type=email],textarea")){lastSeen=Date.now();lookEl(e.target)}});
/* he politely looks away while a password is typed */
addEventListener("focusin",e=>{if(e.target.type==="password")react("shy",60000);else{if(mood==="shy")react("");if(e.target.matches("input,textarea"))lookEl(e.target)}});
addEventListener("focusout",e=>{if(e.target.type==="password"&&mood==="shy")react("")});

/* ---- moods ---- */
const MS={hop:750,yes:900,no:1300,sad:2600,wave:1900,pour:3600,laugh:1500,shiver:1500,party:2200,love:1500,think:60000,shy:60000,dance:3200,spin:1500,sneeze:2200,dizzy:2600,faint:3400,moon:2600,brows:1900,proud:2300,yawn:2600,sleep:36e5};
function react(name,ms){clearTimeout(mt);if(mood)el.classList.remove("m-"+mood);mood=name;if(!name||still()){mood="";return}void el.offsetWidth;el.classList.add("m-"+name);if(name==="party"||name==="love")beans(name==="party"?14:7);if(name==="sneeze")setTimeout(()=>mood==="sneeze"&&beans(9),1050);mt=setTimeout(()=>{el.classList.remove("m-"+name);mood=""},ms||MS[name]||1000)}
function beans(n){const b=el.querySelector(".beans");b.innerHTML=Array.from({length:n},(_,i)=>`<i style="--a:${(i/n*320+20+Math.random()*20).toFixed(0)}deg;--d:${(38+Math.random()*34).toFixed(0)}%;animation-delay:${(Math.random()*.180).toFixed(2)}s"></i>`).join("");setTimeout(()=>{b.innerHTML=""},1500)}

/* ---- walking: click the floor and he goes there ---- */
function stop(){clearTimeout(wt);el.classList.remove("walk")}
function walkTo(clientX){if(!slot||bust()||still())return;/* the floor runs from the edge of the room to the end of his own column, so he never walks over the text */
 const r=slot.getBoundingClientRect(),room=(slot.closest(".room")||slot).getBoundingClientRect(),w=el.offsetWidth,c=r.left+r.width/2,lo=Math.min(0,room.left+10+w/2-c),hi=Math.max(0,r.right-w/2-c+(slot.closest(".stage")?-10:0)),to=Math.max(lo,Math.min(hi,clientX-c));if(Math.abs(to-x)<14)return;
 const s=Math.max(.450,Math.abs(to-x)/(w*.550));x=to;el.style.setProperty("--wt",s.toFixed(2)+"s");el.style.setProperty("--x",to.toFixed(0)+"px");el.classList.add("walk");clearTimeout(wt);wt=setTimeout(stop,s*1000)}
document.addEventListener("click",e=>{const s=e.target.closest("[data-h],.room");if(!s||e.target.closest("button,a,input,label,textarea,.tx"))return;if(s.contains(el))walkTo(e.clientX)});

/* ---- tapping him: a different trick each time. The first ones say hello, then the jokes (jokes.js) come in a new order, each once before any comes back ---- */
const TRICKS=[["wave","يا أهلاً!"],["laugh","بتزغزغني!"]];let deck=[...TRICKS],taps=[],told="";
const mix=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
function next(){if(!deck.length){deck=mix([...JOKES,["pour","أحلى فنجان ليك"],["hop","صحصحت؟"],["yes","عينيا ليك"]]);if(deck[0][1]===told)deck.push(deck.shift());
  const h=new Date().getHours();if(h<5)deck.unshift(QUIPS.night);else if(h<10)deck.unshift(QUIPS.morning)}
 const[t,l]=deck.shift();told=l;react(t);return l}
function poke(){const now=Date.now(),slept=mood==="sleep";taps=[...taps.filter(t=>now-t<4000),now];
 const q=slept?QUIPS.woke:taps.length>=6?QUIPS.combo:null;if(!q)return next();if(!slept)taps=[];react(q[0]);return q[1]}
/* he wakes up as soon as somebody is there */
function wake(e){if(mood==="sleep"&&!(e.target.closest&&e.target.closest(".chr")))react("hop")}
addEventListener("pointerdown",wake,{passive:true});addEventListener("scroll",wake,{passive:true});addEventListener("keydown",wake);

/* ---- answers to what the user does ---- */
const ON={start:"wave",fresh:"yes",quick:"yes",cont:"yes",again:"yes",share:"love",bag:"yes",order:"yes",fbsend:"yes",ppost:"yes",mk:"party",vote:"yes",rjoin:"wave",vans:"think",wish:"think",aup:"love",adown:"sad",pushon:"party",tune:"yes",mic:"think"};
function on(act,t){if(act==="rate"){const n=+t.dataset.n;return react(n>=4?"party":n===3?"yes":n===2?"sad":"faint")}
 if(act==="pick"){const id=t.dataset.id;return react(id==="iced"?"shiver":id==="hot"?"pour":["sweet","kick","strong"].includes(id)?"laugh":"yes")}
 if(act==="fav")return react(t.getAttribute("aria-pressed")==="true"?"no":"love");if(ON[act])react(ON[act])}

/* ---- alone for a while: he keeps himself busy, sometimes tells a joke (written, never aloud), and in the end falls asleep ---- */
let jokes=0,onJoke=null;
function idle(){setTimeout(idle,4500+Math.random()*4500);if(!slot||document.hidden||mood||still()||el.classList.contains("walk"))return;const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
 if(Date.now()-lastSeen>5000){const k=Math.random();if(k<.350){lookAt(r.left+r.width*(Math.random()<.5?-1:2),r.top+r.height*.300);setTimeout(()=>{if(Date.now()-lastSeen>5000)lookFront()},1600)}}
 const alone=Date.now()-lastSeen;if(alone>9e4&&!bust())return react("sleep");
 if(alone>15e3&&jokes<3&&onJoke&&Math.random()<.35){jokes++;return onJoke(next())}
 const c=["pour","pour","stroll","wave","yes","brows","proud","yawn",...(bust()?[]:["dance","sneeze"])].filter(a=>a!==last);last=c[Math.floor(Math.random()*c.length)];
 if(last==="stroll"){const s=slot.getBoundingClientRect();walkTo(s.left+s.width*(Math.random()*1.200-.200))}else react(last)}
setTimeout(idle,3500);lastSeen=Date.now();
addEventListener("resize",()=>{x=0;el.style.setProperty("--x","0px");place()});
const talk=o=>el.classList.toggle("talk",o);
return{place,react,on,poke,talk,walkTo,lookFront,el,set onJoke(f){onJoke=f}}})();
