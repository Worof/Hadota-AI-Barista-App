/* Today's caffeine: an estimate, not a measurement and not medical advice.
   Numbers: Mayo Clinic's table (espresso 30 ml 63, filter 240 ml 96, instant 62, black tea 47, cola 33). A blend is counted from its beans:
   an espresso of 9 g holds about 63 mg, so 7 mg a gram; robusta holds about twice that. The limit is EFSA's: 400 mg a day for healthy adults, 200 in pregnancy. */
const CAF_DAY = 400,
  CAF_PREG = 200,
  CAF_SRC = [
    ["Mayo Clinic", "https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/in-depth/caffeine/art-20049372"],
    ["EFSA", "https://www.efsa.europa.eu/en/efsajournal/pub/4102"],
  ];
const CAF_CUPS = [
  ["فنجان تركي", 50],
  ["إسبريسو", 63],
  ["كوباية فلتر", 96],
  ["نسكافيه", 62],
  ["شاي", 47],
  ["كولا", 33],
];
const CUPS_IN = { dallah: 8, coldbrew: 2 };
const caffeineOf = e => {
  const R = e.recipe;
  if (!R || !R.dose) return 0;
  const k = R.blend.reduce((s, p) => s + (p.percent / 100) * ((BEANS.find(b => b.id === p.bean) || {}).species === "robusta" ? 2 : 1), 0);
  return Math.round((R.dose.grams * 7 * k) / (R.dose.serves || CUPS_IN[R.method] || 1) / 5) * 5;
};
/* the day of a coffee drinker ends at 4 in the morning, not at midnight */
const dayOf = t => new Date(t - 4 * 36e5).toDateString();
const cupsOn = (t = Date.now()) => ((me() || {}).cups || []).filter(c => dayOf(c.at) === dayOf(t));
const cafSum = l => l.reduce((s, c) => s + c.mg, 0);
const isLate = (h = new Date().getHours()) => h >= 18 || h < 4;
function addCup(name, mg) {
  const u = me();
  if (!u) return;
  u.cups = [...(u.cups || []).filter(c => c.at > Date.now() - 62 * 864e5), { id: uid2(), at: Date.now(), name, mg }].slice(-300);
  sv();
  const s = cafSum(cupsOn());
  if (s > CAF_DAY) Hadota.react("dizzy");
  toast(
    s > CAF_DAY
      ? `النهارده وصلت لحوالي ${s} مجم. كفاية قهوة لحد بكره.`
      : isLate() && mg >= 40
        ? "اتسجّل. الوقت متأخر، ممكن تسهّرك شوية."
        : `اتسجّل. النهارده حوالي ${s} مجم كافيين.`,
  );
}
const cafBar = s =>
  `<div class="bar caf ${s > CAF_DAY ? "over" : ""}" role="progressbar" aria-label="كافيين النهارده" aria-valuemin="0" aria-valuemax="${CAF_DAY}" aria-valuenow="${Math.min(s, CAF_DAY)}"><i style="width:${Math.min(100, (s / CAF_DAY) * 100)}%"></i></div>`;
PLUG.home.push(() => {
  if (!me() || !(me().cups || []).length) return "";
  const s = cafSum(cupsOn());
  return `<a class="card cafs" href="#caffeine"><span>كافيين النهارده</span><b>${s} من ${CAF_DAY} مجم</b>${cafBar(s)}</a>`;
});
PLUG.more.push(() => ["#caffeine", "hot", "الكافيين بتاع النهارده"]);
PLUG.recipe.push(e => {
  const mg = caffeineOf(e);
  if (!mg) return "";
  const late = isLate() && mg >= 40;
  return `<p class="mute cafn">الفنجان فيه حوالي ${mg} مجم كافيين.${late ? " الوقت متأخر، والأحسن آخر فنجان يبقى قبل النوم بست ساعات." : ""}</p><button class="btn alt" data-a="cupE" data-id="${rid(e)}">${ic("check")}شربتها</button>`;
});
V.caffeine = () => {
  if (!me()) return V.ask();
  const l = cupsOn(),
    s = cafSum(l),
    week = Array.from({ length: 7 }, (_, i) => Date.now() - (6 - i) * 864e5).map(t => [t, cafSum(cupsOn(t))]),
    top = Math.max(CAF_DAY, ...week.map(w => w[1]));
  return `${backTo("#more", "القايمة")}${head("الكافيين بتاع النهارده")}<div class="split"><div class="stack"><section class="card"><p class="cafb"><b>${s}</b> من ${CAF_DAY} مجم</p>${cafBar(s)}<p class="mute">${s > CAF_DAY ? "عديت الحد المعروف لليوم. خد ميّه، وسيب القهوة لبكره." : s > CAF_DAY * 0.75 ? "قربت من حد اليوم." : isLate() ? "الوقت متأخر. فنجان دلوقتي ممكن يسهّرك." : "لسه في الأمان."}</p></section>
<section><h3>شربت إيه؟</h3><div class="tags">${CAF_CUPS.map(([n, mg], i) => `<button class="tag" data-a="cup" data-i="${i}">${n} <small>${mg}</small></button>`).join("")}</div></section>
${
  l.length
    ? `<section><h3>فناجين النهارده</h3><div class="list">${[...l]
        .reverse()
        .map(
          c =>
            `<div class="rrow"><span><b>${esc(c.name)}</b><span class="mute">${new Date(c.at).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" })}، ${c.mg} مجم</span></span><button class="btn alt sm" data-a="uncup" data-id="${c.id}" aria-label="شيل ${esc(c.name)}">شيل</button></div>`,
        )
        .join("")}</div></section>`
    : ""
}</div>
<div class="stack"><section class="card"><h3>آخر أسبوع</h3><div class="week" role="img" aria-label="${week.map(w => `${dstr(w[0])}: ${w[1]} مجم`).join("، ")}">${week.map(([t, v]) => `<div><small>${v || ""}</small><i class="${v > CAF_DAY ? "over" : ""}" style="height:${Math.round((v / top) * 100)}%"></i><small>${new Date(t).toLocaleDateString("ar-EG", { weekday: "short" })}</small></div>`).join("")}</div></section>
<div class="warn">${ic("info")}<div><b>الأرقام تقديرية</b><p>${CAF_DAY} مجم هو الحد المعروف لأغلب البالغين الأصحاء، و${CAF_PREG} في الحمل. لو عندك حالة صحية أو بتاخد دوا، اسأل دكتورك.</p>${srcHTML(CAF_SRC, false)}</div></div></div></div>`;
};
Object.assign(ACT, {
  cup(t) {
    const c = CAF_CUPS[+t.dataset.i];
    addCup(c[0], c[1]);
    render();
  },
  cupE(t) {
    const e = findE(t.dataset.id);
    if (!e) return;
    addCup(recipeTitle(e), caffeineOf(e));
    emit("drank", e);
    t.disabled = true;
  },
  uncup(t) {
    me().cups = me().cups.filter(c => c.id !== t.dataset.id);
    sv();
    render();
  },
});
