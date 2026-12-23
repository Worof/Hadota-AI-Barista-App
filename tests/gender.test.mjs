// Hadota speaks to a woman in the feminine, and only to her.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const rd = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), fem = new Function(rd("gender.js") + ";return fem")();
const T = new Function(rd("data.js") + ";return T")(), KB = new Function(rd("knowledge.js") + ";return KB")();
const all = []; (function w(o) { for (const v of Object.values(o)) typeof v === "string" ? all.push(v) : v && w(v); })(T); for (const k of KB) all.push(k.a, ...(k.steps || []));
test("his main lines", () => { for (const [a, b] of [["نورتنا تاني!", "نورتينا تاني!"], ["تحبها سخنة ولا ساقعة؟", "تحبيها سخنة ولا ساقعة؟"], ["عايز تضيف حاجة؟ اختار اللي يعجبك", "عايزة تضيفي حاجة؟ اختاري اللي يعجبك"], ["قولّي يا منى، ", "قوليلي يا منى، "], ["يا سلام! فرّحتني.", "يا سلام! فرّحتيني."], ["اسألني في أي حاجة عن القهوة.", "اسأليني في أي حاجة عن القهوة."], ["شيلها وسيبها دقيقة", "شيليها وسيبيها دقيقة"], ["أهلاً يا باشا!", "أهلاً يا ست الكل!"]]) assert.equal(fem(a), b); });
test("words that are not about her stay", () => { for (const t of ["الوش عايز صبر: بن ناعم", "سيبها قبل ما تغلي".replace("سيبها ", ""), "محافظة القاهرة بتقول ألف تسعمية", "قبل النوم بست ساعات بتقلل النوم", "سارة عايز ينضم للترابيزة", "البن بيتحمص قدام الضيف", "ناس بتشرب قهوة", "اختار إنت يا حدوتة", "وجع في القلب", "قبل ما القهوة تنزل"]) assert.equal(fem(t), t); });
test("applying it twice changes nothing", () => { for (const t of all) assert.equal(fem(fem(t)), fem(t), t); });
test("no masculine command is left in his lines, answers and recipes", () => { const left = /(?<![ء-ي\u064b-\u0652])[وف]?(?:اختار|اكتب|جرّب|اعمل|ضيف|حط|قلّب|صب|سيب|شيلها|سيبها|خد|اسأل|تحبها|بتحب|قولّي|نورتنا|انت|إنت|ابدأ|استنى|املا)(?![ء-ي\u064b-\u0652])/; for (const t of all) if (!/يا حدوتة/.test(t)) assert.ok(!left.test(fem(t)), fem(t)); });
test("what she says to him stays: «...» is a button's name or her own words", () => { assert.equal(fem("دوس «امسح حسابي» لو عايز تمشي"), "دوسي «امسح حسابي» لو عايزة تمشي"); assert.equal(fem("قول «ابدأ الوقت»"), "قولي «ابدأ الوقت»"); });
test("his jokes: one sentence each, the same for a man and a woman, and every trick has its move", () => {
  const { JOKES, QUIPS } = new Function(rd("jokes.js") + ";return {JOKES,QUIPS}")(), l = [...JOKES, ...Object.values(QUIPS)], css = rd("style.css"), js = rd("hadota.js");
  assert.equal(new Set(l.map((x) => x[1])).size, l.length); assert.ok(JOKES.length >= 18);
  for (const [move, t] of l) { assert.equal(fem(t), t, t); assert.ok(!/[.!؟?…]/.test(t) && t.length <= 60, t); assert.ok(css.includes(".m-" + move + " "), move); assert.ok(new RegExp("[{,]" + move + ":\\d").test(js), move); }
});
