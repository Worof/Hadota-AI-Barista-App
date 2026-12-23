// The real SQL files, run on a real Postgres engine (PGlite) with stand-ins for Supabase auth and storage.
import test from "node:test";
import assert from "node:assert/strict";
import {PGlite} from "@electric-sql/pglite";import {pgcrypto} from "@electric-sql/pglite/contrib/pgcrypto";import fs from "fs";
const R=new URL("../supabase/",import.meta.url);
async function mk(files){const db=new PGlite({extensions:{pgcrypto}});
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id serial primary key,bucket_id text,name text);alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1]$$;
create schema net;create table net.sent(u text,b jsonb,h jsonb);create function net.http_post(url text,body jsonb,headers jsonb,timeout_milliseconds int default 5000) returns bigint language sql security definer as $$insert into net.sent values(url,body,headers);select 1::bigint$$;
grant usage on schema auth,storage,public to authenticated,anon;grant all on storage.objects to authenticated;grant usage on all sequences in schema storage to authenticated;
alter default privileges in schema public grant all on tables to authenticated,anon;alter default privileges in schema public grant all on sequences to authenticated;`);
for(const f of files)await db.exec(fs.readFileSync(new URL(f,R),"utf8"));
const U=["11111111-1111-1111-1111-111111111111","22222222-2222-2222-2222-222222222222"];
for(const u of U)await db.query("insert into auth.users(id,email) values($1,$2)",[u,u[0]+"@x.co"]);
const as=async(u,sql,p=[])=>{await db.exec(`set request.uid='${u}';set role authenticated`);try{return await db.query(sql,p)}finally{await db.exec("reset role")}};
return{db,U,as}}

test("003: honest counters, deletable reposted posts, own files only, own data only; safe to re-run", async () => {
const F=["schema.sql","migrations/002_social_and_requests.sql","migrations/003_fixes.sql","migrations/003_fixes.sql"];
const{db,U:[a,b],as}=await mk(F);const q=async(s,p)=>(await db.query(s,p)).rows;
const p=(await as(a,"insert into posts(body,like_count,comment_count,repost_count) values('x',9,9,9) returning *")).rows[0];
assert.deepEqual([p.like_count,p.comment_count,p.repost_count],[0,0,0]);
await as(b,"insert into post_likes(post_id) values($1)",[p.id]);await as(b,"insert into post_comments(post_id,body) values($1,'c')",[p.id]);await as(b,"insert into posts(repost_of) values($1)",[p.id]);
let r=(await q("select * from posts where id=$1",[p.id]))[0];assert.deepEqual([r.like_count,r.comment_count,r.repost_count],[1,1,1]);
await as(b,"delete from posts where id=$1",[p.id]);assert.equal((await q("select 1 from posts")).length,2);
await as(a,"delete from posts where id=$1",[p.id]);assert.equal((await q("select 1 from posts")).length,0);
const t=(await as(a,"insert into tables(host,title,capacity,members_n) values($1,'tt',4,-50) returning id",[a])).rows[0].id;assert.equal((await q("select members_n from tables"))[0].members_n,1);
for(const u of [a,b]){await as(u,"insert into user_data(user_id) values($1)",[u]);await as(u,"insert into events(name) values('x')");await as(u,"insert into feedback(rating) values(3)")}
await as(a,"select delete_my_data()");for(const x of ["user_data","events","feedback"])assert.deepEqual((await q("select user_id from "+x)).map(r=>r.user_id),[b]);
await db.query("insert into storage.objects(bucket_id,name) values('media',$1),('media',$2),('media-private',$3),('media-private',$4)",[a+"/x.jpg",b+"/y.jpg",t+"/"+a+"/x.jpg",t+"/"+b+"/y.jpg"]);
await as(a,"delete from storage.objects");assert.deepEqual((await q("select name from storage.objects order by id")).map(r=>r.name),[b+"/y.jpg",t+"/"+b+"/y.jpg"]);
});

test("004/005: notifications, push hook, shared taste, feedback and knowledge", async () => {
  const F=["schema.sql","migrations/002_social_and_requests.sql","migrations/003_fixes.sql","migrations/004_brain_and_notifications.sql","migrations/005_knowledge_seed.sql","migrations/006_checked_facts_and_search.sql","migrations/007_test_notification.sql"];
  const{db,U:[a,b],as}=await mk([...F,F[3],F[4]]);const q=async(s,p)=>(await db.query(s,p)).rows;
  const c="33333333-3333-3333-3333-333333333333";await db.query("insert into auth.users(id,email) values($1,'3@x.co')",[c]);
  const mine=async(u)=>(await as(u,"select kind,n,actor,body from notifications order by id")).rows;
  const p=(await as(a,"insert into posts(body) values('بن حلو') returning id")).rows[0].id;
  await as(a,"insert into post_likes(post_id) values($1)",[p]);assert.equal((await mine(a)).length,0);               // not to yourself
  await as(b,"insert into post_likes(post_id) values($1)",[p]);await as(c,"insert into post_likes(post_id) values($1)",[p]);
  let m=await mine(a);assert.equal(m.length,1);assert.equal(m[0].kind,"like");assert.equal(m[0].n,3);assert.equal(m[0].actor,c);   // grouped
  await as(b,"insert into post_comments(post_id,body) values($1,'تحفة')",[p]);await as(c,"insert into post_comments(post_id,body) values($1,'فعلا')",[p]);
  assert.deepEqual((await mine(a)).map(x=>x.kind),["like","comment","comment"]);assert.deepEqual((await mine(b)).map(x=>x.kind),["reply"]);
  await as(b,"insert into notification_prefs(muted) values('{repost,reply}')");
  await as(b,"insert into posts(repost_of) values($1)",[p]);assert.equal((await mine(a)).at(-1).kind,"repost");
  await as(a,"insert into post_comments(post_id,body) values($1,'شكرا')",[p]);assert.equal((await mine(b)).length,1);   // muted
  // private to the owner; only read_at may change
  assert.equal((await as(c,"select 1 from notifications where user_id=$1",[a])).rows.length,0);
  await as(a,"update notifications set read_at=now()");await assert.rejects(as(a,"update notifications set body='x'"));
  await assert.rejects(as(b,"insert into notifications(user_id,kind) values($1,'update')",[a]));await assert.rejects(as(b,"select notify($1,$2,'like',null,null,'x')",[a,b]));
  await assert.rejects(as(b,"select * from app_secrets"));await assert.rejects(as(b,"insert into app_updates(body) values('x')"));
  // tables: members hear about requests, the newcomer hears the answer
  const t=(await as(a,"insert into tables(host,title,capacity) values($1,'تركي',4) returning id",[a])).rows[0].id;
  await as(b,"insert into table_requests(table_id,user_id) values($1,$2)",[t,b]);assert.equal((await mine(a)).at(-1).kind,"join");
  const r=(await q("select id from table_requests"))[0].id;await as(a,"insert into table_votes(request_id,voter_id,approve) values($1,$2,true)",[r,a]);
  assert.equal((await mine(b)).at(-1).kind,"joined");await as(b,"insert into posts(body,table_id) values('سر',$1)",[t]);assert.equal((await mine(a)).at(-1).kind,"table_post");assert.ok(!(await mine(c)).some(x=>x.kind==="table_post"));
  // push hook only when there is a device and an address; a device moves to the last person who signed in
  assert.equal((await q("select 1 from net.sent")).length,0);await db.exec("insert into app_secrets values('functions_url','https://f')");
  await as(a,"select save_push('https://push/1','k','a')");await as(c,"select save_push('https://push/1','k','a')");
  await db.exec("insert into app_updates(body) values('جديد')");const sent=await q("select * from net.sent");assert.equal(sent.length,1);assert.equal(sent[0].u,"https://f/send-push");assert.ok(sent[0].h["x-hook"].length>=64);
  // a trial notification: only to a person with a device, and 5 a day
  assert.equal((await as(a,"select test_push() t")).rows[0].t,false);const n0=(await mine(c)).length;for(let i=0;i<5;i++)assert.equal((await as(c,"select test_push() t")).rows[0].t,true);assert.equal((await as(c,"select test_push() t")).rows[0].t,false);assert.equal((await mine(c)).length,n0+5);assert.equal((await q("select * from net.sent")).length,6);
  // shared taste: silent for few people, sums afterwards
  const x="{"+Array.from({length:12},(_,i)=>i===0?1:i/12).join(",")+"}";await as(a,"insert into recipe_ratings(recipe,x,reward) values('r1',$1,1)",[x]);
  assert.equal((await as(a,"select taste_prior() p")).rows[0].p,null);
  for(let i=4;i<9;i++){const u=String(i).repeat(8)+"-"+[4,4,4].map(()=>String(i).repeat(4)).join("-")+"-"+String(i).repeat(12);await db.query("insert into auth.users(id,email) values($1,'u@x.co')",[u]);await as(u,"insert into recipe_ratings(recipe,x,reward) values('r',$1,0.5)",[x])}
  const pr=(await as(a,"select taste_prior() p")).rows[0].p;assert.equal(pr.n,6);assert.equal(pr.A.length,12);assert.equal(pr.A[0].length,12);assert.equal(Number(pr.A[0][0]),6);assert.equal(Number(pr.b[0]),3.5);
  assert.equal((await as(b,"select 1 from recipe_ratings")).rows.length,0);
  // answer feedback needs 3 voters before it moves anything
  for(const u of [a,b]){await as(u,"insert into answer_feedback(question,answer,kb_id,engine,vote) values('q','a','wesh','device',1)")}assert.equal((await as(a,"select * from answer_scores()")).rows.length,0);
  await as(c,"insert into answer_feedback(question,answer,kb_id,engine,vote) values('q','a','wesh','device',1)");assert.ok((await as(a,"select * from answer_scores()")).rows[0].bias>0);
  // knowledge search, quota, delete my data
  assert.equal((await as(a,"select id from search_knowledge('ازاي اعمل وش للقهوة',3)")).rows[0].id,"wesh");await as(a,"select * from search_knowledge($1,3)",["'); drop table x; -- ' | & !"]);
  assert.equal((await as(a,"select use_quota('chat',1) q")).rows[0].q,true);assert.equal((await as(a,"select use_quota('chat',1) q")).rows[0].q,false);
  await as(a,"select delete_my_data()");assert.equal((await q("select 1 from recipe_ratings where user_id=$1",[a])).length,0);
});

test("008/009: kept answers, error reports, why, rating reminders and the owner's page", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);
  const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows;
  await assert.rejects(as(a,"select * from chat_answers"));
  // errors: a guest may report, the same problem is one line with a counter, nobody can read them, and it cannot be flooded
  const guest=async sql=>{await db.exec("set request.uid='';set role anon");try{return await db.query(sql)}finally{await db.exec("reset role")}};
  await guest("select report_error('boom','js/chat.js:3','chat','1.1.0','Chrome')");await as(a,"select report_error('boom','js/chat.js:3','home','1.1.0','Safari')");
  let e=await q("select * from app_errors");assert.equal(e.length,1);assert.equal(e[0].n,2);assert.equal(e[0].page,"home");await assert.rejects(guest("select * from app_errors"));await assert.rejects(as(a,"select * from app_errors"));
  await guest("select count(report_error('x'||i)) from generate_series(1,400) i");assert.equal((await q("select 1 from app_errors")).length,300);
  // why: only on my own vote, only that column
  const id=(await as(a,"insert into answer_feedback(question,answer,engine,vote) values('q','a','model',-1) returning id")).rows[0].id;
  await as(a,"update answer_feedback set why='wrong' where id=$1",[id]);await as(b,"update answer_feedback set why='long' where id=$1",[id]);assert.equal((await q("select why from answer_feedback"))[0].why,"wrong");
  await assert.rejects(as(a,"update answer_feedback set vote=1 where id=$1",[id]));await assert.rejects(as(a,"update answer_feedback set why='other' where id=$1",[id]));
  // reminders: one per person, sent when due, one a day, not after rating, not when muted, not at night
  const cairo=async t=>(await q("select to_char(polite_time($1::timestamptz) at time zone 'Africa/Cairo','DD HH24:MI') t",[t]))[0].t;
  assert.equal(await cairo("2026-12-23T12:00:00Z"),"23 14:00");assert.equal(await cairo("2026-12-23T21:30:00Z"),"24 10:00");assert.equal(await cairo("2026-12-23T02:00:00Z"),"23 10:00");
  const due=()=>db.exec("update rate_reminders set due_at=now()-interval '1 minute'"),run=async()=>(await q("select send_due_reminders() n"))[0].n;
  await as(a,"select remind_rating('r1','تركي',30)");await as(a,"select remind_rating('r2','لاتيه',30)");assert.equal((await q("select recipe from rate_reminders")).map(x=>x.recipe).join(),"r2");assert.equal(await run(),0);
  await due();assert.equal(await run(),1);const n=(await as(a,"select kind,body from notifications")).rows;assert.deepEqual(n,[{kind:"rate",body:"لاتيه"}]);
  await as(a,"select remind_rating('r3','x',30)");await due();assert.equal(await run(),0);
  await as(b,"select remind_rating('r1','x',30)");await as(b,"select cancel_reminder('r1')");assert.equal((await q("select 1 from rate_reminders")).length,0);
  await as(b,"insert into notification_prefs(muted) values('{rate}')");await as(b,"select remind_rating('r1','x',30)");await due();await run();assert.equal((await as(b,"select 1 from notifications")).rows.length,0);
  await assert.rejects(as(a,"select send_due_reminders()"));await assert.rejects(guest("select remind_rating('r','x',30)"));
  // the owner's page: empty for everybody else
  assert.equal((await as(a,"select owner_report() r")).rows[0].r,null);await assert.rejects(as(a,"insert into app_owners values($1)",[a]));await db.query("insert into app_owners values($1)",[a]);
  const r=(await as(a,"select owner_report() r")).rows[0].r;assert.equal(r.errors.length,30);assert.deepEqual(r.votes,{up:0,down:1});assert.equal(r.down[0].why,"wrong");assert.equal(r.people,2);assert.equal((await as(b,"select owner_report() r")).rows[0].r,null);
  await as(a,"select delete_my_data()");assert.equal((await q("select 1 from answer_feedback")).length,0);
});

test("010: block, report, limits, people with your taste, delete my account", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);
  const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows;
  const id=i=>{const c="0123456789abcdef"[i];return c.repeat(8)+"-"+[4,4,4].map(()=>c.repeat(4)).join("-")+"-"+c.repeat(12)};const add=async i=>{await db.query("insert into auth.users(id,email) values($1,'u@x.co')",[id(i)]);return id(i)};
  const[c,d,o]=[await add(3),await add(4),await add(5)];await db.query("insert into app_owners values($1)",[o]);const sees=async u=>(await as(u,"select body from posts order by created_at")).rows.map(r=>r.body);
  // block: not seen, not notified, and the other side is untouched
  const p=(await as(a,"insert into posts(body,hidden) values('أ',true) returning id,hidden")).rows[0];assert.equal(p.hidden,false);const pb=(await as(b,"insert into posts(body) values('ب') returning id")).rows[0].id;
  await as(a,"insert into blocks(blocked) values($1)",[b]);assert.deepEqual(await sees(a),["أ"]);assert.deepEqual(await sees(b),["أ","ب"]);await assert.rejects(as(a,"insert into blocks(blocked) values($1)",[a]));
  await as(b,"insert into post_likes(post_id) values($1)",[p.id]);await as(b,"insert into post_comments(post_id,body) values($1,'x')",[p.id]);assert.equal((await as(a,"select 1 from notifications")).rows.length,0);assert.equal((await as(a,"select 1 from post_comments")).rows.length,0);
  await as(c,"insert into post_likes(post_id) values($1)",[p.id]);assert.equal((await as(a,"select 1 from notifications")).rows.length,1);assert.equal((await as(b,"select 1 from blocks")).rows.length,0);await as(a,"delete from blocks");assert.equal((await sees(a)).length,2);
  // report: once per person, not my own, three people hide it, the owner decides
  const rep=async(u,k,t,w="abuse")=>(await as(u,"select report_content($1,$2,$3) r",[k,String(t),w])).rows[0].r;
  assert.equal(await rep(b,"post",pb),false);assert.equal(await rep(a,"post","nope"),false);await assert.rejects(rep(a,"post",pb,"because"));await rep(a,"post",pb);await rep(a,"post",pb);await rep(c,"post",pb);assert.deepEqual(await sees(d),["أ","ب"]);
  await rep(d,"post",pb,"spam");assert.deepEqual(await sees(d),["أ"]);assert.deepEqual(await sees(b),["أ","ب"]);await assert.rejects(as(a,"select * from reports"));
  assert.equal((await as(a,"select owner_report() r")).rows[0].r,null);let r=(await as(o,"select owner_report() r")).rows[0].r.reports;assert.equal(r.length,1);assert.equal(r[0].n,3);assert.deepEqual(r[0].reasons.sort(),["abuse","spam"]);
  await assert.rejects(as(a,"select owner_moderate('post',$1,true)",[pb]));await as(o,"select owner_moderate('post',$1,false)",[pb]);assert.equal((await sees(d)).length,2);await rep(o,"post",pb);assert.equal((await sees(d)).length,2);
  const cm=(await as(b,"insert into post_comments(post_id,body) values($1,'سيء') returning id",[pb])).rows[0].id;await rep(a,"comment",cm);await as(o,"select owner_moderate('comment',$1,true)",[String(cm)]);assert.equal((await q("select 1 from post_comments where id=$1",[cm])).length,0);
  // a private table's message cannot be reported (or found) from outside
  const t=(await as(a,"insert into tables(host,title,capacity) values($1,'tt',4) returning id",[a])).rows[0].id,m=(await as(a,"insert into messages(table_id,user_id,body) values($1,$2,'سر') returning id",[t,a])).rows[0].id;assert.equal(await rep(b,"message",m),false);
  await db.query("insert into table_members values($1,$2)",[t,d]);assert.equal((await as(d,"select 1 from messages")).rows.length,1);await as(d,"insert into blocks(blocked) values($1)",[a]);assert.equal((await as(d,"select 1 from messages")).rows.length,0);await as(d,"delete from blocks");
  // the removed photo may be deleted by the owner, and nothing else
  await db.query("insert into storage.objects(bucket_id,name) values('media',$1),('media',$2)",[b+"/bad.jpg",b+"/ok.jpg"]);const pm=(await as(b,"insert into posts(media_path,media_type) values($1,'image') returning id",[b+"/bad.jpg"])).rows[0].id;
  assert.equal((await as(o,"select owner_moderate('post',$1,true) r",[pm])).rows[0].r.media,b+"/bad.jpg");await as(o,"delete from storage.objects");assert.deepEqual((await q("select name from storage.objects")).map(x=>x.name),[b+"/ok.jpg"]);
  // flooding
  for(let i=0;i<5;i++)await as(c,"insert into posts(body) values('x')");await assert.rejects(as(c,"insert into posts(body) values('x')"),/rate limit/);
  // people with my taste: nobody's name, nothing until 10 people rate, 3 people for a drink, near ones only, not what I already rated
  const v=k=>"{"+Array.from({length:12},(_,i)=>i===k?1:0.1).join(",")+"}",rate=(u,n,k,drink,w=1)=>as(u,"insert into recipe_ratings(recipe,drink,x,reward) values($1,$2,$3,$4)",[n,drink,v(k),w]);
  for(const[i,x]of["1","2","3"].entries())await rate(a,x,0,i?"turkish":"moka");const near=[];for(let i=6;i<12;i++)near.push(await add(i));for(const u of near.slice(0,5))for(const x of["1","2","3"])await rate(u,x,0,x==="1"?"cortado":"turkish");
  assert.equal((await as(a,"select * from people_like_me()")).rows.length,0);for(const u of[near[5],b,c,d,await add(12),await add(13),await add(14),await add(15)])for(const x of["1","2","3"])await rate(u,x,7,"mocha");
  let l=(await as(a,"select * from people_like_me()")).rows;assert.equal(l[0].drink,"cortado");assert.equal(l[0].n,5);assert.ok(!l.some(x=>x.drink==="turkish"));assert.equal((await as(o,"select * from people_like_me()")).rows.length,0);
  // the account goes with everything in it
  await as(b,"select delete_my_account()");for(const[t2,k]of[["profiles","id"],["posts","author"],["recipe_ratings","user_id"],["blocks","user_id"]])assert.equal((await q(`select 1 from ${t2} where ${k}=$1`,[b])).length,0,t2);assert.ok((await q("select 1 from profiles")).length>5);
});

test("011: planned reminders: one of each sort, at a polite time, only my own", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows;
  const plan=(u,w,t="now()+interval '1 day'")=>as(u,`select plan_nudge('${w}','بن',${t})`);
  await plan(a,"peak");await plan(a,"peak","now()+interval '2 days'");await plan(a,"low");await plan(b,"low");assert.equal((await q("select 1 from nudges")).length,3);
  await assert.rejects(plan(a,"spam"));await assert.rejects(plan(a,"low","now()-interval '1 day'"),/bad-time/);await assert.rejects(plan(a,"low","now()+interval '1 year'"),/bad-time/);await assert.rejects(as(a,"select * from nudges"));await assert.rejects(as(a,"select send_due_nudges()"));
  await plan(a,"today","((now() at time zone 'Africa/Cairo')::date+1+time '07:00') at time zone 'Africa/Cairo'");await plan(a,"low","((now() at time zone 'Africa/Cairo')::date+1+time '03:00') at time zone 'Africa/Cairo'");
  const h=Object.fromEntries((await q("select what,extract(hour from due_at at time zone 'Africa/Cairo')::int h from nudges where user_id=$1",[a])).map(x=>[x.what,x.h]));assert.equal(h.today,7);assert.equal(h.low,10);
  await as(b,"select cancel_nudge('peak')");assert.equal((await q("select 1 from nudges where user_id=$1",[a])).length,3);await as(a,"select cancel_nudge('peak')");
  assert.equal((await q("select send_due_nudges() n"))[0].n,0);await db.query("update nudges set due_at=now() where user_id=$1",[a]);assert.equal((await q("select send_due_nudges() n"))[0].n,2);
  assert.deepEqual((await as(a,"select kind from notifications order by kind")).rows.map(x=>x.kind),["beans","today"]);assert.equal((await as(b,"select 1 from notifications")).rows.length,0);assert.deepEqual((await q("select what from nudges where user_id=$1",[a])).map(x=>x.what),["today"]);/* the next morning */
  for(const u of[a,b])await as(u,"select delete_my_data()");assert.equal((await q("select 1 from nudges")).length,0);
});

test("012: guests choose from a link without an account, and only the host sees who", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows;
  const anon=async(sql,p=[])=>{await db.exec("set request.uid='';set role anon");try{return (await db.query(sql,p)).rows[0]}finally{await db.exec("reset role")}},tok=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
  const pick=(c,n,o={})=>{const x={name:"سارة",drink:"latte",serve:"iced",sugar:"none",decaf:false,milk:"oat",...o};return anon("select party_pick($1,$2,$3,$4,$5,$6,$7,$8) r",[c,tok(n),x.name,x.drink,x.serve,x.sugar,x.decaf,x.milk]).then(r=>r.r)};
  const c=(await as(a,"select party_start() c")).rows[0].c;assert.match(c,/^[a-f0-9]{12}$/);assert.equal((await as(a,"select party_start(now()) c")).rows[0].c,c);await assert.rejects(anon("select party_start()"));await assert.rejects(anon("select party_list()"));for(const t of["parties","party_picks"]){await assert.rejects(anon("select * from "+t));await assert.rejects(as(a,"select * from "+t))}
  assert.equal((await anon("select party_info($1) r",["nope"])).r,null);assert.ok((await anon("select party_info($1) r",[c])).r.host);
  assert.equal(await pick(c,1),true);assert.equal(await pick(c,1,{name:"  سارة   علي ",sugar:"sweet"}),true);assert.equal(await pick("ffffffffffff",1),false);for(const bad of[{drink:"<b>"},{serve:"warm"},{sugar:"x"},{milk:"<i>"},{name:"   "}])await assert.rejects(pick(c,2,bad));
  let l=(await as(a,"select party_list() r")).rows[0].r;assert.equal(l.code,c);assert.equal(l.picks.length,1);assert.equal(l.picks[0].name,"سارة علي");assert.equal(l.picks[0].sugar,"sweet");assert.equal((await as(b,"select party_list() r")).rows[0].r,null);
  for(let i=2;i<=30;i++)assert.equal(await pick(c,i),true);assert.equal(await pick(c,31),false);assert.equal(await pick(c,30,{sugar:"light"}),true);
  await as(b,"select party_end()");assert.equal((await q("select 1 from parties")).length,1);await db.query("update parties set created_at=now()-interval '4 days'");assert.equal((await anon("select party_info($1) r",[c])).r,null);assert.equal(await pick(c,1),false);const c2=(await as(a,"select party_start() c")).rows[0].c;assert.notEqual(c2,c);assert.equal((await q("select 1 from party_picks")).length,0);
  await pick(c2,1);await as(a,"select delete_my_data()");assert.equal((await q("select 1 from parties")).length+(await q("select 1 from party_picks")).length,0);
});

test("013: on time after brewing, three mornings, a guest's choice, news from the owner, what is coming", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows;
  const due=async()=>(await q("select round(extract(epoch from due_at-now())/60)::int m from rate_reminders where user_id=$1",[a]))[0].m;await as(a,"select remind_rating('r','x',25)");assert.ok(Math.abs(await due()-25)<=1);await as(a,"select remind_rating('r','x',60)");const h=(await q("select extract(hour from due_at at time zone 'Africa/Cairo')::int h from rate_reminders"))[0].h;assert.ok(h>=9&&h<23);
  await as(a,"select plan_nudge('today','لاتيه',now()+interval '1 day')");const s=(await as(a,"select my_reminders() r")).rows[0].r;assert.deepEqual(s.map(x=>x.what).sort(),["rate","today"]);assert.deepEqual((await as(b,"select my_reminders() r")).rows[0].r,[]);
  for(let i=0;i<4;i++){await db.query("update nudges set due_at=now()-interval '1 minute'");await q("select send_due_nudges()")}assert.equal((await q("select 1 from notifications where kind='today'")).length,3);assert.equal((await q("select 1 from nudges")).length,0);
  await as(a,"select plan_nudge('low','x',now()+interval '1 day')");await db.query("update nudges set due_at=now()");await q("select send_due_nudges()");assert.equal((await q("select 1 from nudges")).length,0);
  const c=(await as(a,"select party_start() c")).rows[0].c;for(const g of["none","sweet"])await q("select party_pick($1,'00000000-0000-4000-8000-000000000001','ليلى','latte','hot',$2,false,'')",[c,g]);assert.deepEqual((await as(a,"select body from notifications where kind='guest'")).rows,[{body:"ليلى"}]);
  await assert.rejects(as(a,"select owner_announce('خبر')"),/not-owner/);await db.query("insert into app_owners values($1)",[a]);await assert.rejects(as(a,"select owner_announce('  ')"));assert.equal((await as(a,"select owner_announce('خبر') n")).rows[0].n,0);assert.equal((await q("select 1 from notifications where kind='update'")).length,2);await assert.rejects(as(a,"select owner_announce('تاني')"),/rate limit/);
});

test("014: a push that was cut off is sent again until it is confirmed, a trial is for one device, opening the app keeps what is known", async () => {
  const L=fs.readdirSync(new URL("migrations/",R)).sort().map(f=>"migrations/"+f);const{db,U:[a,b],as}=await mk(["schema.sql",...L,L.at(-1)]);const q=async(s,p)=>(await db.query(s,p)).rows,sent=async()=>(await q("select b from net.sent")).map(x=>x.b),again=async()=>(await q("select push_again() n"))[0].n;
  await db.exec("insert into app_secrets values('functions_url','https://f')");for(const[u,e]of[[a,"1"],[a,"2"],[b,"3"]])await as(u,`select save_push('https://push/${e}','k','a')`);const say=()=>q("select notify($1,null,'update',null,null,'x')",[a]),late=()=>db.exec("update notifications set push_due=now()-interval '1 second' where push_due is not null");
  // an older send-push does not confirm, so nothing is repeated
  await say();assert.equal((await sent()).length,1);assert.equal((await q("select 1 from notifications where push_due is not null")).length,0);
  await db.exec("insert into app_secrets values('push_confirms','1')");await say();assert.equal(await again(),0);await late();assert.equal(await again(),1);const s=await sent();assert.equal(s.length,3);assert.deepEqual(s[1],s[2]);
  for(let i=0;i<9;i++){await late();await again()}assert.equal((await sent()).length,7);assert.equal((await q("select 1 from notifications where push_due is not null")).length,0);   // the first time and five more
  await say();await db.exec("update notifications set push_due=null where push_due is not null");await late();assert.equal(await again(),0);await say();await as(a,"update notifications set read_at=now()");await late();assert.equal(await again(),0);
  await assert.rejects(as(a,"select push_again()"));await assert.rejects(as(a,"select call_push('{}')"));await assert.rejects(as(a,"update notifications set push_due=now()"));await assert.rejects(as(a,"update push_subscriptions set shown_at=now()"));
  // the trial
  const n=(await q("select 1 from notifications")).length;assert.equal((await as(a,"select test_push('https://push/3',10) t")).rows[0].t,false);assert.equal((await as(a,"select test_push('https://push/2',99) t")).rows[0].t,true);assert.deepEqual((await sent()).at(-1),{test:a,device:"https://push/2",wait:20});assert.equal((await q("select 1 from notifications")).length,n);
  // the same person keeps what is known about the device, another person starts clean
  await db.exec("update push_subscriptions set shown_at=now()");await as(a,"select save_push('https://push/1','k2','a')");assert.deepEqual((await as(a,"select p256dh,shown_at is not null s from push_subscriptions where endpoint='https://push/1'")).rows,[{p256dh:"k2",s:true}]);
  await as(b,"select save_push('https://push/1','k','a')");assert.deepEqual((await q("select user_id,shown_at from push_subscriptions where endpoint='https://push/1'")),[{user_id:b,shown_at:null}]);
});
