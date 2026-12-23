/* Beans: browse, one bean, the shopping list. And the articles. */
/* ---- shop: browse, product pages, shopping list (the shop itself is not open yet) ---- */
const SHOPWARN = `<div class="warn">${ic("info")}<div><b>المتجر لسه مش جاهز للشراء</b><p>اتفرج على البن وضيف اللي يعجبك لقايمة التسوق، وانسخها وخدها معاك لأي محل بن.</p></div></div>`;
const roasts = b =>
  `<div class="rst" aria-label="التحميص المتاح">${b.roasts.map(r => `<span class="r-${r}"><i aria-hidden="true"></i>${A(ROAST_NAMES[r])}</span>`).join("")}</div>`;
const noteTags = l =>
  `<div class="tags">${l
    .map(x => {
      const o = FLAVORS.find(y => y.id === x);
      return `<span class="tag">${o ? A(o.name) : x}</span>`;
    })
    .join("")}</div>`;
let SPF = "arabica";
V.shop = () => {
  const u = me(),
    bag = u ? u.bag || [] : [];
  return `${head("أنواع البن", "", `<a class="btn alt sm" href="#shoplist">${ic("list")}قايمة التسوق (${bag.length})</a>`)}
<div class="tabs" role="group" aria-label="نوع البن">${["arabica", "robusta", "liberica", "excelsa"].map(sp => `<button class="tab ${SPF === sp ? "on" : ""}" data-a="spf" data-t="${sp}" aria-pressed="${SPF === sp}">${T.result.species[sp]}</button>`).join("")}</div>
<div class="grid">${BEANS.filter(b => b.species === SPF)
    .map(
      b =>
        `<div class="card bean"><h3><a href="#product/${b.id}">${A(b.name)}</a></h3><span class="mute">${A(b.origin)}</span>${roasts(b)}${noteTags(b.notes.slice(0, 3))}<div class="acts"><a class="btn alt sm" href="#product/${b.id}">التفاصيل</a>${bagBtn(b, bag, "sm")}</div></div>`,
    )
    .join("")}</div><div class="sec">${SHOPWARN}</div>`;
};
const bagBtn = (b, bag, c = "") =>
  bag.includes(b.id)
    ? `<button class="btn alt ${c}" data-a="unbag" data-id="${b.id}">${ic("check")}في القايمة</button>`
    : `<button class="btn ${c}" data-a="bag" data-id="${b.id}">${ic("plus")}ضيف للقايمة</button>`;
V.product = () => {
  const b = BEANS.find(x => x.id === tid());
  if (!b) return `<div class="card empty"><h3>البن ده مش موجود</h3><a class="btn" href="#shop">كل أنواع البن</a></div>`;
  const bag = (me() && me().bag) || [],
    m = (l, v, t) =>
      `<div class="lv"><span>${l}</span><span class="mt" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i <= v ? "f" : ""}"></i>`).join("")}</span><b>${t}</b></div>`;
  const more = BEANS.filter(x => x.id !== b.id && x.species === b.species && x.aroma.some(y => b.aroma.includes(y))).slice(0, 3);
  return `${backTo("#shop", "أنواع البن")}<div class="split"><section class="slip"><div class="hd0"><h2>${A(b.name)}</h2><p>${A(b.origin)}، ${T.result.species[b.species]}</p></div><div class="bd">
<h3>طعمه</h3>${m(T.result.acidity, b.acidity, lvl("acidity", b.acidity))}${m(T.result.body, b.body, lvl("body", b.body))}${m(T.result.sweet, b.sweet, lvl("sweet", b.sweet))}${m("الكافيين", b.caffeine, ["قليل", "متوسط", "عالي", "عالي جداً"][b.caffeine] || "—")}
${noteTags(b.notes)}<p class="kv"><span>${T.result.aroma}:</span> ${b.aroma.map(x => A(FAMILIES.find(y => y.id === x).name)).join("، ")}</p><h3>التحميص المتاح</h3>${roasts(b)}</div></section><div class="stack">${bagBtn(b, bag)}${plug("bean", b)}<div class="warn">${ic("info")}<div><b>المتجر لسه مش جاهز للشراء</b><p>الوصف الكامل: لسه جاي، ومعاه الصور والأسعار.</p></div></div>${more.length ? `<div><h3>أنواع قريبة منه</h3><div class="list">${more.map(x => `<a class="rrow" href="#product/${x.id}"><span><b>${A(x.name)}</b><span class="mute">${A(x.origin)}</span></span><span class="chev">${ic("go")}</span></a>`).join("")}</div></div>` : ""}</div></div>`;
};
V.shoplist = () => {
  const u = me(),
    bag = u ? u.bag || [] : [];
  return split(
    `${backTo("#shop", "أنواع البن")}${head("قايمة التسوق")}${bag.length ? `<div class="stack"><div class="list">${bag.map(id => `<div class="rrow"><span><a href="#product/${id}"><b>${beanName(id)}</b></a></span><button class="btn alt sm" data-a="unbag" data-id="${id}" aria-label="شيل ${beanName(id)}">${T.shop.remove}</button></div>`).join("")}</div><button class="btn" data-a="copy">انسخ القايمة</button>${SHOPWARN}</div>` : `<div class="card empty"><h3>القايمة فاضية</h3><p class="mute">ضيف البن اللي يعجبك وارجعله هنا.</p><a class="btn" href="#shop">اتفرج على البن</a></div>`}`,
  );
};

/* ---- blog: every article has its own page ---- */
const APIC = ["bag", "star", "pot", "list", "hot"];
V.blog = () =>
  `${head(T.blog.title, T.blog.sub, `<a class="btn alt sm" href="#guide">${ic("book")}دليل القهوة</a>`)}<div class="arts">${ARTICLES.map((a, i) => `<a class="art" href="#article/${a.id}"><span class="pic">${ic(APIC[i % APIC.length])}</span><span class="t"><h3>${A(a.title)}</h3><span class="mute">${f(T.blog.min, { n: a.minutes })}</span></span></a>`).join("")}</div>`;
V.article = () => {
  const i = ARTICLES.findIndex(x => x.id === tid()),
    a = ARTICLES[i];
  if (!a) return `<div class="card empty"><h3>المقال مش موجود</h3><a class="btn" href="#blog">كل المقالات</a></div>`;
  return `${backTo("#blog", T.blog.title)}<div class="split"><article class="card read"><h2>${A(a.title)}</h2><p class="mute">${f(T.blog.min, { n: a.minutes })}</p>${a.body.ar.map(p => `<p>${f(p)}</p>`).join("")}</article><div class="sticky"><h3>مقالات تانية</h3><div class="list">${ARTICLES.filter(
    x => x !== a,
  )
    .map(
      x =>
        `<a class="rrow" href="#article/${x.id}"><span><b>${A(x.title)}</b><span class="mute">${f(T.blog.min, { n: x.minutes })}</span></span><span class="chev">${ic("go")}</span></a>`,
    )
    .join("")}</div></div></div>`;
};
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  order() {
    track("order_started", {});
    const m = me();
    if (S.R) m.bag = [...new Set([...(m.bag || []), ...S.R.blend.map(p => p.bean.id)])];
    sv();
  },
  orderE(t) {
    const m = me(),
      e = findE(t.dataset.id);
    if (e) {
      m.bag = [...new Set([...(m.bag || []), ...e.blend.map(p => p.bean)])];
      sv();
    }
  },
  bag(t) {
    const m = me();
    if (!m) {
      toast("اكتب اسمك الأول عشان نحفظلك القايمة");
      location.hash = "#ask";
      return;
    }
    m.bag = [...new Set([...(m.bag || []), t.dataset.id])];
    sv();
    toast("اتضاف لقايمة التسوق");
    render();
  },
  unbag(t) {
    const m = me();
    m.bag = m.bag.filter(x => x !== t.dataset.id);
    sv();
    render();
  },
  copy() {
    const m = me();
    cp(T.shop.orderHeader + "\n" + m.bag.map(id => "- " + A(BEANS.find(b => b.id === id).name)).join("\n"));
  },
  spf(t) {
    SPF = t.dataset.t;
    render();
  },
});
