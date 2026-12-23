
const Backend=(()=>{
const CFG=window.HADOTA_CONFIG||{};
const ok=CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase;
const gid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let SB=null;
if(ok){
 const c=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey);let user=null;
 const nameOf=u=>(u&&u.user_metadata&&u.user_metadata.name)||(u&&u.email?u.email.split("@")[0]:"");
 const poll=(fn,cb,ms,onError)=>{let on=true,inFlight=false,lastError="";const run=async()=>{if(!on||inFlight)return;inFlight=true;try{const r=await fn();if(!on)return;lastError="";cb(r)}catch(e){if(on&&onError){const key=String(e&&((e.code||"")+":"+(e.message||""))||e);if(key!==lastError){lastError=key;try{onError(e)}catch(_){}}}}finally{inFlight=false}};run();const t=setInterval(run,ms);return()=>{on=false;clearInterval(t)}};
 const chk=r=>{if(r.error)throw r.error};
 const q=[];let qt=null;const flush=async()=>{if(!q.length||!user)return;const rows=q.splice(0,q.length);try{chk(await c.from("events").insert(rows))}catch(e){}};if(typeof addEventListener==="function")addEventListener("pagehide",flush);
 const TCOLS="id,title,vibe,meet_at,capacity,host,members_n,table_members(user_id,profiles!table_members_user_id_fkey(name)),table_requests(id,user_id,status,profiles!table_requests_user_id_fkey(name),table_votes(voter_id,approve))";
 const tables=async()=>{const{data,error}=await c.from("tables").select(TCOLS).order("created_at",{ascending:false}).limit(50);if(error)throw error;
  return data.map(t=>{const members=(t.table_members||[]).map(m=>({id:m.user_id,name:(m.profiles&&m.profiles.name)||"؟"})),reqs=t.table_requests||[],mine=reqs.find(r=>user&&r.user_id===user.id),isM=user&&members.some(m=>m.id===user.id);
   return{id:t.id,title:t.title,vibe:t.vibe,when:t.meet_at,cap:t.capacity,host:t.host,n:t.members_n,members,myReq:mine?mine.status:null,
    pending:isM?reqs.filter(r=>r.status==="pending").map(r=>({id:r.id,uid:r.user_id,name:(r.profiles&&r.profiles.name)||"؟",votes:Object.fromEntries((r.table_votes||[]).map(v=>[v.voter_id,v.approve]))})):[]}})};
 /* newest 100, shown oldest first (ascending + limit would freeze the chat at the first 100) */
 const msgs=async id=>{const{data,error}=await c.from("messages").select("id,body,created_at,user_id,profiles!messages_user_id_fkey(name)").eq("table_id",id).order("created_at",{ascending:false}).limit(100);if(error)throw error;return data.reverse().map(m=>({id:m.id,text:m.body,at:m.created_at,uid:m.user_id,name:(m.profiles&&m.profiles.name)||"؟"}))};
 const PCOLS="id,author,table_id,body,media_path,media_type,repost_of,like_count,comment_count,repost_count,created_at,profiles!posts_author_fkey(name)";
 const sig=new Map();   // signed-url cache so private images do not reload on every poll
 const mediaUrls=async ps=>{const m=new Map(),need=[];for(const p of ps){if(!p.media_path)continue;if(!p.table_id){m.set(p.id,c.storage.from("media").getPublicUrl(p.media_path).data.publicUrl);continue}const h=sig.get(p.media_path);if(h&&h.exp>Date.now())m.set(p.id,h.url);else need.push(p)}
  if(need.length){const{data,error}=await c.storage.from("media-private").createSignedUrls(need.map(p=>p.media_path),3600);if(error)throw error;(data||[]).forEach((d,i)=>{if(d&&d.signedUrl){sig.set(need[i].media_path,{url:d.signedUrl,exp:Date.now()+3000e3});m.set(need[i].id,d.signedUrl)}})}return m};
 const feed=async scope=>{let qb=c.from("posts").select(PCOLS).order("created_at",{ascending:false}).limit(60);qb=scope&&scope.post?qb.eq("id",scope.post):scope&&scope.table?qb.eq("table_id",scope.table):qb.is("table_id",null);
  const{data,error}=await qb;if(error)throw error;const ids=data.map(p=>p.id),oids=[...new Set(data.filter(p=>p.repost_of).map(p=>p.repost_of))];
  const[lk,og]=await Promise.all([ids.length?c.from("post_likes").select("post_id").eq("user_id",user.id).in("post_id",ids):{data:[]},oids.length?c.from("posts").select(PCOLS).in("id",oids):{data:[]}]);
  chk(lk);chk(og);const liked=new Set((lk.data||[]).map(x=>x.post_id)),orig=new Map((og.data||[]).map(x=>[x.id,x])),urls=await mediaUrls([...data,...(og.data||[])]);
  const shape=p=>({id:p.id,uid:p.author,name:(p.profiles&&p.profiles.name)||"؟",text:p.body,at:p.created_at,table:p.table_id,mediaType:p.media_type,mediaUrl:urls.get(p.id)||null,likes:p.like_count,comments:p.comment_count,reposts:p.repost_count,liked:liked.has(p.id)});
  return data.map(p=>({...shape(p),repostOf:p.repost_of?(orig.get(p.repost_of)?shape(orig.get(p.repost_of)):{missing:true}):null}))};
 const cmts=async id=>{const{data,error}=await c.from("post_comments").select("id,body,created_at,user_id,profiles!post_comments_user_id_fkey(name)").eq("post_id",id).order("created_at",{ascending:false}).limit(100);if(error)throw error;return data.reverse().map(m=>({id:m.id,text:m.body,at:m.created_at,uid:m.user_id,name:(m.profiles&&m.profiles.name)||"؟"}))};
 SB={kind:"supabase",needsEmail:true,
  async init(){const{data}=await c.auth.getSession();user=data.session?data.session.user:null;return user?{id:user.id,name:nameOf(user)}:null},
  async signUp(email,pw,name){const{data,error}=await c.auth.signUp({email,password:pw,options:{data:{name}}});if(error)throw error;if(!data.session)throw new Error("confirm-email");user=data.user;return{id:user.id,name}},
  async signIn(email,pw){const{data,error}=await c.auth.signInWithPassword({email,password:pw});if(error)throw error;user=data.user;return{id:user.id,name:nameOf(user)}},
  async signOut(){await c.auth.signOut();user=null},
  async loadData(){const{data}=await c.from("user_data").select("data").eq("user_id",user.id).maybeSingle();return data?data.data:null},
  async saveData(d){if(user)chk(await c.from("user_data").upsert({user_id:user.id,data:d,updated_at:new Date().toISOString()}))},
  watchTables:(cb,onError)=>poll(tables,cb,5000,onError),
  watchMessages:(id,cb,onError)=>poll(()=>msgs(id),cb,3500,onError),
  async create(t){const{data,error}=await c.from("tables").insert({title:t.title,vibe:t.vibe,meet_at:t.when,capacity:t.cap,host:user.id}).select("id").single();if(error)throw error;if(!data||!data.id)throw new Error("table-create-no-id");return data.id},
  /* joining = a request that every current member must approve (enforced by triggers in 002_social_and_requests.sql) */
  async request(id){chk(await c.from("table_requests").insert({table_id:id,user_id:user.id}))},
  async cancelRequest(id){chk(await c.from("table_requests").delete().eq("table_id",id).eq("user_id",user.id))},
  async vote(tid,req,approve){chk(await c.from("table_votes").insert({request_id:req.id,voter_id:user.id,approve}))},
  async leave(id){chk(await c.from("table_members").delete().eq("table_id",id).eq("user_id",user.id))},
  async remove(id){chk(await c.from("tables").delete().eq("id",id))},
  async say(id,text){chk(await c.from("messages").insert({table_id:id,user_id:user.id,body:text}))},
  watchFeed:(scope,cb,onError)=>poll(()=>feed(scope),cb,6000,onError),
  async post({text,table,file,kind,repostOf}){let path=null,type=null,bucket=table?"media-private":"media";
   if(file){type=kind;const ext=((file.name||"").split(".").pop()||(kind==="video"?"mp4":"jpg")).replace(/[^a-z0-9]/gi,"").slice(0,5)||"bin",name=Date.now()+"-"+Math.random().toString(36).slice(2,7)+"."+ext;
    path=table?table+"/"+user.id+"/"+name:user.id+"/"+name;const up=await c.storage.from(bucket).upload(path,file,{contentType:file.type||(kind==="video"?"video/mp4":"image/jpeg"),upsert:false});if(up.error)throw up.error}
   try{const{data,error}=await c.from("posts").insert({body:text||"",table_id:table||null,media_path:path,media_type:type,repost_of:repostOf||null}).select("id").single();if(error)throw error;if(!data||!data.id)throw new Error("post-create-no-id");return data.id}
   catch(e){if(path){try{const{error:cleanupError}=await c.storage.from(bucket).remove([path]);if(cleanupError)console.error("Hadota media cleanup failed:",cleanupError)}catch(cleanupError){console.error("Hadota media cleanup failed:",cleanupError)}}throw e}},
  async like(id){chk(await c.from("post_likes").insert({post_id:id,user_id:user.id}))},
  async unlike(id){chk(await c.from("post_likes").delete().eq("post_id",id).eq("user_id",user.id))},
  async comment(id,text){chk(await c.from("post_comments").insert({post_id:id,body:text}))},
  watchComments:(id,cb,onError)=>poll(()=>cmts(id),cb,5000,onError),
  async deletePost(id){const{data,error}=await c.from("posts").delete().eq("id",id).select("media_path,table_id");if(error)throw error;
   /* the row is gone; now remove its file too, otherwise a public photo stays reachable by link (needs the policies in 003_fixes.sql) */
   for(const p of data||[]){if(!p.media_path)continue;const r=await c.storage.from(p.table_id?"media-private":"media").remove([p.media_path]);if(r.error||!(r.data||[]).length)console.error("Hadota: the post was deleted but its media file was not:",p.media_path,r.error||"no permission, run 003_fixes.sql")}},
  /* recipes, ratings, taste model and usage events. The RPC fails loudly if 003 was not run, so the app never claims a delete that did not happen. */
  async deleteData(){if(!user)return;clearTimeout(qt);q.length=0;chk(await c.rpc("delete_my_data"))},
  async myActivity(){const[p,cm]=await Promise.all([c.from("posts").select("id,body,created_at,table_id").eq("author",user.id).order("created_at",{ascending:false}).limit(20),c.from("post_comments").select("post_id,body,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20)]);
   return{posts:(p.data||[]).map(x=>({id:x.id,text:x.body,at:x.created_at,table:x.table_id})),comments:(cm.data||[]).map(x=>({postId:x.post_id,text:x.body,at:x.created_at}))}},
  /* Telemetry: batched inserts into `events` (own rows only, no free text). Guests are not tracked remotely. */
  track(ev){if(!user)return;q.push({at:new Date(ev.t).toISOString(),name:ev.name,arm:ev.arm,session:ev.sid,props:ev.props});clearTimeout(qt);qt=setTimeout(flush,4000)},
  async sendFeedback(f){if(!user)return;chk(await c.from("feedback").insert({tags:f.tags,rating:f.rating,drink:f.drink,roast:f.roast}))},
  async topics(){const{data,error}=await c.rpc("trending_topics");if(error)throw error;return(data||[]).map(r=>({word:r.word,n:Number(r.n)}))},
  /* Data out: the question, this chat, the last blends with their stars and the taste rules. No name, no id. Returns {text,steps,order,map,next,kb} or {text:"",reason}. */
  async ask(m){const cut=(x,n)=>x?String(x).slice(0,n):"",{data,error}=await c.functions.invoke("ask-hadota",{body:{q:cut(m.q,1000),expert:cut(m.expert,20),ctx:cut(m.ctx,1800),rules:cut(m.rules,600),history:(m.history||[]).slice(-20).map(h=>({role:h.role,text:cut(h.text,1200)}))}});return error||!data?{text:"",reason:"unreachable"}:data},
  /* a real Egyptian male voice for sentences that have no recording; null when it is not set up */
  async voice(text){const{data,error}=await c.functions.invoke("hadota-voice",{body:{text:String(text).slice(0,600)}});return !error&&data&&typeof data==="object"&&data.size>500?new Blob([data],{type:"audio/mpeg"}):null},
  /* notifications (004). RLS returns only my own rows. */
  watchAlerts:(cb,onError)=>poll(async()=>{if(!user)return[];const{data,error}=await c.from("notifications").select("id,kind,body,n,post_id,table_id,created_at,read_at,actor,profiles!notifications_actor_fkey(name)").order("created_at",{ascending:false}).limit(50);if(error)throw error;
   return data.map(a=>({id:a.id,kind:a.kind,text:a.body||"",n:a.n,post:a.post_id,table:a.table_id,at:a.created_at,read:!!a.read_at,uid:a.actor,name:(a.profiles&&a.profiles.name)||""}))},cb,20000,onError),
  async readAlerts(){chk(await c.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null))},
  async mutedAlerts(){const{data,error}=await c.from("notification_prefs").select("muted").eq("user_id",user.id).maybeSingle();if(error)throw error;return data?data.muted:[]},
  async muteAlerts(muted){chk(await c.from("notification_prefs").upsert({user_id:user.id,muted}))},
  async pushKey(){const{data,error}=await c.functions.invoke("send-push",{method:"GET"});if(error||!data||!data.key)throw new Error("push-not-ready");return data.key},
  async savePush(s){const k=s.toJSON();chk(await c.rpc("save_push",{endpoint:k.endpoint,p256dh:k.keys.p256dh,auth_key:k.keys.auth}))},
  async testPush(device=null,wait=0){const{data,error}=await c.rpc("test_push",{device,wait});if(error)throw error;return data===true},
  async pushHealth(endpoint){const{data,error}=await c.from("push_subscriptions").select("sent_at,shown_at,fail").eq("endpoint",endpoint).maybeSingle();if(error)throw error;return data},
  async dropPush(endpoint){chk(await c.from("push_subscriptions").delete().eq("endpoint",endpoint))},
  /* learning from everybody: numbers only, never text */
  async rateRecipe(r){if(user)chk(await c.from("recipe_ratings").upsert({user_id:user.id,recipe:r.recipe,drink:r.drink,roast:r.roast,x:r.x,reward:r.reward,at:new Date().toISOString()}))},
  async tastePrior(){const{data,error}=await c.rpc("taste_prior");if(error)throw error;return data},
  async voteAnswer(v){if(!user)return null;const{data,error}=await c.from("answer_feedback").insert({question:String(v.q).slice(0,300),answer:String(v.a).slice(0,1500),kb_id:v.kb||null,expert:v.expert||null,engine:v.engine,vote:v.vote}).select("id").single();if(error)throw error;return data.id},
  async sayWhy(id,why){if(user)chk(await c.from("answer_feedback").update({why}).eq("id",id))},
  /* "how was your coffee?": the server counts the time, so the phone may be closed */
  async remind(r){if(user)chk(await c.rpc("remind_rating",{recipe:r.recipe,title:r.title.slice(0,120),minutes:r.minutes}))},
  async cancelReminder(recipe){if(user)chk(await c.rpc("cancel_reminder",{recipe}))},
  /* a photo of a coffee bag -> what is written on it. The picture is not kept. */
  async readBag(image){const{data,error}=await c.functions.invoke("read-bag",{body:{image}});return error||!data?{found:false,reason:"unreachable"}:data},
  /* a photo of the cup or the grind -> a guess at what to change. The picture is not kept. */
  async readCup(b){const{data,error}=await c.functions.invoke("read-cup",{body:b});return error||!data?{found:false,reason:"unreachable"}:data},
  /* reminders planned ahead (011): "peak", "low", "today", one of each */
  async planNudge(what,body,at){if(user)chk(await c.rpc("plan_nudge",{what,body:body.slice(0,160),due:new Date(at).toISOString()}))},
  async cancelNudge(what){if(user)chk(await c.rpc("cancel_nudge",{what}))},
  async myReminders(){const{data,error}=await c.rpc("my_reminders");if(error)throw error;return data},
  async announce(txt){const{data,error}=await c.rpc("owner_announce",{txt});if(error)throw error;return data},
  /* guests choose from a link (012). partyInfo and partyPick work without an account; only somebody with the link gets an answer */
  async partyStart(at){const{data,error}=await c.rpc("party_start",{at:at?new Date(at).toISOString():null});if(error)throw error;return data},
  async partyEnd(){chk(await c.rpc("party_end"))},
  watchParty:cb=>poll(async()=>{const{data,error}=await c.rpc("party_list");if(error)throw error;return data},cb,8000),
  async partyInfo(code){const{data,error}=await c.rpc("party_info",{code});if(error)throw error;return data},
  async partyPick(code,g){const{data,error}=await c.rpc("party_pick",{code,token:g.token,name:g.name,drink:g.drink,serve:g.serve,sugar:g.sugar,decaf:g.decaf,milk:g.milk||""});if(error)throw error;return data===true},
  async ownerReport(){const{data,error}=await c.rpc("owner_report");if(error)throw error;return data},
  /* 010: what people report, whom I do not want to see, drinks people with my taste liked, and leaving for good */
  async report(kind,target,reason){const{data,error}=await c.rpc("report_content",{kind,target:String(target),reason});if(error)throw error;return data===true},
  async blocks(){const{data,error}=await c.from("blocks").select("blocked,profiles!blocks_blocked_fkey(name)").order("created_at",{ascending:false});if(error)throw error;return data.map(b=>({id:b.blocked,name:(b.profiles&&b.profiles.name)||"؟"}))},
  async block(id){chk(await c.from("blocks").upsert({user_id:user.id,blocked:id},{ignoreDuplicates:true}))},
  async unblock(id){chk(await c.from("blocks").delete().eq("user_id",user.id).eq("blocked",id))},
  async moderate(kind,target,remove){const{data,error}=await c.rpc("owner_moderate",{kind,target:String(target),remove});if(error)throw error;
   if(data&&data.media){const r=await c.storage.from(data.private?"media-private":"media").remove([data.media]);if(r.error||!(r.data||[]).length)console.error("Hadota: the post was removed but its file was not:",data.media,r.error||"no permission")}},
  async peopleLikeMe(){const{data,error}=await c.rpc("people_like_me");if(error)throw error;return data||[]},
  /* the photos first, because nobody can delete them once the account is gone */
  async deleteAccount(){if(!user)throw new Error("no-account");clearTimeout(qt);q.length=0;const{data,error}=await c.from("posts").select("media_path,table_id").eq("author",user.id).not("media_path","is",null).limit(1000);if(error)throw error;
   for(const b of["media","media-private"]){const l=data.filter(p=>!!p.table_id===(b==="media-private")).map(p=>p.media_path);if(l.length)chk(await c.storage.from(b).remove(l))}
   chk(await c.rpc("delete_my_account"));user=null;await c.auth.signOut({scope:"local"}).catch(()=>{})},
  async answerScores(){const{data,error}=await c.rpc("answer_scores");if(error)throw error;return Object.fromEntries((data||[]).map(r=>[r.kb_id,Number(r.bias)]))},
  /* answers edited in the Table Editor reach the app without publishing it again */
  async knowledge(){const{data,error}=await c.from("knowledge").select("id,expert,section,title,keywords,questions,answer,steps").eq("active",true).limit(500);if(error)throw error;return data}}
}
/* ---- preview backend (claude.ai artifact database) ---- */
let db=null,uid=null,acct=null,rawT=[],rawF=[],tOn=false,fOn=false;
const ready=(async()=>{try{if(!window.claude)return;const u=await claude.use("user");uid=u&&u.id?await u.id():null;db=await claude.use("db")}catch(e){}})();
const need=()=>{if(!db||!uid)throw new Error("no-preview-db")};
const watch=(path,order,cb,onError)=>{let un=()=>{},dead=false;ready.then(()=>{if(!db||dead){if(!db&&!dead&&onError)onError(new Error("no-preview-db"));return}try{un=db.collection(path).orderBy(order[0],order[1]).limit(100).onSnapshot(s=>{if(!dead)cb(s.docs.map(d=>d.data()))},e=>{if(!dead&&onError)onError(e)})}catch(e){if(!dead&&onError)onError(e)}});return()=>{dead=true;try{un()}catch(e){}}};
const keep=()=>{ready.then(()=>{if(!db)return;if(!tOn){tOn=true;try{db.collection("tables").orderBy("at","desc").limit(100).onSnapshot(s=>{rawT=s.docs.map(d=>d.data())},()=>{})}catch(e){}}if(!fOn){fOn=true;try{db.collection("feed").orderBy("at","desc").limit(150).onSnapshot(s=>{rawF=s.docs.map(d=>d.data())},()=>{})}catch(e){}}})};
const myTables=()=>new Set(rawT.filter(t=>t.members.some(m=>m.id===uid)).map(t=>t.id));
const mapTable=t=>{const isM=t.members.some(m=>m.id===uid),reqs=t.requests||{},my=reqs[uid];return{id:t.id,title:t.title,vibe:t.vibe,when:t.when,cap:t.cap,host:t.host,n:t.members.length,members:isM?t.members:[],myReq:my?my.status:null,
 pending:isM?Object.entries(reqs).filter(([k,r])=>r.status==="pending").map(([k,r])=>({id:k,uid:k,name:r.name,votes:r.votes||{}})):[]}};
const shapeP=(p,all)=>({id:p.id,uid:p.uid,name:p.name,text:p.text,at:p.at,table:p.table||null,mediaType:p.media?p.media.type:null,mediaUrl:p.media?p.media.dataUrl:null,likes:Object.keys(p.likes||{}).length,comments:p.commentCount||0,reposts:all.filter(x=>x.repostOf===p.id).length,liked:!!(p.likes||{})[uid]});
const blobToUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
const PV={kind:"preview",needsEmail:false,
 async init(){await ready;if(!db||!uid)return null;keep();try{const s=await db.doc("accounts/"+uid).get();if(s.exists)return acct={id:uid,name:s.data().name}}catch(e){}return null},
 async signUp(_e,_p,name){try{need();await db.doc("accounts/"+uid).set({name});keep();return acct={id:uid,name}}catch(e){return LC.signUp(_e,_p,name)}},
 async signIn(){const a=await this.init();if(!a)throw new Error("no-account");return a},
 async signOut(){acct=null},
 async loadData(){return null},async saveData(){},async deleteData(){},
 watchTables:(cb,onError)=>{keep();return watch("tables",["at","desc"],d=>cb(d.map(mapTable)),onError)},
 watchMessages:(id,cb,onError)=>watch("tables/"+id+"/msgs",["at","asc"],cb,onError),
 async create(t){need();const id="t"+gid();await db.doc("tables/"+id).set({id,title:t.title,vibe:t.vibe,when:t.when,cap:t.cap,host:uid,at:Date.now(),members:[{id:uid,name:acct.name}],requests:{}});return id},
 async request(id){need();const r=db.doc("tables/"+id),t=(await r.get()).data();if(t.members.some(m=>m.id===uid))return;t.requests=t.requests||{};t.requests[uid]={name:acct.name,votes:{},status:"pending",at:Date.now()};await r.set(t)},
 async cancelRequest(id){need();const r=db.doc("tables/"+id),t=(await r.get()).data();if(t.requests)delete t.requests[uid];await r.set(t)},
 async vote(tid,req,approve){need();const r=db.doc("tables/"+tid),t=(await r.get()).data(),q=(t.requests||{})[req.uid];if(!q||q.status!=="pending")return;if(!t.members.some(m=>m.id===uid))throw new Error("not-member");q.votes[uid]=approve;
  if(!approve)q.status="rejected";else if(t.members.every(m=>q.votes[m.id]===true)){if(t.members.length>=t.cap)q.status="rejected";else{t.members.push({id:req.uid,name:q.name});delete t.requests[req.uid]}}await r.set(t)},
 async leave(id){need();const r=db.doc("tables/"+id),t=(await r.get()).data();t.members=t.members.filter(m=>m.id!==uid);if(t.requests)delete t.requests[uid];await r.set(t)},
 async remove(id){need();await db.doc("tables/"+id).delete()},
 async say(id,text){need();const m="m"+gid();await db.doc("tables/"+id+"/msgs/"+m).set({id:m,text,uid,name:acct.name,at:Date.now()})},
 watchFeed:(scope,cb,onError)=>{keep();return watch("feed",["at","desc"],d=>{const mt=myTables();rawF=d;const vis=d.filter(p=>scope&&scope.post?p.id===scope.post&&(!p.table||mt.has(p.table)):scope&&scope.table?p.table===scope.table&&mt.has(p.table):!p.table);
  cb(vis.map(p=>({...shapeP(p,d),repostOf:p.repostOf?(()=>{const o=d.find(x=>x.id===p.repostOf);return o?shapeP(o,d):{missing:true}})():null})))},onError)},
 async post({text,table,file,kind,repostOf}){need();let media=null;if(file){if(kind==="video")throw new Error("video-unsupported");if(file.size>260*1024)throw new Error("media-too-big");media={type:"image",dataUrl:await blobToUrl(file)}}
  const id="p"+gid();await db.doc("feed/"+id).set({id,uid,name:acct.name,text:text||"",at:Date.now(),table:table||null,media,repostOf:repostOf||null,likes:{},commentCount:0});return id},
 async like(id){need();const r=db.doc("feed/"+id),p=(await r.get()).data();p.likes=p.likes||{};p.likes[uid]=true;await r.set(p)},
 async unlike(id){need();const r=db.doc("feed/"+id),p=(await r.get()).data();if(p.likes)delete p.likes[uid];await r.set(p)},
 async comment(id,text){need();const cid="c"+gid();await db.doc("feed/"+id+"/comments/"+cid).set({id:cid,uid,name:acct.name,text,at:Date.now()});const r=db.doc("feed/"+id),p=(await r.get()).data();p.commentCount=(p.commentCount||0)+1;await r.set(p)},
 watchComments:(id,cb,onError)=>watch("feed/"+id+"/comments",["at","asc"],cb,onError),
 async deletePost(id){need();await db.doc("feed/"+id).delete()},
 async myActivity(){return{posts:rawF.filter(p=>p.uid===uid).slice(0,20).map(p=>({id:p.id,text:p.text,at:p.at,table:p.table})),comments:[]}}};
/* ---- local mode: no server at all (running from your own computer without Supabase) ---- */
const LK="hadota.local.account",lget=()=>{try{return JSON.parse(localStorage.getItem(LK))}catch(e){return null}},no=async()=>{throw new Error("no-server")};
const LC={kind:"local",needsEmail:false,async init(){return lget()},async signUp(_e,_p,name){const a={id:"local",name};try{localStorage.setItem(LK,JSON.stringify(a))}catch(e){}return a},async signIn(){const a=lget();if(!a)throw new Error("no-account");return a},async signOut(){try{localStorage.removeItem(LK)}catch(e){}},async loadData(){return null},async saveData(){},async deleteData(){},
 watchTables:cb=>{cb([]);return()=>{}},watchMessages:(id,cb)=>{cb([]);return()=>{}},watchFeed:(s,cb)=>{cb([]);return()=>{}},watchComments:(i,cb)=>{cb([]);return()=>{}},
 create:no,request:no,cancelRequest:no,vote:no,leave:no,remove:no,say:no,post:no,like:no,unlike:no,comment:no,deletePost:no,async myActivity(){return{posts:[],comments:[]}}};
const pick=()=>SB||(window.claude?PV:LC);
const B={get kind(){return pick().kind},get needsEmail(){return pick().needsEmail},get missingLib(){return !!(CFG.supabaseUrl&&!window.supabase)}};
["signUp","signIn","signOut","loadData","saveData","deleteData","watchTables","watchMessages","create","request","cancelRequest","vote","leave","remove","say","watchFeed","post","like","unlike","comment","watchComments","deletePost","myActivity"].forEach(m=>{B[m]=(...a)=>pick()[m](...a)});
B.init=async()=>{const p=pick(),a=await p.init();return a||(p===PV?LC.init():null)};
/* only a real server can do these; the app checks that the method exists before using it */
if(SB)["topics","ask",...(CFG.liveVoice?["voice"]:[]),"track","sendFeedback","watchAlerts","readAlerts","mutedAlerts","muteAlerts","pushKey","savePush","testPush","pushHealth","dropPush","rateRecipe","tastePrior","voteAnswer","sayWhy","remind","cancelReminder","readBag","readCup","planNudge","cancelNudge","myReminders","announce","partyStart","partyEnd","watchParty","partyInfo","partyPick","ownerReport","report","blocks","block","unblock","moderate","peopleLikeMe","deleteAccount","answerScores","knowledge"].forEach(m=>{B[m]=(...a)=>SB[m](...a)});
return B;
})();
