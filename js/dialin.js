/* Fixing the cup, not only the blend: "bitter", "sour", "weak" and "heavy" change ONE thing in how this person brews with this tool, and the change stays for the next cup.
   u.tune[method] = {g: grinder clicks (+ coarser), m: time (+ longer), d: strength (+ stronger), step, dir, ok}. Water that pulls too much from the coffee tastes bitter, too little tastes sour. */
const BREWER = {
  ibrik: ["الكنكة", "m", "نار أهدى، وشيلها أول ما الوش يطلع، قبل ما تغلي.", "نار أهدى عشان تاخد وقتها قبل ما الوش يطلع."],
  dallah: ["الدلة", "m", "خلّي الغلي هادي خالص.", "سيبها على نار هادية تاخد وقتها."],
  espresso: [
    "مكنة الإسبريسو",
    "g",
    "الشوت المفروض ينزل في ٢٥–٣٠ ثانية. لو بياخد أكتر، خشّن الطحنة.",
    "الشوت المفروض ينزل في ٢٥–٣٠ ثانية. لو بينزل أسرع، نعّم الطحنة.",
  ],
  moka: ["الموكا بوت", "g", "شيلها من على النار أول ما تبدأ تفرفر.", "وطّي النار عشان القهوة تطلع بالراحة."],
  aeropress: ["الإيروبريس", "m", "", "قلّب كويس بعد ما تصب المية."],
  french: ["الفرنش بريس", "m", "صب القهوة كلها أول ما المكبس ينزل، عشان ماتفضلش على البن.", ""],
  pourover: ["الفلتر", "g", "", "صب المية بالراحة وعلى مراحل."],
  phin: ["الفين", "g", "", ""],
  coldbrew: ["الكولد برو", "g", "", ""],
};
/* what each complaint asks for: pull less (-1) or more (+1), or make it stronger or lighter */
const CURE = { "too-bitter": ["pull", -1], "too-acidic": ["pull", 1], "too-light": ["power", 1], "too-heavy": ["power", -1] };
const clampTo = (v, n) => Math.max(-n, Math.min(n, v));
const CLICKS = { 0.5: "نص سنّة", 1: "سنّة واحدة", 1.5: "سنّة ونص", 2: "سنتين", 2.5: "سنتين ونص", 3: "٣ سنّات" };
const tuneOf = method => ((me() || {}).tune || {})[method] || null;
const tuned = t => !!t && !!(t.g || t.m || t.d);
/* one complaint, one change. When the last change went too far, the next one goes half way back */
function cure(t, method, tag) {
  const b = BREWER[method],
    c = CURE[tag];
  if (!b || !c) return null;
  const was = t || { g: 0, m: 0, d: 0, step: {}, dir: {} },
    n = { ...was, step: { ...was.step }, dir: { ...was.dir }, ok: 0 },
    [what, way] = c,
    k = what === "pull" ? b[1] : method === "moka" ? "g" : "d", // a moka basket is always full, so its strength is in the grind
    go = k === "g" ? -way : way;
  const s = n.dir[k] && n.dir[k] !== go ? Math.max(0.5, (n.step[k] || 1) / 2) : n.step[k] || 1;
  n.step[k] = s;
  n.dir[k] = go;
  n[k] = clampTo(n[k] + go * s, k === "g" ? 3 : 2);
  n.tip = what === "pull" ? b[way < 0 ? 2 : 3] : "";
  return n;
}
/* the numbers of the recipe with this person's changes */
function tuneDose(method, dose, t) {
  if (!tuned(t)) return dose;
  const d = { ...dose };
  if (t.m) {
    const m = Math.round(dose.minutes * (1 + t.m * 0.15) * 2) / 2;
    d.minutes = m === dose.minutes ? m + Math.sign(t.m) * 0.5 : m;
  }
  if (t.d && method === "espresso")
    d.waterMl = Math.round(dose.waterMl * (1 - t.d * 0.12)); // the basket holds what it holds: a stronger shot is a shorter one
  else if (t.d) d.grams = Math.round(dose.grams * (1 + t.d * 0.06) * 10) / 10;
  return d;
}
const tuneLines = t =>
  t
    ? [
        t.g && `الطحنة ${t.g > 0 ? "أخشن" : "أنعم"} ${CLICKS[Math.abs(t.g)]} من المعتاد`,
        t.m && (t.m > 0 ? "وقت أطول شوية" : "وقت أقل شوية"),
        t.d && (t.d > 0 ? "بن أكتر شوية على نفس المية" : "بن أقل شوية على نفس المية"),
      ].filter(Boolean)
    : [];
on("recipe", R => {
  const t = tuneOf(R.method);
  if (!tuned(t)) return;
  R.dose = tuneDose(R.method, R.dose, t);
  R.tune = { g: t.g, m: t.m, d: t.d };
});
on("opinion", ({ e, tags, acts }) => {
  if (!e || !BREWER[e.method]) return;
  const u = me(),
    done = (e.tuned = e.tuned || []);
  if (tags.includes("perfect") && tuned(tuneOf(e.method))) u.tune[e.method].ok = 1;
  const tag = tags.find(x => CURE[x] && !done.includes(x));
  if (!tag) return;
  const n = cure(tuneOf(e.method), e.method, tag);
  done.push(tag);
  u.tune = { ...u.tune, [e.method]: n };
  acts.unshift(`المرة الجاية مع ${BREWER[e.method][0]}: ${tuneLines(n).join("، ") || "نرجع للمعتاد"}`);
});
on("rated", e => {
  const t = tuneOf(e.method);
  if (e.rating >= 4 && (e.recipe || {}).tune && tuned(t)) {
    t.ok = 1;
    sv();
  }
});
PLUG.recipe.push(e => {
  const t = tuneOf(e.method),
    b = BREWER[e.method];
  return tuned(t)
    ? `<section class="card tune"><h3>${t.ok ? "الظبط اللي نفع مع" : "تعديلات"} ${b[0]} بتاعتك</h3><ul>${tuneLines(t)
        .map(x => `<li>${x}</li>`)
        .join(
          "",
        )}</ul>${t.tip ? `<p>${t.tip}</p>` : ""}<p class="mute">${(e.recipe || {}).tune ? "المقادير والوقت في الوصفة دي معمول حسابهم." : "هيتطبّق من الوصفة الجاية."}</p><button class="btn alt sm" data-a="untune" data-m="${e.method}">رجّعها للمعتاد</button></section>`
    : "";
});
PLUG.context.push(() => {
  const l = Object.entries((me() || {}).tune || {})
    .filter(x => tuned(x[1]) && BREWER[x[0]])
    .map(([m, t]) => `${BREWER[m][0]}: ${tuneLines(t).join("، ")}`);
  return l.length ? "تعديلات أدواته: " + l.join(" | ") : "";
});
Object.assign(ACT, {
  untune(t) {
    delete me().tune[t.dataset.m];
    sv();
    toast("رجعت للمعتاد");
    render();
  },
});
