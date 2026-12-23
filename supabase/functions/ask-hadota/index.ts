// "Ask Hadota": a real language model with everything Hadota knows in front of it. Signed-in people only (keeps the cost under control).
// Secrets: LLM_KEY (required). Optional: LLM_MODELS (comma separated, tried in order), LLM_URL (any OpenAI-compatible endpoint), CHAT_PER_DAY.
// Defaults are Google Gemini's OpenAI-compatible endpoint. Note: on Gemini's free tier Google may use the text to improve its products.
// Without LLM_KEY it returns {text:""} and the app keeps using the on-device brain. The function checks who is asking by itself (use_quota needs a signed-in person).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { clean, messages, parse, relay } from "./core.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const base = Deno.env.get("SUPABASE_URL")!, env = (k: string, d = "") => Deno.env.get(k) || d;
let KNOW: { id: string; title: string; answer: string; steps: string[] | null }[] = [], AT = 0;
async function knowledge(db: ReturnType<typeof createClient>) {
  if (Date.now() - AT > 6e5) { const { data } = await db.from("knowledge").select("id,title,answer,steps").eq("active", true).order("id").limit(400); if (data?.length) { KNOW = data as typeof KNOW; AT = Date.now(); } }
  return KNOW;
}
// server-side evaluation (npm run chat:eval docs): allowed only with the hook secret that lives in public.app_secrets
async function isTest(req: Request) {
  const k = req.headers.get("x-hook"); if (!k) return false;
  const { data } = await createClient(base, env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } }).from("app_secrets").select("value").eq("name", "hook_secret").maybeSingle();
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
    const know = await knowledge(db), msgs = messages(inp, know), ids = new Set(know.map((k) => k.id));
    const got = await relay(models, async (model: string, signal: AbortSignal) => {   // a busy, missing, slow or used-up model hands over to the next one
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, signal,
        body: JSON.stringify({ model, max_tokens: 4000, reasoning_effort: "low", response_format: { type: "json_object" }, messages: msgs }) });
      if (!r.ok) { console.error("model", model, r.status, (await r.text()).slice(0, 300)); throw Object.assign(new Error(String(r.status)), { fatal: r.status === 401 }); }
      const d = await r.json(), out = parse(d?.choices?.[0]?.message?.content, ids);
      if (!out.text) throw new Error("empty " + (d?.choices?.[0]?.finish_reason || ""));
      return { out, usage: d.usage };
    }) as { model?: string; value?: { out: Record<string, unknown>; usage: unknown }; why: string };
    if (got.value) return json(test ? { ...got.value.out, model: got.model, usage: got.value.usage, why: got.why } : got.value.out);
    const why = got.why; console.error("no answer:", why);
    return json({ text: "", reason: "model", ...(test ? { why } : {}) });
  } catch (e) { console.error(e); return json({ text: "", reason: "error" }); }
});
