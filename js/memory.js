/* What people tell Hadota about themselves, kept as their own sentences in u.facts. Nothing is worked out in secret: what a sentence changes is read from the sentence itself (factDo),
   so deleting it takes its effect away too. Anything about health is kept only after a tap. */
const FACTS_MAX = 40;
const facts = () => (me() && me().facts) || [];
const westNum = t => String(t).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const NUMW = {
  واحد: 1,
  واحده: 1,
  فنجان: 1,
  فنجانين: 2,
  كوبايتين: 2,
  اتنين: 2,
  تلات: 3,
  تلاته: 3,
  ثلاثه: 3,
  اربع: 4,
  اربعه: 4,
  خمس: 5,
  خمسه: 5,
  ست: 6,
  سته: 6,
  سبعه: 7,
  سبع: 7,
  تمن: 8,
  تمانيه: 8,
  تسعه: 9,
  عشره: 10,
  اتناشر: 12,
};
const POTS = [
  ["moka", /موكا? ?بوت|(^| )موكا( |$)|موكابوت/, 1, 18],
  ["ibrik", /كنك[هة]|كنكت[يه]/, 1, 8],
  ["french", /فرنش|فرينش|فرنشبريس/, 200, 1500],
];
const HATE = "(?:مبحبش|ما ?بحبش|مش بحب|مبطيقش|بكره|باكره|اكره|مبشربش|مش بشرب|مباكلش|بلاش)",
  LOVE = "(?:بحب|بموت في|بعشق|افضل|بفضل)";
const FLW = [
  ...FLAVORS.map(x => [normAr(A(x.name)), x.id]),
  ["شوكولاته", "chocolate"],
  ["شيكولاته", "chocolate"],
  ["مستكه", "mastic"],
  ["حبهان", "cardamom"],
].filter(x => x[0].length > 2);
/* one sentence -> what it changes. Empty = nothing but a memory for the conversation */
function factDo(text) {
  const t = westNum(normAr(text))
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim(),
    out = {};
  for (const [k, re, lo, hi] of POTS) {
    if (!re.test(t)) continue;
    const m = k === "french" ? t.match(/(\d+(?:\.\d+)?) ?(مل|ملي|لتر)/) : t.match(/(\d+) ?(?:فنجان|فناجين|كوب|كوبايه|كوبايات|شخص|افراد|cup)/),
      w = t.split(" "),
      word =
        k === "french"
          ? /نص لتر/.test(t)
            ? 500
            : /(^| )لتر( |$)/.test(t)
              ? 1000
              : 0
          : w
              .map((x, i) => (/^(فنجانين|كوبايتين)$/.test(x) ? 2 : NUMW[x] && /^(فنجان|فناجين|كوب|كوبايات)/.test(w[i + 1] || "") ? NUMW[x] : 0))
              .find(Boolean),
      n = m ? +m[1] * (m[2] === "لتر" ? 1000 : 1) : word;
    if (n >= lo && n <= hi) out.size = { [k]: n };
  }
  const near = (cue, w) =>
    new RegExp(`(?:^| )(?:و)?${cue} (?:طعم |ريحه |نكهه |القهوه بال|القهوه ب)?(?:ال)?(?:[^ ]+ (?:ولا |و)(?:ال)?){0,2}${w}(?: |$)`).test(t);
  for (const [w, id] of FLW) {
    if (near(HATE, w)) (out.avoid = out.avoid || []).push(id);
    else if (near(LOVE, w)) (out.like = out.like || []).push(id);
  }
  if (/(حساسي[هة]|مبهضمش|بيتعبني|بيوجع)/.test(t) && !/معنديش حساسي/.test(t)) {
    if (/لبن|لاكتوز|البان|حليب/.test(t)) out.nodairy = 1;
    if (/مكسرات|بندق|لوز|فستق|جوز/.test(t)) out.nonuts = 1;
  } else if (/(مبشربش|مش بشرب|مبحطش|من غير) (ال)?(لبن|حليب)/.test(t) && /مبشربش|مش بشرب|مبحطش/.test(t)) out.nomilk = 1;
  return out;
}
/* everything he remembers, as one answer */
function known() {
  const k = { size: {}, avoid: new Set(), like: new Set() };
  for (const x of facts()) {
    const d = factDo(x.text);
    Object.assign(k.size, d.size);
    (d.avoid || []).forEach(i => (k.avoid.add(i), k.like.delete(i)));
    (d.like || []).forEach(i => (k.like.add(i), k.avoid.delete(i)));
    for (const f of ["nodairy", "nonuts", "nomilk"]) if (d[f]) k[f] = 1;
  }
  return k;
}
const HEALTHY = /حساسي|لاكتوز|مبهضمش|ضغط|سكري|السكر عندي|قلب|حامل|حمل|برضع|رضاع|دوا|علاج|معدت|معده|قولون|مرض|مريض|عيان|اكتئاب|قلق|دكتور/,
  SECRET = /\S+@\S+|\d{7,}|باسورد|كلمه السر|كلمة السر|رقم (?:ال)?(?:بطاقه|بطاقة|حساب|فيزا|تليفون|موبايل)|عنواني/;
const isHealth = t => HEALTHY.test(normAr(t));
const sameFact = (a, b) => normAr(a).replace(/[^\p{L}\p{N}]/gu, "") === normAr(b).replace(/[^\p{L}\p{N}]/gu, "");
function remember(text) {
  const u = me(),
    t = String(text).replace(/\s+/g, " ").trim().slice(0, 120);
  if (!u || t.length < 3 || SECRET.test(westNum(t))) return null;
  const old = facts().find(x => sameFact(x.text, t));
  if (old) return null;
  const size = Object.keys(factDo(t).size || {})[0],
    x = { id: uid2(), at: Date.now(), text: t };
  u.facts = [...facts().filter(y => !size || !(factDo(y.text).size || {})[size]), x].slice(-FACTS_MAX); // a new moka pot replaces the old one
  sv();
  track("remembered", { does: Object.keys(factDo(t)) });
  return x;
}
const forget = id => {
  me().facts = facts().filter(x => x.id !== id);
  sv();
};
/* what is worth keeping in a message: "افتكر إن ..." as it is, or a sentence about himself that changes something */
const TOLD = /^(?:يا حدوتة\s+)?(?:افتكر(?:ي)?|خليك فاكر|خلّيك فاكر|سجّل عندك|سجل عندك|متنساش|ماتنساش)\s*(?:إن|ان|أن|اني|إني)?\s+(.{3,120})$/;
function heardIn(q) {
  const out = [];
  for (const raw of String(q).split(/[\n.!؟?،,؛]+|\s+(?=بس\s)/)) {
    const s = raw.trim(),
      m = s.match(TOLD);
    if (m) out.push(m[1].trim());
    else if (
      s.length > 5 &&
      s.length <= 100 &&
      !/^(?:هل|ليه|ازاي|إزاي|كام|لو)\s|[؟?]/.test(s) &&
      !new RegExp(raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*[؟?]").test(q) &&
      Object.keys(factDo(s)).length &&
      /بتاع|عندي|معايا|حب|كره|طيق|عشق|فضل|شرب|حساسي|هضم|تعبني/.test(normAr(s))
    )
      out.push(s);
  }
  return out.slice(0, 3);
}
/* called with each message and what the server found worth keeping. Returns what to show under the answer */
function noteFacts(q, fromModel) {
  if (!me()) return [];
  const l = [];
  for (const t of [...heardIn(q), ...(fromModel || [])]) {
    const does = JSON.stringify(factDo(t)),
      twin = x => sameFact(x.text, t) || (does !== "{}" && JSON.stringify(factDo(x.text)) === does); // the same thing in other words
    if (l.some(twin) || facts().some(twin)) continue;
    if (isHealth(t)) l.push({ text: t.slice(0, 120), ask: 1 });
    else {
      const x = remember(t);
      if (x) l.push({ text: x.text, id: x.id });
    }
  }
  return l.slice(0, 3);
}
const memHTML = (m, i) =>
  (m.mem || [])
    .map((x, j) =>
      x.gone
        ? ""
        : `<div class="memo">${ic(x.ask ? "info" : "check")}<span>${x.ask ? "أفتكرها؟" : "هفتكر:"} <b data-raw>${esc(x.text)}</b></span><button class="txtbtn" data-a="${x.ask ? "memyes" : "memno"}" data-i="${i}" data-j="${j}">${x.ask ? "افتكرها" : "انساها"}</button></div>`,
    )
    .join("");
/* ---- what the memory changes in a recipe ---- */
const DAIRY_MILK = ["whole", "lowfat", "cream", "lactosefree"],
  DAIRY_ADD = ["whipped-cream", "milk-foam", "sweet-cream", "vanilla-ice-cream"],
  DAIRY_DRINK = ["con-panna", "affogato", "spanish-latte", "cold-brew-cream", "phin"],
  NUT_ADD = ["hazelnut-syrup", "pistachio-syrup", "toffee-nut", "crushed-pistachio", "coconut-syrup", "coconut-flakes"];
const addHas = (id, avoid) => [...avoid].some(x => id === x || id.startsWith(x + "-"));
/* a moka pot is brewed full or not at all, so its size sets the amounts. About 50 ml and 5.5 g for each small cup written on the box */
const MOKA_ML = 50,
  MOKA_G = 5.5;
on("recipe", R => {
  const k = known(),
    d = R.dose,
    n = k.size.moka;
  if (R.method === "moka" && n) {
    const one = d.grams;
    R.dose = { ...d, grams: Math.round(n * MOKA_G), waterMl: n * MOKA_ML, serves: Math.max(1, Math.round((n * MOKA_G) / one)), pot: n };
  }
  if (R.milk && ((k.nodairy && DAIRY_MILK.includes(R.milk.id)) || (k.nonuts && ["almond", "coconut"].includes(R.milk.id))))
    R.milk = { ...R.milk, id: "oat" };
  if (k.nodairy && R.sweetness.sweetener === "condensed") R.sweetness = { ...R.sweetness, sweetener: "white-sugar" };
  R.addons = R.addons.filter(x => !addHas(x, k.avoid) && !(k.nodairy && DAIRY_ADD.includes(x)) && !(k.nonuts && NUT_ADD.includes(x)));
});
/* also for older and shared recipes, which were made without it */
function clash(r) {
  const k = known(),
    l = [];
  if (k.nodairy) {
    if (
      (r.milk && DAIRY_MILK.includes(r.milk.id)) ||
      DAIRY_DRINK.includes(r.drink) ||
      (r.addons || []).some(x => DAIRY_ADD.includes(x)) ||
      (r.sweetness || {}).sweetener === "condensed"
    )
      l.push("الوصفة دي فيها لبن أو كريمة، وانت قلتلي إنه بيتعبك.");
    else if ((r.addons || []).some(x => /chocolate|caramel|toffee/.test(x)) || /mocha|caramel/.test(r.drink))
      l.push("الصوص ممكن يكون فيه لبن. اقرا المكونات على الإزازة.");
  }
  if (k.nonuts && ((r.milk && ["almond", "coconut"].includes(r.milk.id)) || (r.addons || []).some(x => NUT_ADD.includes(x))))
    l.push("الوصفة دي فيها مكسرات، وانت قلتلي عندك حساسية منها.");
  return l;
}
PLUG.recipe.unshift(e => {
  const r = e.recipe || {},
    d = r.dose || {};
  return `${clash(r)
    .map(x => `<div class="warn" role="note">${ic("info")}<p>${x}</p></div>`)
    .join(
      "",
    )}${d.pot ? `<p class="mute">المقادير على قد الموكا بوت بتاعتك (${d.pot} فناجين صغيرة)${d.serves > 1 ? `، وبتكفي ${d.serves} كوبايات من المشروب ده. اللبن والسكر المكتوبين لكوباية واحدة` : ""}.</p>` : ""}`;
});
PLUG.context.unshift(() =>
  facts().length
    ? "قالك عن نفسه قبل كده: " +
      facts()
        .slice(-15)
        .map(x => x.text)
        .join("، ")
        .slice(0, 800)
    : "",
);
/* ---- the list ---- */
const effectOf = t => {
  const d = factDo(t),
    l = [],
    nm1 = i => A((FLAVORS.find(x => x.id === i) || { name: i }).name);
  if (d.size && d.size.moka) l.push("مقادير الموكا بوت على قدها");
  else if (d.size) l.push("قهوة الضيوف على قدها");
  if (d.avoid) l.push("من غير " + d.avoid.map(nm1).join(" و"));
  if (d.like) l.push("اقتراحات فيها " + d.like.map(nm1).join(" و"));
  if (d.nodairy) l.push("من غير لبن حيواني");
  if (d.nonuts) l.push("من غير مكسرات");
  if (d.nomilk) l.push("اقتراحات من غير لبن");
  return l.join("، ");
};
V.memory = () => {
  if (!me()) return V.ask();
  const l = [...facts()].reverse();
  return split(
    `${backTo("#more", "القايمة")}${head("حدوتة فاكر إيه عنك", "كل اللي قلتهوله عن نفسك وأدواتك. امسح أي حاجة، وهينساها وينسى تأثيرها.")}<div class="stack">${
      l.length
        ? `<div class="list">${l.map(x => `<div class="rrow"><span><b data-raw>${esc(x.text)}</b><span class="mute">${effectOf(x.text) || "بيستخدمها في الكلام معاك"}، من ${dstr(x.at)}</span></span><button class="btn alt sm" data-a="memdel" data-id="${x.id}">انساها</button></div>`).join("")}</div>`
        : `<div class="card empty"><h3>لسه مفيش حاجة</h3><p class="mute">قوله في «اسأل حدوتة» مثلاً: الموكا بوت بتاعتي ٣ فناجين، أو مبحبش القرفة.</p></div>`
    }<section class="card"><label class="fl" for="mt">قوله حاجة يفتكرها</label><div class="crow"><input type="text" id="mt" maxlength="120" placeholder="مثلاً: مبحبش القرفة"><button class="btn" data-a="memadd">ضيف</button></div><p class="mute">بتتحفظ مع وصفاتك${Backend.ask ? "، وبتتبعت من غير اسمك مع أسئلتك لذكاء جوجل" : ""}. ماتكتبش أرقام أو كلمات سر.</p></section>${l.length > 1 ? `<button class="txtbtn lk" data-a="memall">انسى كل حاجة</button>` : ""}</div>`,
    stage("", l.length ? "فاكرك كويس" : "احكيلي عنك"),
  );
};
PLUG.more.push(() => (me() ? ["#memory", "talk", "حدوتة فاكر إيه عنك", facts().length] : null));
Object.assign(ACT, {
  memadd() {
    const i = $("#mt"),
      t = i.value.trim();
    if (!t) return i.focus();
    if (!remember(t)) return toast(SECRET.test(westNum(t)) ? "مش هحفظ أرقام أو كلمات سر." : "فاكرها فعلاً.");
    toast("تمام، هفتكرها");
    render();
  },
  memdel(t) {
    forget(t.dataset.id);
    render();
  },
  memall() {
    if (!confirm(gv("حدوتة ينسى كل اللي قلته عن نفسك؟"))) return;
    me().facts = [];
    sv();
    render();
  },
  memno(t) {
    const x = CH[+t.dataset.i].mem[+t.dataset.j];
    if (x.id) forget(x.id);
    x.gone = 1;
    render();
  },
  memyes(t) {
    const x = CH[+t.dataset.i].mem[+t.dataset.j],
      y = remember(x.text);
    if (y) x.id = y.id;
    x.ask = 0;
    render();
  },
});
