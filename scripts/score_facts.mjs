// Scores every fact in the app from 0 to 100 and prints a report. Run: npm run facts      (tests/facts.test.mjs fails on weak or wrong ones)
//   40 points  best source     A standards, official bodies, peer-reviewed = 1; B established press, encyclopedias, makers = .85; C specialist sites = .65; D shops, blogs = .4
//   30 points  how many independent websites say it (1 = a third, 3 or more = full)
//   30 points  agreement: the share of sources (weighted by quality) whose range contains the app's value, give or take 10% for rounding
// 75+ confirmed, 60-74 accepted, under 60 not allowed in the app as a fact.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { NUMBERS, RULES, MUST_HAVE } from "../data/facts.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
export const E = new Function(["engine.js", "knowledge.js", "brain-model.js", "brain.js", "data.js"].map(read).join("\n") + "\nreturn {KB,KB_SRC,BEANS,DRINKS,QUESTIONS,T,Brain,recommend,doseFor,drinkById,finishOf:typeof finishOf==='undefined'?()=>'':finishOf}")();
const Q = { A: 1, B: 0.85, C: 0.65, D: 0.4 }, host = (u) => new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
export function score(src, agrees = () => true) {
  if (!src || !src.length) return { score: 0, sites: 0, agree: 0 };
  const S = src.map((x) => E.KB_SRC[Array.isArray(x) ? x[0] : x]), w = S.map((s) => Q[s[2]]), sites = new Set(S.map((s) => host(s[1]))).size;
  const agree = src.reduce((t, x, i) => t + (agrees(x) ? w[i] : 0), 0) / w.reduce((a, b) => a + b, 0);
  return { score: Math.round(40 * Math.max(...w) + 30 * Math.min(1, sites / 3) + 30 * agree), sites, agree };
}
export const SOFT = new Set(["machine", "iced", "heart", "grow-eg"]);     // advice, not facts: shown without a "confirmed" label
export function audit() {
  const out = [];
  for (const n of NUMBERS) { const v = Math.round(n.value(E) * 100) / 100, r = score(n.src, ([, lo, hi]) => v >= lo * 0.9 && v <= hi * 1.1); out.push({ kind: "number", id: n.id, what: `${n.what}: ${v}`, ok: r.agree >= 0.5, ...r }); }
  for (const n of RULES) out.push({ kind: "rule", id: n.id, what: n.what, ok: !!n.ok(E), ...score(n.src) });
  for (const [id, word] of Object.entries(MUST_HAVE)) { const d = E.drinkById(id), txt = d.serve.every((s) => [...(E.T.steps[d.methods[0]] || []), E.finishOf(id, s), d.milkMl ? "لبن" : ""].join(" ").includes(word)); out.push({ kind: "recipe", id: "recipe." + id, what: `${id}: the recipe mentions «${word}»`, ok: txt, score: 100 }); }
  for (const k of E.KB) if (!["app", "chat"].includes(k.x) && !SOFT.has(k.id)) out.push({ kind: "text", id: "kb." + k.id, what: k.t, ok: true, ...score(k.s) });
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = audit().sort((a, b) => a.ok - b.ok || a.score - b.score);
  for (const x of r.filter((x) => x.kind !== "recipe" || !x.ok)) console.log(x.ok ? (x.score >= 75 ? "confirmed" : x.score >= 60 ? "accepted " : "TOO WEAK ") : "WRONG    ", String(x.score).padStart(3), x.id.padEnd(20), x.what, x.sites ? `(${x.sites} sites)` : "");
  const n = (f) => r.filter(f).length; console.log(`\n${r.length} checks: ${n((x) => !x.ok)} wrong, ${n((x) => x.ok && x.score < 60)} too weak, ${n((x) => x.ok && x.score >= 60 && x.score < 75)} accepted, ${n((x) => x.ok && x.score >= 75)} confirmed`);
}
