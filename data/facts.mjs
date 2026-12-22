// Every number and rule the app uses to make coffee, next to what outside sources say. scripts/score_facts.mjs scores them; tests fail when
// the app leaves the range or a fact is too weakly supported. src = index into KB_SRC (knowledge.js), [lo, hi] = what that source says.
// To change a recipe: change engine.js, run `npm run facts`, and add a source here if it is not supported.
export const NUMBERS = [
  { id: "arabic.strength", what: "Arabic coffee, grams per litre", value: (E) => per(E, "dallah", "arabic"), src: [[37, 50, 50], [21, 40, 60]] },
  { id: "arabic.minutes", what: "Arabic coffee, minutes on the heat", value: (E) => dose(E, "dallah", "arabic").minutes, src: [[37, 17, 17], [21, 10, 15], [56, 10, 20], [38, 15, 30]] },
  { id: "arabic.cardamom", what: "Arabic coffee, cardamom as % of the coffee", value: (E) => (100 * dose(E, "dallah", "arabic").cardamom) / dose(E, "dallah", "arabic").grams, src: [[37, 75, 75], [21, 25, 50]] },
  { id: "turkish.ratio", what: "Turkish coffee, water per gram", value: (E) => ratio(E, "ibrik", "turkish"), src: [[39, 8.5, 10], [40, 10, 10], [63, 10, 10]] },
  { id: "espresso.dose", what: "Espresso, grams per shot", value: (E) => dose(E, "espresso", "espresso").grams, src: [[62, 7, 10]] },
  { id: "espresso.seconds", what: "Espresso, seconds", value: (E) => dose(E, "espresso", "espresso").minutes * 60, src: [[33, 20, 30], [51, 25, 30], [62, 20, 30]] },
  { id: "espresso.temp", what: "Espresso, water °C", value: (E) => dose(E, "espresso", "espresso").tempC, src: [[51, 92, 94]] },
  { id: "filter.strength", what: "Filter, grams per litre", value: (E) => per(E, "pourover", "filter"), src: [[31, 55, 55], [32, 55, 55]] },
  { id: "filter.temp", what: "Filter, water °C", value: (E) => dose(E, "pourover", "filter").tempC, src: [[51, 90, 96]] },
  { id: "filter.minutes", what: "Pour-over, minutes", value: (E) => dose(E, "pourover", "pour-over").minutes, src: [[51, 2.5, 3.5]] },
  { id: "french.ratio", what: "French press, water per gram", value: (E) => ratio(E, "french", "french-press"), src: [[52, 15.2, 15.2]] },
  { id: "french.minutes", what: "French press, minutes", value: (E) => dose(E, "french", "french-press").minutes, src: [[33, 2, 4], [52, 4, 4], [51, 4, 4]] },
  { id: "coldbrew.ratio", what: "Cold brew concentrate, water per gram", value: (E) => ratio(E, "coldbrew", "cold-brew"), src: [[43, 7, 7], [61, 4, 12]] },
  { id: "coldbrew.hours", what: "Cold brew, hours", value: (E) => dose(E, "coldbrew", "cold-brew").minutes / 60, src: [[33, 12, 12], [43, 12, 13], [51, 12, 24], [61, 12, 24]] },
  { id: "aeropress.ratio", what: "AeroPress cup, water per gram", value: (E) => ratio(E, "aeropress", "aeropress"), src: [[59, 16, 16]] },
  { id: "milk.temp", what: "Milk, °C", value: (E) => { const n = E.T.extra.milkHot.match(/[٠-٩]+/g).map((x) => +x.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))); return Math.max(...n); }, src: [[44, 55, 65]] },
];
// Sources do not agree on one number here, so the app only gives a rough guide and tells people what to look for instead
export const NO_AGREED_NUMBER = ["Turkish coffee, minutes: watch the foam", "Moka pot, grams: fill the basket", "Phin, grams: 14 to 25 g are all common"];
// Rules that are true or false rather than a number
const all = (E, id, f) => ["any", "soft"].every(() => f(E.recommend(E.Brain.fill({ drink: id, serve: E.drinkById(id).serve[0] }, {}), null)));
export const RULES = [
  { id: "arabic.roast", what: "Arabic (Gulf) coffee is blonde: very light roast", ok: (E) => all(E, "arabic", (r) => r.roast === "blonde"), src: [38, 21, 22, 55, 64] },
  { id: "arabic.sugar", what: "Arabic coffee has no sugar and is served with dates", ok: (E) => all(E, "arabic", (r) => r.sweetness.tsp === 0) && /تمر/.test(E.T.steps.dallah.join(" ")), src: [19, 22, 21] },
  { id: "arabic.beans", what: "Arabic coffee uses arabica only", ok: (E) => all(E, "arabic", (r) => r.blend.every((p) => p.bean.species === "arabica")), src: [55, 56] },
  { id: "arabic.boiled", what: "Arabic coffee is boiled and strained, not made in a kanaka", ok: (E) => all(E, "arabic", (r) => r.method === "dallah" && r.grind !== "extrafine"), src: [37, 21, 56] },
  { id: "turkish.grind", what: "Turkish coffee is ground to powder", ok: (E) => all(E, "turkish", (r) => r.grind === "extrafine"), src: [40, 39, 63] },
  { id: "turkish.roast", what: "In Egypt Turkish coffee is sold light, medium and dark: the user chooses", ok: (E) => E.QUESTIONS.find((q) => q.id === "roast").options({ drink: "turkish" }).map((o) => o.id).filter((x) => ["light", "medium", "dark"].includes(x)).length === 3, src: [49, 50, 47] },
  { id: "excelsa.species", what: "Excelsa is not called a Liberica variety", ok: (E) => !/من الليبيريكا/.test(E.BEANS.find((b) => b.species === "excelsa").variety.ar), src: [57, 58] },
  { id: "robusta.caffeine", what: "Robusta has more caffeine than arabica", ok: (E) => Math.min(...E.BEANS.filter((b) => b.species === "robusta").map((b) => b.caffeine)) > Math.max(...E.BEANS.filter((b) => b.species === "arabica").map((b) => b.caffeine)), src: [36, 60] },
];
// What must appear in each drink's recipe, or it is not that drink
export const MUST_HAVE = { americano: "مية", "con-panna": "كريمة", mocha: "شيكولاتة", "white-mocha": "شيكولاتة بيضاء", "caramel-macchiato": "كراميل", "cinnamon-latte": "قرفة", "spanish-latte": "لبن مكثف", affogato: "آيس كريم", "shaken-espresso": "شيكر", "espresso-tonic": "تونك", "blended-iced": "الخلاط", "iced-coffee": "تلج", "cold-brew-cream": "كريمة", "cold-brew": "تلج", phin: "لبن مكثف", arabic: "هيل", latte: "لبن", cappuccino: "لبن", cortado: "لبن" };
function dose(E, method, id) { return E.doseFor(method, E.drinkById(id), { strength: "medium" }); }
const ratio = (E, m, id) => { const d = dose(E, m, id); return d.waterMl / d.grams; };
const per = (E, m, id) => 1000 / ratio(E, m, id);
