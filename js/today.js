/* The coffee of the day: one suggestion from the taste, the beans at home, the weather and yesterday's caffeine. It is worked out on the phone; only the weather is fetched, for the middle of a city the person picked. */
const CITIES = {
  القاهرة: [30.04, 31.24],
  الجيزة: [30.01, 31.21],
  الإسكندرية: [31.2, 29.92],
  "شرم الشيخ": [27.92, 34.33],
  الغردقة: [27.26, 33.81],
  الأقصر: [25.69, 32.64],
  أسوان: [24.09, 32.9],
  أسيوط: [27.18, 31.18],
  سوهاج: [26.56, 31.69],
  قنا: [26.16, 32.72],
  المنيا: [28.11, 30.75],
  "بني سويف": [29.07, 31.1],
  الفيوم: [29.31, 30.84],
  طنطا: [30.79, 31.0],
  المنصورة: [31.04, 31.38],
  الزقازيق: [30.59, 31.5],
  دمنهور: [31.04, 30.47],
  "كفر الشيخ": [31.11, 30.94],
  دمياط: [31.42, 31.81],
  بورسعيد: [31.26, 32.28],
  الإسماعيلية: [30.6, 32.27],
  السويس: [29.97, 32.55],
  "مرسى مطروح": [31.35, 27.24],
  الرياض: [24.71, 46.68],
  جدة: [21.49, 39.19],
  دبي: [25.2, 55.27],
  الكويت: [29.38, 47.99],
  الدوحة: [25.29, 51.53],
  عمّان: [31.95, 35.93],
  بيروت: [33.89, 35.5],
  الخرطوم: [15.5, 32.56],
  طرابلس: [32.89, 13.19],
  تونس: [36.81, 10.18],
  "الدار البيضاء": [33.57, -7.59],
};
const DAILY = [
  "turkish",
  "latte",
  "cappuccino",
  "flat-white",
  "cortado",
  "americano",
  "pour-over",
  "french-press",
  "moka-pot",
  "aeropress",
  "iced-coffee",
  "spanish-latte",
  "mocha",
  "espresso",
  "cinnamon-latte",
  "shaken-espresso",
];
const COOL = 17,
  HOT = 28;
const noise = s => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 1000) / 1000;
};
/* pure: a person, what is known, the temperature and the time -> {drink, serve, wish, why[]} */
function pickToday(u, k, temp, now = Date.now()) {
  const key = dayOf(now),
    hist = (u.history || []).filter(e => dayOf(e.at) !== key),
    yest = hist.filter(e => now - e.at < 48 * 36e5).map(e => e.drink),
    tools = most(hist.map(e => e.method)),
    mg = cafSum((u.cups || []).filter(c => dayOf(c.at) === dayOf(now - DAY))),
    gentle = mg > CAF_DAY || new Date(now).getHours() >= 15;
  const loved = d => {
    const r = hist.filter(e => e.drink === d && e.rating);
    return r.length ? r.reduce((s, e) => s + e.rating - 3, 0) / r.length : 0;
  };
  const all = [...new Set([...DAILY, ...hist.filter(e => e.rating >= 4).map(e => e.drink)])]
    .map(drinkById)
    .filter(
      d =>
        d &&
        !d.methods.includes("coldbrew") && // that one starts the night before
        !((k.nodairy || k.nomilk) && (d.milkMl > 0 || DAIRY_DRINK.includes(d.id))) &&
        !(k.avoid.has("cinnamon") && d.id === "cinnamon-latte") &&
        !(k.avoid.has("chocolate") && /mocha/.test(d.id)),
    )
    .flatMap(d => d.serve.map(s => ({ d, s })));
  const best = all
    .map(({ d, s }) => ({
      d,
      s,
      v:
        loved(d.id) * 0.9 +
        (tools && d.methods.includes(tools[0]) ? 0.8 : 0) -
        (yest.includes(d.id) ? 1.2 : 0) +
        (temp == null
          ? s === "hot"
            ? 0.3
            : 0
          : temp >= HOT
            ? s === "iced"
              ? 1.6
              : -0.6
            : temp <= COOL
              ? s === "hot"
                ? 1
                : -2
              : s === "hot"
                ? 0.4
                : 0) +
        (k.like.has("cinnamon") && d.id === "cinnamon-latte" ? 1 : 0) +
        (k.like.has("chocolate") && d.id === "mocha" ? 1 : 0) +
        noise(key + d.id + s) * 0.9,
    }))
    .sort((a, b) => b.v - a.v)[0];
  const { d, s } = best,
    why = [];
  if (temp != null && temp >= HOT && s === "iced") why.push(`الجو ${Math.round(temp)} درجة، ساقعة أحسن`);
  if (temp != null && temp <= COOL && s === "hot") why.push(`الجو ${Math.round(temp)} درجة، محتاجة حاجة تدفّي`);
  if (loved(d.id) >= 1) why.push("قيّمتها حلو قبل كده");
  else if (!hist.some(e => e.drink === d.id) && hist.length > 2) why.push("لسه مجربتهاش");
  const ripe = shelfIds().find(id => (freshOf(bags()[id], shelf()[id]) || {}).state === "peak");
  if (ripe && u.useShelf !== false) why.push(`${beanName(ripe)} اللي عندك في أحسن أيامه`);
  if (mg > CAF_DAY) why.push(`امبارح وصلت لـ ${mg} مجم كافيين، فالنهارده أهدى`);
  const wish = {};
  if (gentle) wish.caffeine = "gentle";
  if (tools && d.methods.includes(tools[0])) wish.gear = tools[0];
  if (k.like.size) wish.flavor = [...k.like];
  return { drink: d.id, serve: s, wish, why: why.slice(0, 3) };
}
const wxOf = () => (UI.wx && UI.wx.city === UI.city && UI.wx.day === isoOf(Date.now()) ? UI.wx.t : null);
let WXAT = 0;
function getWx() {
  const c = CITIES[UI.city];
  if (!c || wxOf() !== null || Date.now() - WXAT < 6e5) return;
  WXAT = Date.now();
  const city = UI.city;
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c[0]}&longitude=${c[1]}&daily=temperature_2m_max&timezone=auto&forecast_days=1`)
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      const t = j && j.daily && j.daily.temperature_2m_max && j.daily.temperature_2m_max[0];
      if (typeof t !== "number" || UI.city !== city) return;
      UI.wx = { city, day: isoOf(Date.now()), t };
      uiSave();
      const el = $("#td");
      if (el) el.innerHTML = todayCard();
    })
    .catch(() => {}); // without the weather the suggestion still works
}
const doneToday = u => (u.history || []).some(e => e.today && dayOf(e.at) === dayOf(Date.now()));
const todayNow = () => pickToday(me(), known(), wxOf());
const todayCard = () => {
  const u = me(),
    h = new Date().getHours();
  if (!u || !u.history.length || h >= 18 || h < 4 || doneToday(u) || u.noToday === dayOf(Date.now())) return "";
  const p = todayNow(),
    d = drinkById(p.drink);
  return `<section class="card today"><h2>قهوة النهارده</h2><p class="big1">${A(d.name).replace(/\s*\(.*\)/, "")} <span class="mute">${p.serve === "iced" ? "ساقعة" : "سخنة"}</span></p>${p.why.length ? `<ul>${p.why.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}<div class="acts"><button class="btn" data-a="todaymake">${ic("pot")}اعملهالي</button><button class="txtbtn lk" data-a="todaylater">مش النهارده</button></div><div class="tdx"><label for="tc1">مدينتك، عشان الجو</label><select id="tc1"><option value="">من غير طقس</option>${Object.keys(
    CITIES,
  )
    .map(c => `<option ${UI.city === c ? "selected" : ""}>${c}</option>`)
    .join(
      "",
    )}</select>${wxOf() !== null ? `<small class="mute">الطقس من <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></small>` : ""}${Backend.planNudge && ACCT ? `<label for="tm1">أفكّرك بيها كل يوم؟</label><select id="tm1"><option value="">لأ</option>${[7, 8, 9, 10, 11].map(x => `<option value="${x}" ${u.morning === x ? "selected" : ""}>الساعة ${x} الصبح</option>`).join("")}</select>` : ""}</div></section>`;
};
PLUG.home.unshift(() => `<div id="td">${todayCard()}</div>`);
let PLANNED = 0,
  READY = false; // the account's saved choices have come, so an old "no" is not mistaken for no answer
/* once an hour at most, the server's reminders are brought up to date. Allowing notifications includes the coffee of the day at 9, until the person says otherwise */
function planAll(force) {
  if (!ACCT || !me() || !READY || (!force && Date.now() - PLANNED < 36e5)) return;
  PLANNED = Date.now();
  if (PUSH === "on" && me().morning === undefined) {
    me().morning = 9;
    sv();
  }
  planBeans();
  if (me().morning) planToday();
}
on("auth", () => {
  READY = false;
  PLANNED = 0;
});
on("ready", () => {
  READY = true;
  planAll(1);
});
on("push", p => {
  if (p === "on" && me() && me().morning === undefined) planAll(1);
});
ON.home = () => {
  getWx();
  planAll();
};
/* tomorrow's reminder is written today. The server repeats it for two more mornings, then stops */
function planToday() {
  const u = me();
  if (!Backend.planNudge || !ACCT || !u) return;
  if (!u.morning) return void Backend.cancelNudge("today").catch(logErr);
  const at = new Date();
  at.setDate(at.getDate() + 1);
  at.setHours(u.morning, 0, 0, 0);
  const p = pickToday(u, known(), null, at.getTime());
  Backend.planNudge("today", `إيه رأيك في ${A(drinkById(p.drink).name).replace(/\s*\(.*\)/, "")}؟ اختيارك مستنيك`, at.getTime()).catch(logErr);
}
document.addEventListener("change", e => {
  if (e.target.id === "tc1") {
    UI.city = CITIES[e.target.value] ? e.target.value : "";
    WXAT = 0;
    uiSave();
    getWx();
    $("#td").innerHTML = todayCard();
  }
  if (e.target.id === "tm1") {
    me().morning = +e.target.value || 0;
    sv();
    planToday();
    toast(me().morning ? "تمام. ولو مفتحتش حدوتة ٣ أيام، هبطّل أفكّرك." : "مش هفكّرك");
    if (me().morning && PUSH === "off" && Notification.permission === "default") ACT.pushon(e.target);
  }
});
Object.assign(ACT, {
  todaymake() {
    const p = todayNow();
    track("today_made", { drink: p.drink });
    startOrder({ ans: { serve: p.serve, drink: p.drink }, wish: p.wish }, true);
    if (S.e) {
      S.e.today = 1;
      sv();
    }
  },
  todaylater() {
    me().noToday = dayOf(Date.now());
    sv();
    $("#td").innerHTML = "";
  },
});
