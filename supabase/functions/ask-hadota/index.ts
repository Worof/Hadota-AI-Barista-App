// "Ask Hadota": a real language model with everything Hadota knows in front of it. Signed-in people only (keeps the cost under control).
// Secrets: LLM_KEY (required). Optional: LLM_MODELS (comma separated, tried in order), LLM_URL (any OpenAI-compatible endpoint), CHAT_PER_DAY.
// Defaults are Google Gemini's OpenAI-compatible endpoint. Note: on Gemini's free tier Google may use the text to improve its products.
// Without LLM_KEY it returns {text:""} and the app keeps using the on-device brain. The function checks who is asking by itself (use_quota needs a signed-in person).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { clean, hard, messages, order, parse, plain, relay, shared } from "./core.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const base = Deno.env.get("SUPABASE_URL")!, env = (k: string, d = "") => Deno.env.get(k) || d;
const admin = () => createClient(base, env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
let KNOW: { id: string; title: string; answer: string; steps: string[] | null }[] = [], AT = 0;
async function knowledge(db: ReturnType<typeof createClient>) {
  if (Date.now() - AT > 6e5) { const { data } = await db.from("knowledge").select("id,title,answer,steps").eq("active", true).order("id").limit(400); if (data?.length) { KNOW = data as typeof KNOW; AT = Date.now(); } }
  return KNOW;
}
// A model that says its allowance is used up rests for a while instead of being asked again every time.
const REST = new Map<string, number>();
// Answers to general questions, kept 30 days in public.chat_answers. The key is a fingerprint of the rules, the facts and the question: a change in either starts fresh, and the question itself is not stored.
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// server-side evaluation (npm run chat:eval docs): allowed only with the hook secret that lives in public.app_secrets
async function isTest(req: Request) {
  const k = req.headers.get("x-hook"); if (!k) return false;
  const { data } = await admin().from("app_secrets").select("value").eq("name", "hook_secret").maybeSingle();
  return !!data?.value && data.value === k;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = env("LLM_KEY"), url = env("LLM_URL", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  const models = env("LLM_MODELS", env("LLM_MODEL", "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite")).split(",").map((s) => s.trim()).filter(Boolean);
  try {
    const inp = clean(await req.json());
    if (!key) return json({ text: "", reason: "no-model" });
    if (!inp.q) return json({ text: "" });
    const test = await isTest(req), db = createClient(base, env("SUPABASE_ANON_KEY"), { global: { headers: test ? {} : { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    if (!test) {
      const { data: ok, error } = await db.rpc("use_quota", { what: "chat", max_n: Number(env("CHAT_PER_DAY", "40")) });
      if (error || !ok) return json({ text: "", reason: error ? "sign-in" : "quota" });
    }
    const know = await knowledge(db), keep = shared(inp), woman = /العميل ست/.test(inp.rules);
    if (keep) { inp.ctx = ""; inp.rules = woman ? "العميل ست، كلّمها بصيغة المؤنث." : ""; }   // a kept answer must not carry anything about the person who asked first
    const msgs = messages(inp, know), key1 = keep ? await hash(JSON.stringify([msgs[0].content, woman, plain(inp.q)])) : "";
    if (keep) {
      const { data } = await admin().from("chat_answers").select("reply").eq("id", key1).gt("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).maybeSingle();
      if (data?.reply?.text) return json(test ? { ...data.reply, model: "kept" } : data.reply);
    }
    const best = keep || hard(inp), ids = new Set(know.map((k) => k.id));
    const got = await relay(order(models, best), async (model: string, signal: AbortSignal) => {   // a busy, missing, slow or used-up model hands over to the next one
      if ((REST.get(model) || 0) > Date.now()) throw new Error("resting");
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, signal,
        body: JSON.stringify({ model, max_tokens: 4000, reasoning_effort: "low", response_format: { type: "json_object" }, messages: msgs }) });
      if (!r.ok) {
        const t = await r.text(); console.error("model", model, r.status, t.slice(0, 300));
        if (r.status === 429) REST.set(model, Date.now() + (/PerDay/i.test(t) ? 36e5 : 6e4));
        throw Object.assign(new Error(String(r.status)), { fatal: r.status === 401 });
      }
      const d = await r.json(), out = parse(d?.choices?.[0]?.message?.content, ids);
      if (!out.text) throw new Error("empty " + (d?.choices?.[0]?.finish_reason || ""));
      return { out, usage: d.usage };
    }) as { model?: string; value?: { out: Record<string, unknown>; usage: unknown }; why: string };
    if (got.value && keep && (models.length === 1 || got.model !== models.at(-1))) {   // only the better models' answers are worth keeping
      const { error } = await admin().from("chat_answers").upsert({ id: key1, reply: got.value.out, created_at: new Date().toISOString() }); if (error) console.error("keep", error.message);
    }
    if (got.value) return json(test ? { ...got.value.out, model: got.model, usage: got.value.usage, why: got.why } : got.value.out);
    const why = got.why; console.error("no answer:", why);
    return json({ text: "", reason: "model", ...(test ? { why } : {}) });
  } catch (e) { console.error(e); return json({ text: "", reason: "error" }); }
});
