// No wrong or badly supported coffee fact may ship. How facts are scored: scripts/score_facts.mjs. What outside sources say: data/facts.mjs.
import test from "node:test"; import assert from "node:assert/strict"; import { audit, score, SOFT, E } from "../scripts/score_facts.mjs";
const r = audit();
test("nothing in the app contradicts its sources", () => assert.deepEqual(r.filter((x) => !x.ok).map((x) => x.id + " " + x.what), []));
test("every fact scores at least 60 of 100", () => assert.deepEqual(r.filter((x) => x.score < 60).map((x) => x.id + " " + x.score), []));
test("the score punishes weak, lonely and contradicting sources", () => {
  const D = E.KB_SRC.findIndex((s) => s[2] === "D"), A = E.KB_SRC.map((s, i) => [s, i]).filter(([s]) => s[2] === "A").map(([, i]) => i);
  assert.ok(score([D]).score < 60); assert.ok(score(A.slice(0, 1)).score >= 75); assert.ok(score([[A[0], 1, 2], [A[2], 5, 6]], ([, lo, hi]) => 5 >= lo && 5 <= hi).score < score(A.slice(0, 3)).score); assert.equal(score([]).score, 0);
});
test("every source has a quality level, and advice without sources is listed on purpose", () => { for (const s of E.KB_SRC) assert.match(s[2], /^[ABCD]$/); assert.ok(SOFT.size <= 5); });
