// Does Hadota understand people? 113 labelled questions in Egyptian Arabic (tests/questions.txt), orders, follow-ups, safety and off-topic.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const { Brain, KB, KB_SRC, KB_SEC, nextQuestion, drinkById, recommend } = new Function(["engine.js", "knowledge.js", "brain-model.js", "brain.js"].map(read).join("\n") + "\nreturn {Brain,KB,KB_SRC,KB_SEC,nextQuestion,drinkById,recommend}")();
const answer = (q, mem) => { const r = Brain.think(q, mem); return r.type === "kb" ? r.kb.id : r.type; };
test("understands at least 9 in 10 of the labelled questions", () => {
  const T = read("tests/questions.txt").trim().split("\n").map((l) => l.split("|")), bad = T.filter(([w, q]) => answer(q) !== w);
  assert.ok(bad.length <= T.length * 0.1, `${bad.length} of ${T.length} wrong: ` + bad.map((b) => b[1]).join(" / "));
});
test("a wish in plain words becomes a drink the blend maker really offers", () => {
  for (const [q, want] of [["عايز حاجة ساقعة وحلوة بالكراميل", { serve: "iced" }], ["عايز قهوة من غير لبن ومن غير سكر تصحصحني", { sweetness: "none", caffeine: "kick" }], ["لاتيه سخن بلبن شوفان عالريحة", { drink: "latte", serve: "hot", milk: "oat", sweetness: "light" }], ["تركي مظبوط بتحميص غامق", { drink: "turkish", sweetness: "medium", roast: "dark" }]]) {
    const o = Brain.parseOrder(q), a = Brain.toAnswers(o), full = Brain.fill(a.answers, a.wish || {});
    assert.equal(nextQuestion(full).question || null, null, q + ": complete"); assert.ok(drinkById(full.drink).serve.includes(full.serve)); assert.ok(recommend(full, null).blend.length);
    for (const [k, v] of Object.entries(want)) assert.deepEqual(full[k], v, q + ": " + k);
  }
});
test("something he does not want is never added", () => { const o = Brain.parseOrder("لاتيه ومبحبش الفانيليا"); assert.ok(!(o.a.flavor || []).includes("vanilla")); assert.ok(o.bad.includes("vanilla")); });
test("a short follow-up continues the same subject", () => { const r = Brain.think("ايه هو القشر اليمني"); assert.equal(r.kb.id, "qishr"); assert.equal(answer("وبتتعمل ازاي", { x: r.expert, kb: r.kb }), "qishr"); });
test("pregnancy and heart questions always get the careful answer", () => { assert.equal(answer("انا حامل ينفع اشرب اسبريسو"), "pregnant"); assert.equal(answer("قلبي بيدق جامد بعد القهوة"), "heart"); });
test("politics and football are politely declined", () => { assert.equal(answer("مين هيكسب ماتش الاهلي والزمالك"), "off"); });
test("people's votes move an answer, but cannot replace a clearly right one", () => { const id = answer("القهوة طالعة مرة ليه"); assert.equal(id, "bitter"); assert.equal(Brain.think("القهوة طالعة مرة ليه", {}, { bitter: -0.6 }).kb.id, "bitter"); });
test("the knowledge base is well formed", () => {
  const ids = new Set(), sec = new Set(["", ...KB_SEC.map((s) => s[0])]);
  for (const k of KB) { assert.ok(!ids.has(k.id), "duplicate " + k.id); ids.add(k.id); assert.ok(k.t && k.a && k.q.length, k.id); assert.ok(sec.has(k.sec), k.id); for (const i of k.s || []) assert.match(KB_SRC[i][1], /^https:\/\//); if (k.go) assert.ok(drinkById(k.go), k.id); }
});
test("the published database text is the same as the app's", () => { const sql = read("supabase/migrations/006_checked_facts_and_search.sql"); for (const k of KB) assert.ok(sql.includes(k.a.replace(/'/g, "''")), k.id + ": run node scripts/seed_knowledge.mjs"); });

test("conversations: unknown cities get an honest answer, and a correction is understood", () => {
  const L = (r) => r.type === "kb" ? r.kb.id : r.type === "where" ? "where:" + r.city : r.type === "noinfo" ? "noinfo:" + r.name : r.type, bad = [];
  for (const line of read("tests/conversations.txt").split("\n").filter(Boolean)) { let mem = {}; for (const turn of line.split(" ;; ")) { const [q, w] = turn.split(" => "), r = Brain.think(q, mem); if (!new RegExp("^(?:" + w + ")$").test(L(r))) bad.push(q + " -> " + L(r)); mem = { x: r.expert, kb: r.kb || mem.kb, kbLast: r.kb ? r.kb.id : r.expert, where: r.type === "where", q }; } }
  assert.deepEqual(bad, []);
});
