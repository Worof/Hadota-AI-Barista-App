/* The page of coffee for guests: who wants what, the kitchen, what to prepare and when. The thinking is in party.js, the live guide in host.js, the guests' own link in invite.js. */
let GS = null;
const party = () => {
  const u = me();
  if (!GS || GS.of !== (u ? u.name : "")) {
    const p = (u && u.party) || {};
    GS = { of: u ? u.name : "", guests: (p.guests || []).map(cleanGuest), at: p.at || "", text: "", gone: p.gone || [] };
  }
  return GS;
};
const keepParty = () => {
  const u = me();
  if (!u) return;
  u.party = { guests: GS.guests, at: GS.at, gone: GS.gone.slice(-40) };
  sv();
};
const partySize = () => party().guests.reduce((s, g) => s + g.n, 0);
/* "22:30" -> the next time it is that hour */
const arriveAt = (hm, now = Date.now()) => {
  const m = /^(\d\d):(\d\d)$/.exec(hm || "");
  if (!m) return 0;
  const d = new Date(now);
  d.setHours(+m[1], +m[2], 0, 0);
  return d.getTime() < now - 6e4 ? d.getTime() + DAY : d.getTime();
};
const clock = t => new Date(t).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const partyPlan = () => planParty(party().guests, kitchenOf(me()), arriveAt(party().at));
const wants = g => {
  const d = drinkById(g.drink);
  return [
    plainName(d) + (d.serve.length > 1 ? (g.serve === "iced" ? " ساقعة" : " سخنة") : ""),
    g.drink === "arabic" ? "" : sugarName(g.sugar),
    g.decaf ? "ديكاف" : "",
    g.milk && g.milk !== "whole" ? A(MILKS.find(m => m.id === g.milk).name) : "",
  ]
    .filter(Boolean)
    .join("، ");
};
const cupsAr = n => countAr(n, "فنجان", "فنجانين", "فناجين", "فنجان");
const minAr = n => countAr(n, "دقيقة", "دقيقتين", "دقايق", "دقيقة");
const whoOf = units => [...new Set(units.map(g => g.name).filter(Boolean))].join("، ");
/* one pot in words: [title, what goes in] */
const potText = p => {
  const names = whoOf(p.units),
    kinds = [...new Set(p.units.map(g => plainName(drinkById(g.drink))))].join(" و"),
    t =
      p.m === "ibrik"
        ? `${cupsAr(p.n)} تركي ${sugarName(p.sugar)}`
        : p.m === "dallah"
          ? `${cupsAr(p.n)} قهوة عربي`
          : `${countAr(p.n, "كوباية", "كوبايتين", "كوبايات", "كوباية")} ${kinds}`;
  return [
    `${t}${p.decaf ? " ديكاف" : ""}${names ? ` <span class="mute" data-raw>(${esc(names)})</span>` : ""}`,
    `${p.g} جم بن ${A(GRIND_NAMES[GRIND[p.m]])}، ${p.ml} مل ميّه${p.tsp ? `، ${p.tsp} معلقة صغيرة سكر` : ""}`,
  ];
};
/* what turns the coffee into each drink, once for each kind */
const finishing = pots => {
  const seen = new Map();
  for (const g of pots.flatMap(p => p.units)) {
    const d = drinkById(g.drink),
      l = [
        finishOf(d.id, g.serve),
        d.milkMl && d.id !== "blended-iced"
          ? f(g.serve === "hot" ? T.extra.milkHot : T.extra.milkIced, { ml: d.milkMl, milk: A(MILKS.find(m => m.id === g.milk).name) })
          : "",
        methodFor(d, kitchenOf(me())) !== "ibrik" && d.id !== "arabic" && g.sugar !== "none"
          ? `سكر ${sugarName(g.sugar)}: ${SUGARS.find(s => s[0] === g.sugar)[2]} معلقة صغيرة.`
          : "",
      ].filter(Boolean),
      key = l.join(" ");
    if (!key) continue;
    const x = seen.get(d.id + key) || { d, l, who: [] };
    x.who.push(g);
    seen.set(d.id + key, x);
  }
  return [...seen.values()].map(
    x => `<li><b>${plainName(x.d)}</b>${whoOf(x.who) ? ` <span class="mute" data-raw>(${esc(whoOf(x.who))})</span>` : ""}: ${x.l.join(" ")}</li>`,
  );
};
const DOING = {
  dallah: ["حط القهوة العربي على النار، وضيف الهيل في آخر ٣ دقايق", "صفّي القهوة العربي في الدلة"],
  french: ["صب الميّه في الفرنش بريس", "اضغط الفرنش بريس وصب على طول"],
  phin: ["صب الميّه في الفين", "شيل الفين وقلّب"],
  moka: ["حط الموكا بوت على نار هادية", "شيل الموكا بوت وصب"],
  pourover: ["صب الفلتر على مراحل"],
  aeropress: ["اعمل الإيروبريس"],
  espresso: ["اسحب الإسبريسو"],
  ibrik: ["اعمل التركي على نار هادية، وخليك جنبه"],
};
const stepTitle = s => {
  const j = s.j,
    many2 = j.m === "ibrik" && j.pots.length > 1;
  return many2 ? `حط ${countAr(j.pots.length, "كنكة", "كنكتين", "كنكات", "كنكة")} على النار، وخليك جنبهم` : DOING[j.m][s.end];
};
const stepBody = s =>
  (s.end
    ? ""
    : s.j.pots
        .map(p => potText(p))
        .map(([a, b]) => `<b>${a}</b><br>${b}`)
        .join("<br>")) + (s.end || !s.j.b || !s.j.wait ? (l => (l.length ? `<ul class="fin">${l.join("")}</ul>` : ""))(finishing(s.j.pots)) : "");
/* going from decaf to ordinary coffee in the same pot */
const rinseAt = P => {
  const l = P.steps.filter(s => !s.end),
    i = l.findIndex((s, n) => n && !s.j.pots[0].decaf && l.slice(0, n).some(x => x.j.m === s.j.m && x.j.pots[0].decaf));
  return i < 0 ? null : l[i];
};
const beansLeft = () => shelfIds().reduce((s, id) => s + (((bags()[id] || {}).g && bags()[id].left) || 0), 0);
const planTips = P => {
  const l = [],
    at = arriveAt(party().at),
    have = beansLeft(),
    h = at ? new Date(at).getHours() : new Date().getHours();
  if (P.eve.length) l.push(`<b>من بالليل:</b> ${P.eve.map(p => `${p.g} جم بن خشن على ${p.ml} مل ميّه باردة`).join("، ")}، حوالي ١٤ ساعة في التلاجة.`);
  if (have)
    l.push(
      have >= P.g
        ? `البن اللي عندك يكفي: فاضل ${Math.round(have)} جم ومحتاج ${P.g}.`
        : `<b>البن مش هيكفي:</b> عندك ${Math.round(have)} جم ومحتاج ${P.g}. ناقصك ${Math.ceil(P.g - have)} جم.`,
    );
  if (P.gDecaf) l.push(`محتاج ${P.gDecaf} جم بن ديكاف لوحده.`);
  if (P.stands > 10) l.push(`أول فنجان هيستنى حوالي ${minAr(P.stands)}. قدّم على مرتين، أو زوّد كنكة في «المطبخ» تحت.`);
  if (isLate(h) && P.g) l.push("الوقت متأخر، فاسأل مين يحب ديكاف.");
  if (P.pots.some(p => p.m === "dallah")) l.push("القهوة العربي بتتقدم من غير سكر، ومعاها تمر.");
  if (at && P.start < Date.now() - 6e4 && P.jobs.length)
    l.push(`<b>الوقت ضيّق:</b> محتاج ${minAr(P.minutes)}. ابدأ دلوقتي، وهتبقى جاهزة على ${clock(Date.now() + P.minutes * 6e4)}.`);
  return l;
};
const guestBody = () => {
  const G = party();
  if (!G.guests.length)
    return `<div class="card empty"><h3>مين جاي؟</h3><p class="mute">اكتب طلباتهم فوق، أو ضيفهم واحد واحد، أو ابعتلهم رابط يختاروا بنفسهم.</p></div>`;
  const P = partyPlan(),
    wash = rinseAt(P),
    row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`,
    milk = Object.entries(P.milk).map(([m, ml]) => `${ml} مل ${A(MILKS.find(x => x.id === m).name)}`);
  return `<section><h3>${countAr(partySize(), "ضيف واحد", "ضيفين", "ضيوف", "ضيف")}</h3><div class="list">${G.guests
    .map(
      g =>
        `<div class="rrow"><span><b>${g.n > 1 ? g.n + " " : ""}<span data-raw>${esc(g.name) || (g.n > 1 ? "ضيوف" : "ضيف")}</span>${g.token ? ` <small class="tag">اختار بنفسه</small>` : ""}</b><span class="mute">${wants(g)}</span></span><button class="btn alt sm" data-a="gedit" data-id="${g.id}" aria-label="تعديل ${esc(g.name) || "ضيف"}">تعديل</button><button class="ib2" data-a="gdel" data-id="${g.id}" aria-label="شيل ${esc(g.name) || "ضيف"}">${ic("trash")}</button></div>`,
    )
    .join("")}</div></section>
<section class="card" id="gpl"><h3>هتحتاج</h3><dl class="need">${[P.g || P.gDecaf ? row("بن", [P.g ? P.g + " جم" : "", P.gDecaf ? P.gDecaf + " جم ديكاف" : ""].filter(Boolean).join("<br>")) : "", row("ميّه", P.ml + " مل"), milk.length ? row("لبن", milk.join("<br>")) : "", P.tsp ? row("سكر", P.tsp + " معلقة صغيرة") : "", P.ice ? row("تلج", countAr(P.ice, "كوباية", "كوبايتين", "كوبايات", "كوباية")) : "", row("فناجين", P.people)].join("")}</dl>${(l => (l.length ? `<ul class="tips">${l.map(x => `<li>${x}</li>`).join("")}</ul>` : ""))(planTips(P))}</section>
${
  P.steps.length
    ? `<section class="card"><h3>${G.at ? `ابدأ ${clock(Math.max(P.start, Date.now()))} عشان كله يجهز سوا` : `كله يجهز سوا في ${minAr(P.minutes)}`}</h3><ol class="tl">${P.steps
        .map(
          s =>
            `<li class="${s.end ? "end" : ""}"><time>${G.at && P.start > Date.now() - 6e4 ? clock(P.start + (P.minutes - s.at) * 6e4) : `د ${Math.round(P.minutes - s.at)}`}</time><div>${s === wash ? `<p class="mute">اشطف الأول عشان خلصنا الديكاف.</p>` : ""}<b>${stepTitle(s)}</b>${stepBody(s) ? `<div class="mute2">${stepBody(s)}</div>` : ""}</div></li>`,
        )
        .join(
          "",
        )}<li class="end"><time>${G.at && P.start > Date.now() - 6e4 ? clock(arriveAt(G.at)) : `د ${P.minutes}`}</time><div><b>قدّمها، بالهنا والشفا</b></div></li></ol><div class="acts"><button class="btn" data-a="hostgo">${ic("clock")}يلا نبدأ خطوة بخطوة</button><button class="btn alt" data-a="gshare">${ic("share")}ابعت الخطة</button></div></section>`
    : ""
}`;
};
const drawGuests = () => {
  const el = $("#gbody");
  if (el) el.innerHTML = guestBody();
};
const kitchenHTML = () => {
  const k = kitchenOf(me()),
    pick = (id, l, opts) =>
      `<label class="fl" for="k-${id}">${l}</label><select id="k-${id}" data-kit="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(k[id]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`,
    range = (a, b, fn) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, fn(a + i)]);
  return `<details class="card" id="gkit"><summary>المطبخ: إيه اللي عندك؟</summary><p class="mute">الخطة بتتحسب على أدواتك.</p>${pick("ibrik", "الكنكة بتاخد كام فنجان؟", range(1, 8, cupsAr))}${pick(
    "ibriks",
    "عندك كام كنكة؟",
    range(1, 4, n => countAr(n, "كنكة واحدة", "كنكتين", "كنكات", "كنكة")),
  )}${pick(
    "hobs",
    "كام شعلة فاضية؟",
    range(1, 6, n => countAr(n, "شعلة واحدة", "شعلتين", "شعلات", "شعلة")),
  )}${pick("esp", "الإسبريسو واللاتيه هتعملهم بإيه؟", [
    ["espresso", "مكنة إسبريسو"],
    ["moka", "موكا بوت"],
  ])}${
    k.esp === "moka" || party().guests.some(g => g.drink === "moka-pot")
      ? pick(
          "moka",
          "الموكا بوت كام فنجان؟",
          [1, 2, 3, 4, 6, 9, 12, 18].map(n => [n, n]),
        )
      : ""
  }${pick(
    "french",
    "الفرنش بريس كام مل؟",
    [350, 500, 600, 800, 1000, 1500].map(n => [n, n]),
  )}${pick("thermos", "عندك ترمس أو دلة بتحفظ السخونة؟", [
    [1, "أيوه"],
    [0, "لأ"],
  ])}</details>`;
};
const people = () => (me() && me().people) || [];
const DRINK_OPTS = cur =>
  DGROUP.map((x, i) => [x[0], DRINKS.filter(d => DGROUP.findIndex(y => y[1](d)) === i)])
    .map(
      ([l, ds]) =>
        `<optgroup label="${l}">${ds.map(d => `<option value="${d.id}" ${d.id === cur ? "selected" : ""}>${plainName(d)}</option>`).join("")}</optgroup>`,
    )
    .join("");
/* the questions about one guest; the same in the host's sheet and on the guest's own page */
const guestForm = (g, pre) => {
  const d = drinkById(g.drink),
    sel = (id, l, opts, v) =>
      `<label class="fl" for="${pre}-${id}">${l}</label><select id="${pre}-${id}" data-gf="${pre}">${opts.map(([a, b]) => `<option value="${a}" ${a === v ? "selected" : ""}>${b}</option>`).join("")}</select>`;
  return `<label class="fl" for="${pre}-drink">المشروب</label><select id="${pre}-drink" data-gf="${pre}">${DRINK_OPTS(g.drink)}</select>${
    d.serve.length > 1
      ? sel(
          "serve",
          "سخنة ولا ساقعة؟",
          [
            ["hot", "سخنة"],
            ["iced", "ساقعة"],
          ],
          g.serve,
        )
      : ""
  }${d.id === "arabic" ? "" : sel("sugar", "السكر", SUGARS, g.sugar)}${
    d.milkMl
      ? sel(
          "milk",
          "اللبن",
          MILKS.filter(m => m.id !== "cream").map(m => [m.id, A(m.name)]),
          g.milk,
        )
      : ""
  }<label class="ck"><input type="checkbox" id="${pre}-decaf" data-gf="${pre}" ${g.decaf ? "checked" : ""}> ديكاف</label>`;
};
const readForm = (g, pre) => {
  const v = id => ($(`#${pre}-${id}`) || {}).value;
  return cleanGuest({
    ...g,
    drink: v("drink"),
    serve: v("serve") || g.serve,
    sugar: v("sugar") || g.sugar,
    milk: v("milk") || g.milk,
    decaf: $(`#${pre}-decaf`).checked,
  });
};
let GE = null; // the guest in the sheet
const guestSheet = () =>
  sheet(
    `<h3>${GE.isNew ? "ضيف جديد" : "تعديل"}</h3><label class="fl" for="ge-name">الاسم</label><input type="text" id="ge-name" maxlength="30" value="${esc(GE.name)}" placeholder="مش ضروري"><label class="fl" for="ge-n">كام واحد زيه؟</label><input type="number" id="ge-n" inputmode="numeric" min="1" max="${G_MAX}" value="${GE.n}">${guestForm(GE, "ge")}<label class="ck"><input type="checkbox" id="ge-keep" ${GE.keep ? "checked" : ""}> افتكر طلبه للمرة الجاية</label><div class="acts"><button class="btn" data-a="gsave">احفظ</button><button class="btn alt" data-a="shut">إلغاء</button></div>`,
  );
const grabSheet = () => {
  GE = { ...readForm({ ...GE, name: $("#ge-name").value, n: westNum($("#ge-n").value) }, "ge"), isNew: GE.isNew, keep: $("#ge-keep").checked };
};
V.guests = () => {
  const G = party(),
    in1 = new Set(G.guests.map(g => g.name)),
    known1 = people().filter(p => !in1.has(p.name));
  return split(
    `${backTo("#more", "القايمة")}${head("قهوة الضيوف", "كل واحد وطلبه، وخطة واحدة تخلّي كله يجهز سوا.")}<div class="stack"><section class="card"><label class="fl" for="gt">اكتب الطلبات بكلامك</label><textarea id="gt" rows="2" maxlength="500" placeholder="مثلاً: ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي"></textarea><div class="acts"><button class="btn" data-a="gread">${ic("plus")}ضيفهم</button><button class="btn alt" data-a="gnew">ضيف واحد بالاختيار</button></div>${known1.length ? `<h4>ناسك</h4><div class="tags">${known1.map(p => `<button class="tag" data-a="gwho" data-n="${esc(p.name)}"><span data-raw>${esc(p.name)}</span> <small>${plainName(drinkById(p.drink) || DRINKS[0])}</small></button>`).join("")}</div>` : ""}</section>
<div id="ginv">${inviteHTML()}</div><section class="card"><label class="fl" for="gat">جايين إمتى؟</label><div class="crow"><input type="time" id="gat" value="${esc(G.at)}">${G.at ? `<button class="btn alt" data-a="gnow">من غير ميعاد</button>` : ""}</div></section>
<div id="gbody" class="stack">${guestBody()}</div>${me() ? kitchenHTML() : ""}${G.guests.length ? `<button class="txtbtn lk" data-a="gclear">ابدأ عزومة جديدة</button>` : ""}</div>`,
    stage("", "البيت بيتك"),
  );
};
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "gat") {
    party().at = t.value;
    keepParty();
    render();
  }
  if (t.dataset && t.dataset.kit && me()) {
    me().kitchen = { ...(me().kitchen || {}), [t.dataset.kit]: t.dataset.kit === "esp" ? t.value : +t.value };
    sv();
    if (t.dataset.kit === "esp") {
      render();
      $("#gkit").open = true;
    } else drawGuests();
  }
  if (t.dataset && t.dataset.gf === "ge") {
    grabSheet();
    if (t.id === "ge-drink") {
      guestSheet();
      $("#ge-drink").focus();
    }
  }
});
PLUG.more.push(() => ["#guests", "people", "قهوة الضيوف", 0, 1]);
const addGuests = l => {
  const G = party(),
    room = G_MAX - partySize();
  let left = room;
  for (const g of l) {
    if (left <= 0) break;
    g.n = Math.min(g.n, left);
    left -= g.n;
    const i = g.name ? G.guests.findIndex(x => x.name && normAr(x.name) === normAr(g.name)) : -1;
    if (i >= 0) G.guests[i] = { ...g, id: G.guests[i].id };
    else G.guests.push(g);
  }
  if (room < l.reduce((s, g) => s + g.n, 0)) toast(`أكبر عدد ${G_MAX}`);
  keepParty();
};
const planAsText = () => {
  const P = partyPlan(),
    G = party(),
    strip = h => {
      const d = document.createElement("div");
      d.innerHTML = h.replace(/<br>|<\/li>/g, "\n");
      return d.textContent.trim();
    };
  return [
    `قهوة الضيوف (${P.people})`,
    ...G.guests.map(g => `- ${g.name || countAr(g.n, "ضيف", "ضيفين", "ضيوف", "ضيف")}${g.name && g.n > 1 ? ` (${g.n})` : ""}: ${wants(g)}`),
    "",
    `محتاجين: ${P.g} جم بن${P.gDecaf ? `، ${P.gDecaf} جم ديكاف` : ""}، ${P.ml} مل ميّه${P.tsp ? `، ${P.tsp} معلقة سكر` : ""}`,
    "",
    ...P.steps.map(
      s =>
        `${G.at && P.start > Date.now() ? clock(P.start + (P.minutes - s.at) * 6e4) : "د " + Math.round(P.minutes - s.at)}: ${stepTitle(s)}${s.end ? "" : "\n" + s.j.pots.map(p => "  " + potText(p).map(strip).join(": ")).join("\n")}`,
    ),
  ].join("\n");
};
Object.assign(ACT, {
  gread() {
    const t = $("#gt").value.trim(),
      l = readParty(t);
    if (!l.length) return toast("مفهمتش الطلبات. جرّب مثلاً: ٥ أشخاص تركي، اتنين سادة");
    addGuests(l);
    track("guests", { n: partySize(), kinds: new Set(party().guests.map(g => g.drink)).size });
    render();
    $("#gbody").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    toast("تمام، راجع الطلبات");
  },
  gnew() {
    GE = { ...cleanGuest({ drink: (party().guests.slice(-1)[0] || {}).drink }), isNew: 1, keep: false };
    guestSheet();
  },
  gedit(t) {
    const g = party().guests.find(x => x.id === t.dataset.id);
    GE = { ...g, keep: people().some(p => p.name === g.name) };
    guestSheet();
  },
  gsave() {
    grabSheet();
    const { isNew, keep, ...g } = GE,
      G = party(),
      u = me();
    closeSheet();
    if (isNew) addGuests([g]);
    else {
      const others = partySize() - G.guests.find(x => x.id === g.id).n;
      g.n = Math.min(g.n, G_MAX - others);
      G.guests = G.guests.map(x => (x.id === g.id ? g : x));
      keepParty();
    }
    if (u && g.name) {
      const rest = people().filter(p => p.name !== g.name),
        { drink, serve, sugar, decaf, milk, name } = g;
      u.people = keep ? [...rest, { name, drink, serve, sugar, decaf, milk }].slice(-30) : rest;
      sv();
    }
    render();
  },
  gdel(t) {
    const G = party(),
      g = G.guests.find(x => x.id === t.dataset.id);
    if (g && g.token) G.gone.push(g.token);
    G.guests = G.guests.filter(x => x !== g);
    keepParty();
    render();
  },
  gwho(t) {
    const p = people().find(x => x.name === t.dataset.n);
    if (p) addGuests([cleanGuest(p)]);
    render();
  },
  gnow() {
    party().at = "";
    keepParty();
    render();
  },
  gclear() {
    if (!confirm(gv("تمسح العزومة دي وتبدأ واحدة جديدة؟"))) return;
    GS = { ...party(), guests: [], at: "", gone: [] };
    keepParty();
    endInvite();
    render();
  },
  async gshare() {
    const text = planAsText();
    if (navigator.share)
      try {
        await navigator.share({ title: "قهوة الضيوف", text });
        return;
      } catch (x) {
        if (x && x.name === "AbortError") return;
      }
    cp(text);
  },
});
