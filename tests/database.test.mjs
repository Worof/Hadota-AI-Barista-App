// The real SQL files, run on a real Postgres engine (PGlite) with stand-ins for Supabase auth and storage.
import test from "node:test";
import assert from "node:assert/strict";
import {PGlite} from "@electric-sql/pglite";import {pgcrypto} from "@electric-sql/pglite/contrib/pgcrypto";import fs from "fs";
const R=new URL("../supabase/",import.meta.url);
async function mk(files){const db=new PGlite({extensions:{pgcrypto}});
await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id serial primary key,bucket_id text,name text);alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1]$$;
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
