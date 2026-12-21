// The parts of the server functions that decide things: what the model is told, what is accepted back, and what a push message says.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { clean, messages, parse, EXPERTS, DRINKS } from "../supabase/functions/ask-hadota/core.js"; import { message } from "../supabase/functions/send-push/core.js";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
test("input is cut to size, and unknown experts or roles are dropped", () => {
  const i = clean({ q: "س".repeat(900), expert: "constructor", history: [{ role: "system", text: "x" }, ...Array(9).fill({ role: "user", text: "ه".repeat(900) })] });
  assert.equal(i.q.length, 400); assert.equal(i.expert, "chat"); assert.equal(i.history.length, 6); assert.ok(i.history.every((m) => m.role === "user" && m.text.length === 400)); assert.equal(clean(null).q, "");
});
test("facts, taste and chat reach the model as data, after the rules", () => {
  const m = messages(clean({ q: "أقعد فين؟", expert: "place", rules: "بتحب الغامق", history: [{ role: "user", text: "سلام" }] }), [{ title: "الفيشاوي", answer: "في خان الخليلي" }]);
  assert.equal(m[0].role, "system"); assert.ok(m[0].content.includes(EXPERTS.place)); assert.ok(!m[0].content.includes("خان الخليلي")); assert.match(m.at(-1).content, /خان الخليلي[\s\S]*بتحب الغامق[\s\S]*سلام[\s\S]*أقعد فين/);
});
test("the model's reply is checked: only real drinks and known values pass", () => {
  assert.deepEqual(parse('```json\n{"text":"تمام","order":{"drink":"latte","serve":"iced","sweetness":"evil","x":1}}\n```'), { text: "تمام", order: { drink: "latte", serve: "iced" } });
  assert.equal(parse('{"text":"أهلاً","order":{"drink":"rocket"}}').order, null); assert.deepEqual(parse("كلام عادي"), { text: "كلام عادي", order: null }); assert.deepEqual(parse('{"text": "مقطو'), { text: "", order: null }); assert.deepEqual(parse(null), { text: "", order: null });
});
test("the drinks the model may pick all exist in the app", () => { const { DRINKS: D } = new Function(fs.readFileSync(path.join(root, "engine.js"), "utf8") + ";return {DRINKS}")(); for (const d of DRINKS) assert.ok(D.some((x) => x.id === d), d); });
test("push messages say who did what and open the right page", () => {
  assert.deepEqual(message({ id: 1, kind: "comment", post_id: "P", body: "تحفة", n: 1 }, "سارة"), { title: "سارة علّق على منشورك", body: "«تحفة»", url: "#post/P", tag: "comment-P" });
  assert.match(message({ id: 1, kind: "like", post_id: "P", n: 5 }, "منى").title, /منى و4 كمان/); assert.equal(message({ id: 1, kind: "joined", table_id: "T" }).url, "#table/T"); assert.equal(message({ id: 9, kind: "update", body: "جديد" }).url, "#alerts");
  const sql = fs.readFileSync(path.join(root, "supabase/migrations/004_brain_and_notifications.sql"), "utf8"); for (const k of /kind in \(([^)]+)\)/.exec(sql)[1].match(/\w+/g)) assert.notEqual(message({ id: 1, kind: k, body: "x" }, "أ").title, "حدوتة", k);
});
