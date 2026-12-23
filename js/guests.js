/* Coffee for guests: how many people want what -> one plan, in the order that needs the least washing. All arithmetic, no server. */
const SUGARS = [
  ["none", "سادة", 0],
  ["light", "عالريحة", 0.5],
  ["medium", "مظبوط", 1],
  ["sweet", "زيادة", 2],
];
const G_MAX = 30;
/* the drinks that make sense for a crowd: [drink, method, how many cups at once, sugar goes in the pot] */
const PARTY = [
  ["turkish", "ibrik", 3, true],
  ["arabic", "dallah", 8, false],
  ["french-press", "french", 4, false],
  ["pour-over", "pourover", 2, false],
  ["moka-pot", "moka", 2, false],
  ["cappuccino", "espresso", 2, false],
  ["latte", "espresso", 2, false],
  ["espresso", "espresso", 2, false],
  ["cold-brew", "coldbrew", 4, false],
];
let GS = null;
const emptyRows = () => Object.fromEntries(SUGARS.map(s => [s[0], [0, 0]]));
/* "٥ أشخاص، اتنين من غير سكر، واحد ديكاف" -> rows. Whoever is not described takes it مظبوط */
function readGuests(text) {
  const t = westNum(normAr(text)).toLowerCase(),
    num = s => {
      const d = s.match(/\d+/);
      if (d) return +d[0];
      if (/شخصين|فردين|ضيفين|نفرين/.test(s)) return 2;
      const w = s.split(" ").find(x => NUMW[x.replace(/^و/, "")] && !/فنجان/.test(x));
      return w ? NUMW[w.replace(/^و/, "")] : 0;
    },
    out = { rows: emptyRows(), drink: "", total: 0 };
  for (const [re, id] of [
    [/تركي|كنك/, "turkish"],
    [/عربي|دله/, "arabic"],
    [/فرنش/, "french-press"],
    [/موكا/, "moka-pot"],
    [/كابتشينو|كابوتشينو/, "cappuccino"],
    [/لاتيه/, "latte"],
    [/اسبريسو/, "espresso"],
    [/كولد/, "cold-brew"],
    [/v60|فلتر|بور اوفر/, "pour-over"],
  ])
    if (re.test(t)) {
      out.drink = id;
      break;
    }
  let named = 0;
  for (const part of t
    .split(/[،,.\n]| و(?=\d|واحد|اتنين|تلات|اربع|خمس|ست|سبع|تمن)/)
    .map(x => x.trim())
    .filter(Boolean)) {
    const decaf = /ديكاف|من غير كافيين|منزوع/.test(part),
      sugar = /زياده|سكر كتير|مسكر/.test(part)
        ? "sweet"
        : /ريحه|سكر خفيف|سكر قليل/.test(part)
          ? "light"
          : /ساده|من غير سكر|بدون سكر|مش بسكر/.test(part)
            ? "none"
            : /مظبوط/.test(part)
              ? "medium"
              : "";
    const n = num(part);
    if (!decaf && !sugar) {
      if (n) out.total = Math.max(out.total, n);
      continue;
    }
    const few = /اشخاص|افراد|ضيوف|ناس|شخص/.test(part) && !out.total && t.split(/[،,.\n]/).length === 1;
    if (few) out.total = n;
    out.rows[sugar || "medium"][decaf ? 1 : 0] += n || 1;
    named += n || 1;
  }
  out.total = Math.min(G_MAX, Math.max(out.total, named));
  out.rows.medium[0] += out.total - Math.min(out.total, named);
  return out;
}
const capOf = ([, m, cap]) => {
  const s = me() ? known().size : {};
  if (m === "ibrik" && s.ibrik) return s.ibrik;
  if (m === "french" && s.french) return Math.max(1, Math.floor(s.french / 250));
  if (m === "moka" && s.moka) return Math.max(1, Math.round((s.moka * MOKA_G) / 8));
  return cap;
};
/* rows -> {pots: [{n, sugar, decaf, g, ml, tsp}], totals}. Decaf first, so no ordinary coffee gets into it; then from no sugar to the sweetest, so the pot needs no washing between */
function planGuests(drink, rows) {
  const p = PARTY.find(x => x[0] === drink) || PARTY[0],
    d = drinkById(p[0]),
    base = doseFor(p[1], d, {}),
    per = p[1] === "dallah" ? base.cups : 1,
    cap = capOf(p),
    r1 = v => Math.round(v * 10) / 10,
    pots = [];
  for (const decaf of [1, 0]) {
    const groups = p[3] ? SUGARS.map(s => [s[0], rows[s[0]][decaf]]) : [["", SUGARS.reduce((a, s) => a + rows[s[0]][decaf], 0)]];
    for (const [sugar, all] of groups)
      for (let left = all; left > 0; left -= cap) {
        const n = Math.min(cap, left);
        pots.push({
          n,
          sugar,
          decaf,
          g: r1((base.grams / per) * n),
          ml: Math.round((base.waterMl / per) * n),
          tsp: sugar ? SUGARS.find(s => s[0] === sugar)[2] * n : 0,
        });
      }
  }
  const sum = f => r1(pots.reduce((a, x) => a + f(x), 0));
  return {
    d,
    method: p[1],
    inPot: p[3],
    cap,
    pots,
    people: sum(x => x.n),
    g: sum(x => (x.decaf ? 0 : x.g)),
    gDecaf: sum(x => (x.decaf ? x.g : 0)),
    ml: sum(x => x.ml),
    milk: d.milkMl * sum(x => x.n),
    tsp: p[1] === "dallah" ? 0 : r1(SUGARS.reduce((a, s) => a + s[2] * (rows[s[0]][0] + rows[s[0]][1]), 0)),
    minutes: p[1] === "coldbrew" ? 0 : Math.ceil(pots.length * (base.minutes + 1)),
  };
}
const cupsAr = n => countAr(n, "فنجان", "فنجانين", "فناجين", "فنجان");
const guestPlan = () => {
  const P = planGuests(GS.drink, GS.rows);
  if (!P.people) return `<p class="mute">زوّد عدد الناس فوق، والخطة هتظهر هنا.</p>`;
  const pot = A(METHOD_NAMES[P.method]),
    wash = P.pots.findIndex((x, i) => i && P.pots[i - 1].decaf && !x.decaf);
  return `<section class="card" id="gpl"><h3>هتحتاج</h3><dl class="facts"><div><dt>بن</dt><dd>${P.g ? `${P.g} جم` : ""}${P.gDecaf ? `${P.g ? "<br>" : ""}${P.gDecaf} جم ديكاف` : ""}</dd></div><div><dt>ميّه</dt><dd>${P.ml} مل</dd></div>${P.milk ? `<div><dt>لبن</dt><dd>${P.milk} مل</dd></div>` : ""}<div><dt>سكر</dt><dd>${P.tsp ? P.tsp + " معلقة صغيرة" : "من غير"}</dd></div></dl>${P.method === "coldbrew" ? `<p>اعملها من بالليل: محتاجة حوالي ١٤ ساعة في التلاجة.</p>` : `<p class="mute">حوالي ${P.minutes} دقيقة لو معاك ${pot} واحدة.</p>`}</section><section class="card"><h3>الترتيب</h3><ol class="make">${P.pots
    .map(
      (x, i) =>
        `<li><span>${i === wash ? "<b>اشطف الأول عشان خلصنا الديكاف.</b><br>" : ""}<b>${cupsAr(x.n)}${x.sugar ? " " + SUGARS.find(s => s[0] === x.sugar)[1] : ""}${x.decaf ? " ديكاف" : ""}</b><br>${x.g} جم بن، ${x.ml} مل ميّه${x.tsp ? `، ${x.tsp} معلقة سكر` : ""}</span></li>`,
    )
    .join(
      "",
    )}</ol><p class="mute">${P.inPot && P.pots.length < 2 ? "" : P.inPot ? "بدأنا بالسادة عشان ماتغسلش الكنكة بين كل مرة والتانية." : P.method === "dallah" ? "القهوة العربي بتتقدم من غير سكر، ومعاها تمر." : "كل واحد يحط سكره في فنجانه."}</p></section>`;
};
V.guests = () => {
  if (!GS) GS = { drink: "turkish", rows: { ...emptyRows(), medium: [2, 0] }, text: "" };
  const step = (s, i, l) =>
    `<div class="stp"><button class="ib2" data-a="gst" data-s="${s}" data-i="${i}" data-d="-1" aria-label="قلّل ${l}">−</button><b aria-live="polite">${GS.rows[s][i]}</b><button class="ib2" data-a="gst" data-s="${s}" data-i="${i}" data-d="1" aria-label="زوّد ${l}">+</button></div>`;
  return split(
    `${backTo("#more", "القايمة")}${head("قهوة الضيوف", "قول مين عايز إيه، وخد خطة واحدة بالمقادير والترتيب.")}<div class="stack"><section class="card"><label class="fl" for="gt">قولها بكلامك</label><div class="crow"><input type="text" id="gt" maxlength="200" enterkeyhint="go" placeholder="مثلاً: ٥ أشخاص، اتنين من غير سكر، واحد ديكاف" value="${esc(GS.text)}"><button class="btn" data-a="gread">احسبها</button></div><label class="fl" for="gd">المشروب</label><select id="gd">${PARTY.map(p => `<option value="${p[0]}" ${GS.drink === p[0] ? "selected" : ""}>${A(drinkById(p[0]).name)}</option>`).join("")}</select><div class="gtab"><span></span><span class="mute">عادي</span><span class="mute">ديكاف</span>${SUGARS.map(([id, l]) => `<b>${l}</b>${step(id, 0, l)}${step(id, 1, l + " ديكاف")}`).join("")}</div></section>${guestPlan()}</div>`,
    stage("", "البيت بيتك"),
  );
};
document.addEventListener("change", e => {
  if (e.target.id === "gd") {
    GS.drink = e.target.value;
    render();
  }
});
PLUG.more.push(() => ["#guests", "people", "قهوة الضيوف", 0, 1]);
Object.assign(ACT, {
  gst(t) {
    const { s, i, d } = t.dataset,
      all = Object.values(GS.rows)
        .flat()
        .reduce((a, x) => a + x, 0);
    if (+d > 0 && all >= G_MAX) return toast(`أكبر عدد ${G_MAX}`);
    GS.rows[s][+i] = Math.max(0, GS.rows[s][+i] + +d);
    render();
    const b = document.querySelector(`[data-a=gst][data-s="${s}"][data-i="${i}"][data-d="${d}"]`);
    if (b) b.focus({ preventScroll: true });
  },
  gread() {
    const t = $("#gt").value.trim(),
      r = readGuests(t);
    if (!r.total) return toast("مفهمتش العدد. جرّب مثلاً: ٥ أشخاص، اتنين سادة");
    GS = { drink: r.drink || GS.drink, rows: r.rows, text: t };
    track("guests", { n: r.total, drink: GS.drink });
    render();
  },
});
