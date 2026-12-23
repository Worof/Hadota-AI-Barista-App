// Push notifications. No secrets to set: it makes its own keys on the first call and keeps them in public.app_secrets (server only).
// Deploy with JWT verification OFF:  supabase functions deploy send-push --no-verify-jwt
//   GET  -> the public key the app needs to subscribe
//   POST {id} with the x-hook secret (sent by the database) -> pushes that notification to its owner's devices that do not have it yet
//   POST {test, device, wait} with the x-hook secret -> a trial
//   POST {shown} from the device itself (sw.js) -> it really appeared there
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";
import { deliver, mark, message, TRIAL } from "./core.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const base = Deno.env.get("SUPABASE_URL")!, db = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const secrets = async () => Object.fromEntries(((await db.from("app_secrets").select("name,value")).data || []).map((r) => [r.name, r.value]));
async function keys() {
  let s = await secrets();
  if (!s.push_confirms) await db.from("app_secrets").upsert({ name: "push_confirms", value: "1" });   // tells the database that this version reports back (014)
  if (!s.vapid) {
    await db.from("app_secrets").upsert([{ name: "vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }, { name: "functions_url", value: base + "/functions/v1" }], { onConflict: "name", ignoreDuplicates: true });
    s = await secrets();
  }
  return { ...JSON.parse(s.vapid), hook: s.hook_secret };
}
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** one message to these devices, and what each one answered is written down. Gives back who has it and how many are worth another try */
async function push(k: { publicKey: string; privateKey: string }, subs: { endpoint: string; p256dh: string; auth: string }[], what: object, have: string[] = []) {
  webpush.setVapidDetails(base, k.publicKey, k.privateKey);
  const body = JSON.stringify({ ...what, ack: base + "/functions/v1/send-push" });
  const r = await deliver(subs, (s: { endpoint: string; p256dh: string; auth: string }) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400, urgency: "high", timeout: 10000 }), have);
  if (r.ok.length) await db.from("push_subscriptions").update({ sent_at: new Date().toISOString(), fail: null }).in("endpoint", r.ok);
  if (r.gone.length) await db.from("push_subscriptions").delete().in("endpoint", r.gone);
  for (const [endpoint, why] of [...r.refused, ...r.again]) { console.error("push", why); await db.from("push_subscriptions").update({ fail: why }).eq("endpoint", endpoint); }
  return { ok: r.ok.map(mark), again: r.again.length };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const q = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    // a device says "it is on my screen". Only the device itself and we know its address, so the address is the proof
    if (typeof q.shown === "string") { await db.from("push_subscriptions").update({ shown_at: new Date().toISOString() }).eq("endpoint", q.shown.slice(0, 1000)); return json({}); }
    const k = await keys();
    if (req.method === "GET") return json({ key: k.publicKey });
    if (!k.hook || req.headers.get("x-hook") !== k.hook) return json({ error: "forbidden" }, 403);
    if (q.test) {   // a trial: later, so there is time to close the app
      await nap(Math.min(20, Number(q.wait) || 0) * 1000);
      let l = db.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", q.test); if (q.device) l = l.eq("endpoint", q.device);
      return json({ sent: (await push(k, (await l).data || [], TRIAL)).ok.length });
    }
    const { data: n } = await db.from("notifications").select("*").eq("id", q.id).maybeSingle();
    if (!n) return json({ sent: 0 });
    const [{ data: a }, { data: subs }] = await Promise.all([n.actor ? db.from("profiles").select("name").eq("id", n.actor).maybeSingle() : Promise.resolve({ data: null }), db.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", n.user_id)]);
    const r = await push(k, subs || [], message(n, a?.name), n.push_ok || []);
    await db.from("notifications").update({ push_ok: [...(n.push_ok || []), ...r.ok], ...(r.again ? {} : { push_due: null }) }).eq("id", n.id);   // not confirmed here = sent again by push_again() (014)
    return json({ sent: r.ok.length });
  } catch (e) { console.error(e); return json({ error: "failed" }, 500); }
});
