// Lists every sentence Hadota can say, WITHOUT the user's name (recorded clips are name-free; the caption still shows the name).
// Output: scripts/voice-lines.json. Coffee answers are keyed "kb:<id>".
import fs from "node:fs"; import crypto from "node:crypto"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const T = new Function(fs.readFileSync(path.join(root, "data.js"), "utf8") + ";return T")();
const strip = (t) => t.split(/يا\s*\{\{name\}\}/).join("").split("{{name}}").join("").replace(/\s+/g, " ").replace(/\s([!،.؟?])/g, "$1").replace(/^[\s،,]+/, "").trim();
export const sentences = (t) => strip(t).split(/(?<=[.!؟?])\s+/).map((x) => x.trim()).filter(Boolean);
const KB = new Function(fs.readFileSync(path.join(root, "knowledge.js"), "utf8") + ";return KB")();
const OFF = /const OFF="([^"]+)"/.exec(fs.readFileSync(path.join(root, "brain.js"), "utf8"))[1];
const texts = new Set();
const add = (t) => sentences(t).forEach((s) => texts.add(s));
add(T.hadota.greeting); add("أكلمك كراجل ولا كست؟"); add(T.lines.intro); add(T.lines.welcomeBack); add(T.result.intro);
T.cheers.forEach((c) => add(T.result.intro + " " + c));
for (const q of Object.values(T.q)) if (q.ask) { add(q.ask); T.callouts.forEach((c) => add(c + q.ask)); }
["يا أهلاً!", "أحلى فنجان ليك", "بتزغزغني!", "صحصحت؟", "عينيا ليك"].forEach((t) => texts.add(t));   // tapping him (hadota.js TRICKS)
const { JOKES, QUIPS } = new Function(fs.readFileSync(path.join(root, "jokes.js"), "utf8") + ";return {JOKES,QUIPS}")(); [...JOKES, ...Object.values(QUIPS)].forEach((j) => texts.add(j[1]));
add(T.extras.thanksHigh); add(T.extras.thanksLow); add("اسألني في أي حاجة عن القهوة."); add("فهمتك. الخلطة دي على كلامك بالظبط.");
const items = [...texts].map((text) => ({ id: crypto.createHash("sha1").update(text).digest("hex").slice(0, 10), text }));
for (const [key, say] of [["off", OFF], ...KB.map((k) => ["kb:" + k.id, k.a])]) items.push({ id: crypto.createHash("sha1").update(say).digest("hex").slice(0, 10), text: key, say });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(here, "voice-lines.json"), JSON.stringify({ lang: "ar-EG", items }, null, 1));
  console.log(items.length, "sentences,", items.reduce((s, i) => s + (i.say || i.text).length, 0), "characters ->", "scripts/voice-lines.json");
}
