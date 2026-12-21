// "Ask Hadota": answers what the phone's own brain is not sure about. Signed-in people only (keeps the cost under control).
// Secrets: LLM_KEY (required). Optional: LLM_URL, LLM_MODEL (any OpenAI-compatible endpoint), CHAT_PER_DAY.
// Defaults are Google Gemini's OpenAI-compatible endpoint. Note: on Gemini's free tier Google may use the text to improve its products.
// Without LLM_KEY it returns {text:""} and the app keeps using the on-device brain.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { clean, messages, parse } from "./core.js";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("LLM_KEY"), url = Deno.env.get("LLM_URL") || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model = Deno.env.get("LLM_MODEL") || "gemini-3.5-flash-lite";
  try {
    const inp = clean(await req.json());
    if (!key) return json({ text: "", reason: "no-model" });
    if (!inp.q) return json({ text: "" });
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const { data: ok, error } = await db.rpc("use_quota", { what: "chat", max_n: Number(Deno.env.get("CHAT_PER_DAY") || 40) });
    if (error || !ok) return json({ text: "", reason: error ? "sign-in" : "quota" });
    const last = inp.history.filter((m: { role: string }) => m.role === "user").at(-1)?.text || "";
    const { data: facts } = await db.rpc("search_knowledge", { q: inp.q.length < 25 ? inp.q + " " + last : inp.q, k: 5 });
    const ask = () => fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ model, temperature: 0.4, max_tokens: 700, response_format: { type: "json_object" }, messages: messages(inp, facts || []) }) });
    let r = await ask(); if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 1200)); r = await ask(); }
    if (!r.ok) { console.error("model", r.status, (await r.text()).slice(0, 300)); return json({ text: "", reason: "model" }); }
    const d = await r.json();
    return json(parse(d?.choices?.[0]?.message?.content));
  } catch (e) { console.error(e); return json({ text: "", reason: "error" }); }
});
