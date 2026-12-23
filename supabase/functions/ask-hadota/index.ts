// "Ask Hadota": a real language model with everything Hadota knows in front of it. Signed-in people only (keeps the cost under control).
// Settings: ../_shared/http.ts, and CHAT_PER_DAY. On Gemini's free tier Google may use the text to improve its products.
// Without LLM_KEY it returns {text:""} and the app keeps using the on-device brain. The function checks who is asking by itself (use_quota needs a signed-in person).
import { admin, cors, env, isTest, json, model, refuse } from "../_shared/http.ts";
import { clean, hard, messages, parse, plain, shared, short } from "./core.js";
let KNOW: { id: string; title: string; answer: string; steps: string[] | null }[] = [], AT = 0;
async function knowledge() {
  if (Date.now() - AT > 6e5) { const { data } = await admin().from("knowledge").select("id,title,answer,steps").eq("active", true).order("id").limit(400); if (data?.length) { KNOW = data as typeof KNOW; AT = Date.now(); } }
  return KNOW;
}
// Answers to general questions, kept 30 days in public.chat_answers. The key is a fingerprint of the rules, the facts and the question: a change in either starts fresh, and the question itself is not stored.
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const inp = clean(await req.json()), ai = model();
    if (!ai) return json({ text: "", reason: "no-model" });
    if (!inp.q) return json({ text: "" });
    const test = await isTest(req), no = test ? "" : await refuse(req, "chat", Number(env("CHAT_PER_DAY", "40")));
    if (no) return json({ text: "", reason: no });
    const know = await knowledge(), keep = shared(inp), woman = /العميل ست/.test(inp.rules);
    if (keep) { inp.ctx = ""; inp.rules = woman ? "العميل ست، كلّمها بصيغة المؤنث." : ""; }   // a kept answer must not carry anything about the person who asked first
    const msgs = messages(inp, know), id = keep ? await hash(JSON.stringify([msgs[0].content, woman, plain(inp.q)])) : "";
    if (keep) {
      const { data } = await admin().from("chat_answers").select("reply").eq("id", id).gt("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).maybeSingle();
      if (data?.reply?.text) return json(test ? { ...data.reply, model: "kept" } : data.reply);
    }
    const ids = new Set(know.map((k) => k.id)), got = await ai.ask(msgs, (raw: string) => { const o = parse(raw, ids); return o.text ? o : null; }, { best: keep || hard(inp), spare: () => short(inp, know) });
    if (keep && got.value) delete got.value.remember;   // the kept answer goes to other people too
    if (!got.value) { console.error("no answer:", got.why); return json({ text: "", reason: "model", ...(test ? { why: got.why } : {}) }); }
    if (keep && got.model !== ai.light && ai.models.includes(got.model!)) {   // only the better models' answers are worth keeping
      const { error } = await admin().from("chat_answers").upsert({ id, reply: got.value, created_at: new Date().toISOString() }); if (error) console.error("keep", error.message);
    }
    return json(test ? { ...got.value, model: got.model, usage: got.usage, why: got.why } : got.value);
  } catch (e) { console.error(e); return json({ text: "", reason: "error" }); }
});
