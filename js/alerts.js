/* Notifications: the list, the bell, and push messages to the phone. */
const NEWS = [
  ["2026-12-24T05:00", "حدوتة بقى يهزر! دوس عليه في الصفحة الرئيسية، كل مرة هيعمل حركة ويقول حاجة جديدة."],
  ["2026-12-24T04:00", "الإشعارات بقت توصل أضمن وحدوتة مقفول. ومن صفحة الإشعارات تقدر تجرّب وتعرف وصلت جهازك ولا لأ."],
  ["2026-12-24T03:00", "الإشعارات بقت أوضح: قهوة النهارده كل يوم الصبح، ومواعيد التذكيرات الجاية مكتوبة في صفحة الإشعارات."],
  ["2026-12-24T02:00", "جديد في قهوة الضيوف: لكل واحد مشروبه، ورابط يختاروا منه بنفسهم، وخطة بالدقيقة عشان كله يجهز سوا."],
  ["2026-12-24T01:00", "جديد: حدوتة بيفتكر اللي تقولهوله، وبيعد البن اللي عندك، وبيرشحلك قهوة كل يوم. وكمان: صوّر قهوتك، وقهوة الضيوف، ودرّب لسانك."],
  ["2026-12-24", "جديد: حدوتة بيظبط الطحنة والوقت لأدواتك انت، وبيسمعك وانت بتعمل القهوة، وتقدر تبعت وصفتك لصاحبك، وتشوف حكايتك مع القهوة كل شهر."],
  ["2026-12-23T12:00", "جديد: يلا نعملها سوا خطوة بخطوة، وعدّاد الكافيين، والبن اللي عندك في البيت، وتقييم القهوة بدوسة واحدة."],
  ["2026-12-23", "حدوتة بقى ينادي عليك باسمك، ويكلم الستات بصيغة الستات."],
  ["2026-12-22", "حدوتة بقى يفهمك أحسن، حتى لو كتبت فرانكو، وكل معلومة في الدليل اتراجعت على مصادرها."],
];
let AL = [],
  MUTED = [],
  PUSH = null,
  ALERR = false,
  alSeen = null;
const KINDS = [
  ["rate", "فكّرني أقيّم قهوتي"],
  ["beans", "البن بتاعي: أحسن أيامه وقرب يخلص"],
  ["today", "قهوة النهارده"],
  ["guest", "ضيف اختار قهوته"],
  ["like", "لايك على منشوري"],
  ["comment", "تعليق على منشوري"],
  ["reply", "رد في كلام أنا مشارك فيه"],
  ["repost", "إعادة نشر لمنشوري"],
  ["join", "طلبات الانضمام لترابيزتي"],
  ["table_post", "منشور جديد في ترابيزتي"],
  ["update", "أخبار التطبيق"],
];
/* the bell counts only what is also sent to the phone. News of the app has its own place under the list, so nobody finds a "notification" here that never arrived */
const unread = () => AL.filter(a => !a.read).length;
const alertText = a => {
  const w = a.name || "حد",
    m = a.n > 2 ? ` و${a.n - 1} كمان` : a.n === 2 ? " وواحد كمان" : "";
  return (
    {
      like: a.n > 1 ? w + m + " عجبهم منشورك" : w + " عجبه منشورك",
      comment: w + " علّق على منشورك",
      reply: w + " علّق على منشور انت معلّق عليه",
      repost: w + " أعاد نشر منشورك",
      join: w + " عايز ينضم للترابيزة، ومستني موافقتك",
      joined: "اتقبلت في الترابيزة، اتفضل اقعد",
      declined: "طلب الانضمام ماتقبلش",
      table_post: w + " نشر في ترابيزتك",
      update: "جديد في حدوتة",
      rate: "قهوتك طلعت إزاي؟ قيّمها بدوسة",
      beans: "البن اللي عندك",
      today: "قهوة النهارده",
      guest: "ضيف اختار قهوته",
    }[a.kind] || "إشعار جديد"
  );
};
const alertHref = a =>
  a.kind === "rate" || a.kind === "today"
    ? "#home"
    : a.kind === "guest"
      ? "#guests"
      : a.kind === "beans"
        ? "#shelf"
        : a.post
          ? "#post/" + a.post
          : a.table
            ? "#table/" + a.table
            : "#alerts";
const AIC = {
  like: "heart",
  comment: "talk",
  reply: "talk",
  repost: "repeat",
  join: "people",
  joined: "check",
  declined: "people",
  table_post: "people",
  update: "star",
  rate: "star",
  beans: "bag",
  today: "hot",
  guest: "people",
};
function bellUI() {
  const n = unread(),
    b = $("#bn");
  if (!b) return;
  b.textContent = n > 9 ? "9+" : n;
  b.classList.toggle("hide", !n);
  $("#bell").setAttribute("aria-label", n ? `الإشعارات، ${n} جديد` : "الإشعارات");
  try {
    if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge();
  } catch (e) {}
}
let unA = null;
function watchA() {
  unA && unA();
  unA = null;
  AL = [];
  MUTED = [];
  alSeen = null;
  ALERR = false;
  bellUI();
  if (!ACCT || !Backend.watchAlerts) return;
  unA = Backend.watchAlerts(
    l => {
      const top = l.length ? Math.max(...l.map(a => Date.parse(a.at))) : 0,
        fresh = alSeen !== null && l.find(a => !a.read && Date.parse(a.at) > alSeen);
      AL = l;
      alSeen = Math.max(alSeen || 0, top);
      ALERR = false;
      bellUI();
      if (fresh) {
        toast(alertText(fresh));
        Hadota.react(fresh.kind === "like" ? "love" : "wave");
      }
      if (page() === "alerts") {
        const e = $("#al");
        if (e) e.innerHTML = alList();
        if (fresh) openAlerts();
      }
    },
    () => {
      ALERR = true;
      const e = $("#al");
      if (e) e.innerHTML = alList();
    },
  );
  Backend.mutedAlerts()
    .then(m => {
      MUTED = m || [];
    })
    .catch(() => {});
}
const alRow = (href, i, h, t, at, isNew) =>
  `<a class="rrow al ${isNew ? "new" : ""}" href="${href}"><span class="aic">${ic(i)}</span><span><b>${esc(h)}</b>${t ? `<span class="mute" data-raw>${esc(t)}</span>` : ""}<small>${at}</small></span>${isNew ? `<span class="vh">جديد</span>` : ""}</a>`;
const alList = () => {
  const l = [...AL]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map(a => alRow(alertHref(a), AIC[a.kind] || "bell", alertText(a), a.text, tstr(a.at), !a.read));
  return (
    (ALERR ? `<div class="warn" style="margin-bottom:1rem">${ic("info")}<p>إشعارات الحكواتية مش واصلة دلوقتي. هنجرّب تاني لوحدنا.</p></div>` : "") +
    (l.length ? `<div class="list">${l.join("")}</div>` : ACCT ? `<div class="card empty"><p class="mute">لسه مفيش إشعارات.</p></div>` : "")
  );
};
const newsHTML = () =>
  `<h3>أخبار التطبيق</h3><div class="list">${NEWS.slice(0, 3)
    .map(n => alRow("#home", "star", "جديد في حدوتة", gv(n[1]), "", n[0] > SAWNEWS))
    .join("")}</div>`;
let SAWNEWS = UI.news || "";
function openAlerts() {
  SAWNEWS = UI.news || "";
  const e = $("#al"),
    w = $("#nw");
  if (e) e.innerHTML = alList();
  if (w) w.innerHTML = newsHTML();
  setTimeout(() => {
    if (page() !== "alerts") return;
    UI.news = NEWS[0][0];
    uiSave();
    if (ACCT && Backend.readAlerts && AL.some(a => !a.read))
      Backend.readAlerts()
        .then(() => {
          AL.forEach(a => {
            a.read = true;
          });
          bellUI();
        })
        .catch(() => {});
    bellUI();
  }, 1200);
  loadSoon();
  loadHealth();
  pushState().then(() => {
    const p = $("#pushb");
    if (p) p.innerHTML = pushHTML();
  });
}
/* push: works with the app closed. "off" | "on" | "blocked" | "install" (iPhone needs the app on the home screen first) | "none" */
async function pushState() {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
      return (PUSH = /iP(hone|ad|od)/.test(navigator.userAgent) ? "install" : "none");
    if (Notification.permission === "denied") return (PUSH = "blocked");
    const r = await navigator.serviceWorker.getRegistration();
    const s = r && (await r.pushManager.getSubscription());
    return (PUSH = s && Notification.permission === "granted" ? "on" : "off");
  } catch (e) {
    return (PUSH = "none");
  }
}
const b64u = s => Uint8Array.from(atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const swReady = () =>
  Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error("no-service-worker")), 1e4))]);
async function takePush() {
  const r = await swReady(),
    s =
      (await r.pushManager.getSubscription()) ||
      (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(await Backend.pushKey()) }));
  await Backend.savePush(s);
}
/* phones drop a registration now and then, and an account can move to another phone: whoever allowed it once is registered again on every visit */
async function syncPush() {
  await pushState();
  if (ACCT && Backend.savePush && UI.push !== "off" && (PUSH === "on" || (PUSH === "off" && Notification.permission === "granted"))) {
    try {
      await takePush();
    } catch (e) {
      logErr(e);
    }
    await pushState();
  }
  askUI();
  emit("push", PUSH);
}
/* the invitation on the home and community pages: only to someone signed in who has not answered yet. "Later" hides it for two weeks */
const askPush = () =>
  !ACCT ||
  !Backend.savePush ||
  UI.push === "off" ||
  (UI.pushLater || 0) > Date.now() ||
  !((PUSH === "off" && Notification.permission === "default") || PUSH === "install")
    ? ""
    : `<div class="warn pask">${ic("bell")}<div><b>تحب حدوتة يبعتلك إشعارات؟</b>${PUSH === "install" ? `<p>على الآيفون: دوس مشاركة في المتصفح، واختار «إضافة إلى الشاشة الرئيسية»، وافتح حدوتة من هناك.</p><div class="acts"><button class="btn alt sm" data-a="pushlater">فهمت</button></div>` : `<p>قهوة النهارده كل يوم ٩ الصبح، وتذكير تقيّم قهوتك، ولما حد يعلّق أو ضيف يختار قهوته. بتوصل وحدوتة مقفول، وتقدر تختار منها أو تقفلها في أي وقت.</p><div class="acts"><button class="btn sm" data-a="pushon">شغّل الإشعارات</button><button class="btn alt sm" data-a="pushlater">بعدين</button></div>`}</div></div>`;
function askUI() {
  document.querySelectorAll(".pushask").forEach(e => {
    e.innerHTML = askPush();
  });
  const p = $("#pushb");
  if (p) p.innerHTML = pushHTML();
}
async function dropPush() {
  try {
    const r = await navigator.serviceWorker.getRegistration(),
      s = r && (await r.pushManager.getSubscription());
    if (s) {
      if (Backend.dropPush) await Backend.dropPush(s.endpoint).catch(() => {});
      await s.unsubscribe();
    }
  } catch (e) {}
}
const pushHTML = () =>
  !ACCT || !Backend.savePush
    ? ""
    : PUSH === "install"
      ? `<p class="mute">عشان الإشعارات توصلك على الآيفون: دوس مشاركة في المتصفح، واختار «إضافة إلى الشاشة الرئيسية»، وافتح حدوتة من هناك.</p>`
      : PUSH === "none"
        ? `<p class="mute">المتصفح ده مش بيدعم الإشعارات. هتلاقيها هنا كل ما تفتح حدوتة.</p>`
        : PUSH === "blocked"
          ? `<p class="mute">الإشعارات مقفولة من إعدادات المتصفح. افتحها من هناك لو عايزها توصلك.</p>`
          : `<div class="list"><button class="row" role="switch" aria-checked="${PUSH === "on"}" data-a="${PUSH === "on" ? "pushoff" : "pushon"}"><span>ابعتلي إشعار على الجهاز ده<span class="mute">يوصلك حتى لو حدوتة مقفول</span></span><i class="sw"></i></button>${PUSH === "on" && Backend.testPush ? `<button class="row" data-a="pushtest">${ic("bell")}<span>ابعتلي إشعار تجربة<span class="mute">بيوصل بعد ١٠ ثواني، فاقفل حدوتة أول ما تدوس</span></span></button>` : ""}</div><div id="ph">${healthHTML()}</div>`;
/* did it really reach this device? The push service taking it is not enough: the service worker reports when it is on the screen (sw.js, 014) */
let HEALTH = null;
const pushHelp = () =>
  /Android/.test(navigator.userAgent)
    ? [
        "إعدادات الموبايل ← التطبيقات ← Chrome (وحدوتة لو منزّلها) ← الإشعارات: لازم تكون شغّالة.",
        "من نفس الصفحة ← البطارية: اختار «غير مقيّد» أو «بدون قيود»، عشان الموبايل مايقفلش Chrome في الخلفية.",
        "اتأكد إن «عدم الإزعاج» مقفول.",
        "على شاومي وأوبو وريلمي: شغّل «التشغيل التلقائي» لـ Chrome.",
      ]
    : /iP(hone|ad|od)/.test(navigator.userAgent)
      ? ["الإعدادات ← الإشعارات ← حدوتة: لازم تكون مسموحة.", "اتأكد إن وضع التركيز مقفول."]
      : ["المتصفح لازم يكون شغّال، حتى لو في الخلفية.", "إعدادات الجهاز ← الإشعارات: لازم تكون شغّالة للمتصفح."];
function healthHTML() {
  if (PUSH !== "on" || !HEALTH) return "";
  const t = UI.pushTry,
    waiting = t && HEALTH.shown_at === t.shown,
    help = (open, h) =>
      `<details class="ph" ${open ? "open" : ""}><summary>${h}</summary><ul>${pushHelp()
        .map(x => `<li>${x}</li>`)
        .join("")}</ul></details>`;
  if (/^4/.test(HEALTH.fail || ""))
    return `<div class="warn">${ic("info")}<p>خدمة الإشعارات مش قابلة الجهاز ده. اقفل الإشعارات من الزرار اللي فوق وشغّلها تاني.</p></div>`;
  if (waiting && Date.now() - t.at < 4e4) return `<p class="mute" role="status">الإشعار في الطريق. اقفل حدوتة واستناه.</p>`;
  if (waiting)
    return HEALTH.sent_at === t.sent
      ? `<div class="warn">${ic("info")}<p>إشعار التجربة لسه ماخرجش من عندنا. جرّب كمان دقيقة.</p></div>`
      : `<div class="warn">${ic("info")}<div><p>بعتنا الإشعار، بس الجهاز ده ماظهّروش.</p>${help(1, "تعمل إيه؟")}</div></div>`;
  return HEALTH.shown_at
    ? `<p class="mute" role="status">آخر إشعار ظهر على الجهاز ده: ${tstr(HEALTH.shown_at)}</p>${help(0, "ماشفتوش أو ماسمعتوش؟")}`
    : "";
}
async function loadHealth() {
  if (!Backend.pushHealth || !ACCT) return;
  try {
    const r = await navigator.serviceWorker.getRegistration(),
      s = r && (await r.pushManager.getSubscription());
    HEALTH = s ? await Backend.pushHealth(s.endpoint) : null;
  } catch (e) {
    logErr(e);
  }
  const e = $("#ph");
  if (e) e.innerHTML = healthHTML();
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && page() === "alerts") loadHealth();
});
/* the reminders the server is keeping, with their time */
let SOON = [];
const SOONW = { rate: "تقيّم قهوتك", peak: "البن في أحسن أيامه", low: "البن قرّب يخلص", today: "قهوة النهارده" };
const soonHTML = () =>
  SOON.length
    ? `<h3>التذكيرات الجاية</h3><div class="list">${SOON.map(s => `<div class="rrow"><span><b>${SOONW[s.what] || ""}</b><span class="mute" data-raw>${esc(s.body)}</span></span><small>${tstr(s.at)}</small></div>`).join("")}</div>${PUSH === "on" ? "" : `<p class="mute">هتلاقيها هنا بس. شغّل الإشعارات عشان توصلك وحدوتة مقفول.</p>`}`
    : "";
function loadSoon() {
  if (!Backend.myReminders || !ACCT) return;
  Backend.myReminders()
    .then(l => {
      SOON = l || [];
      const e = $("#soon");
      if (e) e.innerHTML = soonHTML();
    })
    .catch(logErr);
}
const muteHTML = () =>
  !ACCT || !Backend.muteAlerts
    ? ""
    : `<h3 class="sec">عايز تعرف بإيه؟</h3><div class="list">${KINDS.map(([k, l]) => `<button class="row" role="switch" aria-checked="${!MUTED.includes(k)}" data-a="amute" data-k="${k}"><span>${l}</span><i class="sw"></i></button>`).join("")}</div>`;
V.alerts = () =>
  `${head("الإشعارات")}<div class="split"><div id="al">${alList()}</div><div class="stack">${ACCT ? `<div id="pushb">${pushHTML()}</div><div id="soon">${soonHTML()}</div><div>${muteHTML()}</div>` : `<div class="card"><h3>ادخل بحسابك</h3><p class="mute">بالحساب هتعرف لما حد يعلّق على منشورك، أو يعجبه، أو يقبلك في ترابيزة.</p><a class="btn" href="#account">سجّل دخول أو اعمل حساب</a></div>`}<div id="nw">${newsHTML()}</div></div></div>`;
if ("serviceWorker" in navigator)
  navigator.serviceWorker.addEventListener("message", e => {
    const g = e.data && e.data.go;
    if (typeof g === "string" && /^#[a-z]/.test(g)) location.hash = g;
  });
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  async amute(t) {
    const k = t.dataset.k,
      m = MUTED.includes(k) ? MUTED.filter(x => x !== k) : [...MUTED, k];
    try {
      await Backend.muteAlerts(m);
      MUTED = m;
      t.setAttribute("aria-checked", !m.includes(k));
    } catch (e) {
      toast(errM(e));
    }
  },
  async pushon() {
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        await pushState();
        askUI();
        if (PUSH === "blocked") toast("الإشعارات مقفولة من إعدادات المتصفح");
        return;
      }
      UI.push = "on";
      uiSave();
      await takePush();
      track("push_on", {});
      toast("تمام، الإشعارات هتوصلك على الجهاز ده");
      if (Backend.testPush) Backend.testPush().catch(() => {});
    } catch (e) {
      logErr(e);
      await dropPush();
      toast("مقدرناش نشغّل الإشعارات دلوقتي. جرّب بعد شوية.");
    }
    await pushState();
    askUI();
    emit("push", PUSH);
  },
  async pushoff() {
    UI.push = "off";
    uiSave();
    await dropPush();
    await pushState();
    askUI();
    toast("مش هنبعت إشعارات للجهاز ده");
  },
  pushlater() {
    UI.pushLater = Date.now() + 12096e5;
    uiSave();
    askUI();
  },
  async pushtest() {
    try {
      const r = await swReady(),
        s = await r.pushManager.getSubscription();
      await loadHealth();
      const was = HEALTH || {};
      if (!s || !(await Backend.testPush(s.endpoint, 10))) return toast("جرّبت كتير النهارده. جرّب تاني بكره.");
      UI.pushTry = { at: Date.now(), sent: was.sent_at || null, shown: was.shown_at || null };
      uiSave();
      HEALTH = { fail: null, sent_at: null, shown_at: null, ...was };
      toast("اقفل حدوتة دلوقتي. الإشعار هيوصلك بعد ١٠ ثواني.");
      askUI();
      for (const s of [15, 25, 42]) setTimeout(() => page() === "alerts" && loadHealth(), s * 1e3);
    } catch (e) {
      logErr(e);
      toast("مقدرناش نبعت الإشعار دلوقتي. جرّب بعد شوية.");
    }
  },
});
ON.alerts = openAlerts;
