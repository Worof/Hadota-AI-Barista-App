// The parts of the server functions that decide things: what the model is told, what is accepted back, and what a push message says.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { clean, messages, parse, hard, plain, shared, DRINKS } from "../supabase/functions/ask-hadota/core.js"; import { relay, order, provider } from "../supabase/functions/_shared/llm.js"; import * as bag from "../supabase/functions/read-bag/core.js"; import { deliver, mark, message } from "../supabase/functions/send-push/core.js";
import { catalog, file, beans, beansFile } from "../scripts/make_catalog.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const KN = [{ id: "p-fishawy", title: "الفيشاوي", answer: "في خان الخليلي", steps: null }, { id: "v60", title: "V60", answer: "٢٥٠ مل", steps: ["صب", "استنى"] }];
test("input is cut to size, and roles other than user and assistant are dropped", () => {
  const i = clean({ q: "س".repeat(3000), history: [{ role: "system", text: "x" }, ...Array(30).fill({ role: "user", text: "ه".repeat(3000) })] });
  assert.equal(i.q.length, 1000); assert.equal(i.history.length, 20); assert.ok(i.history.every((m) => m.role === "user" && m.text.length === 1200)); assert.equal(clean(null).q, "");
});
test("the model gets everything Hadota knows, the taste, the time and the whole conversation in order", () => {
  const m = messages(clean({ q: "وده؟", rules: "العميل ست", ctx: "لاتيه ٥ نجوم", history: [{ role: "user", text: "سلام" }, { role: "assistant", text: "أهلاً" }] }), KN, new Date("2026-12-23T00:00:00Z"));
  assert.deepEqual(m.map((x) => x.role), ["system", "user", "assistant", "user"]); assert.match(m[0].content, /\[p-fishawy\][\s\S]*خان الخليلي/); assert.match(m[0].content, /turkish: /); assert.match(m[0].content, /يرجاشيف/); assert.match(m[0].content, /صب ثم استنى/);
  assert.match(m.at(-1).content, /الأربعاء[\s\S]*العميل ست[\s\S]*لاتيه ٥ نجوم[\s\S]*وده؟$/); assert.ok(!m[0].content.includes("العميل ست، كلّمها"));
  assert.equal(messages(clean({ q: "أ" }), KN)[0].content, messages(clean({ q: "ب", rules: "ج" }), KN)[0].content);   // the shared part is the same for everybody
});
test("two messages in a row from one side are joined, and the last one is always the user's", () => { const m = messages(clean({ q: "تالت", history: [{ role: "user", text: "أول" }, { role: "user", text: "تاني" }] }), []); assert.deepEqual(m.map((x) => x.role), ["system", "user"]); assert.match(m[1].content, /أول\nتاني[\s\S]*تالت$/); });
test("the model's reply is checked: only real drinks, known facts and plain text pass", () => {
  assert.deepEqual(parse('```json\n{"text":"تمام","order":{"drink":"latte","serve":"iced","sweetness":"evil","x":1}}\n```'), { text: "تمام", order: { drink: "latte", serve: "iced" } });
  assert.deepEqual(parse('{"text":"**شوف**\\n\\nكده","steps":["1. صب",7,"٢- استنى"],"next":["أ","ب","ج","د"],"kb":["[v60]","nope","v60"],"map":" طنطا ","evil":1}', new Set(["v60"])), { text: "شوف\nكده", order: null, steps: ["صب", "استنى"], next: ["أ", "ب", "ج"], kb: ["v60"], map: "طنطا" });
  assert.equal(parse('{"text":"أهلاً","order":{"drink":"rocket"}}').order, null); assert.deepEqual(parse("كلام عادي"), { text: "كلام عادي", order: null }); assert.deepEqual(parse('{"text": "مقطو'), { text: "", order: null }); assert.deepEqual(parse(null), { text: "", order: null }); assert.equal(parse('{"text":{"a":1}}').text, "");
});
test("the catalogue the model reads is the app's own", () => { assert.equal(fs.readFileSync(file, "utf8"), catalog); assert.equal(fs.readFileSync(beansFile, "utf8"), beans); });
test("the drinks the model may pick all exist in the app", () => { const { DRINKS: D } = new Function(fs.readFileSync(path.join(root, "engine.js"), "utf8") + ";return {DRINKS}")(); for (const d of DRINKS) assert.ok(D.some((x) => x.id === d), d); });
test("push messages say who did what and open the right page", () => {
  assert.deepEqual(message({ id: 1, kind: "comment", post_id: "P", body: "تحفة", n: 1 }, "سارة"), { title: "سارة علّق على منشورك", body: "«تحفة»", url: "#post/P", tag: "comment-P" });
  assert.match(message({ id: 1, kind: "like", post_id: "P", n: 5 }, "منى").title, /منى و4 كمان/); assert.equal(message({ id: 1, kind: "joined", table_id: "T" }).url, "#table/T"); assert.equal(message({ id: 9, kind: "update", body: "جديد" }).url, "#alerts");
  const sql = fs.readFileSync(path.join(root, "supabase/migrations/004_brain_and_notifications.sql"), "utf8"); for (const k of /kind in \(([^)]+)\)/.exec(sql)[1].match(/\w+/g)) assert.notEqual(message({ id: 1, kind: k, body: "x" }, "أ").title, "حدوتة", k);
});
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), quick = { wait: 20, total: 300, pause: 5 };
test("a slow model does not hold up the answer: the next one starts and the first good answer wins", async () => {
  const seen = [], r = await relay(["slow", "ok"], async (m, sig) => { seen.push(m); if (m === "slow") { await nap(200); return "late"; } assert.ok(!sig.aborted); return "hi"; }, quick);
  assert.equal(r.value, "hi"); assert.equal(r.model, "ok"); assert.deepEqual(seen, ["slow", "ok"]);
});
test("a slow model still wins when the ones after it fail", async () => assert.equal((await relay(["slow", "bad"], async (m) => { if (m === "bad") throw new Error("503"); await nap(60); return "late"; }, { ...quick, rounds: 1 })).value, "late"));
test("busy models get a second round, a refused key stops at once, and silence ends on time", async () => {
  let n = 0; const r = await relay(["a", "b"], async () => { if (++n < 3) throw new Error("503"); return "hi"; }, quick); assert.equal(r.value, "hi"); assert.equal(n, 3); assert.equal(r.why, "a 503, b 503");
  n = 0; const f = await relay(["a", "b"], async () => { n++; throw Object.assign(new Error("401"), { fatal: true }); }, quick); assert.equal(f.value, undefined); assert.equal(n, 1);
  let aborted = false; const s = await relay(["a"], (m, sig) => new Promise(() => sig.addEventListener("abort", () => { aborted = true; })), { ...quick, total: 60 }); assert.match(s.why, /out of time/); assert.ok(aborted);
});
test("fact codes never show up in what people read", () => assert.deepEqual(parse('{"text":"اسم قديم [v60], [p-fishawy]. خد [بالك] [xx]","steps":["صب [v60, p-fishawy]."]}', new Set(["v60", "p-fishawy"])), { text: "اسم قديم. خد [بالك] [xx]", order: null, steps: ["صب."] }));
const ask = (q, history = []) => clean({ q, history }), before = [{ role: "user", text: "الإسبريسو بتاعي" }, { role: "assistant", text: "خشّن الطحنة" }];
test("simple messages go to the light model, thinking ones to the best", () => {
  for (const q of ["سلام عليكم", "صباح الخير", "شكراً", "عايز لاتيه ساقع", "انت مين"]) assert.equal(hard(ask(q)), false, q);
  for (const q of ["القهوة بتطلع مُرة", "لاتيه ولا كابتشينو؟", "فين في طنطا؟", "أنا حامل", "el espresso 7amed leh", "بن فاتح وكنكة وعايز أعمل حاجة تنفع لستة ضيوف بعد الغدا"]) assert.equal(hard(ask(q)), true, q);
  assert.equal(hard(ask("طب والوقت", before)), true); assert.equal(hard(ask("تسلم", before)), false); assert.deepEqual(order(["a", "b", "c"], false), ["c", "b", "a"]);
});
test("only general questions with nothing personal in them are reused", () => {
  for (const q of ["إيه الفرق بين المحوج والسادة؟", "ازاي اعمل قهوة تركي", "يعني إيه كريما؟", "ايه هو الكولد برو"]) assert.equal(shared(ask(q)), true, q);
  for (const q of ["ازاي اعمل قهوة لمراتي", "ايه القهوة المناسبة للحامل", "ازاي اعمل قهوة للحامل", "ازاي اعمل قهوة وانا عندي ضغط", "اشرب ايه دلوقتي", "ايه احسن كافيه في طنطا", "ازاي اكلمك على 01012345678", "سلام"]) assert.equal(shared(ask(q)), false, q);
  assert.equal(shared(ask("ازاي اعمل قهوة تركي", before)), false); assert.equal(plain("إيه الفَرق؟"), plain("ايه  الفرق"));
});
test("«يا باشا» stays in a greeting and goes from other answers", () => { assert.equal(parse('{"text":"وعليكم السلام يا باشا!"}').text, "وعليكم السلام يا باشا!"); assert.equal(parse('{"text":"يا باشا! النار عالية يا باشا، هدّيها."}').text, "النار عالية، هدّيها."); });
test("the AI model is one swappable part: any address, a used-up model rests, a refused key stops", async () => {
  const seen = [], reply = (status, text) => ({ ok: status === 200, status, text: async () => text, json: async () => ({ choices: [{ message: { content: text } }], usage: { total_tokens: 5 } }) });
  const go = async (url, o) => { const m = JSON.parse(o.body).model; seen.push(url + m); return m === "big" ? reply(429, "PerDay") : reply(200, "hi"); }, ai = provider({ key: "k", url: "https://any.example/", models: ["big", "small"], go, log() {} });
  let r = await ai.ask([], (t) => t.toUpperCase()); assert.equal(r.value, "HI"); assert.equal(r.model, "small"); assert.equal(ai.light, "small"); assert.deepEqual(seen, ["https://any.example/big", "https://any.example/small"]);
  seen.length = 0; r = await ai.ask([], (t) => t); assert.deepEqual(seen, ["https://any.example/small"]); assert.match(r.why, /resting/);
  const calls = [], tired = provider({ key: "k", url: "u", models: ["sleepy", "awake"], log() {}, go: async (u, o) => { const m = JSON.parse(o.body).model; calls.push(m); if (m === "sleepy") await nap(200); return reply(200, m); } });
  assert.equal((await tired.ask([], (t) => t, { wait: 20 })).model, "awake"); await tired.ask([], (t) => t, { wait: 20 }); assert.deepEqual(calls, ["sleepy", "awake", "awake"]);   // it is not waited for twice
  const no = await provider({ key: "k", url: "u", models: ["x", "y"], go: async (u, o) => { seen.push(o); return reply(401, ""); }, log() {} }).ask([], (t) => t); assert.equal(no.value, undefined); assert.equal(seen.length, 2);
});
test("a coffee bag: only a real picture goes out, only known fields come back", () => {
  assert.ok(bag.okImage("data:image/jpeg;base64,AAAA")); for (const x of ["", null, "https://x.co/a.jpg", "data:text/html;base64,AAAA", "data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64," + "A".repeat(2e6)]) assert.ok(!bag.okImage(x));
  assert.deepEqual(bag.parse('```json\n{"found":true,"name":" Brazil  Santos ","roast":"burnt","notes":["nuts",5],"beans":["brazil-santos","nope","brazil-santos"],"evil":1}\n```'), { found: true, name: "Brazil Santos", roaster: "", origin: "", roast: "", date: "", notes: ["nuts"], beans: ["brazil-santos"] });
  assert.deepEqual(bag.parse('{"found":false,"name":"x"}'), { found: false }); assert.deepEqual(bag.parse('{"found":true}'), { found: false }); assert.equal(bag.parse("sorry"), null);
  assert.equal(bag.messages("data:image/png;base64,AA")[1].content[1].image_url.url, "data:image/png;base64,AA");
});

test("the backup service: asked only when the first gave nothing, with a shorter question", async () => {
  const { backup } = await import("../supabase/functions/_shared/llm.js"), { short } = await import("../supabase/functions/ask-hadota/core.js"), asked = [];
  const make = (name, value) => ({ models: [name], light: "", ask: async (m, r, o) => { asked.push([name, m, o]); return { model: value && name, value, why: value ? "" : name + " 503" }; } });
  let ai = backup(make("a", "hi"), make("b", "yo")); assert.equal((await ai.ask("long", 0, { best: true, spare: () => "short" })).value, "hi"); assert.equal(asked.length, 1); assert.equal(asked[0][2].spare, undefined);
  ai = backup(make("a", null), make("b", "yo")); const r = await ai.ask("long", 0, { spare: () => "short" }); assert.equal(r.value, "yo"); assert.equal(r.why, "a 503"); assert.equal(asked.at(-1)[1], "short"); assert.deepEqual(ai.models, ["a"]);
  assert.equal((await ai.ask("photo", 0, {})).value, null); assert.equal(asked.at(-1)[0], "a"); const one = make("a"); assert.equal(backup(one, null), one); assert.equal(backup(null, null), null);
  const know = Array.from({ length: 60 }, (_, i) => ({ id: "k" + i, title: i === 7 ? "كنكة القهوة التركي" : "موضوع " + i, answer: "كلام ".repeat(120) })), inp = clean({ q: "انضف الكنكة ازاي؟", history: Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "كلام طويل ".repeat(100) })) });
  const m = short(inp, know), all = m.map((x) => x.content).join(""); assert.ok(m[0].content.includes("[k7]")); assert.ok(!m[0].content.includes("[k9]")); assert.ok(all.length < 13000, String(all.length)); assert.ok(m.length <= 6); assert.match(m.at(-1).content, /الكنكة ازاي/);
});

test("what he may remember: two short sentences, and never in an answer kept for others", async () => {
  const r = parse(JSON.stringify({ text: "تمام", remember: ["مبحبش القرفة", "x".repeat(300), "c", 5] })); assert.equal(r.remember.length, 2); assert.equal(r.remember[1].length, 120); assert.equal(parse('{"text":"تمام","remember":[]}').remember, undefined);
  const fs = await import("node:fs"); assert.match(fs.readFileSync(new URL("../supabase/functions/ask-hadota/index.ts", import.meta.url), "utf8"), /keep && got\.value\) delete got\.value\.remember/);
});
test("a photo of the cup: only known words go in, only short plain text comes out", async () => {
  const cup = await import("../supabase/functions/read-cup/core.js"); assert.deepEqual(cup.ask({ what: "x", tool: "__proto__", taste: "constructor", woman: "yes" }), { what: "cup", tool: "", taste: "", woman: false });
  const m = cup.messages("data:image/png;base64,AA", cup.ask({ what: "grind", tool: "french", taste: "" })); assert.match(m[0].content, /ground coffee/); assert.match(m[1].content[0].text, /coarse/); assert.equal(m[1].content[1].image_url.url, "data:image/png;base64,AA");
  assert.equal(cup.parse("nope"), null); assert.deepEqual(cup.parse('{"found":false,"sees":"a man"}'), { found: false }); const r = cup.parse(JSON.stringify({ found: true, sees: "**وش**", sure: "certain", tips: [{ why: "a", fix: "b" }, { why: "no fix" }, null, { fix: "c".repeat(500) }] })); assert.equal(r.sees, "وش"); assert.equal(r.sure, "low"); assert.equal(r.tips.length, 2); assert.equal(r.tips[1].fix.length, 200); assert.equal(cup.parse('{"found":true}'), null);
  assert.equal(message({ kind: "beans", body: "بن" }).url, "#shelf"); assert.equal(message({ kind: "today", body: "لاتيه" }).url, "#home");
});
test("each device's answer decides: done, gone, refused or once more, and a repeated send skips who has it", async () => {
  const answer = { a: 0, b: 410, c: 500, d: 403, e: 429, f: null }, dev = Object.keys(answer).map((k) => ({ endpoint: "https://push.example/" + k.repeat(30) })), asked = [];
  const send = async (d) => { const k = d.endpoint.at(-1); asked.push(k); if (answer[k] === null) throw new Error("socket hang up"); if (answer[k]) throw Object.assign(new Error("x"), { statusCode: answer[k], body: "why" }); };
  const r = await deliver(dev, send), last = (l) => l.map((x) => [x].flat()[0].at(-1)).sort().join(""); assert.deepEqual([last(r.ok), last(r.gone), last(r.refused), last(r.again)], ["a", "b", "d", "cef"]); assert.equal(r.refused[0][1], "403 why");
  asked.length = 0; await deliver(dev, send, r.ok.map(mark)); assert.ok(!asked.includes("a") && asked.length === 5); assert.deepEqual(await deliver(null, send), { ok: [], gone: [], refused: [], again: [] });
});
