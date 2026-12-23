/* El Hakawateya: tables, chat, posts and comments. */
let TB = [],
  MS = [];
const mine = t => ACCT && t.members.some(m => m.id === ACCT.id);
const TOPICS = [
  "هيل",
  "تركي",
  "كولد برو",
  "إسبريسو",
  "V60",
  "فرنش بريس",
  "يرجاتشيف",
  "كولومبيا",
  "مستكة",
  "قرفة",
  "تحويجة",
  "كابتشينو",
  "لاتيه",
  "فلات وايت",
  "موكا",
  "تحميص",
  "طحن",
  "حموضة",
  "أرابيكا",
  "روبوستا",
  "كراميل",
  "شوكولاتة",
  "فانيليا",
  "سادة",
  "كبّينج",
];
let TP = [],
  FT = "";
const chall = () =>
  `<div class="warn">${ic("pot")}<div><b>${T.community.challenge.title}</b><p>${T.community.challenges[Math.floor(Date.now() / 6048e5) % T.community.challenges.length]}</p></div></div>`;
const setupCard = () =>
  split(
    `${head(T.nav.community, T.community.tagline)}<div class="stack"><div class="card empty"><h3>الحكواتية مش متاحة دلوقتي</h3><p class="mute">مش قادرين نوصل للترابيزات والمنشورات. اتأكد من النت وأعد تحميل الصفحة. خلطاتك ووصفاتك شغالة عادي.</p><a class="btn" href="#ask">اعمل خلطة</a></div>${chall()}</div>`,
  );
let COMMUNITY_ERRORS = {};
const communityErrorsHTML = () =>
  Object.values(COMMUNITY_ERRORS)
    .map(m => "<p>" + esc(m) + "</p>")
    .join("");
const communityStatus = () =>
  '<div id="community-errors" class="card warn ' +
  (Object.keys(COMMUNITY_ERRORS).length ? "" : "hide") +
  '" role="alert">' +
  communityErrorsHTML() +
  "</div>";
function updateCommunityErrors() {
  const el = $("#community-errors");
  if (!el) return;
  el.innerHTML = communityErrorsHTML();
  el.classList.toggle("hide", Object.keys(COMMUNITY_ERRORS).length === 0);
}
function showCommunityError(key, e) {
  const message = errMsg(e);
  COMMUNITY_ERRORS[key] = message;
  if ($("#community-errors")) updateCommunityErrors();
  else toast(message);
}
function clearCommunityError(key) {
  if (COMMUNITY_ERRORS[key]) {
    delete COMMUNITY_ERRORS[key];
    updateCommunityErrors();
  }
}
const tx = t => t.title + " " + (t.vibe || "");
const topicsLocal = () =>
  TOPICS.map(w => ({ word: w, n: TB.filter(t => tx(t).includes(w)).reduce((a, t) => a + 1 + t.n, 0) }))
    .filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 10);
const taste = () => {
  const u = me(),
    h = u && u.history.length ? u.history[u.history.length - 1] : null;
  if (!h) return [];
  const a = h.answers || {},
    nn = [
      A(drinkById(h.drink).name),
      ...many(a, "flavor").map(x => {
        const o = FLAVORS.find(y => y.id === x);
        return o ? A(o.name) : "";
      }),
    ];
  return nn
    .join(" ")
    .split(/\s+/)
    .filter(w => w.length > 2);
};
const scoreT = t => taste().filter(w => tx(t).includes(w)).length;
const tph = () =>
  TP.length
    ? `<div class="tags">` +
      TP.map(
        x =>
          `<button class="tag ${FT === x.word ? "on" : ""}" data-a="tf" data-w="${esc(x.word)}" aria-pressed="${FT === x.word}">${esc(x.word)} <small>${x.n}</small></button>`,
      ).join("") +
      (FT ? `<button class="tag" data-a="tf" data-w="">الكل</button>` : "") +
      "</div>"
    : "";
const loadTopics = () => {
  if (!Backend.topics) return;
  Backend.topics()
    .then(r => {
      TP = r;
      const p = $("#tp");
      if (p) p.innerHTML = tph();
    })
    .catch(() => {});
};
const HUES = ["#3f4a2b", "#b8322a", "#8a4b22", "#7b6554", "#2a170d"];
const avatar = (n, id) =>
  `<span class="av" aria-hidden="true" style="background:${HUES[[...String(id || n)].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length]}">${esc([...String(n || "؟")][0] || "؟")}</span>`;
const seatDots = t =>
  `<div class="seats" aria-hidden="true">${Array.from({ length: t.cap }, (_, i) => `<i class="${i < t.n ? "f" : ""}"></i>`).join("")}</div>`;
const reqBtns = t =>
  t.myReq === "pending"
    ? `<p>طلبك مستني موافقة كل الأعضاء.</p><button class="btn alt sm" data-a="creq" data-id="${t.id}">الغي الطلب</button>`
    : t.myReq === "rejected"
      ? `<p>الطلب اترفض.</p><button class="btn alt sm" data-a="creq" data-id="${t.id}">امسح الطلب</button>`
      : `<button class="btn sm" data-a="rjoin" data-id="${t.id}" ${t.cap - t.n > 0 ? "" : "disabled"}>اطلب الانضمام</button>`;
const tcard = t => {
  const m = mine(t),
    free = t.cap - t.n;
  return `<div class="card tcard"><h3 data-raw>${esc(t.title)}</h3><span class="mute">${[t.vibe, t.when].filter(Boolean).map(esc).join("، ")}</span>${!m && scoreT(t) > 0 ? ` <span class="tag">قريبة من ذوقك</span>` : ""}${seatDots(t)}<p>${free > 0 ? (free === 1 ? "فاضل مكان واحد" : "فاضل " + free + " أماكن") + " من " + t.cap : "الترابيزة كاملة"}</p>
${m ? `<p class="mute">${t.members.map(x => esc(x.name)).join("، ")}</p>${t.pending.length ? `<p><span class="dot">${t.pending.length}</span> طلب انضمام مستني ردك</p>` : ""}<div class="acts"><a class="btn sm" href="#table/${t.id}">افتح الترابيزة</a><button class="btn alt sm" data-a="leave" data-id="${t.id}">سيب الترابيزة</button></div>` : reqBtns(t)}
${t.host === ACCT.id ? `<button class="btn alt sm danger" data-a="rmtable" data-id="${t.id}">امسح الترابيزة</button>` : ""}</div>`;
};
const tsec = (h, l) => (l.length ? `<section class="sec"><h3>${h}</h3><div class="grid">${l.map(tcard).join("")}</div></section>` : "");
const tl = () => {
  const ok = t => !FT || tx(t).includes(FT),
    open = TB.filter(t => !mine(t) && t.cap - t.n > 0 && ok(t)).sort((a, b) => scoreT(b) - scoreT(a) || b.cap - b.n - (a.cap - a.n)),
    my = TB.filter(mine),
    full = TB.filter(t => !mine(t) && t.cap - t.n <= 0 && ok(t));
  return TB.length
    ? tsec("ترابيزاتك", my) +
        tsec("ترابيزات تقدر تنضم ليها", open) +
        (open.length
          ? ""
          : `<p class="mute" style="margin-top:.6rem">${FT ? "مفيش ترابيزات مفتوحة عن «" + esc(FT) + "». افتح انت واحدة!" : "مفيش ترابيزات مفتوحة دلوقتي. افتح انت واحدة!"}</p>`) +
        tsec("كاملة", full)
    : `<div class="card empty"><h3>لسه مفيش ترابيزات</h3><p class="mute">افتح أول واحدة وصحابك هينضموا ليك.</p></div>`;
};
let LASTT = "",
  CT = "feed",
  TT = "chat",
  TBK = "",
  FEED = [],
  FS = { table: null },
  FW = null,
  CMW = {},
  OC = {},
  CM = {},
  PF = null,
  PICK = "image",
  SUB = {};
const msgsHTML = () =>
  MS.length
    ? MS.map(
        m =>
          `<div class="m ${m.uid === ACCT.id ? "me" : ""}"><small>${m.uid === ACCT.id ? "" : esc(m.name) + "، "}${new Date(m.at).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" })}</small><span data-raw>${esc(m.text)}</span>${flagBtn("message", m.id, m.uid, m.name)}</div>`,
      ).join("")
    : `<p class="mute" style="margin:auto">لسه مفيش كلام. ابدأ انت.</p>`;
const body1 = x =>
  `${x.text ? `<p class="ptxt">${esc(x.text)}</p>` : ""}${x.mediaUrl ? (x.mediaType === "video" ? `<video src="${esc(x.mediaUrl)}" controls preload="metadata" class="pmed"></video>` : `<img src="${esc(x.mediaUrl)}" class="pmed" alt="صورة من المنشور" loading="lazy">`) : ""}`;
const cmList = id =>
  (CM[id] || [])
    .map(c => `<div class="cm"><b>${esc(c.name)}</b> <small>${tstr(c.at)}</small>${flagBtn("comment", c.id, c.uid, c.name)}<br>${esc(c.text)}</div>`)
    .join("") || `<p class="mute">لسه مفيش تعليقات.</p>`;
const cmBox = id =>
  `<div class="cms"><div id="cl-${id}">${cmList(id)}</div><div class="crow"><input type="text" id="ci-${id}" maxlength="500" placeholder="اكتب تعليق" aria-label="تعليق"><button class="btn sm" data-a="pcsend" data-id="${id}">ابعت</button></div></div>`;
const postHTML = p => {
  const o = p.repostOf;
  return `<article class="card pst" id="po-${p.id}"><div class="phd">${avatar(p.name, p.uid)}<div><b>${esc(p.name)}</b><small>${tstr(p.at)}${p.table ? "، للترابيزة بس" : ""}</small></div>${flagBtn("post", p.id, p.uid, p.name, "end")}</div>${o ? (o.missing ? `<p class="mute">أعاد نشر منشور اتمسح</p>` : `<p class="mute">أعاد النشر</p><div class="quote"><b>${esc(o.name)}</b>${body1(o)}</div>`) : ""}${body1(p)}
<div class="pact"><button class="pb ${p.liked ? "on" : ""}" data-a="plike" data-id="${p.id}" aria-label="لايك" aria-pressed="${p.liked}">${ic("heart")}${p.likes}</button><button class="pb" data-a="pcm" data-id="${p.id}" aria-label="تعليقات" aria-expanded="${!!OC[p.id]}">${ic("talk")}${p.comments}</button><button class="pb" data-a="prepost" data-id="${p.id}" aria-label="إعادة نشر">${ic("repeat")}${p.reposts}</button>${ACCT && p.uid === ACCT.id ? `<button class="pb end" data-a="pdel" data-id="${p.id}" aria-label="امسح المنشور">${ic("trash")}</button>` : ""}</div>${OC[p.id] ? cmBox(p.id) : ""}</article>`;
};
const feedHTML = () =>
  FEED.length
    ? FEED.map(postHTML).join("")
    : `<div class="empty"><h3>لسه مفيش منشورات</h3><p class="mute">اكتب أول واحد: وصفة، سؤال، أو صورة فنجانك.</p></div>`;
function updF(force) {
  const fd = $("#fd");
  if (!fd) return;
  const a = document.activeElement;
  if (
    !force &&
    ((fd.contains(a) && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) || [...fd.querySelectorAll("input,textarea")].some(i => i.value))
  )
    return;
  fd.innerHTML = feedHTML();
}
function patchPost(id) {
  const p = FEED.find(x => x.id === id),
    el = $("#po-" + id);
  if (p && el) el.outerHTML = postHTML(p);
}
function updC(id) {
  const l = $("#cl-" + id);
  if (l) l.innerHTML = cmList(id);
}
const composer =
  tbl => `<div class="card compose"><textarea id="pt" rows="2" maxlength="1000" placeholder="${tbl ? "اكتب حاجة للترابيزة" : "شارك فكرة أو وصفة أو سؤال"}" aria-label="منشور جديد"></textarea><div id="pv" class="mute"></div>
<div class="crow"><button class="pb" data-a="pimg" aria-label="ضيف صورة">${ic("photo")}</button><button class="pb" data-a="pvid" aria-label="ضيف فيديو">${ic("film")}</button>${tbl ? `<span style="flex:1"></span>` : `<select id="pa" aria-label="مين يشوف المنشور">${paOpts()}</select>`}<button class="btn sm" data-a="ppost" data-t="${tbl || ""}">انشر</button></div><input type="file" id="pfile" class="hide"></div>`;
const paOpts = () =>
  `<option value="">للكل</option>${TB.filter(mine)
    .map(t => `<option value="${t.id}" data-raw>ترابيزة: ${esc(t.title)}</option>`)
    .join("")}`;
const tabs = (cur, list, act) =>
  `<div class="tabs" role="group">${list.map(([k, l]) => `<button class="tab ${cur === k ? "on" : ""}" data-a="${act}" data-t="${k}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
let NT = false;
function newTable() {
  return `<details class="card" id="nt" ${NT || !TB.length || wide() ? "open" : ""}><summary>افتح ترابيزة جديدة</summary><label class="fl" for="tt">اسم الترابيزة</label><input type="text" id="tt" maxlength="60" placeholder="مثلاً: تركي بالهيل"><label class="fl" for="tv">نوع القعدة</label><select id="tv"><option>قعدة هادية</option><option>قهوة مختصة</option><option>تذوق وكبّينج</option><option>تركي وتحويجة</option><option>شباب وألعاب</option></select><label class="fl" for="tw">الميعاد</label><input type="text" id="tw" maxlength="60" placeholder="مثلاً: الخميس 9 مساءً"><label class="fl" for="tc">عدد الأماكن</label><select id="tc">${[2, 3, 4, 5, 6, 8, 10, 12].map(n => `<option ${n === 6 ? "selected" : ""}>${n}</option>`).join("")}</select><button class="btn" data-a="mk">افتح الترابيزة</button></details>`;
}
V.community = () => {
  const C = T.community;
  if (Backend.kind === "local" || (ACCT && ACCT.id === "local")) return setupCard();
  if (!ACCT)
    return split(
      `${head(T.nav.community, C.tagline)}<div class="stack"><div class="card empty"><h3>ادخل بحسابك</h3><p class="mute">الحساب بيخلي باقي الأعضاء يعرفوا اسمك لما تنشر أو تقعد على ترابيزة.</p><a class="btn" href="#account">سجّل دخول أو اعمل حساب</a></div>${chall()}</div>`,
    );
  const ct = tabs(
    CT,
    [
      ["feed", "آخر الأخبار"],
      ["tables", "الترابيزات"],
    ],
    "ctab",
  );
  return `${communityStatus()}${head(T.nav.community)}<div class="pushask">${askPush()}</div><div class="split">${
    CT === "feed"
      ? `<div>${ct}${composer(null)}<div class="sm-only" style="margin-top:1rem">${chall()}</div><div id="fd">${feedHTML()}</div></div><aside class="lg sticky"><div class="stack">${chall()}<div><h3>ترابيزاتك</h3><div id="myt">${myTables()}</div></div></div></aside>`
      : `<div>${ct}<div class="sm-only" style="margin-bottom:1.500rem">${wide() ? "" : newTable()}</div><div id="tp">${tph()}</div><div id="tl">${tl()}</div></div><aside class="lg sticky">${wide() ? newTable() : ""}</aside>`
  }</div>`;
};
const myTables = () => {
  const l = TB.filter(mine);
  return l.length
    ? `<div class="list">${l.map(t => `<a class="rrow" href="#table/${t.id}"><span><b data-raw>${esc(t.title)}</b><span class="mute">${t.n} من ${t.cap}</span></span>${t.pending.length ? `<span class="dot">${t.pending.length}</span>` : ""}<span class="chev">${ic("go")}</span></a>`).join("")}</div>`
    : `<div class="card"><p class="mute">لسه مش قاعد على ترابيزة.</p><button class="btn alt sm" data-a="ctab" data-t="tables">شوف الترابيزات</button></div>`;
};
const mpInner = t =>
  `<h3>الأعضاء (${t.n} من ${t.cap})</h3><div class="list">${t.members.map(m => `<div class="row">${avatar(m.name, m.id)}<span>${esc(m.name)}</span>${m.id === t.host ? `<span class="n">صاحب الترابيزة</span>` : ""}</div>`).join("")}</div><section class="sec"><h3>طلبات الانضمام</h3><p class="mute">أي حد جديد لازم كل الأعضاء يوافقوا عليه.</p>${
    t.pending.length
      ? t.pending
          .map(r => {
            const yes = Object.values(r.votes).filter(v => v === true).length,
              my = r.votes[ACCT.id];
            return `<div class="card"><div class="phd">${avatar(r.name, r.uid)}<div><b>${esc(r.name)}</b><small>وافق ${yes} من ${t.n}</small></div></div>${my === undefined ? `<div class="acts" style="margin-top:.8rem"><button class="btn sm" data-a="vote" data-id="${t.id}" data-u="${r.uid}" data-v="1">أوافق</button><button class="btn alt sm" data-a="vote" data-id="${t.id}" data-u="${r.uid}" data-v="0">أرفض</button></div>` : `<p class="mute">${my ? "انت وافقت." : "انت رفضت."}</p>`}</div>`;
          })
          .join("")
      : `<p class="mute">مفيش طلبات دلوقتي.</p>`
  }</section>`;
const tableHead = t => `<h2 data-raw>${esc(t.title)}</h2><p class="mute" data-raw>${[t.vibe, t.when].filter(Boolean).map(esc).join("، ")}</p>`;
const tside = t =>
  `<h3>${t.n} من ${t.cap} قاعدين</h3>${seatDots(t)}${t.members.map(m => `<div class="phd" style="margin-top:.750rem">${avatar(m.name, m.id)}<div><b>${esc(m.name)}</b>${m.id === t.host ? `<small>صاحب الترابيزة</small>` : ""}</div></div>`).join("")}`;
V.table = () => {
  if (!ACCT) return V.community();
  const t = TB.find(x => x.id === tid()),
    back = backTo("#community", "الترابيزات", 'data-a="ctab" data-t="tables"'),
    status = communityStatus();
  if (!t) {
    TBK = "n";
    return split(`${back}${status}<p class="mute">بندوّر على الترابيزة…</p>`);
  }
  const hd = `<div id="th" class="ph"><div>${tableHead(t)}</div></div>`;
  if (!mine(t)) {
    TBK = "o";
    return split(
      `${back}${status}${hd}${seatDots(t)}<div class="card"><h3>الترابيزة دي للأعضاء بس</h3><p class="mute">الشات والمنشورات بيظهروا للأعضاء. ابعت طلب انضمام، ولما كل الأعضاء يوافقوا هتقعد معاهم.</p>${reqBtns(t)}</div>`,
    );
  }
  TBK = "m";
  const body =
    TT === "chat"
      ? `<div class="chat" id="msgs">${msgsHTML()}</div><div class="crow"><textarea id="mi" rows="1" maxlength="500" placeholder="اكتب رسالتك" aria-label="رسالتك"></textarea><button class="btn" data-a="sendm">ابعت</button></div>`
      : TT === "feed"
        ? `${composer(t.id)}<div id="fd">${feedHTML()}</div>`
        : `<div id="mp">${mpInner(t)}</div>`;
  return `${back}${status}${hd}<div class="split"><div>${tabs(
    TT,
    [
      ["chat", "الشات"],
      ["feed", "المنشورات"],
      ["members", `الأعضاء${t.pending.length ? ` <span class="dot">${t.pending.length}</span>` : ""}`],
    ],
    "ttab",
  )}${body}</div><aside class="lg card sticky" id="tha">${tside(t)}</aside></div>`;
};

/* subscriptions: one slot per kind, so re-subscribing one never kills another */
function sub(k, un) {
  SUB[k] && SUB[k]();
  SUB[k] = un;
}
function unsubAll() {
  Object.values(SUB).forEach(u => u && u());
  SUB = {};
  Object.values(CMW).forEach(u => u && u());
  CMW = {};
  OC = {};
  FW && FW();
  FW = null;
}
const watchT = () =>
  sub(
    "t",
    Backend.watchTables(
      l => {
        clearCommunityError("tables");
        TB = l;
        if (page() === "table") {
          const t = TB.find(x => x.id === tid()),
            key = t ? (mine(t) ? "m" : "o") : "n";
          if (key !== TBK) {
            render();
            return;
          }
          if (t) {
            const h = $("#th");
            if (h) h.innerHTML = `<div>${tableHead(t)}</div>`;
            const mp = $("#mp");
            if (mp) mp.innerHTML = mpInner(t);
          }
        }
        const e = $("#tl");
        if (e) e.innerHTML = tl();
        const my = $("#myt");
        if (my) my.innerHTML = myTables();
        const ta = $("#tha");
        if (ta && page() === "table") {
          const t = TB.find(x => x.id === tid());
          if (t) ta.innerHTML = tside(t);
        }
        if (!Backend.topics) TP = topicsLocal();
        const pp = $("#tp");
        if (pp) pp.innerHTML = tph();
        const sel = $("#pa");
        if (sel && page() === "community") {
          const v = sel.value;
          sel.innerHTML = paOpts();
          sel.value = v;
        }
      },
      e => showCommunityError("tables", e),
    ),
  );
const watchM = () =>
  sub(
    "m",
    Backend.watchMessages(
      tid(),
      l => {
        clearCommunityError("messages");
        MS = l;
        const e = $("#msgs");
        if (e) {
          const at = !e.dataset.r || e.scrollTop + e.clientHeight >= e.scrollHeight - 40;
          e.dataset.r = 1;
          e.innerHTML = msgsHTML();
          if (at) e.scrollTop = e.scrollHeight;
        }
      },
      e => showCommunityError("messages", e),
    ),
  );
const watchF = scope => {
  FS = scope;
  FW && FW();
  FW = Backend.watchFeed(
    scope,
    l => {
      clearCommunityError("feed");
      FEED = l;
      updF();
    },
    e => showCommunityError("feed", e),
  );
};
document.addEventListener("change", async e => {
  if (e.target.id !== "pfile" || !e.target.files[0]) return;
  const f0 = e.target.files[0];
  if (PICK === "video") {
    if (f0.size > 15 * 1024 * 1024) {
      toast("الفيديو أكبر من ١٥ ميجا");
      return;
    }
    PF = { blob: f0, kind: "video" };
    $("#pv").textContent = "فيديو: " + f0.name;
    return;
  }
  try {
    const pv = Backend.kind === "preview",
      b = await shrink(f0, pv ? 640 : 1280, pv ? 0.6 : 0.82);
    PF = { blob: b, kind: "image" };
    $("#pv").innerHTML = `<img src="${URL.createObjectURL(b)}" class="pmed" alt="">`;
  } catch (x) {
    toast("مقدرتش أفتح الصورة دي");
  }
});
function pickFile(kind) {
  const i = $("#pfile");
  if (!i) return;
  PICK = kind;
  i.accept = kind === "video" ? "video/*" : "image/*";
  i.value = "";
  i.click();
}

/* ---- one post on its own page (where a notification leads) ---- */
V.post = () => {
  if (!ACCT) return V.community();
  const id = tid();
  if (FEED.length !== 1 || FEED[0].id !== id) FEED = FEED.filter(p => p.id === id);
  return split(
    `${backTo("#community", T.nav.community)}${communityStatus()}<div id="fd">${FEED.length ? feedHTML() : `<p class="mute">بنجيب المنشور…</p>`}</div>`,
  );
};
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  tf(t) {
    FT = t.dataset.w;
    const l = $("#tl");
    if (l) l.innerHTML = tl();
    const p = $("#tp");
    if (p) p.innerHTML = tph();
  },
  seed(t) {
    const i = $("#tt");
    if (i) {
      i.value = t.dataset.w + " ";
      i.focus();
    }
  },
  async mk() {
    const t = $("#tt").value.trim();
    if (t.length < 2) {
      $("#tt").focus();
      return;
    }
    try {
      const id = await Backend.create({ title: t, vibe: $("#tv").value, when: $("#tw").value.trim(), cap: +$("#tc").value });
      if (!id) throw new Error("table-create-no-id");
      $("#tt").value = "";
      clearCommunityError("tables");
      TT = "feed";
      LASTT = id;
      location.hash = "#table/" + id;
      toast("الترابيزة اتفتحت");
    } catch (e) {
      toast(errMsg(e));
    }
  },
  async rmtable(t) {
    if (!confirm(gv("تمسح الترابيزة؟"))) return;
    try {
      await Backend.remove(t.dataset.id);
      watchT();
    } catch (e) {
      toast(errMsg(e));
    }
  },
  async sendm() {
    const v = ($("#mi").value || "").trim();
    if (!v) return;
    $("#mi").value = "";
    try {
      await Backend.say(tid(), v.slice(0, 500));
      watchM();
    } catch (e) {
      toast(errM(e));
    }
  },
  ctab(t) {
    CT = t.dataset.t || CT;
    if (page() === "community") render();
  },
  ttab(t) {
    TT = t.dataset.t;
    render();
  },
  async rjoin(t) {
    try {
      await Backend.request(t.dataset.id);
      toast("الطلب اتبعت. لازم كل الأعضاء يوافقوا عليه.");
      track("join_requested", {});
      watchT();
    } catch (e) {
      toast(errM(e));
    }
  },
  async creq(t) {
    try {
      await Backend.cancelRequest(t.dataset.id);
      watchT();
    } catch (e) {
      toast(errM(e));
    }
  },
  async vote(t) {
    const tb = TB.find(x => x.id === t.dataset.id),
      req = tb && tb.pending.find(r => r.uid === t.dataset.u);
    if (!req) return;
    try {
      await Backend.vote(tb.id, req, t.dataset.v === "1");
      track("join_vote", { approve: t.dataset.v === "1" });
      watchT();
    } catch (e) {
      toast(errM(e));
    }
  },
  async leave(t) {
    try {
      await Backend.leave(t.dataset.id);
      watchT();
    } catch (e) {
      toast(errM(e));
    }
  },
  pimg() {
    pickFile("image");
  },
  pvid() {
    pickFile("video");
  },
  async ppost(t) {
    const txt = ($("#pt").value || "").trim(),
      tbl = t.dataset.t || ($("#pa") ? $("#pa").value : "") || null;
    if (!txt && !PF) {
      toast("اكتب حاجة أو اختار صورة أو فيديو");
      return;
    }
    try {
      const postId = await Backend.post({ text: txt, table: tbl, file: PF && PF.blob, kind: PF && PF.kind });
      if (!postId) throw new Error("post-create-no-id");
      track("post_created", { table: !!tbl, media: PF ? PF.kind : null });
      $("#pt").value = "";
      PF = null;
      const pv = $("#pv");
      if (pv) pv.textContent = "";
      if (tbl && page() === "community") {
        TT = "feed";
        LASTT = tbl;
        location.hash = "#table/" + tbl;
        toast("اتنشر في الترابيزة، وفتحنا منشوراتها");
      } else {
        watchF({ table: tbl || null });
        toast(tbl ? "اتنشر في الترابيزة" : "اتنشر");
      }
    } catch (e) {
      toast(errM(e));
    }
  },
  async plike(t) {
    const p = FEED.find(x => x.id === t.dataset.id);
    if (!p) return;
    const was = p.liked;
    p.liked = !was;
    p.likes += was ? -1 : 1;
    patchPost(p.id);
    try {
      await (was ? Backend.unlike : Backend.like)(p.id);
    } catch (e) {
      toast(errM(e));
      watchF(FS);
    }
  },
  pcm(t) {
    const id = t.dataset.id;
    if (OC[id]) {
      delete OC[id];
      CMW[id] && CMW[id]();
      delete CMW[id];
    } else {
      OC[id] = 1;
      CMW[id] = Backend.watchComments(id, l => {
        CM[id] = l;
        updC(id);
      });
    }
    patchPost(id);
  },
  async pcsend(t) {
    const id = t.dataset.id,
      i = $("#ci-" + id),
      v = ((i && i.value) || "").trim();
    if (!v) return;
    try {
      await Backend.comment(id, v.slice(0, 500));
      i.value = "";
      track("comment_created", {});
    } catch (e) {
      toast(errM(e));
    }
  },
  async prepost(t) {
    const p = FEED.find(x => x.id === t.dataset.id);
    if (!p) return;
    const src = p.repostOf && !p.repostOf.missing ? p.repostOf.id : p.id;
    try {
      await Backend.post({ text: "", table: p.table || null, repostOf: src });
      track("repost", {});
      watchF(FS);
      toast("اتعاد نشره");
    } catch (e) {
      toast(errM(e));
    }
  },
  async pdel(t) {
    if (!confirm(gv("تمسح المنشور؟"))) return;
    try {
      await Backend.deletePost(t.dataset.id);
      watchF(FS);
    } catch (e) {
      toast(errM(e));
    }
  },
});

const openTable = () => {
  if (tid() !== LASTT) {
    LASTT = tid();
    TT = "chat";
  }
};
ON.community = () => {
  if (!ACCT) return;
  watchT();
  loadTopics();
  if (CT === "feed") watchF({ table: null });
};
ON.table = () => {
  if (!ACCT) return;
  watchT();
  const t = TB.find(x => x.id === tid());
  if (t && mine(t)) {
    if (TT === "chat") watchM();
    if (TT === "feed") watchF({ table: t.id });
  }
};
ON.post = () => {
  if (!ACCT) return;
  const id = tid();
  OC[id] = 1;
  watchF({ post: id });
  CMW[id] = Backend.watchComments(id, l => {
    CM[id] = l;
    updC(id);
  });
};
