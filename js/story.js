/* The coffee story of a month: what was made, what was drunk, what was loved and how the taste moved. Everything is counted on the phone from what is already saved there. */
const monthKey = t => {
  const d = new Date(t);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
};
const monthBefore = k => {
  const [y, m] = k.split("-").map(Number);
  return monthKey(new Date(y, m - 2, 15).getTime());
};
const monthName = k => new Date(k + "-15T12:00").toLocaleDateString("ar-EG", { month: "long" });
const most = l => {
  const m = new Map();
  l.filter(Boolean).forEach(x => m.set(x, (m.get(x) || 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1])[0] || null;
};
const countAr = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n < 11 ? `${n} ${few}` : `${n} ${many}`);
function storyOf(u, k) {
  const inn = l => (l || []).filter(x => monthKey(x.at) === k),
    h = inn(u.history),
    cups = inn(u.cups),
    rated = h.filter(e => e.rating),
    old = (u.history || []).filter(e => monthKey(e.at) === monthBefore(k)),
    avg = (l, f) => (l.length ? l.reduce((s, x) => s + f(x), 0) / l.length : null),
    prof = l => l.filter(e => (e.recipe || {}).profile).map(e => e.recipe.profile);
  const s = {
    k,
    made: h.length,
    cups: cups.length,
    drink: most(h.map(e => e.drink)),
    bean: most(h.filter(e => !e.rating || e.rating >= 3).flatMap(e => (e.blend || []).slice(0, 2).map(b => b.bean))),
    best: [...rated].sort((a, b) => b.rating - a.rating || b.at - a.at)[0] || null,
    stars: avg(rated, e => e.rating),
    mg: cups.length ? Math.round(cafSum(cups) / new Set(cups.map(c => dayOf(c.at))).size / 5) * 5 : 0,
    late: cups.filter(c => isLate(new Date(c.at).getHours())).length,
    moved: "",
  };
  if (s.best && s.best.rating < 4) s.best = null;
  const a = prof(old),
    b = prof(h);
  if (a.length > 1 && b.length > 1) {
    const d = [
      ["acidity", "ذوقك مال للحموضة أكتر", "ذوقك مال لقهوة أهدى في الحموضة"],
      ["body", "ذوقك مال لقوام أتقل", "ذوقك مال لقوام أخف"],
      ["sweet", "ذوقك مال لبن أحلى", "ذوقك بعد عن البن الحلو"],
    ]
      .map(([f, up, down]) => [avg(b, p => p[f]) - avg(a, p => p[f]), up, down])
      .sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]))[0];
    s.moved = Math.abs(d[0]) >= 0.4 ? d[d[0] > 0 ? 1 : 2] : "ذوقك ثابت زي الشهر اللي فات";
  }
  return s;
}
const enough = s => s.made >= 3 || s.cups >= 5;
const drinkName = id => A((drinkById(id) || {}).name || "").replace(/\s*\(.*\)/, "");
/* [small title, big words] */
const storyRows = s =>
  [
    s.drink && ["مشروب الشهر", drinkName(s.drink[0]) + (s.drink[1] > 1 ? `، ${countAr(s.drink[1], "مرة", "مرتين", "مرات", "مرة")}` : "")],
    s.bean && ["أكتر بن في خلطاتك", beanName(s.bean[0])],
    s.best && ["أحلى فنجان", `${recipeTitle(s.best)}، ${s.best.rating} من 5`],
    s.moved && ["الجديد", s.moved],
    s.mg && ["الكافيين", `حوالي ${s.mg} مجم في اليوم اللي بتسجّل فيه`],
    s.late > 2 && ["بالليل", countAr(s.late, "فنجان", "فنجانين", "فناجين", "فنجان") + " بعد المغرب"],
  ].filter(Boolean);
const storyTop = s =>
  [
    s.made && [s.made, s.made === 1 ? "خلطة" : s.made === 2 ? "خلطتين" : s.made < 11 ? "خلطات" : "خلطة"],
    s.cups && [s.cups, s.cups > 2 && s.cups < 11 ? "فناجين" : "فنجان"],
    s.stars && [Math.round(s.stars * 10) / 10, "متوسط النجوم"],
  ].filter(Boolean);
const storyPicture = s =>
  canvasCard(p => {
    p.face(50, 30, 330);
    p.text("حكايتي مع القهوة", 1010, 190, { font: "big", size: 88, color: INK.cream, width: 610 });
    p.text("شهر " + monthName(s.k), 1010, 275, { size: 46, color: INK.gold, width: 610 });
    p.box(50, 390, 980, 840, 32, INK.paper);
    const top = storyTop(s);
    top.forEach(([n, l], i) => {
      const at = 1030 - (980 / top.length) * (i + 0.5);
      p.text(String(n), at, 520, { font: "big", size: 110, color: INK.red, align: "center", width: 280 });
      p.text(l, at, 575, { size: 34, color: INK.mute, align: "center", width: 280 });
    });
    p.box(110, 615, 860, 3, 0, INK.line);
    let y = 685;
    for (const [k, v] of storyRows(s).slice(0, 5)) {
      p.text(k, 970, y, { size: 32, color: INK.mute });
      p.text(v, 970, y + 48, { size: 42, font: "600", width: 860 });
      y += 112;
    }
  });
V.story = () => {
  const u = me();
  if (!u) return V.ask();
  const now = monthKey(Date.now()),
    k = /^\d{4}-(0[1-9]|1[0-2])$/.test(tid()) && tid() <= now ? tid() : now,
    s = storyOf(u, k),
    before = monthBefore(k),
    nav = `<div class="acts">${enough(storyOf(u, before)) ? `<a class="btn alt sm" href="#story/${before}">شهر ${monthName(before)}</a>` : ""}${k < now ? `<a class="btn alt sm" href="#story">الشهر ده</a>` : ""}</div>`;
  return split(
    `${backTo("#more", "القايمة")}${head("حكايتك مع القهوة", "شهر " + monthName(k))}${
      enough(s)
        ? `<div class="stats">${storyTop(s)
            .map(([n, l]) => `<div><b>${n}</b>${l}</div>`)
            .join("")}</div><section class="card story"><dl>${storyRows(s)
            .map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`)
            .join("")}</dl></section><div class="acts"><button class="btn" data-a="sharestory" data-k="${k}">${ic("share")}ابعتها صورة</button></div>`
        : `<div class="card empty"><h3>الحكاية لسه في أولها</h3><p class="mute">بعد ٣ خلطات أو ٥ فناجين في الشهر هتلاقي هنا مشروبك المفضل وأكتر بن في خلطاتك وذوقك راح فين.</p><button class="btn" data-a="fresh">اعمل خلطة</button></div>`
    }${nav}`,
    stage("", enough(s) ? "فاكر كل فنجان" : ""),
  );
};
/* the first week of a month tells the story of the one before */
PLUG.home.push(() => {
  const u = me(),
    k = monthBefore(monthKey(Date.now()));
  if (!u || new Date().getDate() > 7 || u.toldStory === k || !enough(storyOf(u, k))) return "";
  return `<section class="card rc"><h2>حكايتك مع القهوة في ${monthName(k)}</h2><p class="mute">مشروبك المفضل، وأكتر بن في خلطاتك، وذوقك راح فين.</p><div class="acts"><a class="btn" href="#story/${k}">افتح الحكاية</a><button class="txtbtn" data-a="storyseen" data-k="${k}">مش دلوقتي</button></div></section>`;
});
PLUG.more.push(() => (me() ? ["#story", "book", "حكاية الشهر"] : null));
Object.assign(ACT, {
  async sharestory(t) {
    t.disabled = true;
    try {
      track("story_shared", {
        how: await shareOut(
          await storyPicture(storyOf(me(), t.dataset.k)),
          "hadota-story.png",
          "حكايتي مع القهوة على حدوتة",
          location.origin + location.pathname,
        ),
      });
    } catch (x) {
      logErr(x);
      toast("مقدرتش أعمل الصورة. جرّب تاني.");
    }
    t.disabled = false;
  },
  storyseen(t) {
    me().toldStory = t.dataset.k;
    sv();
    render();
  },
});
