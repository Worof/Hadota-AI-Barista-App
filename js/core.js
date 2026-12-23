/* The base every other file stands on: small helpers, the saved data, device settings, icons, page pieces and messages. Holds no feature. */
const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const f = (s, v = {}) => String(s).replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? "");
const A = x => (x && x.ar !== undefined ? x.ar : x);
const KEY = "hadota.users.v1";
const SID = Math.random().toString(36).slice(2, 10),
  HOLDOUT = 0.1;
/* A/B arm: 10% of accounts are a "control" group with no personalisation, so we can measure how much the learning really helps. Set HOLDOUT=0 to switch it off. */
const armOf = u => {
  if (!u.arm) {
    let h = 0;
    const k = u.name + "|" + u.createdAt;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    u.arm = h % 100 < HOLDOUT * 100 ? "control" : "learner";
  }
  return u.arm;
};
function track(name, props) {
  const u = me(),
    ev = { t: Date.now(), name, sid: SID, arm: u ? armOf(u) : null, props: props || {} };
  DB.log = [...(DB.log || []), ev].slice(-300);
  try {
    Backend.track && Backend.track(ev);
  } catch (e) {}
}
function ld() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.users) return d;
  } catch (e) {}
  return { users: {} };
}
let DB = ld(),
  cdb = null,
  uid = null,
  posts = [];
function sv() {
  DB.ts = Date.now();
  if (typeof ACCT !== "undefined" && ACCT && Backend.kind === "supabase" && me()) {
    clearTimeout(sv.t);
    sv.t = setTimeout(() => Backend.saveData(me()).catch(() => {}), 1200);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(DB));
  } catch (e) {}
  if (cdb && uid)
    cdb
      .doc("data/users/" + uid + "/profile")
      .set({ blob: JSON.stringify(DB) })
      .catch(() => {});
}
const me = () => (DB.current ? DB.users[DB.current] : null),
  nm = () => (me() ? esc(me().name) : "يا باشا"),
  rn = () => (me() ? me().name : "يا باشا");
/* he asks once whether to speak as to a man or a woman (u.g: "m" | "f"); gender.js turns his words feminine. What members wrote themselves is marked data-raw and never touched */
const gv = t => (me() && me().g === "f" ? fem(t) : t);
function signIn(n) {
  n = n
    .replace(/[\u0000-\u001f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
  if (!n) return false;
  const k = n.toLowerCase();
  DB.users[k] = DB.users[k] || { name: n, createdAt: Date.now(), history: [], model: newModel(12), bag: [] };
  DB.current = k;
  sv();
  return true;
}
(async () => {
  try {
    if (!window.claude) return;
    const u = await claude.use("user");
    uid = u && u.id ? await u.id() : null;
    cdb = await claude.use("db");
    if (cdb && uid) {
      const s = await cdb.doc("data/users/" + uid + "/profile").get();
      if (s.exists) {
        const c = JSON.parse(s.data().blob);
        if ((c.ts || 0) > (DB.ts || 0)) {
          DB = c;
          try {
            localStorage.setItem(KEY, JSON.stringify(DB));
          } catch (e) {}
          render();
        }
      }
    }
  } catch (e) {}
})();
/* ---- device settings (theme, text size, sound): remembered between visits ---- */
const UIK = "hadota.ui";
let UI = {};
try {
  UI = JSON.parse(localStorage.getItem(UIK)) || {};
} catch (e) {}
const uiSave = () => {
  try {
    localStorage.setItem(UIK, JSON.stringify(UI));
  } catch (e) {}
};
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
};
if (UI.theme) document.documentElement.dataset.theme = UI.theme;
if (UI.big) document.body.classList.add("big");
/* ---- one line-icon set, drawn for this app ---- */
const IP = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.200a3 3 0 0 1 0 5.600M18 14.500c2 .8 3 2.700 3 5.500"/>',
  bag: '<path d="M7 4h10l1 4c1.200 4 1.200 8-.5 12h-11C4.800 16 4.800 12 6 8zM7 8h10"/><ellipse cx="12" cy="14" rx="2.200" ry="3"/><path d="M12 11c-.8 2 .8 4 0 6"/>',
  book: '<path d="M12 6c-2-1.500-5-2-8-1.500v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6zM12 6v13.500"/>',
  pot: '<path d="M9 8h8l-1 3.500c1.800 1.500 2.500 3.500 2 6L17 20H9l-1-2.500c-.5-2.500.2-4.500 2-6zM9.500 10 2 6M11.500 5c-1-1 1-1.700 0-3M14.500 5c-1-1 1-1.700 0-3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3-7 8-7s8 2.500 8 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  muted: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  heart: '<path d="M12 20C5 15 3 11.500 3.500 8.500 4.200 4.500 9.500 3.500 12 7.500c2.500-4 7.800-3 8.500 1 .5 3-1.500 6.500-8.500 11.500z"/>',
  talk: '<path d="M4 5h16v11h-8l-5 4v-4H4z"/>',
  repeat: '<path d="M5 11V8.500A2.500 2.500 0 0 1 7.500 6H18M15 3l3 3-3 3M19 13v2.500a2.500 2.500 0 0 1-2.500 2.500H6M9 21l-3-3 3-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10" r="1.600"/><path d="m4 18 5.500-5 3.500 3 3-2.500 5 4"/>',
  film: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-3.500v9L15 13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V21"/>',
  back: '<path d="m9 5 7 7-7 7"/>',
  go: '<path d="m15 5-7 7 7 7"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  chart: '<path d="M4 4v16h16M8 15l4-5 3 3 5-6"/>',
  share: '<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v8h14v-8"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  hot: '<path d="M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 11.500h1.500a2.500 2.500 0 0 1 0 5H17M9 7c-1.200-1.300 1.200-2.200 0-4M13 7c-1.200-1.300 1.200-2.200 0-4"/>',
  iced: '<path d="M6 8h12l-1.500 13h-9zM5 8h14M13 8l2-6M9 12h3v3H9zM12.500 15.500h3v3h-3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  star: '<path d="m12 2.500 2.900 6.100 6.700.8-4.900 4.600 1.300 6.600-6-3.300-6 3.300 1.300-6.600L2.400 9.400l6.700-.8z"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>',
  up: '<path d="M7 11v9H4v-9zM7 11l4-7c1.700 0 2.500 1.200 2.200 2.800L12.500 10H19a1.800 1.800 0 0 1 1.700 2.200l-1.500 6.300A2 2 0 0 1 17.200 20H7"/>',
  down1:
    '<path d="M7 13V4H4v9zM7 13l4 7c1.700 0 2.500-1.200 2.200-2.800L12.500 14H19a1.800 1.800 0 0 0 1.700-2.200l-1.500-6.300A2 2 0 0 0 17.200 4H7"/>',
  down: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IP[n]}</svg>`;
const backTo = (href, label, at = "") => `<a class="back" href="${href}" ${at}>${ic("back")}${label}</a>`;
const FACE = '<span class="face" data-h></span>';
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const page = () => (location.hash || "#home").slice(1).split("/")[0];
const lab = (q, o) => (o.key ? o.key.split(".").reduce((a, k) => a && a[k], T) : A(o.label));
/* a place for Hadota to stand (hadota.js puts the one living character in it) */
const SPOT = '<div class="hs" data-h></div><div class="floor" aria-hidden="true"></div>';
const stage = (cls = "", line = "") =>
  `<aside class="stage room ${cls}" aria-label="${T.hadota.alt}"><div class="bub" id="hb" aria-live="polite">${gv(line)}</div>${SPOT}</aside>`;
const split = (main, side = stage(), cls = "") => `<div class="split ${cls}"><div>${main}</div>${side}</div>`;
const head = (t, sub = "", act = "") => `<div class="ph"><div><h2>${t}</h2>${sub ? `<p class="lead">${sub}</p>` : ""}</div>${act}</div>`;
const wide = () => matchMedia("(min-width:1024px)").matches;
const lvl = (k, i) => T.result.levels[k][i];
/* V.name draws the page #name. ON.name runs after it is drawn. ACT.name answers a button. A feature adds its own; nothing here changes */
const V = {},
  ON = {},
  ACT = {};
/* places on a page where a feature may add something of its own: PLUG.home.push(() => html). "more" takes [link, icon, label, count, 1 = among the tools], "context" is for the chat */
const PLUG = { home: [], ask: [], recipe: [], brew: [], bean: [], more: [], context: [] },
  plug = (k, ...a) => PLUG[k].map(fn => fn(...a)).join("");
/* news between features: on("rated", fn), emit("rated", cup). Names: auth, ready (the saved data has come), push (this device's notifications changed), blend, cooked, drank, rated; "recipe" (a new recipe before it is saved, may be changed)
   and "opinion" ({e, tags, acts}: what was said about a cup, and the list of what he will do about it, which may be added to) */
const BUS = {},
  on = (k, fn) => {
    (BUS[k] = BUS[k] || []).push(fn);
  },
  emit = (k, v) => {
    for (const fn of BUS[k] || [])
      try {
        fn(v);
      } catch (e) {
        logErr(e);
      }
  };
let ACCT = null;
const tid = () => location.hash.split("/")[1] || "";
/* what the user sees; the technical cause goes to the console for the developer */
const errMsg = e => {
  const m = String((e && e.message) || e),
    code = String((e && e.code) || ""),
    all = code + " " + m;
  logErr(e);
  return /table_full/.test(m)
    ? "الترابيزة كملت."
    : /confirm-email/.test(m)
      ? "بعتنالك إيميل تأكيد. افتحه ودوس على الرابط، وبعدين سجّل دخول."
      : /Invalid login/i.test(m)
        ? "الإيميل أو كلمة السر غلط."
        : /already registered/i.test(m)
          ? "الإيميل ده ليه حساب بالفعل. دوس «عندي حساب»."
          : /password/i.test(m)
            ? "كلمة السر ضعيفة. اكتب ٨ حروف على الأقل."
            : /valid(ate)?.*email|email.*invalid/i.test(m)
              ? "الإيميل مش مكتوب صح."
              : /rate limit|429/i.test(all)
                ? "محاولات كتير ورا بعض. استنى دقيقة وجرّب تاني."
                : /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m)
                  ? "مفيش اتصال. اتأكد من النت وجرّب تاني."
                  : /PGRST|42P01|42703|42883|schema cache|could not find/i.test(all)
                    ? "الحكواتية فيها عطل عندنا دلوقتي. جرّب بعد شوية."
                    : /no-server|no-preview-db|no-account/.test(m)
                      ? "مش قادرين نوصل للحكواتية دلوقتي. أعد تحميل الصفحة وجرّب تاني."
                      : /row-level|permission|policy|42501/i.test(all)
                        ? "مش مسموحلك تعمل ده."
                        : "حصلت مشكلة. جرّب تاني.";
};
function toast(m) {
  const e = $("#toast");
  e.textContent = m;
  e.classList.remove("hide");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.add("hide"), 3200);
}
function cp(t) {
  const no = () => toast("المتصفح منع النسخ. جرّب تاني.");
  try {
    navigator.clipboard.writeText(t).then(() => toast("اتنسخت. الصقها وابعتها."), no);
  } catch (e) {
    no();
  }
}
/* ---- helpers ---- */
const uid2 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const rid = e => e.id || (e.id = String(e.at));
const findE = id => {
  const u = me();
  return u ? u.history.find(e => rid(e) === id) : null;
};
const dstr = ts => new Date(ts).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
const tstr = ts => new Date(ts).toLocaleString("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const beanName = id => {
  const b = BEANS.find(x => x.id === id);
  return b ? A(b.name) : id;
};
const errM = e => {
  const m = String((e && e.message) || e);
  return /table-create-no-id|post-create-no-id/.test(m)
    ? "قاعدة البيانات ما أكدتش حفظ العملية، فمش هنعرضها كنجاح. جرّب مرة تانية."
    : /media-too-big/.test(m)
      ? "الصورة كبيرة على المعاينة. جرّب صورة أصغر."
      : /video-unsupported/.test(m)
        ? "الفيديو مش مدعوم في المعاينة (شغّال على النسخة المنشورة)."
        : /not-member/.test(m)
          ? "الأعضاء بس يقدروا يصوّتوا."
          : /repost_private/.test(m)
            ? "مينفعش تعيد نشر منشور ترابيزة برّا الترابيزة."
            : /duplicate key|already exists|23505/.test(m)
              ? "انت بعت الطلب ده قبل كده."
              : errMsg(e);
};
function shrink(file, max, q) {
  return new Promise((ok, no) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)),
        c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(
        b => {
          URL.revokeObjectURL(url);
          b ? ok(b) : no(new Error("shrink"));
        },
        "image/jpeg",
        q,
      );
    };
    img.onerror = () => no(new Error("shrink"));
    img.src = url;
  });
}
