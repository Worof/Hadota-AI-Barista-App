/* Hosting live: one thing to do at a time, with an alarm for each pot that is working by itself. The plan is frozen when it starts, so a late guest does not move the steps under your hands. */
let HS = null,
  HST = 0;
const alarmsOn = () => HS && HS.al.some(a => !a.rung);
function hostTick() {
  if (!HS) return clearInterval(HST);
  const now = Date.now();
  for (const a of HS.al) {
    const el = $("#al-" + a.k),
      s = Math.max(0, Math.ceil((a.end - now) / 1000));
    if (el) el.textContent = a.rung ? "جاهز" : mmss(s);
    if (!a.rung && s === 0) {
      a.rung = 1;
      bell();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      setTimeout(() => !mute && !speaking && speak("الوقت خلص!"), 1000);
      toast(a.label);
      Hadota.react("wave");
      if (page() === "host") render();
    }
  }
  const e = $("#early"),
    s = e && hostNow();
  if (s && e.textContent !== gv(earlyText(hostWait(s)))) e.textContent = gv(earlyText(hostWait(s))); // it counts down too
  if (!alarmsOn() && !(s && hostWait(s) > 1)) clearInterval(HST);
}
/* what comes next: a pot that is ready first, then the next thing on the list */
const hostNow = () => {
  const l = HS.steps.filter(s => !s.done);
  return l.find(s => s.end && (HS.al.find(a => a.k === s.k) || {}).rung) || l.find(s => !s.end) || l[0] || null;
};
/* minutes too early for the next start: everything should still be ready together */
const hostWait = s => (s.end ? 0 : Math.max(0, Math.round((HS.t0 + (HS.minutes - s.at) * 6e4 - Date.now()) / 6e4)));
const earlyText = m => (m > 1 ? `لسه بدري: استنى حوالي ${minAr(m)} عشان كله يجهز سوا.` : "");
V.host = () => {
  if (!HS) return `<div class="card empty"><h3>مفيش خطة شغّالة</h3><a class="btn" href="#guests">قهوة الضيوف</a></div>`;
  const done = HS.steps.filter(s => s.done).length,
    s = hostNow(),
    working = HS.al.filter(a => !a.taken);
  const bar = `<div class="qtop"><div class="bar" role="progressbar" aria-label="الخطوات" aria-valuemin="0" aria-valuemax="${HS.steps.length}" aria-valuenow="${done}"><i style="width:${(done / HS.steps.length) * 100}%"></i></div><span class="mute">${done} من ${HS.steps.length}</span></div>`,
    pots = working.length
      ? `<div class="alarms" aria-label="شغّال لوحده">${working.map(a => `<div class="${a.rung ? "ring" : ""}"><b id="al-${a.k}" role="timer">${a.rung ? "جاهز" : mmss(Math.max(0, Math.ceil((a.end - Date.now()) / 1000)))}</b><span>${A(METHOD_NAMES[a.m])}</span></div>`).join("")}</div>`
      : "";
  if (!s)
    return split(
      `${backTo("#guests", "العزومة")}<div class="brew">${bar}<h2 class="bstep" id="qh" tabindex="-1">كله جاهز، قدّمها بالهنا والشفا</h2>${HS.people > 1 ? `<p class="mute">${HS.people} فناجين.</p>` : ""}<div class="acts"><button class="btn" data-a="hostend">${ic("check")}خلصت</button></div></div>`,
      stage("", "نوّرتوا"),
    );
  const mine = s.end && !(HS.al.find(a => a.k === s.k) || {}).rung,
    early = hostWait(s);
  return split(
    `${backTo("#guests", "العزومة")}<div class="brew">${bar}${pots}${mine ? `<h2 class="bstep" id="qh" tabindex="-1">استنى لما يجهز</h2><p class="mute">وبعدها: ${stepTitle(s)}</p>` : `<h2 class="bstep" id="qh" tabindex="-1">${stepTitle(s)}</h2>${s.rinse ? `<p class="mute">اشطف الأول عشان خلصنا الديكاف.</p>` : ""}<div class="hostb">${stepBody(s)}</div><p class="mute" id="early">${earlyText(early)}</p>`}<div class="acts"><button class="btn" data-a="hostnext">${s.alarm ? "بدأت، احسب الوقت" : ic("check") + "تمام، اللي بعدها"}</button></div></div>`,
    stage("", done ? "" : "أنا معاك"),
  );
};
Object.assign(ACT, {
  hostgo() {
    const P = partyPlan(),
      wash = rinseAt(P);
    HS = {
      t0: Math.max(Date.now(), P.start || 0),
      minutes: P.minutes,
      people: P.people,
      al: [],
      steps: P.steps.map(s => ({ ...s, k: P.jobs.indexOf(s.j), rinse: s === wash })),
    };
    if (HS.t0 - Date.now() > 12 * 36e5) HS.t0 = Date.now(); // started early on purpose: begin now
    track("host_started", { n: P.people, steps: P.steps.length });
    location.hash = "#host";
  },
  hostnext() {
    const s = hostNow();
    if (!s) return;
    if (!HS.steps.some(x => x.done)) HS.t0 = Date.now(); // the clock runs from the real start, early or late
    s.done = 1;
    if (s.alarm) {
      HS.al.push({ k: s.k, m: s.j.m, end: Date.now() + s.j.wait * 6e4, label: stepTitle({ j: s.j, end: 1 }), rung: 0, taken: 0 });
      clearInterval(HST);
      HST = setInterval(hostTick, 250);
    }
    if (s.end) {
      const a = HS.al.find(x => x.k === s.k);
      if (a) Object.assign(a, { rung: 1, taken: 1 });
    }
    render();
    const h = $("#qh");
    if (h) h.focus({ preventScroll: true });
  },
  hostend() {
    HS = null;
    clearInterval(HST);
    if (!mute) speak("تتشرب بالهنا!");
    Hadota.react("party");
    location.hash = "#guests";
  },
});
