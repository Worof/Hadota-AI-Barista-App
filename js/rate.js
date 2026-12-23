/* Rating in one tap: a card on the first page for the last cup, stars on every recipe, and a reminder after the coffee. */
const RATE_FROM = 15 * 6e4,
  RATE_TO = 4 * 864e5,
  SKIP_FOR = 3 * 36e5; // "not made yet" asks again after three hours
let JUST = null; // the cup rated a moment ago, waiting for "what was wrong / right?"
const starsHTML = (e, act = "rate") =>
  `<div class="stars" role="group" aria-label="${T.extras.rate}">${[1, 2, 3, 4, 5].map(n => `<button class="star ${n <= (e.rating || 0) ? "on" : ""}" data-a="${act}" data-n="${n}" data-id="${rid(e)}" aria-label="${n} من 5" aria-pressed="${n === e.rating}">${ic("star")}</button>`).join("")}</div>`;
function rateEntry(e, n) {
  const m = me(),
    r = rewardOfRating(n);
  if (armOf(m) === "learner" && e.x) m.model = learn(m.model, e.x, r, e.reward);
  const again = e.rated ? 1 : 0;
  Object.assign(e, { rating: n, reward: r, rated: 1 });
  sv();
  if (Backend.rateRecipe && ACCT && e.x) Backend.rateRecipe({ recipe: rid(e), drink: e.drink, roast: e.roast, x: e.x, reward: r }).catch(logErr);
  if (!mute) speak(T.extras[n >= 4 ? "thanksHigh" : "thanksLow"]);
  track("rated", {
    rating: n,
    drink: e.drink,
    roast: e.roast,
    beans: (e.blend || []).map(b => b.bean),
    explored: e.explored,
    pred: e.pred,
    rerate: again,
  });
  emit("rated", e);
}
const pendingCup = (now = Date.now()) => {
  const e = ((me() || {}).history || []).slice(-1)[0];
  return e &&
    e.x &&
    !e.rating &&
    !(e.skip && (e.skip === 1 || now - e.skip < SKIP_FOR)) &&
    e.reward === undefined &&
    now - e.at > RATE_FROM &&
    now - e.at < RATE_TO
    ? e
    : null;
};
const rateCard = () => {
  if (!me()) return "";
  const j = JUST && findE(JUST);
  if (j) {
    const good = j.rating >= 4,
      l = FEEDBACK_TAGS.filter(t => (t.id === "perfect") === good);
    return `<section class="card rc" role="status"><h2>${good ? "بالهنا والشفا!" : "إيه اللي مكانش مظبوط؟"}</h2>${good ? "" : `<p class="mute">دوسة واحدة، وهظبطها المرة الجاية.</p>`}<div class="tags">${l.map(t => `<button class="tag" data-a="qtag" data-id="${t.id}">${t.ar}</button>`).join("")}<button class="tag" data-a="qdone">${good ? "تمام" : "حاجة تانية"}</button></div></section>`;
  }
  const e = pendingCup();
  return e
    ? `<section class="card rc"><h2>طلعت إزاي؟</h2><p class="mute">${esc(recipeTitle(e))}</p>${starsHTML(e, "qrate")}<button class="txtbtn" data-a="qskip" data-id="${rid(e)}">لسه معملتهاش</button></section>`
    : "";
};
const drawRate = () => {
  const el = $("#rc");
  if (el) el.innerHTML = rateCard();
};
PLUG.home.push(() => `<div id="rc">${rateCard()}</div>`);
/* the best moment to offer notifications: there is a cup to be reminded of */
PLUG.recipe.push(e => (S.e === e && !e.rating ? `<div class="pushask">${askPush()}</div>` : ""));
const remind = (e, minutes) => {
  if (Backend.remind && ACCT && !e.rating) Backend.remind({ recipe: rid(e), title: recipeTitle(e), minutes }).catch(logErr);
};
on("blend", e => remind(e, 60));
on("cooked", e => remind(e, e.method === "coldbrew" ? 900 : 25));
on("rated", e => {
  if (Backend.cancelReminder && ACCT) Backend.cancelReminder(rid(e)).catch(logErr);
});
Object.assign(ACT, {
  rate(t) {
    rateEntry(findE(t.dataset.id) || S.e, +t.dataset.n);
    render();
  },
  qrate(t) {
    const e = findE(t.dataset.id);
    if (!e) return;
    rateEntry(e, +t.dataset.n);
    JUST = rid(e);
    Hadota.react(e.rating >= 4 ? "love" : "sad");
    drawRate();
  },
  qtag(t) {
    const e = findE(JUST);
    if (e) toast(learnFrom("", [t.dataset.id], e).acts[0] || "اتسجّل رأيك");
    JUST = null;
    drawRate();
  },
  qdone() {
    JUST = null;
    drawRate();
  },
  qskip(t) {
    const e = findE(t.dataset.id);
    if (!e) return;
    e.skip = Date.now();
    sv();
    remind(e, SKIP_FOR / 6e4);
    drawRate();
  },
});
