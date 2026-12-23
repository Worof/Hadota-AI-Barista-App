// Fills the tables in docs/HANDBOOK.md between <!-- app:name --> and <!-- /app --> by running the app's own code, so the handbook cannot say something the app no longer does.
// Run: npm run handbook   (tests/product.test.mjs fails when the file is out of date)
import fs from "node:fs"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const rd = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), FILE = new URL("../docs/HANDBOOK.md", import.meta.url);
/** the thinking parts of the app, without a screen */
function load() {
  const u = { facts: [], history: [] }, noop = () => {};
  const c = vm.createContext({ console, Intl, document: { addEventListener: noop, querySelector: () => null }, window: {}, navigator: {}, addEventListener: noop, localStorage: { getItem: () => null }, setTimeout, setInterval: noop, on: noop, emit: noop, track: noop, sv: noop, me: () => u, A: (o) => o.ar, uid2: () => "id", V: {}, ON: {}, ACT: {}, UI: {}, ACCT: null, Backend: {}, PLUG: { home: [], ask: [], recipe: [], brew: [], bean: [], more: [], context: [] } });
  for (const f of ["engine.js", "data.js", "js/dialin.js", "js/memory.js", "js/caffeine.js", "js/fresh.js", "js/party.js"]) vm.runInContext(rd(f), c, { filename: f });
  return vm.runInContext("({BEANS,DRINKS,GRIND,GRIND_NAMES,ROAST_NAMES,METHOD_NAMES,FLAVORS,FAMILIES,FEEDBACK_TAGS,REC_CFG,ZERO_PREFS,QUESTIONS,drinkById,nextQuestion,recommend,scoreBean,pickRoast,targetAcidity,targetBody,newModel,learn,rewardOfRating,applyFeedback,doseFor,BREWER,CURE,cure,tuneDose,factDo,isHealth,SECRET,REST,BEST_TO,GROUND_TO,STATION,CAF_DAY,caffeineOf})", c);
}
const E = load(), en = (o) => o.en, row = (...x) => "| " + x.join(" | ") + " |", table = (head, rows) => [row(...head), row(...head.map(() => "---")), ...rows.map((r) => row(...r))].join("\n");
const TOOL = { ibrik: "Kanaka (Turkish pot)", dallah: "Dallah (Gulf pot)", espresso: "Espresso machine", moka: "Moka pot", aeropress: "AeroPress", french: "French press", pourover: "Pour-over", coldbrew: "Cold brew", phin: "Phin" };
const TAG = { "too-acidic": "too sour", "not-bright": "not sour enough", "too-heavy": "too heavy", "too-light": "too light", "too-bitter": "bitter or burnt", "too-pale": "pale, not dark enough", "too-sweet": "too sweet", "not-sweet": "not sweet enough", perfect: "just right" };
const time = (m) => (m < 1 ? m * 60 + " s" : m >= 60 ? m / 60 + " h" : m + " min"), mix = (r) => r.blend.map((p) => `${p.percent}% ${en(p.bean.name)}`).join(", ");
/** one person, one drink, three cups: the example of chapter 1 */
export const ANSWERS = { serve: "hot", drink: "pour-over", strength: "medium", acidity: "balanced", body: "silky", aroma: ["fruity", "floral"], flavor: ["citrus", "jasmine"], sweetness: "none", addons: ["none"], roast: "auto", caffeine: "normal" };
export const CUPS = [[2, ["too-acidic"]], [3, ["too-acidic"]], [5, ["perfect"]]];
function answers() { let a = {}, asked = []; for (;;) { const n = E.nextQuestion(a); a = n.answers; if (!n.question) return { a, asked }; asked.push(n.question.id); a[n.question.id] = ANSWERS[n.question.id]; } }
const tuneWords = (t) => (t && t.g ? `${Math.abs(t.g)} click${Math.abs(t.g) === 1 ? "" : "s"} ${t.g > 0 ? "coarser" : "finer"}` : "as usual");
const MAKE = {
  "cup-score"() {
    const { a } = answers(), d = E.drinkById(a.drink), roast = E.pickRoast(a, d, a.flavor), first = E.recommend(a, E.newModel(12), E.ZERO_PREFS), used = new Set(first.blend.map((p) => p.bean.id));
    const l = E.BEANS.map((b) => ({ b, s: E.scoreBean(b, a, d, roast) })).sort((x, y) => y.s - x.s), low = l.at(-1), line = ({ b, s }) => [used.has(b.id) ? `**${en(b.name)}**` : en(b.name), b.acidity, b.body, b.notes.map((n) => en(E.FLAVORS.find((f) => f.id === n).name).toLowerCase()).join(", "), `**${s.toFixed(1)}**`];
    return `Target: sourness **${E.targetAcidity(a, d, a.flavor)}** of 3, body **${E.targetBody(a, d)}** of 3, roast **${en(E.ROAST_NAMES[roast]).toLowerCase()}**.\n\n` + table(["Bean", "Sour", "Body", "Tastes of", "Points"], [...l.slice(0, 5).map(line), ["…", "", "", "", ""], line(low)]);
  },
  "cup-story"() {
    const { a } = answers(), rows = []; let m = E.newModel(12), p = E.ZERO_PREFS, t = null;
    CUPS.forEach(([stars, tags], i) => {
      const r = E.recommend(a, m, p), dose = E.tuneDose(r.method, r.dose, t);
      rows.push([i + 1, mix(r), `${dose.grams} g, ${dose.waterMl} ml, ${dose.tempC} °C, ${time(dose.minutes)}`, tuneWords(t), "★".repeat(stars) + "☆".repeat(5 - stars) + " " + tags.map((x) => `"${TAG[x]}"`).join(", ")]);
      m = E.learn(m, r.x, E.rewardOfRating(stars)); p = E.applyFeedback(p, tags); for (const x of tags) t = E.cure(t, r.method, x) || t;
    });
    return table(["Cup", "Blend", "Recipe", "Grind", "What the person said"], rows);
  },
  "questions"() {
    const ask = (drink) => { let a = {}, l = []; for (;;) { const n = E.nextQuestion(a); a = n.answers; if (!n.question) return l; const q = n.question, o = q.options(a).map((x) => x.id); l.push(q.id); a[q.id] = q.id === "drink" ? drink : q.id === "serve" ? E.drinkById(drink).serve[0] : q.id === "sweetness" ? "none" : q.multi ? [o.at(-1)] : o[0]; } };
    return table(["Drink", "Questions", "Which"], ["turkish", "arabic", "espresso", "pour-over", "latte"].map((d) => { const l = ask(d); return [en(E.drinkById(d).name), l.length, l.map((x) => x === "gear" ? "tool" : x === "flavor" ? "flavours" : x === "addons" ? "extras" : x).join(", ")]; }));
  },
  "tags": () => table(["The person says", "Next blend", "By"], E.FEEDBACK_TAGS.map((t) => { const [k, v] = Object.entries(t.d)[0] || []; return [`${t.ar} (${TAG[t.id]})`, k ? { pa: ["less sour", "more sour"], pb: ["lighter body", "fuller body"], ps: ["less sweet beans", "sweeter beans"], pr: ["lighter roast", "darker roast"] }[k][v > 0 ? 1 : 0] : "stays", k ? Math.abs(v) + " level" : ""]; })),
  "learner": () => table(["Setting", "Value", "Meaning"], [["`cand`", E.REC_CFG.cand, "blends compared for every recipe"], ["`gain`", E.REC_CFG.gain, "how loudly the stars speak against the rules"], ["`ramp`", E.REC_CFG.ramp, "ratings until he is trusted fully"], ["`alpha` and `bonus`", `${E.REC_CFG.alpha} and ${E.REC_CFG.bonus}`, "how curious he is about blends he knows little about"]]),
  "dose": () => table(["Tool", "Grind", "Coffee", "Water", "Heat", "Time"], Object.keys(TOOL).map((m) => { const d = E.DRINKS.find((x) => x.methods.includes(m) && (m !== "espresso" || x.id === "espresso") && (m !== "aeropress" || x.family === "brewed")), x = E.doseFor(m, d, {}); return [TOOL[m], en(E.GRIND_NAMES[E.GRIND[m]]).toLowerCase(), x.grams + " g", x.waterMl + (m === "espresso" ? " ml in the cup" : " ml"), x.tempC ? x.tempC + " °C" : "", time(x.minutes) + (x.cups ? `, ${x.cups} small cups` : "")]; })),
  "cure"() {
    const says = ["too-bitter", "too-acidic", "too-light", "too-heavy"], word = (m, t) => { const l = [], n = t || {}; if (n.g) l.push("grind " + tuneWords(n)); if (n.m) l.push(n.m > 0 ? "longer" : "shorter"); if (n.d) l.push(m === "espresso" ? (n.d > 0 ? "shorter shot" : "longer shot") : n.d > 0 ? "more coffee" : "less coffee"); return l.join(", "); };
    return table(["Tool", "Bitter", "Sour", "Weak", "Too strong"], Object.keys(TOOL).map((m) => [TOOL[m], ...says.map((x) => word(m, E.cure(null, m, x)))]));
  },
  "facts": () => table(["Said in the chat", "In English", "What changes"], [["الموكا بوت بتاعتي ٦ فناجين", "my moka pot makes 6 cups"], ["الفرنش بريس بتاعي ٦٠٠ مل", "my French press holds 600 ml"], ["مبحبش القرفة", "I don't like cinnamon"], ["بحب الشوكولاتة", "I love chocolate"], ["عندي حساسية من اللبن", "I'm allergic to milk"], ["بشتغل بالليل", "I work at night"], ["رقمي ٠١٢٣٤٥٦٧٨٩", "my number is 0123456789"]].map(([ar, e]) => {
    const f = E.factDo(ar), l = []; if (f.size) for (const [k, v] of Object.entries(f.size)) l.push(`recipes fit a ${v}${k === "french" ? " ml" : "-cup"} ${TOOL[k].toLowerCase()}`); if (f.avoid) l.push("no " + f.avoid.join(", ")); if (f.like) l.push("leans to " + f.like.join(", ")); if (f.nodairy) l.push("milk becomes oat milk, with a warning where milk is part of the drink");
    if (E.SECRET.test(ar.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)))) return [ar, e, "refused, never saved"]; return [ar, e, (l.join("; ") || "nothing in the recipe; he knows it when you talk") + (E.isHealth(ar) ? ". Asks before keeping it" : "")]; })),
  "fresh": () => table(["Roast", "Rest", "At its best"], [...["light", "medium", "mediumdark", "dark"].map((r) => [en(E.ROAST_NAMES[r]), E.REST[r] + " days", `day ${E.REST[r]} to ${E.BEST_TO}`]), ["Already ground", "none", `until day ${E.GROUND_TO}`]]),
  "stations": () => table(["Made", "Tool", "Hands before", "Works alone", "Hands after"], Object.entries(E.STATION).filter(([, s]) => s.a).sort((x, y) => x[1].keep - y[1].keep).map(([m, s], i, l) => { const d = E.DRINKS.find((x) => x.methods.includes(m)), alone = ["dallah", "french", "phin", "moka"].includes(m) ? time(E.doseFor(m, d, {}).minutes) : "no"; return [i === 0 ? "first" : i === l.length - 1 ? "last" : "", TOOL[m], s.a + " min", alone, s.b ? s.b + " min" : ""]; })),
  "files"() {
    const say = (f) => { const c = rd(f).match(/^\s*(?:\/\*+|\/\/)\s*([\s\S]*?)(?:\*\/|\n(?!\s))/); return c ? c[1].replace(/\s+/g, " ").match(/^.*?\.(?= |$)|^.*$/)[0].replace(/[.:]$/, "").replace(/\|/g, "/") : ""; };
    return table(["File", "Its job"], fs.readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js")).sort().map((f) => [`[\`${f}\`](../js/${f})`, say("js/" + f)]));
  },
};
export const fill = (s) => s.replace(/(<!-- app:([\w-]+) -->\n)[\s\S]*?(<!-- \/app -->)/g, (_, a, k, z) => { if (!MAKE[k]) throw new Error("no such table: " + k); return a + "\n" + MAKE[k]() + "\n\n" + z; });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--print")) for (const [k, f] of Object.entries(MAKE)) console.log("\n== " + k + "\n" + f());
  else { const s = fs.readFileSync(FILE, "utf8"); fs.writeFileSync(FILE, fill(s)); console.log("docs/HANDBOOK.md is up to date with the app"); }
}
