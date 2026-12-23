/* The thinking behind coffee for guests: reading an order, and turning it into one timed plan. No screen here, so all of it can be tested by itself. */
const SUGARS = [
  ["none", "سادة", 0],
  ["light", "عالريحة", 0.5],
  ["medium", "مظبوط", 1],
  ["sweet", "زيادة", 2],
];
const G_MAX = 30;
const sugarName = id => SUGARS.find(s => s[0] === id)[1];
const plainName = d => A(d.name).replace(/\s*\(.*\)/, "");
/* what a guest wants, with everything unknown put right. Also for what comes from a link or from an older version */
function cleanGuest(g) {
  const d = drinkById(g.drink) || drinkById("turkish");
  return {
    id: g.id || uid2(),
    name: String(g.name || "")
      .replace(/[\u0000-\u001f<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 30),
    n: Math.max(1, Math.min(G_MAX, Math.round(+g.n) || 1)),
    drink: d.id,
    serve: d.serve.includes(g.serve) ? g.serve : d.serve[0],
    sugar: d.id === "arabic" ? "none" : SUGARS.some(s => s[0] === g.sugar) ? g.sugar : "medium",
    decaf: !!g.decaf,
    milk: d.milkMl > 0 ? (MILKS.some(m => m.id === g.milk) ? g.milk : "whole") : "",
    token: g.token || undefined,
    pick: g.pick || undefined,
  };
}
/* ---- reading "ماما تركي سادة، أحمد لاتيه ساقع، و٣ ضيوف قهوة عربي" ---- */
const PARTY_WORDS = [
  [/سبانش|اسبانيش/, "spanish-latte"],
  [/فلات/, "flat-white"],
  [/كراميل ماكياتو/, "caramel-macchiato"],
  [/كابتشينو|كابوتشينو|كابتشنو|كبتشينو/, "cappuccino"],
  [/كورتادو/, "cortado"],
  [/امريكان/, "americano"],
  [/موكا بوت/, "moka-pot"],
  [/موكا/, "mocha"],
  [/كولد برو|كولدبرو/, "cold-brew"],
  [/ايس كوفي|ايسد كوفي/, "iced-coffee"],
  [/لاتيه/, "latte"],
  [/دوبيو|دبل/, "doppio"],
  [/اسبريسو|اكسبريسو/, "espresso"],
  [/فرنش|فرينش/, "french-press"],
  [/v60|في ستين|بور اوفر|فلتر/, "pour-over"],
  [/(^| )(ال)?عربي|دله|خليجي/, "arabic"],
  [/تركي|كنك|بن محوج|قهوه بوش/, "turkish"],
];
const PARTY_MILK = [
  [/شوفان/, "oat"],
  [/لبن اللوز|لبن لوز/, "almond"],
  [/صويا/, "soy"],
  [/خالي (من )?(ال)?لاكتوز|لاكتوز فري/, "lactosefree"],
  [/جوز (ال)?هند/, "coconut"],
];
const PARTY_NUM = { ...NUMW, شخصين: 2, فردين: 2, ضيفين: 2, نفرين: 2, تنين: 2, حد: 1 };
const PEOPLE = /^(اشخاص|شخص|شخصين|افراد|فرد|فردين|ضيوف|ضيف|ضيفين|ناس|نفر|نفرين|احنا|معزوم|معازيم)$/;
/* words that are part of an order and never a name */
const NOTNAME =
  /^(ال)?(عايز|عايزه|عاوز|عاوزه|عايزين|هيشرب|هتشرب|هيشربوا|بيشرب|بتشرب|ياخد|هياخد|بياخد|بتاخد|يشرب|تشرب|قهوه|قهوته|قهوتها|كوبايه|فنجان|فناجين|من|غير|بدون|مع|علي|في|سكر|سكره|ساده|مظبوط|مظبوطه|زياده|عالريحه|ريحه|خفيف|خفيفه|قليل|كتير|ديكاف|كافيين|منزوع|لبن|بلبن|بلبنها|ساقع|ساقعه|سخن|سخنه|مثلج|ايس|بارد|لو|سمحت|بس|كمان|برضه|انا|هو|هي|هما|عندي|جايين|جاي|جايه|الباقي|باقي|كلهم|كل|واحد|واحده|تلج|بـ|ب|و|يا|اعمل|اعملي|محتاج|محتاجه|وانا|دوبل|حلو|حلوه|وسط|بوت|برو|بريس|كوفي|اوفر|وايت|ماكياتو)$/;
function readParty(text) {
  const t = westNum(normAr(String(text).replace(/\n+/g, "،")))
      .toLowerCase()
      .replace(/[«»"()]/g, " "),
    parts = t
      .split(/[،,.؛\n+]| و(?=\d|(?:واحد|واحده|اتنين|تلات|تلاته|اربع|اربعه|خمس|خمسه|ست|سته|سبعه|تمانيه|شخصين|فردين|ضيفين|الباقي)(?: |$))/)
      .map(x => x.trim())
      .filter(Boolean),
    out = [];
  let open = null; // "٥ أشخاص" or "٤ تركي": the smaller groups said after it are part of it
  for (const part of parts) {
    const w = part.split(/\s+/),
      drink = (PARTY_WORDS.find(x => x[0].test(part)) || [])[1] || "",
      milk = (PARTY_MILK.find(x => x[0].test(part)) || [])[1] || "",
      decaf = /ديكاف|من غير كافيين|منزوع/.test(part),
      sugar = /من غير سكر|بدون سكر|ساده|سكر بره|مش بسكر/.test(part)
        ? "none"
        : /عالريحه|علي الريحه|ريحه|سكر خفيف|سكر قليل/.test(part)
          ? "light"
          : /زياده|سكر كتير|مسكر/.test(part)
            ? "sweet"
            : /مظبوط/.test(part)
              ? "medium"
              : "",
      serve = /ساقع|مثلج|بارد|ايس/.test(part) ? "iced" : /سخن/.test(part) ? "hot" : "",
      digit = part.replace(/v60/g, "").match(/\d+/),
      word = w.map(x => PARTY_NUM[x]).find(Boolean),
      n = digit ? +digit[0] : word || 0,
      people = w.some(x => PEOPLE.test(x)),
      rest = /^(ال)?باقي/.test(part);
    let s = part;
    for (const [re] of [...PARTY_WORDS, ...PARTY_MILK]) s = s.replace(re, " ");
    const left = s.split(/\s+/).filter(x => x && !/\d/.test(x) && !PARTY_NUM[x] && !PEOPLE.test(x) && !NOTNAME.test(x) && /^[\p{L}]{2,}$/u.test(x)),
      name = left.length && left.length <= 2 && n < 2 && !people ? left.join(" ") : "";
    if (!drink && !milk && !decaf && !sugar && !serve && !name && !n) continue;
    const x = { name: name && origName(text, name), n: n || 1, drink, milk, decaf, sugar, serve },
      plain1 = n > 1 && !name && !sugar && !decaf && !milk && !serve;
    if (plain1 && (people || !open) && !out.some(y => y.all)) {
      open = Object.assign(x, { left: n, people: people || !drink, all: people && !drink && !out.length });
    } else if (open && open.left > 0 && (open.all || (!name && (!drink || (open.people && !out.some(y => y.name)))))) {
      x.n = rest ? open.left : Math.min(open.left, x.n);
      x.drink = drink || open.drink;
      open.left -= x.n;
    } else if (!drink && !milk && !decaf && !sugar && !serve && !name) continue;
    out.push(x);
  }
  let room = G_MAX;
  return [...out.filter(x => x.left === undefined), ...out.filter(x => x.left > 0).map(x => ({ ...x, n: x.left }))]
    .map(x => {
      const n = Math.min(room, x.n);
      room -= n;
      return n > 0 ? cleanGuest({ ...x, n, drink: x.drink || (x.milk || x.serve === "iced" ? "latte" : "turkish") }) : null;
    })
    .filter(Boolean);
}
/* the name as it was typed ("أحمد", not "احمد") */
const origName = (text, name) => {
  const words = String(text).split(/[\s،,.؛]+/);
  return name
    .split(" ")
    .map(x => words.find(y => normAr(y).toLowerCase() === x) || x)
    .join(" ");
};
/* ---- the kitchen: what there is to brew with ---- */
const KITCHEN = { ibrik: 2, ibriks: 1, hobs: 2, esp: "espresso", moka: 3, french: 1000, thermos: 1 };
function kitchenOf(u) {
  const s = u ? known().size : {},
    k = { ...KITCHEN, ...s, ...((u || {}).kitchen || {}) },
    num = (v, a, b, d) => (v >= a && v <= b ? Math.round(v) : d);
  if (u && !(u.kitchen || {}).esp && (u.history || []).some(e => e.method === "moka") && !(u.history || []).some(e => e.method === "espresso"))
    k.esp = "moka";
  return {
    ibrik: num(k.ibrik, 1, 8, 2),
    ibriks: num(k.ibriks, 1, 4, 1),
    hobs: num(k.hobs, 1, 6, 2),
    esp: k.esp === "moka" ? "moka" : "espresso",
    moka: num(k.moka, 1, 18, 3),
    french: num(k.french, 200, 1500, 1000),
    thermos: k.thermos ? 1 : 0,
  };
}
/* minutes of hands before and after, and what is in use meanwhile. "keep" = the later it is made the better: high numbers are made last */
const STATION = {
  coldbrew: { keep: 0 },
  dallah: { a: 2, b: 2, use: "hob", keep: 1 },
  french: { a: 2, b: 1, use: "press", keep: 3 },
  phin: { a: 1, b: 0.5, use: "phin", keep: 4 },
  moka: { a: 2, b: 1, use: "hob", keep: 5 },
  pourover: { a: 4, b: 0, use: "cone", keep: 6 },
  aeropress: { a: 3, b: 0, use: "press2", keep: 6 },
  espresso: { a: 1.5, b: 0, use: "machine", keep: 7 },
  ibrik: { a: 4, b: 0.5, use: "hob", keep: 8 },
};
const r1 = v => Math.round(v * 10) / 10;
const methodFor = (d, k) => (d.methods.includes("espresso") ? k.esp : d.methods[0]);
/* guests -> pots: {method, units, g, ml, sugar, decaf, wait, a, b} */
function potsOf(guests, k) {
  const units = guests.flatMap(g => Array.from({ length: g.n }, () => g)).slice(0, G_MAX),
    by = new Map();
  for (const g of units) {
    const d = drinkById(g.drink),
      m = methodFor(d, k),
      key = [m, g.decaf ? 0 : 1, m === "ibrik" ? SUGARS.findIndex(s => s[0] === g.sugar) : 0].join();
    if (!by.has(key)) by.set(key, { m, decaf: g.decaf, sugar: m === "ibrik" ? g.sugar : "", l: [] });
    by.get(key).l.push({ g, d, dose: doseFor(m, d, {}) });
  }
  const pots = [];
  for (const { m, decaf, sugar, l } of by.values()) {
    const shots = m === "espresso" || m === "moka",
      size = x => (shots ? x.dose.shots : 1),
      cap = {
        ibrik: k.ibrik,
        dallah: 8,
        french: Math.max(1, Math.floor(k.french / 250)),
        pourover: 2,
        moka: Math.max(1, Math.round((k.moka * MOKA_G) / 8)),
        espresso: 2,
        coldbrew: 4,
        aeropress: 1,
        phin: 2,
      }[m];
    /* the big ones first, so two singles share a pull */
    const todo = shots ? [...l].sort((a, b) => size(b) - size(a)) : [...l];
    while (todo.length) {
      const inn = [];
      let room = cap;
      for (let i = 0; i < todo.length;)
        if (size(todo[i]) <= room || !inn.length) {
          room -= size(todo[i]);
          inn.push(todo.splice(i, 1)[0]);
        } else i++;
      const sum = f => inn.reduce((s, x) => s + f(x), 0),
        per = m === "dallah" ? 8 : 1,
        brews = m === "moka" ? Math.ceil(sum(size) / cap) : 1,
        st = STATION[m],
        milky = inn.filter(x => x.d.milkMl > 0).length;
      pots.push({
        m,
        decaf,
        sugar,
        n: inn.length,
        units: inn.map(x => x.g),
        g: m === "moka" ? Math.round(k.moka * MOKA_G) * brews : r1(sum(x => x.dose.grams) / per),
        ml: m === "moka" ? k.moka * MOKA_ML * brews : Math.round(sum(x => x.dose.waterMl) / per),
        tsp: m === "ibrik" ? sum(x => SUGARS.find(s => s[0] === x.g.sugar)[2]) : 0,
        a: (st.a || 0) + (m === "espresso" ? milky : 0),
        b: (st.b || 0) + (m === "moka" ? milky + (brews - 1) * 6 : 0),
        wait: m === "dallah" ? 23 : m === "french" || m === "moka" || m === "phin" ? inn[0].dose.minutes : 0,
        keep: st.keep,
        use: st.use,
      });
    }
  }
  /* decaf first, so no ordinary coffee gets into it; then from no sugar to the sweetest, so the pot needs no washing between */
  const rank = p => p.keep * 100 + (p.decaf ? 0 : 10) + (p.sugar ? SUGARS.findIndex(s => s[0] === p.sugar) : 0);
  pots.sort((x, y) => rank(x) - rank(y));
  return pots;
}
/* One pair of hands. Pots are placed from the moment of serving backwards, what suffers most from waiting nearest to it; waiting times are kept exactly, and other work goes inside them.
   Several kanakas on the fire at once are one job. Returns jobs with minutes before serving: from > to >= 0 */
function schedule(pots, k) {
  const today = pots.filter(p => p.m !== "coldbrew"),
    jobs = [];
  for (const p of today) {
    const l = jobs[jobs.length - 1];
    if (p.m === "ibrik" && l && l.m === "ibrik" && l.pots.length < Math.min(k.ibriks, k.hobs) && l.pots[0].decaf === p.decaf) {
      l.pots.push(p);
      l.a += 1;
    } else jobs.push({ m: p.m, pots: [p], a: p.a, b: p.b, wait: p.wait, use: p.use, keep: p.keep });
  }
  const hands = [],
    used = {},
    size = { hob: k.hobs, press: 1, phin: 2, cone: 1, press2: 1, machine: 1 },
    clash = (l, x, y) => l.filter(([a, b]) => a < y - 1e-9 && x < b - 1e-9).length;
  for (const j of [...jobs].reverse()) {
    const need = j.use === "hob" ? j.pots.length : 1;
    for (let t = 0; ; t += 0.5) {
      const end = [t, t + j.b],
        start = [t + j.b + j.wait, t + j.b + j.wait + j.a];
      if ((j.b && clash(hands, ...end)) || clash(hands, ...start) || clash(used[j.use] || [], t, start[1]) + need > size[j.use]) continue;
      if (j.b) hands.push(end);
      hands.push(start);
      for (let i = 0; i < need; i++) (used[j.use] = used[j.use] || []).push([t, start[1]]);
      Object.assign(j, { from: start[1], ready: j.b + t, to: t });
      break;
    }
  }
  return jobs.sort((x, y) => y.from - x.from);
}
/* everything the page and the live guide need */
function planParty(guests, k, arrive) {
  const pots = potsOf(guests, k),
    jobs = schedule(pots, k),
    units = guests.flatMap(g => Array.from({ length: g.n }, () => g)).slice(0, G_MAX),
    sum = f => r1(pots.reduce((s, p) => s + f(p), 0)),
    milk = {},
    minutes = Math.ceil(jobs.reduce((m, j) => Math.max(m, j.from), 0));
  units.forEach(g => {
    const ml = drinkById(g.drink).milkMl;
    if (ml) milk[g.milk || "whole"] = (milk[g.milk || "whole"] || 0) + ml;
  });
  const steps = [];
  for (const j of jobs) {
    steps.push({ at: j.from, j, end: 0, alarm: j.b && j.wait ? 1 : 0 });
    if (j.b && j.wait) steps.push({ at: j.ready, j, end: 1 });
  }
  steps.sort((x, y) => y.at - x.at || y.end - x.end);
  return {
    pots,
    jobs,
    steps,
    minutes,
    start: arrive ? arrive - minutes * 6e4 : 0,
    people: units.length,
    g: sum(p => (p.decaf ? 0 : p.g)),
    gDecaf: sum(p => (p.decaf ? p.g : 0)),
    ml: sum(p => p.ml),
    milk,
    tsp: r1(units.reduce((s, g) => s + (g.drink === "arabic" ? 0 : SUGARS.find(x => x[0] === g.sugar)[2]), 0)),
    ice: units.filter(g => g.serve === "iced").length,
    eve: pots.filter(p => p.m === "coldbrew"),
    /* how long the first thing made waits for the last one */
    stands: Math.round(Math.max(0, ...jobs.filter(j => j.m !== "dallah" || !k.thermos).map(j => j.to))),
  };
}
