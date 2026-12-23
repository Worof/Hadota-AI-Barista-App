// A photo of a cup or of ground coffee -> what might be wrong. Signed-in people only, CUP_PER_DAY photos a day. The picture is never stored.
import { cors, env, isTest, json, model, refuse } from "../_shared/http.ts";
import { ask, messages, okImage, parse } from "./core.js";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json(), ai = model();
    if (!ai) return json({ found: false, reason: "no-model" });
    if (!okImage(body?.image)) return json({ found: false, reason: "image" });
    const test = await isTest(req), no = test ? "" : await refuse(req, "cup", Number(env("CUP_PER_DAY", "5")));
    if (no) return json({ found: false, reason: no });
    const got = await ai.ask(messages(body.image, ask(body)), parse, { max: 2500, wait: 12000 });
    if (!got.value) { console.error("no answer:", got.why); return json({ found: false, reason: "model", ...(test ? { why: got.why } : {}) }); }
    return json(test ? { ...got.value, model: got.model, why: got.why } : got.value);
  } catch (e) { console.error(e); return json({ found: false, reason: "error" }); }
});
