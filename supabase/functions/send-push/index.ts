// Push notifications. No secrets to set: it makes its own keys on the first call and keeps them in public.app_secrets (server only).
// Deploy with JWT verification OFF:  supabase functions deploy send-push --no-verify-jwt
//   GET  -> the public key the app needs to subscribe
//   POST {id} with the x-hook secret (sent by the database trigger) -> pushes that notification to its owner's devices
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";
import { message } from "./core.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const base = Deno.env.get("SUPABASE_URL")!, db = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const secrets = async () => Object.fromEntries(((await db.from("app_secrets").select("name,value")).data || []).map((r) => [r.name, r.value]));
async function keys() {
  let s = await secrets();
  if (!s.vapid) {
    await db.from("app_secrets").upsert([{ name: "vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }, { name: "functions_url", value: base + "/functions/v1" }], { onConflict: "name", ignoreDuplicates: true });
    s = await secrets();
  }
  return { ...JSON.parse(s.vapid), hook: s.hook_secret };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const k = await keys();
    if (req.method === "GET") return json({ key: k.publicKey });
    if (!k.hook || req.headers.get("x-hook") !== k.hook) return json({ error: "forbidden" }, 403);
    const { id } = await req.json();
    const { data: n } = await db.from("notifications").select("id,user_id,actor,kind,post_id,table_id,body,n").eq("id", id).maybeSingle();
    if (!n) return json({ sent: 0 });
    const [{ data: a }, { data: subs }] = await Promise.all([n.actor ? db.from("profiles").select("name").eq("id", n.actor).maybeSingle() : Promise.resolve({ data: null }), db.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", n.user_id)]);
    webpush.setVapidDetails(base, k.publicKey, k.privateKey);
    const body = JSON.stringify(message(n, a?.name)); let sent = 0;
    await Promise.all((subs || []).map(async (s) => {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400, urgency: "high" }); sent++; }
      catch (e) { if ([404, 410].includes((e as { statusCode?: number }).statusCode || 0)) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); else console.error("push", e); }
    }));
    return json({ sent });
  } catch (e) { console.error(e); return json({ error: "failed" }, 500); }
});
