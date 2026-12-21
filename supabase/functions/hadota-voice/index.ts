// Speaks any sentence with a real Egyptian male voice (Azure "ar-EG-ShakirNeural"). Used for answers that have no recorded clip.
// Secrets: AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (for example westeurope). Optional: VOICE_PER_DAY.
// Without the key it answers 204 and the app stays with its recorded clips. Signed-in people only.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]!));
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const none = () => new Response(null, { status: 204, headers: cors }), key = Deno.env.get("AZURE_SPEECH_KEY"), region = Deno.env.get("AZURE_SPEECH_REGION");
  try {
    if (!key || !region || !/^[a-z0-9]+$/.test(region)) return none();
    const text = String((await req.json())?.text || "").replace(/\s+/g, " ").trim().slice(0, 600); if (!text) return none();
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const { data: ok } = await db.rpc("use_quota", { what: "voice", max_n: Number(Deno.env.get("VOICE_PER_DAY") || 40) }); if (!ok) return none();
    const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", signal: AbortSignal.timeout(15000),
      headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "hadota" },
      body: `<speak version="1.0" xml:lang="ar-EG"><voice name="ar-EG-ShakirNeural"><prosody rate="+4%" pitch="-4%">${xml(text)}</prosody></voice></speak>` });
    if (!r.ok) { console.error("voice", r.status); return none(); }
    // octet-stream, because supabase-js would otherwise hand the app this mp3 as text
    return new Response(r.body, { headers: { ...cors, "Content-Type": "application/octet-stream", "Cache-Control": "private, max-age=86400" } });
  } catch (e) { console.error(e); return none(); }
});
