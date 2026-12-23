// What every function needs: answers with the right headers, settings, the database, and who is asking.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { backup, provider } from "./llm.js";
export const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
export const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
export const env = (k: string, d = "") => Deno.env.get(k) || d;
const base = env("SUPABASE_URL");
export const admin = () => createClient(base, env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
export const asCaller = (req: Request) => createClient(base, env("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
/** a check by us from the server: only with the hook secret that lives in public.app_secrets */
export async function isTest(req: Request) {
  const k = req.headers.get("x-hook"); if (!k) return false;
  const { data } = await admin().from("app_secrets").select("value").eq("name", "hook_secret").maybeSingle();
  return !!data?.value && data.value === k;
}
/** one use of a limited feature by a signed-in person: "" = fine, otherwise the reason to refuse */
export async function refuse(req: Request, what: string, perDay: number) {
  const { data: ok, error } = await asCaller(req).rpc("use_quota", { what, max_n: perDay });
  return error ? "sign-in" : ok ? "" : "quota";
}
/** Secrets: LLM_KEY (required). Optional: LLM_MODELS (best first, lightest last), LLM_URL.
 *  A second service for when the first has nothing to give: LLM2_KEY, LLM2_URL, LLM2_MODELS (all three; any OpenAI-style address). */
const first = () => env("LLM_KEY") ? provider({ key: env("LLM_KEY"), url: env("LLM_URL", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"),
  models: env("LLM_MODELS", env("LLM_MODEL", "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite")).split(",").map((s) => s.trim()).filter(Boolean) }) : null;
const second = () => env("LLM2_KEY") && env("LLM2_URL") && env("LLM2_MODELS") ? provider({ key: env("LLM2_KEY"), url: env("LLM2_URL"), models: env("LLM2_MODELS").split(",").map((s) => s.trim()).filter(Boolean) }) : null;
export const model = () => backup(first(), second());
