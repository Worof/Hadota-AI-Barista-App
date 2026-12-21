// Records Hadota's voice with ElevenLabs. Runs on GitHub (.github/workflows/voice.yml) with the secret ELEVENLABS_API_KEY.
// scripts/voice.json decides what happens:
//   "mode": "samples" -> three lines in every voice of "voices", saved to voice-samples/ (branch voice-samples), to choose by ear
//   "mode": "all"     -> every line of scripts/voice-lines.json in "voice", saved to assets/voice/. Only new or changed lines cost credits.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), cfg = JSON.parse(fs.readFileSync(path.join(root, "scripts/voice.json"), "utf8"));
const key = process.env.ELEVENLABS_API_KEY, api = process.env.ELEVENLABS_URL || "https://api.elevenlabs.io";
if (!key) { console.log("::warning::Add the repository secret ELEVENLABS_API_KEY first. Nothing was recorded."); process.exit(0); }
async function speak(voice, text) {
  for (let i = 0; ; i++) {
    const r = await fetch(`${api}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text, model_id: cfg.model, ...(cfg.settings ? { voice_settings: cfg.settings } : {}) }) });
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length < 1000) throw new Error("empty recording: " + text); return b; }
    const why = (await r.text()).slice(0, 300);
    if ((r.status === 429 || r.status >= 500) && i < 4) { await new Promise((s) => setTimeout(s, 3000 * (i + 1))); continue; }
    throw new Error(`ElevenLabs said ${r.status}: ${why}`);
  }
}
if (cfg.mode === "samples") {
  const lines = ["أيوة جاااي! أنا حدوتة. هسألك كام سؤال وأظبطلك قهوتك.", "تحبها سخنة ولا ساقعة؟", "الوش عايز صبر: بن ناعم طازة، ومية ساقعة، ونار هادية جداً. وأول ما الوش يطلع، شيلها قبل ما تغلي."];
  fs.mkdirSync(path.join(root, "voice-samples"), { recursive: true });
  for (const [name, id] of Object.entries(cfg.voices)) {
    try { for (const [i, t] of lines.entries()) fs.writeFileSync(path.join(root, "voice-samples", `${name}-${i + 1}.mp3`), await speak(id, t)); console.log(name, "ready"); }
    catch (e) { console.log(`::warning::${name}: ${e.message}`); }
  }
} else {
  const out = path.join(root, "assets/voice"), man = {}, spoken = (t) => t.replace("٣", "تلاتة").replace("٤", "أربعة"); let made = 0, chars = 0;
  fs.mkdirSync(path.join(out, "ar-EG"), { recursive: true });
  for (const { text, say } of JSON.parse(fs.readFileSync(path.join(root, "scripts/voice-lines.json"), "utf8")).items) {
    if (/^(طيب|قولّي)، /.test(text)) continue;                      // the app uses the plain question's recording for these
    const t = spoken(say || text), name = "ar-EG/" + crypto.createHash("sha1").update([cfg.voice, cfg.model, JSON.stringify(cfg.settings || {}), t].join("|")).digest("hex").slice(0, 10) + ".mp3", file = path.join(out, name);
    if (!fs.existsSync(file)) { fs.writeFileSync(file, await speak(cfg.voice, t)); made++; chars += t.length; }
    man[text] = name;
  }
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(man, null, 0) + "\n");
  for (const f of fs.readdirSync(path.join(out, "ar-EG"))) if (!Object.values(man).includes("ar-EG/" + f)) fs.unlinkSync(path.join(out, "ar-EG", f));
  console.log(made, "new recordings,", chars, "characters");
}
