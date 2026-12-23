/* From questions to a finished cup: the interview, the recipe, the stars and what he learns from them. The coffee rules themselves are in engine.js. */
const FB_ACT = {
  "too-acidic": "هقلّل الحموضة",
  "not-bright": "هزوّد الحموضة شوية",
  "too-heavy": "هخفّف القوام",
  "too-light": "هقوّي القوام",
  "too-bitter": "هفتّح التحميص",
  "too-pale": "هغمّق التحميص",
  "too-sweet": "هقلّل الحلاوة",
  "not-sweet": "هزوّد الحلاوة",
  perfect: "هفضل على نفس الخط",
};
/* ---- tahweeg: spices ground WITH the beans, suggested from the flavours chosen ---- */
const SP = {
  cardamom: ["هيل", 4],
  cinnamon: ["قرفة", 0.5],
  clove: ["قرنفل", 0.3],
  nutmeg: ["جوزة الطيب", 0.3],
  anise: ["يانسون", 1],
  pepper: ["فلفل أسود", 0.4],
  mastic: ["مستكة", 0.2],
  ginger: ["زنجبيل", 1],
  saffron: ["زعفران", 0.1],
};
function tahweeg(R, a) {
  const fl = many(a, "flavor"),
    d = R.drink.id,
    out = new Map(),
    add = (k, w) => out.set(k, Math.max(out.get(k) || 0, w));
  if (d === "arabic") return []; // Gulf coffee: the cardamom goes into the pot, it is not ground with the beans
  fl.forEach(x => {
    if (SP[x]) add(x, 1);
  });
  const fam = fl.map(x => (FLAVORS.find(y => y.id === x) || {}).family);
  if (fam.some(x => x === "nutty-cocoa")) (add("cinnamon", 1), add("cardamom", 0.6));
  if (fam.some(x => x === "sweet")) (add("mastic", 1), add("cinnamon", 0.6));
  if (fam.some(x => x === "roasted")) (add("cardamom", 1), add("clove", 0.6));
  if (d === "turkish" && !out.size) add("cardamom", 0.8);
  return fmt(out);
  function fmt(m) {
    return [...m.keys()].slice(0, 3).map(k => ({ n: SP[k][0], g: Math.round(SP[k][1] * (m.get(k) > 5 ? 1 : Math.min(1, m.get(k))) * 10) / 10 }));
  }
}

/* ---- state ---- */
let S = { ans: {}, stack: [], q: null, sel: [], R: null, e: null, started: false };
/* a new user starts from what people liked on average (worth 3 ratings), and his own ratings take over from there */
const warm = m => {
  const p = PRIOR;
  if (!p || !p.n || m.n >= 5 || !p.A || p.A.length !== 12) return m;
  const k = 3 / p.n;
  return { n: Math.max(m.n, 1.5), A: m.A.map((r, i) => r.map((v, j) => v + k * p.A[i][j])), b: m.b.map((v, i) => v + k * p.b[i]) };
};
let PRIOR = null;
/* answers he already gave in his own words are used when their question comes up, so nobody is asked twice */
function stepAll(a, wish) {
  let r = nextQuestion(a);
  while (r.question && wish && wish[r.question.id] !== undefined) {
    const q = r.question,
      ids = q.options(r.answers).map(o => o.id);
    let v = wish[q.id];
    delete wish[q.id];
    if (q.multi)
      v = []
        .concat(v)
        .filter(x => ids.includes(x))
        .slice(0, q.max);
    if (q.multi ? !v.length : !ids.includes(v)) break;
    r = nextQuestion({ ...r.answers, [q.id]: v });
  }
  return r;
}
function nxt() {
  const r = stepAll(S.ans, S.wish);
  S.ans = r.answers;
  S.q = r.question || null;
  if (!S.q && S.wish) S.ans = Brain.rest(S.ans, S.wish);
  S.sel = [];
  S.R = null;
  S.fbSel = [];
  if (!S.q && S.ans.drink) {
    const m = me(),
      lr = armOf(m) === "learner";
    S.R = recommend(S.ans, lr ? warm(m.model) : newModel(12), lr ? m.prefs : undefined);
    S.e = {
      id: uid2(),
      at: Date.now(),
      recipe: snap(S.R),
      drink: S.ans.drink,
      answers: S.ans,
      blend: S.R.blend.map(p => ({ bean: p.bean.id, percent: p.percent })),
      x: S.R.x,
      explored: S.R.explored,
      roast: S.R.roast,
      method: S.R.method,
      pred: lr && m.model.n ? Math.round(stats(m.model, S.R.x, 0).mean * 100) / 100 : null,
    };
    m.history = [...m.history, S.e].slice(-50);
    sv();
    track("result_shown", {
      drink: S.e.drink,
      method: S.e.method,
      roast: S.e.roast,
      beans: S.e.blend.map(b => b.bean),
      explored: S.R.explored,
      pred: S.e.pred,
      n_rated: m.model.n,
    });
  }
}
function reset() {
  S = { ans: {}, stack: [], q: null, sel: [], R: null, e: null, started: true };
  nxt();
}
const lastR = () => {
  const u = me(),
    h = u && u.history[u.history.length - 1];
  return h || null;
};
/* a wish becomes a blend: either finished at once (his usual taste fills the gaps), or with only the unanswered questions left */
function startOrder(o, now) {
  if (!me()) {
    PEND = { o, now };
    toast("اكتب اسمك الأول عشان أحفظلك الخلطة");
    location.hash = "#ask";
    return;
  }
  const l = lastR(),
    la = (l && l.answers) || {},
    soft = {};
  for (const k of ["sweetness", "milk", "strength", "caffeine"]) if (la[k] !== undefined) soft[k] = la[k];
  S = {
    ans: now ? Brain.fill(o.ans, o.wish || {}, soft) : { ...o.ans },
    wish: now ? null : { ...(o.wish || {}) },
    stack: ["{}"],
    q: null,
    sel: [],
    R: null,
    e: null,
    started: true,
  };
  nxt();
  track("wish_started", { now });
  if (page() === "ask") render();
  else location.hash = "#ask";
}
let PEND = null;
const recipeTitle = e => {
  const d = drinkById(e.drink);
  return (d ? A(d.name) : "قهوة") + (e.blend && e.blend[0] ? " ببن " + beanName(e.blend[0].bean) : "");
};
const snap = R => ({
  drink: R.drink.id,
  serve: R.serve,
  method: R.method,
  blend: R.blend.map(p => ({ bean: p.bean.id, percent: p.percent })),
  roast: R.roast,
  grind: R.grind,
  dose: R.dose,
  milk: R.milk,
  sweetness: R.sweetness,
  addons: R.addons,
  profile: R.profile,
  aroma: R.aroma,
  notes: R.notes,
});
const hydrate = e => {
  let s = e.recipe;
  if (!s) {
    const r = recommend(e.answers || {}, null);
    if (!r) return null;
    s = snap(r);
  }
  return {
    drink: drinkById(s.drink),
    serve: s.serve,
    method: s.method,
    blend: s.blend.map(p => ({ bean: BEANS.find(b => b.id === p.bean), percent: p.percent })),
    roast: s.roast,
    grind: s.grind,
    dose: s.dose,
    milk: s.milk,
    sweetness: s.sweetness,
    addons: s.addons,
    profile: s.profile,
    aroma: s.aroma,
    notes: s.notes,
  };
};
const favBtn = e => {
  const on = (me().favs || []).includes(rid(e));
  return `<button class="btn alt" data-a="fav" data-id="${rid(e)}" aria-pressed="${on}">${ic("heart")}${on ? "شيل من المفضلة" : "ضيف للمفضلة"}</button>`;
};

/* ---- the recipe (shared by the result page and the recipe page) ---- */
/* these ingredients meet the hot coffee before the milk */
const FIRST = ["mocha", "white-mocha", "cinnamon-latte", "spanish-latte", "shaken-espresso"];
function recipeCards(R, a) {
  const d = R.dose,
    tw = tahweeg(R, a);
  const steps = (T.steps[R.method] || []).map(s =>
    f(s, { water: d.waterMl, g: d.grams, grind: A(GRIND_NAMES[R.grind]), min: d.minutes, temp: d.tempC, shots: d.shots }),
  );
  const fin = finishOf(R.drink.id, R.serve);
  const mk =
    R.milk && !["blended-iced"].includes(R.drink.id)
      ? f(R.serve === "hot" ? T.extra.milkHot : T.extra.milkIced, { ml: R.milk.ml, milk: A(MILKS.find(x => x.id === R.milk.id).name) })
      : "";
  const sw = R.sweetness.tsp
    ? f(T.result.sugarSome, { tsp: R.sweetness.tsp, type: R.sweetness.sweetener ? A(SWEETENERS.find(x => x.id === R.sweetness.sweetener).name) : "" })
    : T.result.sugarNone;
  const adn = R.addons.map(x => A(ADDONS.find(y => y.id === x).name));
  const meter = (k, v) =>
    `<div class="lv"><span>${T.result[k]}</span><span class="mt" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i <= v ? "f" : ""}"></i>`).join("")}</span><b>${lvl(k, v)}</b></div>`;
  const tags = l => `<div class="tags">${l.map(x => `<span class="tag">${x}</span>`).join("")}</div>`;
  return `<div class="stack"><section class="slip"><div class="hd0"><h2>${A(R.drink.name)}</h2><p>${R.serve === "hot" ? T.result.hot : T.result.iced}</p></div><div class="bd">
<h3>${T.result.blend}</h3><div class="mix" aria-hidden="true">${R.blend.map(p => `<i style="flex:${p.percent}"></i>`).join("")}</div>${R.blend.map((p, i) => `<div class="pct k${i}"><i class="sq"></i><span>${A(p.bean.name)} <span class="mute">${T.result.species[p.bean.species]}</span></span><b>${p.percent}%</b></div>`).join("")}
<dl class="facts"><div><dt>${T.result.roast}</dt><dd>${A(ROAST_NAMES[R.roast])}</dd></div><div><dt>${T.result.grind}</dt><dd>${A(GRIND_NAMES[R.grind])}</dd></div><div><dt>المقدار</dt><dd>${d.grams} ${T.result.unit.g} بن<br>${d.waterMl} ${T.result.unit.ml} ميّه</dd></div></dl>
<h3>طعمها</h3>${meter("acidity", R.profile.acidity)}${meter("body", R.profile.body)}${meter("sweet", R.profile.sweet)}
<p class="kv"><span>${T.result.aroma}:</span> ${R.aroma.map(x => A(FAMILIES.find(y => y.id === x).name)).join("، ")}</p><p class="kv"><span>${T.result.notes}:</span> ${R.notes
    .map(x => {
      const o = FLAVORS.find(y => y.id === x);
      return o ? A(o.name) : x;
    })
    .join("، ")}</p>
${R.drink.id === "arabic" ? `<h3>البهارات</h3><p class="mute">هيل مجروش حوالي ٨ جم للكمية دي، وزعفران أو قرنفل لو بتحب. بتتحط في الآخر، مش بتتطحن مع البن.</p>` : `<h3>التحويجة اللي بتتطحن مع البن</h3>`}${R.drink.id === "arabic" ? "" : tw.length ? tags(tw.map(t => `${t.n} ${t.g} جم`)) + `<p class="mute">المقادير لكل ١٠٠ جم بن، وبتتطحن معاه قبل التحضير.</p>` : `<p class="mute">من غير تحويجة المرة دي. الطعم اللي اخترته أحلى مع بن صافي.</p>`}</div></section>
<section class="card"><h3>${T.result.recipe}</h3><ol class="make">${[
    ...steps,
    ...(FIRST.includes(R.drink.id) && fin ? [fin] : []),
    ...(mk ? [mk] : []),
    ...(!FIRST.includes(R.drink.id) && fin ? [fin] : []),
    R.drink.id === "arabic" ? "" : sw,
    ...(adn.length ? [f(T.extra.addons, { list: adn.join("، ") })] : []),
  ]
    .filter(Boolean)
    .map(x => `<li><span>${x}</span></li>`)
    .join("")}</ol></section></div>`;
}

/* ---- opinions: anything the user wants to say, any time; Hadota turns it into taste rules ---- */
const noteHTML = n =>
  `<div class="note"><small>${tstr(n.at)}</small>${n.recipe && findE(n.recipe) ? ` <a href="#recipe/${n.recipe}"><small>${esc(recipeTitle(findE(n.recipe)))}</small></a>` : ""}${n.text ? `<p data-raw>${esc(n.text)}</p>` : ""}${(n.tags || []).length ? `<div class="tags">${n.tags.map(x => `<span class="tag">${(FEEDBACK_TAGS.find(t => t.id === x) || {}).ar || x}</span>`).join("")}</div>` : ""}${n.acts && n.acts.length ? `<p class="mute">حدوتة سجّل: ${n.acts.map(esc).join("، ")}</p>` : ""}</div>`;
function opinionBox(e) {
  const notes = e ? (me().notes || []).filter(n => n.recipe === rid(e)) : [];
  return `<section class="card" id="ob"><h3>${e ? "رأيك وتجربتك في الوصفة دي" : "قول لحدوتة رأيك أو ذوقك"}</h3><p class="mute">اختار اللي ينطبق أو اكتب بكلامك، وحدوتة هيظبط خلطاتك الجاية عليه.</p>
<div id="ft" class="tags">${FEEDBACK_TAGS.map(t => `<button class="tag ${S.fbSel && S.fbSel.includes(t.id) ? "on" : ""}" data-a="ftag" data-id="${t.id}">${t.ar}</button>`).join("")}</div>
<textarea id="fbt" rows="3" maxlength="600" placeholder="مثلاً: كانت حامضة شوية، وأنا بحب الشوكولاتة ومبحبش الفواكه" aria-label="رأيك"></textarea>
<button class="btn" data-a="fbsend" ${e ? `data-id="${rid(e)}"` : ""}>ابعت رأيي</button>${notes.length ? `<h4>آراؤك في الوصفة دي</h4>${notes.map(noteHTML).join("")}` : ""}</section>`;
}
function learnFrom(text, tags, e) {
  const m = me(),
    lr = armOf(m) === "learner",
    rules = extractRules(text);
  tags = [...new Set([...tags, ...rules.tags])];
  let acts = [];
  if (lr) {
    m.prefs = applyRules(applyFeedback(m.prefs, tags), rules);
    acts = [...tags.map(x => FB_ACT[x]).filter(Boolean), ...rules.lines];
  }
  const n = { id: uid2(), at: Date.now(), text, tags, recipe: e ? rid(e) : null, acts };
  m.notes = [...(m.notes || []), n].slice(-200);
  if (e) {
    e.fb = { tags, text, at: n.at };
    e.fbActs = acts;
  }
  sv();
  track("opinion_sent", {
    tags,
    chars: text.length,
    likes: Object.keys(rules.pf),
    caf: rules.caf || null,
    recipe: !!e,
    rating: (e && e.rating) || null,
  });
  try {
    Backend.sendFeedback && Backend.sendFeedback({ tags, rating: (e && e.rating) || null, drink: e && e.drink, roast: e && e.roast });
  } catch (x) {}
  return n;
}
/* ---- ask flow: one spoken line per question; spoken answers ---- */
const DGROUP = [
  ["بلدي", d => d.family === "traditional"],
  ["إسبريسو باللبن", d => d.family === "espresso" && d.milkMl > 0],
  ["إسبريسو من غير لبن", d => d.family === "espresso"],
  ["فلتر وكولد برو", () => true],
];
const optBtn = (q, o) =>
  `<button class="opt ${S.sel.includes(o.id) ? "on" : ""}" data-a="pick" data-id="${esc(o.id)}" ${q.multi ? `aria-pressed="${S.sel.includes(o.id)}"` : ""}>${q.id === "serve" ? ic(o.id) : ""}<span>${esc(lab(q, o).replace(/\s*[☕🧊]/gu, ""))}</span>${q.multi ? ic("check") : ""}</button>`;
/* 30+ drinks in one flat list are hard to scan, so they are shown in groups */
const optsHTML = q => {
  const os = q.options(S.ans);
  if (q.id !== "drink") return os.map(o => optBtn(q, o)).join("");
  const g = DGROUP.map(() => []);
  os.forEach(o => g[DGROUP.findIndex(x => x[1](drinkById(o.id)))].push(o));
  return g.map((l, i) => (l.length ? `<div class="gh">${DGROUP[i][0]}</div>${l.map(o => optBtn(q, o)).join("")}` : "")).join("");
};
V.ask = () => {
  if (!me())
    return split(
      `${head(T.site.hero.nameLabel, T.site.hero.nameRequired)}<div class="form"><input type="text" id="nm" maxlength="30" autocomplete="given-name" enterkeyhint="go" placeholder="${T.site.hero.namePlaceholder}" aria-label="${T.site.hero.nameLabel}"><button class="btn" data-a="start">${T.site.hero.start}</button></div>`,
    );
  if (!S.started) reset();
  if (!me().g)
    return split(
      `<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">أكلمك كراجل ولا كست؟</h2></div></div><div class="gask">${gBtns()}</div><p class="mute">عشان حدوتة يكلمك صح. ممكن تتغيّر من القايمة في أي وقت.</p>`,
    );
  if (!S.q) return res();
  const q = S.q,
    n = S.stack.length + 1,
    pc = Math.min(95, n * 8);
  return split(`<div class="qtop">${S.stack.length ? `<button class="back" data-a="back">${ic("back")}رجوع</button>` : ""}<div class="bar" role="progressbar" aria-label="تقدمك في الأسئلة" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div><span class="mute">${f(T.app.progress, { n })}</span></div>
<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">${T.q[q.id].ask}</h2></div></div>
<div class="opts ${q.id === "serve" ? "two" : ""}" id="ops">${optsHTML(q)}</div>
${S.stack.length ? "" : `<div class="wish"><label for="wi">أو قولها بكلامك</label><div class="crow"><input type="text" id="wi" maxlength="300" enterkeyhint="go" placeholder="مثلاً: ساقعة بالكراميل ومش مسكرة"><button class="btn" data-a="wish">ظبّطها</button></div></div>`}<div class="qfoot">${q.multi ? `<button class="btn" id="ct" data-a="cont" ${S.sel.length ? "" : "disabled"}>${T.app.continue} <span id="pk">(${S.sel.length} من ${q.max})</span></button>` : ""}<button class="btn alt" data-a="vans" ${q.multi ? `aria-label="جاوب بصوتك"` : ""}>${ic("mic")}${q.multi ? "" : "جاوب بصوتك"}</button></div>`);
};
function uiSel() {
  document.querySelectorAll("#ops .opt").forEach(b => {
    const on = S.sel.includes(b.dataset.id);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
  const pk = $("#pk"),
    ct = $("#ct");
  if (pk && S.q) pk.textContent = `(${S.sel.length} من ${S.q.max})`;
  if (ct) ct.disabled = !S.sel.length;
}
function togglePick(q, id) {
  const ex = ["any", "none"];
  if (ex.includes(id)) S.sel = [id];
  else {
    S.sel = S.sel.filter(x => !ex.includes(x));
    if (S.sel.includes(id)) S.sel = S.sel.filter(x => x !== id);
    else if (S.sel.length < q.max) S.sel = [...S.sel, id];
    else toast(`آخرك ${q.max}. شيل واحدة عشان تختار دي.`);
  }
  uiSel();
}
/* ---- result page ---- */
function res() {
  const R = S.R;
  if (!R) return `<p>…</p>`;
  const m = me(),
    e = S.e,
    rt = e.rating || 0;
  return `<div class="say">${FACE}<div><p id="bb" class="sm-only"></p><h2 id="qh" tabindex="-1">قهوتك جاهزة</h2></div></div><div class="split"><div>${recipeCards(R, S.ans)}</div><div class="stack">${stage("mini lg")}
<section class="card"><h3>${T.extras.rate}</h3><div class="stars" role="group" aria-label="${T.extras.rate}">${[1, 2, 3, 4, 5].map(n => `<button class="star ${n <= rt ? "on" : ""}" data-a="rate" data-n="${n}" aria-label="${n} من 5" aria-pressed="${n === rt}">${ic("star")}</button>`).join("")}</div>${rt ? `<p role="status">${T.extras[rt >= 4 ? "thanksHigh" : "thanksLow"]}</p>` : ""}
<p class="mute">${R.explored ? T.learn.explored + " " : ""}${m.model.n ? f(T.learn.n, { n: m.model.n }) : T.learn.none}</p></section>
<div class="acts">${favBtn(e)}<button class="btn alt" data-a="share">${ic("share")}${T.extras.share}</button><a class="btn alt" href="#shoplist" data-a="order">${ic("list")}ضيف البن لقايمة التسوق</a><button class="btn" data-a="again">${ic("pot")}جرّب خلطة تانية</button></div>${opinionBox(e)}</div></div>`;
}

/* ---- favourites and recipe pages ---- */
const recipeRow = e =>
  `<a class="rrow" href="#recipe/${rid(e)}"><span><b>${esc(recipeTitle(e))}</b><span class="mute">${dstr(e.at)}${e.roast ? "، تحميص " + A(ROAST_NAMES[e.roast]) : ""}${e.rating ? `، قيّمتها ${e.rating} من 5` : ""}</span></span><span class="chev">${ic("go")}</span></a>`;
/* the name is for the start and for the moments that are about the person: meeting him, the taste he dreams of, the finished cup. Not in every sentence */
const PERSONAL = ["flavor"],
  NEUTRAL = ["طيب،", "تمام،", "حلو،"];
let NTI = 0;
const callOf = (id, first) =>
  first
    ? (me().history || []).length
      ? T.lines.intro.split(". ").slice(1).join(". ")
      : f(T.lines.intro, { name: rn() })
    : PERSONAL.includes(id)
      ? `قولّي يا ${rn()}،`
      : NEUTRAL[NTI++ % NEUTRAL.length];
/* a new question or a result starts at the top, with focus on its heading (keyboard and screen readers) */
function newStep() {
  const h = $("#qh");
  scrollTo(0, 0);
  if (S.R && !S.q) Hadota.react("party");
  if (h) h.focus({ preventScroll: true });
}
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  start() {
    const v = $("#nm").value;
    if (!signIn(v)) {
      $("#nm").focus();
      return;
    }
    if (PEND) {
      const p = PEND;
      PEND = null;
      startOrder(p.o, p.now);
      return;
    }
    reset();
    location.hash = "#ask";
    render();
  },
  go() {
    if (!S.started) reset();
  },
  cont() {
    if (!S.sel.length) return;
    S.stack.push(JSON.stringify(S.ans));
    S.ans = { ...S.ans, [S.q.id]: S.sel };
    nxt();
    render();
  },
  back() {
    if (!S.stack.length) return;
    if (S.e && S.R) {
      const m = me();
      m.history = m.history.filter(h => h !== S.e);
    }
    S.ans = JSON.parse(S.stack.pop());
    nxt();
    render();
  },
  again() {
    const m = me();
    if (S.e && !S.e.rating && S.e.reward === undefined) {
      if (armOf(m) === "learner") {
        m.model = learn(m.model, S.e.x, -0.25);
        S.e.reward = -0.25;
      }
      track("skipped", { drink: S.e.drink });
      sv();
    }
    reset();
    render();
  },
  rate(t) {
    const n = +t.dataset.n,
      m = me(),
      r = rewardOfRating(n);
    if (armOf(m) === "learner") m.model = learn(m.model, S.e.x, r, S.e.reward);
    const again = S.e.rated ? 1 : 0;
    S.e.rating = n;
    S.e.reward = r;
    S.e.rated = 1;
    sv();
    if (Backend.rateRecipe && ACCT) Backend.rateRecipe({ recipe: rid(S.e), drink: S.e.drink, roast: S.e.roast, x: S.e.x, reward: r }).catch(() => {});
    if (!mute) speak(T.extras[n >= 4 ? "thanksHigh" : "thanksLow"]);
    track("rated", {
      rating: n,
      drink: S.e.drink,
      roast: S.e.roast,
      beans: S.e.blend.map(b => b.bean),
      explored: S.e.explored,
      pred: S.e.pred,
      rerate: again,
    });
    render();
  },
  ftag(t) {
    const id = t.dataset.id;
    S.fbSel = S.fbSel || [];
    S.fbSel = S.fbSel.includes(id) ? S.fbSel.filter(x => x !== id) : [...S.fbSel, id];
    t.classList.toggle("on");
  },
  fbsend(t) {
    const id = t && t.dataset ? t.dataset.id : "",
      e = id ? findE(id) : null,
      txt = ($("#fbt").value || "").trim().slice(0, 600),
      tags = [...(S.fbSel || [])];
    if (!tags.length && !txt) {
      toast("اختار حاجة أو اكتب رأيك");
      return;
    }
    learnFrom(txt, tags, e);
    S.fbSel = [];
    toast("اتسجّل رأيك يا " + rn());
    render();
  },
  share() {
    const R = S.R,
      txt =
        T.extras.cardTitle +
        ": " +
        A(R.drink.name) +
        " — " +
        R.blend.map(p => A(p.bean.name) + " " + p.percent + "%").join("، ") +
        " — " +
        A(ROAST_NAMES[R.roast]) +
        " / " +
        A(GRIND_NAMES[R.grind]);
    cp(txt);
  },
  quick(t) {
    if (!me()) {
      toast("اكتب اسمك الأول، وحدوتة هيبدأ معاك على طول");
      const n = $("#nm");
      if (n) n.focus();
      return;
    }
    S = { ans: { serve: t.dataset.s, drink: t.dataset.id }, stack: ["{}"], q: null, sel: [], R: null, e: null, started: true };
    nxt();
    location.hash = "#ask";
  },
  fresh() {
    reset();
    if (page() === "ask") render();
    else location.hash = "#ask";
  },
  pick(t) {
    const q = S.q,
      id = t.dataset.id;
    if (q.multi) {
      togglePick(q, id);
      return;
    }
    S.stack.push(JSON.stringify(S.ans));
    S.ans = { ...S.ans, [q.id]: id };
    nxt();
    render();
  },
  vans() {
    const q = S.q;
    if (!q) return;
    listen(alts => {
      const os = q.options(S.ans),
        opts = os.map(o => ({ id: o.id, label: lab(q, o) }));
      let m = [];
      for (const t of alts) {
        m = matchOptions(t, opts);
        if (m.length) break;
      }
      if (!m.length) {
        toast("مفهمتش «" + alts[0] + "». قولها تاني أو اختار من القايمة.");
        track("voice_answer", { q: q.id, ok: false });
        return;
      }
      const L = id => (opts.find(o => o.id === id) || {}).label;
      track("voice_answer", { q: q.id, ok: true });
      if (q.multi) {
        S.sel = m.slice(0, q.max).map(x => x.id);
        uiSel();
        toast("فهمت: " + S.sel.map(L).join("، ") + ". دوس «كمّل» لو تمام.");
        return;
      }
      if (m[1] && m[1].score === m[0].score) {
        toast("مش متأكد قصدك أنهي واحدة. قولها تاني.");
        return;
      }
      toast("فهمت: " + L(m[0].id));
      S.stack.push(JSON.stringify(S.ans));
      S.ans = { ...S.ans, [q.id]: m[0].id };
      nxt();
      render();
    });
  },
  fav(t) {
    const m = me(),
      id = t.dataset.id;
    if (!id) return;
    m.favs = m.favs || [];
    m.favs = m.favs.includes(id) ? m.favs.filter(x => x !== id) : [...m.favs, id];
    sv();
    track("fav_toggled", { on: m.favs.includes(id) });
    toast(m.favs.includes(id) ? "اتضافت للمفضلة" : "اتشالت من المفضلة");
    render();
  },
  async wish() {
    const i = $("#wi"),
      q = i.value.trim().slice(0, 300);
    if (!q || WAIT) {
      i.focus();
      return;
    }
    const o = Brain.parseOrder(q);
    let r = o.n || o.milky || o.nomilk ? orderReply(o) : null;
    if (!r && Backend.ask && ACCT && Date.now() > SRV) {
      WAIT = true;
      Hadota.react("think");
      try {
        const m = await Backend.ask({ q, expert: "order", ctx: "", rules: whoL() + ruleLines(me().prefs).join("، ") });
        if (m && m.order) r = orderReply({ a: m.order, milky: false, nomilk: false });
      } catch (e) {}
      WAIT = false;
      Hadota.react("");
    }
    track("wish", { ok: !!r, n: o.n });
    if (!r) {
      toast("مفهمتش نفسك في إيه. جرّب مثلاً: ساقعة بالكراميل وسكر خفيف");
      return;
    }
    startOrder(r.order, true);
  },
});
