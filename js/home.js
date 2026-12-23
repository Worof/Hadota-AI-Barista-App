/* The first page, the menu, favourites, one recipe, and my recipes and taste. */
const QUICK = [
  ["hot", "turkish"],
  ["hot", "latte"],
  ["hot", "cappuccino"],
  ["hot", "pour-over"],
  ["iced", "spanish-latte"],
  ["iced", "cold-brew"],
];
const gBtns = () =>
  `<div class="acts"><button class="btn" data-a="gset" data-g="m">راجل</button><button class="btn" data-a="gset" data-g="f">ست</button><button class="btn alt" data-a="gset" data-g="m">مش فارقة</button></div>`;
V.home = () => {
  const c = [...new Set(BEANS.map(b => A(b.origin)))].length,
    u = me(),
    last = u && u.history[u.history.length - 1],
    mid = S.started && S.q && S.stack.length;
  return `<section class="hero room"><div class="tx"><h1>${T.site.hero.title}</h1>
${
  u
    ? `<p>${f(T.site.hero.welcomeBack, { name: nm() })} نعمل قهوة إيه النهارده؟</p><div class="go">${mid ? `<a class="btn" href="#ask">كمّل خلطتي</a><button class="txtbtn" data-a="fresh">ابدأ من الأول</button>` : `<button class="btn" data-a="fresh">${ic("pot")}اعمل خلطة جديدة</button>`}</div>`
    : `<p>${T.site.hero.sub}</p><label for="nm">${T.site.hero.nameLabel}</label><div class="go"><input type="text" id="nm" maxlength="30" autocomplete="given-name" enterkeyhint="go" placeholder="${T.site.hero.namePlaceholder}"><button class="btn" data-a="start">${T.site.hero.start}</button></div>`
}</div>
<div class="cast"><div class="bub" id="hb" aria-live="polite"></div>${SPOT.split('<div class="floor')[0]}</div><div class="floor" aria-hidden="true"></div></section>
${u && !u.g ? `<section class="card gask"><h2>أكلمك كراجل ولا كست؟</h2>${gBtns()}</section>` : ""}${plug("home")}<div class="pushask">${askPush()}</div>
${last ? `<section class="sec"><h2>آخر خلطة ليك</h2><div class="list">${recipeRow(last)}${u.history.length > 1 ? `<a class="row" href="#usage"><span>كل وصفاتك</span><span class="n">${u.history.length}</span>${ic("go")}</a>` : ""}</div></section>` : ""}
<section class="sec"><h2>عارف عايز إيه؟ ابدأ من مشروبك</h2><div class="quick">${QUICK.map(([sv, id]) => `<button data-a="quick" data-s="${sv}" data-id="${id}">${ic(sv)}<span>${A(drinkById(id).name).replace(/\s*\(.*\)/, "")}</span></button>`).join("")}</div></section>
<section class="sec duo"><a class="card" href="#chat">${ic("talk")}<h3>اسأل حدوتة</h3><p class="mute">اسأله عن أي حاجة، أو قوله نفسك في إيه وهو يظبطهالك.</p></a><a class="card" href="#guide">${ic("book")}<h3>دليل القهوة</h3><p class="mute">${KB.filter(k => k.sec).length} موضوع عن قهوة مصر والعالم العربي: وصفات وماركات وأماكن.</p></a></section>
<section class="sec"><h2>${T.site.how.title}</h2><ol class="steps3">${T.site.how.steps.map(x => `<li><div><h3>${x.title}</h3><p class="mute">${x.text}</p></div></li>`).join("")}</ol></section>
<section class="sec band"><p class="count"><b>${BEANS.length}</b> نوع بن من <b>${c}</b> بلد، و<b>${DRINKS.length}</b> مشروب، و<b>${FLAVORS.length}</b> نكهة.</p><a class="btn" href="#shop">اتفرج على أنواع البن</a></section>
<footer>${T.site.footer.tagline} <a href="#privacy">الخصوصية</a><br>${f(T.site.footer.rights, { year: 2026, brand: "حدوتة" })}</footer>`;
};
V.favorites = () => {
  const u = me();
  if (!u) return V.ask();
  const l = (u.favs || []).map(findE).filter(Boolean).reverse();
  return split(
    `${backTo("#more", "القايمة")}${head("المفضلة")}${l.length ? `<div class="list">${l.map(recipeRow).join("")}</div>` : `<div class="card empty"><h3>لسه مفيش وصفات في المفضلة</h3><p class="mute">لما تعجبك خلطة، دوس «ضيف للمفضلة» وهتلاقيها هنا.</p><a class="btn" href="#ask">اعمل خلطة</a></div>`}`,
  );
};
V.recipe = () => {
  const u = me();
  if (!u) return V.ask();
  const e = findE(tid());
  if (!e) return `<div class="card empty"><h3>الوصفة دي مش موجودة</h3><a class="btn" href="#usage">وصفاتي</a></div>`;
  const R = hydrate(e);
  return `${backTo("#usage", "وصفاتي")}<p class="mute">اتعملت ${tstr(e.at)}</p><div class="split"><div>${R ? recipeCards(R, e.answers || {}) : "<p>مقدرتش أرجّع تفاصيل الوصفة.</p>"}</div><div class="stack"><section class="card"><h3>${T.extras.rate}</h3>${starsHTML(e)}</section><section class="stack">${plug("recipe", e)}</section>
<div class="acts">${favBtn(e)}<a class="btn alt" href="#shoplist" data-a="orderE" data-id="${rid(e)}">${ic("list")}ضيف البن لقايمة التسوق</a></div>${opinionBox(e)}</div></div>`;
};

/* ---- usage page (replaces the old profile) ---- */
function curve(u) {
  const r = u.history.filter(h => h.rating);
  if (r.length < 2) return `<p class="mute">محتاج وصفتين متقيّمتين على الأقل عشان يظهر المنحنى.</p>`;
  const W = 300,
    H = 130,
    px = i => 20 + (i * (W - 40)) / (r.length - 1),
    py = v => H - 20 - ((v - 1) * (H - 40)) / 4;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="منحنى رضاك عن الخلطات">${[1, 2, 3, 4, 5].map(v => `<line x1="20" x2="${W - 20}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"/><text x="4" y="${py(v) + 4}" font-size="9" fill="var(--mute)">${v}</text>`).join("")}<polyline fill="none" stroke="var(--link)" stroke-width="2.5" points="${r.map((h, i) => px(i).toFixed(1) + "," + py(h.rating).toFixed(1)).join(" ")}"/>${r.map((h, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(h.rating).toFixed(1)}" r="3.5" fill="var(--link)"/>`).join("")}</svg>`;
}
V.usage = () => {
  const u = me();
  if (!u) return V.ask();
  const rl = ruleLines(u.prefs),
    notes = [...(u.notes || [])].reverse(),
    hist = [...u.history].reverse();
  return `${head("وصفاتي وذوقي", "", `<a class="btn sm" href="#ask" data-a="fresh">${ic("pot")}اعمل خلطة جديدة</a>`)}<div class="stats"><div><b>${u.history.length}</b>وصفة</div><div><b>${notes.length}</b>رأي</div><div><b>${(u.favs || []).length}</b>مفضلة</div></div>
<div class="split"><div><h3>وصفاتك</h3>${hist.length ? `<div class="list">${hist.map(recipeRow).join("")}</div>` : `<div class="card empty"><p class="mute">لسه مفيش وصفات.</p></div>`}
<section class="sec"><h3>آراؤك وتعليقاتك</h3>${notes.length ? notes.map(noteHTML).join("") : `<p class="mute">لسه مكتبتش آراء.</p>`}</section><div id="act"></div></div>
<div class="stack"><section class="card"><h3>حدوتة لاحظ إيه على ذوقك</h3>${rl.length ? `<ul>${rl.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="mute">لسه مفيش ملاحظات. قيّم خلطة أو اكتب رأيك، وهتلاقي هنا اللي حدوتة فهمه.</p>`}</section>
<section class="card"><h3>منحنى رضاك عن الخلطات</h3>${curve(u)}</section>${opinionBox(null)}</div></div>`;
};
V.profile = V.usage;
function loadAct() {
  const el = $("#act");
  if (!el || !ACCT) return;
  Backend.myActivity()
    .then(a => {
      const e2 = $("#act");
      if (!e2) return;
      e2.innerHTML =
        `<h3>نشاطك في المجتمع</h3>` +
        (a.posts.length || a.comments.length
          ? (a.posts.length
              ? `<h4>منشوراتك</h4>${a.posts.map(p => `<div class="note"><small>${tstr(p.at)}</small><p data-raw>${esc(p.text || "(صورة أو فيديو)")}</p></div>`).join("")}`
              : "") +
            (a.comments.length
              ? `<h4>تعليقاتك</h4>${a.comments.map(p => `<div class="note"><small>${tstr(p.at)}</small><p data-raw>${esc(p.text)}</p></div>`).join("")}`
              : "")
          : `<p class="mute">لسه معملتش منشورات أو تعليقات في المجتمع.</p>`);
    })
    .catch(() => {});
}

/* ---- menu ---- */
V.more = () => {
  const u = me(),
    row = (h, i, l, n) => `<a class="row" href="${h}">${ic(i)}<span>${l}</span>${n ? `<span class="n">${n}</span>` : ""}${ic("go")}</a>`,
    all = PLUG.more.map(fn => fn()).filter(Boolean),
    extra = g =>
      all
        .filter(x => (x[4] || 0) === g)
        .map(x => row(...x))
        .join(""),
    sw = (a, l, on) => `<button class="row" role="switch" aria-checked="${on}" data-a="${a}"><span>${l}</span><i class="sw"></i></button>`;
  return `${head("القايمة")}<div class="split even"><div class="list">${row("#favorites", "heart", "المفضلة", u && (u.favs || []).length)}${row("#shoplist", "list", "قايمة التسوق", u && (u.bag || []).length)}${row("#usage", "chart", "وصفاتي وذوقي <span class='mute'>استخدامي ونشاطي</span>")}${extra(0)}${row("#chat", "talk", "اسأل حدوتة عن القهوة")}${row("#guide", "book", "دليل القهوة <span class='mute'>مصر والعالم العربي: وصفات وماركات وأماكن</span>")}${row("#alerts", "bell", "الإشعارات", unread() || "")}${row("#account", "user", ACCT ? esc(ACCT.name) : "سجّل دخول أو اعمل حساب")}</div>
<div><h3>أدوات حدوتة</h3><div class="list tools">${extra(1)}</div><h3>${T.app.settings}</h3><div class="stack"><div class="list">${sw("mute", "الصوت" + `<span class="mute">${VM && Object.keys(VM).length ? "صوت حدوتة والقهوة حواليه" : "صوت القهوة. كلام حدوتة بيظهر مكتوب"}</span>`, !mute)}<div class="row"><span><label for="vl">${T.app.ambience}</label><input type="range" min="0" max="100" value="${vol * 100}" id="vl"></span></div>${sw("theme", "الوضع الليلي", isDark())}${sw("big", T.app.largeText, !!UI.big)}${window._ip ? `<button class="row" data-a="install">${ic("down")}<span>ثبّت حدوتة على جهازك</span></button>` : ""}</div>
${u ? `<div class="list"><button class="row" data-a="out">${ic("user")}<span>مش ${nm()}؟ غيّر الاسم<span class="mute">وصفات ${nm()} هتفضل محفوظة على الجهاز</span></span></button>${u.g ? `<button class="row" data-a="gflip">${ic("talk")}<span>${u.g === "f" ? "حدوتة بيكلمك كست" : "حدوتة بيكلمك كراجل"}<span class="mute">غيّرها</span></span></button>` : ""}<button class="row" data-a="wipe">${ic("trash")}<span>امسح وصفاتي وبيانات ذوقي<span class="mute">${ACCT ? "من الجهاز ومن حسابك" : "من الجهاز ده"}</span></span></button></div>` : ""}</div><p class="mute" style="margin-top:1rem">صوت حدوتة معمول بـ <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">ElevenLabs</a> (elevenlabs.io)</p></div></div>`;
};
/* a joke he tells by himself: only written, nobody asked him to talk */
Hadota.onJoke = l => {
  const b = $("#hb");
  if (!b || speaking) return;
  tk++;
  b.setAttribute("aria-live", "off"); // a screen reader is not interrupted by a joke
  b.textContent = l;
  talk(true);
  setTimeout(() => talk(false), 1400);
};
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  hop() {
    const l = Hadota.poke(),
      b = $("#hb");
    if (b) say(l, b);
  },
  theme() {
    document.documentElement.dataset.theme = UI.theme = isDark() ? "light" : "dark";
    uiSave();
    if (page() === "more") render();
  },
  big() {
    UI.big = document.body.classList.toggle("big");
    uiSave();
    if (page() === "more") render();
  },
  async install() {
    if (!window._ip) return;
    window._ip.prompt();
    window._ip = null;
    render();
  },
  out() {
    delete DB.current;
    S.started = false;
    sv();
    location.hash = "#home";
    render();
  },
  async wipe() {
    if (
      !confirm(
        "هنمسح وصفاتك وتقييماتك وكل اللي حدوتة اتعلمه عن ذوقك" +
          (ACCT ? "، من الجهاز ده ومن حسابك" : " من الجهاز ده") +
          ". منشوراتك في الحكواتية هتفضل. مفيش رجوع بعد المسح.",
      )
    )
      return;
    clearTimeout(sv.t);
    if (ACCT)
      try {
        await Backend.deleteData();
      } catch (e) {
        logErr(e);
        toast("مقدرناش نمسح بياناتك من حسابك، فممسحناش حاجة. جرّب تاني.");
        return;
      }
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    DB = { users: {} };
    S.started = false;
    sv();
    toast("اتمسحت كل وصفاتك وبيانات ذوقك");
    location.hash = "#home";
    render();
  },
  gset(t) {
    const m = me();
    if (!m) return;
    m.g = t.dataset.g;
    sv();
    Hadota.react("yes");
    render();
    if (page() !== "ask") toast("تمام يا باشا");
  },
  gflip() {
    const m = me();
    m.g = m.g === "f" ? "m" : "f";
    sv();
    render();
  },
});
ON.usage = loadAct;
