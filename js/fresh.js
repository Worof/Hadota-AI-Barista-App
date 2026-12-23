/* How old the beans are and how much is left. u.bags[bean] = {on: roast date, g: bag size, left, ground}.
   Resting and best days: most roasters say a few days of rest (longer for light roasts) and the best flavour within about a month; ground coffee does not wait. */
const REST = { blonde: 9, light: 9, medium: 6, mediumdark: 5, dark: 4 },
  BEST_TO = 30,
  GROUND_TO = 14,
  FRESH_SRC = [
    ["Counter Culture", "https://counterculturecoffee.com/blog/coffee-basics-freshness"],
    ["Clive Coffee", "https://clivecoffee.com/blogs/learn/is-your-coffee-too-fresh"],
    ["Sample Coffee", "https://samplecoffee.com.au/brewguides/brewing-window-recommendations"],
  ];
const DAY = 864e5;
const bags = () => (me() && me().bags) || {};
const dayAt = (iso, plus = 0) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d + plus, 10).getTime();
};
const isoOf = t => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/* {state: rest | peak | past, from, to} or null without a date */
function freshOf(bag, roast, now = Date.now()) {
  if (!bag || !bag.on) return null;
  const from = dayAt(bag.on, bag.ground ? 0 : REST[roast] || 6),
    to = dayAt(bag.on, bag.ground ? GROUND_TO : BEST_TO),
    today = dayAt(isoOf(now));
  return { from, to, state: today < from ? "rest" : today <= to ? "peak" : "past" };
}
/* how many more cups, from what this person usually takes of it */
function cupsLeft(id) {
  const b = bags()[id];
  if (!b || !b.g) return null;
  const use = (me().history || [])
    .slice(-20)
    .map(e => ((e.recipe || {}).blend || []).filter(p => p.bean === id).map(p => (e.recipe.dose.grams * p.percent) / 100)[0])
    .filter(Boolean);
  return Math.floor(b.left / (use.length ? use.reduce((a, x) => a + x, 0) / use.length : 12) + 0.05);
}
const LOW = 3;
const freshText = id => {
  const f = freshOf(bags()[id], shelf()[id]);
  return !f
    ? ""
    : f.state === "rest"
      ? `سيبه يرتاح لحد ${dstr(f.from)}، طعمه هيبقى أحلى`
      : f.state === "peak"
        ? `في أحسن أيامه لحد ${dstr(f.to)}`
        : "عدّى أحسن أيامه. لسه يتشرب، بس ريحته أقل";
};
const leftText = id => {
  const b = bags()[id],
    n = cupsLeft(id);
  return n === null
    ? ""
    : b.left < 5
      ? "خلص تقريباً"
      : `فاضل حوالي ${Math.round(b.left)} جم (${countAr(Math.max(1, n), "فنجان", "فنجانين", "فناجين", "فنجان")})`;
};
const bagLine = id => {
  const l = [freshText(id), leftText(id)].filter(Boolean);
  return `<div class="fresh">${l.length ? `<p class="mute">${l.join("، ")}</p>` : ""}<button class="btn alt sm" data-a="bagedit" data-id="${id}">${ic("clock")}${l.length ? "تعديل الكيس" : "التاريخ والكمية"}</button></div>`;
};
/* each cup takes its share out of the bags. Brewing together and then «شربتها» on the same recipe is one cup */
function takeFrom(e) {
  const u = me(),
    r = e.recipe;
  if (!r || !r.dose || (e.took && Date.now() - e.took < 3 * 36e5)) return;
  let any = 0;
  for (const p of r.blend) {
    const b = bags()[p.bean];
    if (!b || !b.g) continue;
    b.left = Math.max(0, Math.round((b.left - (r.dose.grams * p.percent) / 100) * 10) / 10);
    any = 1;
  }
  if (!any) return;
  e.took = Date.now();
  u.bags = bags();
  sv();
  planBeans();
}
on("cooked", takeFrom);
on("drank", takeFrom);
const lowBags = () => shelfIds().filter(id => bags()[id] && bags()[id].g && cupsLeft(id) <= LOW);
/* reminders that reach a closed app: when a bag comes to its best days, and before one runs out. The server keeps one of each */
function planBeans() {
  if (!Backend.planNudge || !ACCT || !me()) return;
  const next = shelfIds()
      .map(id => [id, freshOf(bags()[id], shelf()[id])])
      .filter(x => x[1] && x[1].state === "rest")
      .sort((a, b) => a[1].from - b[1].from)[0],
    low = lowBags().find(id => !bags()[id].told);
  (next ? Backend.planNudge("peak", `${beanName(next[0])} ارتاح كفاية، والنهارده أول أحسن أيامه`, next[1].from) : Backend.cancelNudge("peak")).catch(
    logErr,
  );
  if (low) {
    bags()[low].told = 1;
    sv();
    const at = new Date();
    at.setHours(18, 0, 0, 0);
    if (at.getTime() - Date.now() < 36e5) at.setDate(at.getDate() + 1);
    Backend.planNudge(
      "low",
      `${beanName(low)} قرّب يخلص، فاضل حوالي ${countAr(Math.max(1, cupsLeft(low)), "فنجان", "فنجانين", "فناجين", "فنجان")}`,
      at.getTime(),
    ).catch(logErr);
  }
}
PLUG.home.push(() => {
  if (!me()) return "";
  const l = lowBags().filter(id => !(me().bag || []).includes(id));
  return l.length
    ? `<div class="warn">${ic("bag")}<div><b>${l.map(beanName).join(" و")} قرّب يخلص</b><p>${leftText(l[0])}</p><div class="acts"><button class="btn sm" data-a="bag" data-id="${l[0]}">${ic("plus")}ضيف لقايمة التسوق</button></div></div></div>`
    : "";
});
PLUG.context.push(() => {
  const l = shelfIds()
    .map(id => [beanName(id), [freshText(id), leftText(id)].filter(Boolean).join("، ")])
    .filter(x => x[1]);
  return l.length ? "حالة البن عنده: " + l.map(x => x.join(": ")).join(" | ") : "";
});
/* "12/11/2026", "2026-11-12", "12.11.26" on a bag. A date in the future or older than a year was misread */
function readDate(s, now = Date.now()) {
  const m = westNum(s || "").match(/(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,4})/);
  if (!m) return "";
  let [y, mo, d] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  if (y < 100) y += 2000;
  if (mo > 12 && d <= 12) [mo, d] = [d, mo];
  const t = new Date(y, mo - 1, d, 10);
  return t.getMonth() === mo - 1 && t.getDate() === d && t.getTime() <= now + DAY && now - t.getTime() < 365 * DAY ? isoOf(t.getTime()) : "";
}
Object.assign(ACT, {
  bagedit(t) {
    const id = t.dataset.id,
      b = bags()[id] || {};
    sheet(
      `<h3>${beanName(id)}</h3><label class="fl" for="fd">اتحمّص إمتى؟</label><input type="date" id="fd" max="${isoOf(Date.now())}" value="${b.on || ""}"><p class="mute">تاريخ التحميص مكتوب على الكيس. لو مش مكتوب، سيبه فاضي.</p><label class="fl" for="fg">الكيس كام جرام؟</label><input type="number" id="fg" inputmode="numeric" min="0" max="5000" placeholder="مثلاً: 250" value="${b.g || ""}"><label class="fl" for="fl">فاضل كام جرام دلوقتي؟</label><input type="number" id="fl" inputmode="numeric" min="0" max="5000" placeholder="لو الكيس جديد، سيبه فاضي" value="${b.g ? Math.round(b.left) : ""}"><label class="ck"><input type="checkbox" id="fq" ${b.ground ? "checked" : ""}> البن مطحون</label><div class="acts"><button class="btn" data-a="bagset" data-id="${id}">احفظ</button><button class="btn alt" data-a="shut">إلغاء</button></div>${srcHTML(FRESH_SRC, true)}`,
    );
  },
  bagset(t) {
    const n = s => Math.max(0, Math.min(5000, Math.round(+westNum($(s).value) || 0))),
      g = n("#fg"),
      left = $("#fl").value.trim() === "" ? g : Math.min(g, n("#fl")),
      on1 = $("#fd").value,
      id = t.dataset.id;
    me().bags = {
      ...bags(),
      [id]: { on: /^\d{4}-\d\d-\d\d$/.test(on1) && dayAt(on1) <= Date.now() + DAY ? on1 : "", g, left, ground: $("#fq").checked ? 1 : 0 },
    };
    sv();
    planBeans();
    closeSheet();
    render();
  },
});
