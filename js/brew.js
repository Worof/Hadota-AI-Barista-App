/* Brewing together: one big step at a time, a timer where the coffee has to wait, and a sound when it is time. */
/* seconds to wait at a step of T.steps, by brewing method; "min" = the recipe's own minutes */
const WAITS = {
  ibrik: { 3: "min" },
  dallah: { 2: "min", 3: 180, 4: 300 },
  espresso: { 2: 28 },
  moka: { 2: "min" },
  aeropress: { 2: "min" },
  french: { 2: "min" },
  pourover: { 2: "min" },
  phin: { 1: 30, 2: "min" },
  coldbrew: { 1: 14 * 3600 },
};
const waitOf = (method, i, min) => {
  const w = (WAITS[method] || {})[i];
  return w === "min" ? Math.round(min * 60) : w || 0;
};
let BR = null,
  BRT = 0,
  LOCK = null;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const leftOf = () => (BR.end ? Math.max(0, Math.ceil((BR.end - Date.now()) / 1000)) : BR.left);
const brewLeave = () => {
  clearInterval(BRT);
  BRT = 0;
  if (LOCK) LOCK.release().catch(() => {});
  LOCK = null;
};
PLUG.recipe.unshift(e => `<a class="btn" href="#brew/${rid(e)}">${ic("clock")}يلا نعملها سوا</a>`);
V.brew = () => {
  if (!me()) return V.ask();
  const e = findE(tid()),
    R = e && hydrate(e);
  if (!R) return `<div class="card empty"><h3>الوصفة دي مش موجودة</h3><a class="btn" href="#usage">وصفاتي</a></div>`;
  const steps = stepsOf(R);
  if (!BR || BR.id !== rid(e)) BR = { id: rid(e), i: 0, left: steps[0].s, end: 0 };
  const s = steps[BR.i],
    long = s.s > 3600,
    last = BR.i === steps.length - 1,
    wait = !s.s
      ? ""
      : long
        ? `<p class="mute">هتبقى جاهزة على ${tstr(Date.now() + s.s * 1000)}. ظبّط منبّه، أو ارجع هنا بعدين.</p>`
        : `<div class="timer" role="timer" id="tm">${mmss(leftOf())}</div><button class="btn alt" data-a="tgo" id="tb">${BR.end ? "إيقاف" : BR.left < s.s ? "كمّل الوقت" : "ابدأ الوقت"}</button>`;
  return split(
    `${backTo("#recipe/" + rid(e), "الوصفة")}<div class="brew"><p class="mute">${esc(recipeTitle(e))}</p><div class="qtop"><div class="bar" role="progressbar" aria-label="الخطوات" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${BR.i + 1}"><i style="width:${((BR.i + 1) / steps.length) * 100}%"></i></div><span class="mute">${BR.i + 1} من ${steps.length}</span></div>
<h2 id="qh" tabindex="-1" class="bstep">${esc(s.t)}</h2>${wait}
<div class="acts">${BR.i ? `<button class="btn alt" data-a="bback">اللي قبلها</button>` : ""}${last ? `<button class="btn" data-a="bdone">${ic("check")}خلصت</button>` : `<button class="btn" data-a="bnext">الخطوة اللي بعدها</button>`}</div>${plug("brew")}</div>`,
    stage("", BR.i ? "" : "أنا معاك خطوة بخطوة"),
  );
};
/* the page is redrawn, but the timer itself lives in BR, so leaving for another page does not lose it */
function tick() {
  if (!BR || !BR.end) return;
  const s = leftOf(),
    el = $("#tm");
  if (el) el.textContent = mmss(s);
  if (s > 0) return;
  BR.end = 0;
  BR.left = 0;
  brewLeave();
  bell();
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  setTimeout(() => !mute && !speaking && speak("الوقت خلص!"), 1000); // after the bell
  Hadota.react("wave");
  toast("الوقت خلص! كمّل الخطوة اللي بعدها.");
  if (page() === "brew") render();
}
/* three soft notes; made here, so they need no file */
function bell() {
  if (mute || !ac) return;
  [660, 880, 990].forEach((hz, i) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + i * 0.22;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.55);
  });
}
const brewStep = d => {
  const steps = stepsOf(hydrate(findE(BR.id)));
  brewLeave();
  BR.i = Math.max(0, Math.min(steps.length - 1, BR.i + d));
  BR.left = steps[BR.i].s;
  BR.end = 0;
  render();
  const h = $("#qh");
  if (h) h.focus({ preventScroll: true });
};
Object.assign(ACT, {
  bnext() {
    if (!mute && BR.i === 0) speak("اللي بعدها.");
    brewStep(1);
  },
  bback() {
    brewStep(-1);
  },
  tgo() {
    if (BR.end) {
      BR.left = leftOf();
      BR.end = 0;
      brewLeave();
    } else {
      if (!BR.left) BR.left = stepsOf(hydrate(findE(BR.id)))[BR.i].s;
      BR.end = Date.now() + BR.left * 1000;
      clearInterval(BRT);
      BRT = setInterval(tick, 250);
      if (navigator.wakeLock)
        navigator.wakeLock
          .request("screen")
          .then(l => {
            LOCK = l;
          })
          .catch(() => {});
    }
    render();
  },
  bdone() {
    const e = findE(BR.id);
    BR = null;
    brewLeave();
    if (e) {
      addCup(recipeTitle(e), caffeineOf(e));
      track("brewed", { drink: e.drink, method: e.method });
      emit("cooked", e);
    }
    if (!mute) speak("تتشرب بالهنا!");
    location.hash = "#home";
    Hadota.react("party");
  },
});
