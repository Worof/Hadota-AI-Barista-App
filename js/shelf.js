/* The beans at home. With some on the list, blends are made from them only. And a photo of the bag, read by the server. */
let BAG = null,
  BAGW = false;
const shelf = () => (me() && me().shelf) || {};
const shelfIds = () => Object.keys(shelf()).filter(id => BEANS.some(b => b.id === id));
/* what engine.js may use: {bean: roast or ""}, or nothing when the list is empty or switched off */
const haveBeans = () => (shelfIds().length && me().useShelf !== false ? Object.fromEntries(shelfIds().map(id => [id, shelf()[id]])) : undefined);
function keepBean(id, roast = "") {
  const u = me();
  u.shelf = { ...shelf(), [id]: ROAST_NAMES[roast] ? roast : "" };
  sv();
  track("shelf_added", { bean: id });
}
/* the bag in the photo: its date goes with the closest bean */
function keepBag() {
  BAG.beans.forEach(id => keepBean(id, BAG.roast));
  const on1 = readDate(BAG.date);
  if (on1 && BAG.beans.length) me().bags = { ...bags(), [BAG.beans[0]]: { g: 0, left: 0, ground: 0, ...bags()[BAG.beans[0]], on: on1 } };
  sv();
  planBeans();
}
const roastPick = id =>
  `<select data-shelf="${id}" aria-label="تحميص ${beanName(id)}"><option value="">التحميص: مش معروف</option>${ROAST_ORDER.map(r => `<option value="${r}" ${shelf()[id] === r ? "selected" : ""}>${A(ROAST_NAMES[r])}</option>`).join("")}</select>`;
PLUG.more.push(() => ["#shelf", "bag", "البن اللي عندي", shelfIds().length]);
PLUG.ask.push(() =>
  shelfIds().length
    ? `<div class="list shs"><button class="row" role="switch" aria-checked="${me().useShelf !== false}" data-a="useshelf"><span>اعملها من البن اللي عندي<span class="mute">${shelfIds().map(beanName).join("، ")}</span></span><i class="sw"></i></button></div>`
    : "",
);
PLUG.recipe.push(e => (e.home ? `<p class="mute">الخلطة دي من البن اللي عندك في البيت.</p>` : ""));
PLUG.bean.push(b =>
  shelf()[b.id] !== undefined
    ? `<button class="btn alt" data-a="unshelf" data-id="${b.id}">${ic("check")}عندي منه</button>`
    : `<button class="btn alt" data-a="shelf" data-id="${b.id}">${ic("plus")}عندي منه في البيت</button>`,
);
PLUG.context.push(() => (shelfIds().length ? "عنده في البيت: " + shelfIds().map(beanName).join("، ") : ""));
const bagHTML = () => {
  if (BAGW) return `<div class="card" role="status"><p>بقرا الكيس…</p></div>`;
  if (!BAG) return "";
  const l = [
      ["الاسم", BAG.name],
      ["المحمصة", BAG.roaster],
      ["المنشأ", BAG.origin],
      ["التحميص", BAG.roast && A(ROAST_NAMES[BAG.roast])],
      ["تاريخ التحميص", BAG.date],
      ["المكتوب عن طعمه", (BAG.notes || []).join("، ")],
    ].filter(x => x[1]),
    ids = BAG.beans;
  return `<section class="card bagc" role="status"><h3>قريت على الكيس</h3><dl class="kvs">${l.map(([k, v]) => `<div><dt>${k}</dt><dd data-raw>${esc(v)}</dd></div>`).join("")}</dl>${ids.length ? `<p>أقرب نوع عندي: <b>${ids.map(beanName).join("، ")}</b></p><div class="acts"><button class="btn" data-a="bagkeep">${ic("plus")}ضيفه للبن اللي عندي</button><button class="btn alt" data-a="bagmake">${ic("pot")}اعمل بيه خلطة</button></div>` : `<p class="mute">ملقيتش نوع شبهه عندي. اختار أقرب واحد من القايمة تحت.</p>`}<p class="mute">ممكن أغلط في القراية، فراجعها.</p></section>`;
};
V.shelf = () => {
  if (!me()) return V.ask();
  const ids = shelfIds(),
    rest = BEANS.filter(b => !ids.includes(b.id));
  return split(
    `${backTo("#more", "القايمة")}${head("البن اللي عندي", "سجّل البن اللي في البيت، وأنا أعملك خلطات منه هو بس.")}<div class="stack">${ids.length ? `<div class="list">${ids.map(id => `<div class="rrow shr"><span><a href="#product/${id}"><b>${beanName(id)}</b></a></span>${roastPick(id)}<button class="btn alt sm" data-a="unshelf" data-id="${id}" aria-label="شيل ${beanName(id)}">خلص</button></div>${bagLine(id)}`).join("")}</div><button class="btn" data-a="fresh">${ic("pot")}اعمل خلطة من اللي عندي</button>` : ""}
<div id="bagr">${bagHTML()}</div>
${Backend.readBag ? (ACCT ? `<div class="card"><h3>صوّر كيس البن</h3><p class="mute">هقرا المكتوب عليه وأطلعلك أقرب نوع. الصورة بتتبعت لذكاء جوجل ومش بنحتفظ بيها، فصوّر الكيس بس.</p><button class="btn alt" data-a="bagphoto" ${BAGW ? "disabled" : ""}>${ic("photo")}صوّر الكيس</button><input type="file" id="bagf" accept="image/*" class="hide" aria-label="صورة كيس البن"></div>` : `<p class="mute">عشان أقرا كيس البن من صورته، <a href="#account">سجّل دخول</a>.</p>`) : ""}
<div class="card"><label class="fl" for="sha">ضيف نوع</label><div class="crow"><select id="sha">${rest.map(b => `<option value="${b.id}">${A(b.name)}</option>`).join("")}</select><button class="btn" data-a="shadd">ضيف</button></div></div></div>`,
    stage("", ids.length ? "" : "عندك بن إيه في البيت؟"),
  );
};
const drawBag = () => {
  if (page() === "shelf") render();
};
async function readBag(file) {
  BAGW = true;
  BAG = null;
  drawBag();
  Hadota.react("think");
  try {
    const r = await Backend.readBag(await smallPhoto(file));
    if (r && r.found) {
      BAG = { ...r, beans: (r.beans || []).filter(id => BEANS.some(b => b.id === id)).slice(0, 3) };
      Hadota.react("yes");
    } else {
      Hadota.react("no");
      toast(
        r && r.reason === "quota"
          ? "خلصت صور النهارده. جرّب بكره، أو اختار النوع من القايمة."
          : r && r.reason
            ? "مقدرتش أقرا الصورة دلوقتي. اختار النوع من القايمة."
            : "مش شايف كيس بن في الصورة. صوّر الكلام من قريب وجرّب تاني.",
      );
    }
  } catch (e) {
    logErr(e);
    Hadota.react("no");
    toast("مقدرتش أفتح الصورة دي");
  }
  BAGW = false;
  drawBag();
}
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "bagf" && t.files[0]) readBag(t.files[0]);
  if (t.dataset && t.dataset.shelf) keepBean(t.dataset.shelf, t.value);
});
Object.assign(ACT, {
  useshelf() {
    const m = me();
    m.useShelf = m.useShelf === false;
    sv();
    render();
  },
  shelf(t) {
    if (!me()) {
      toast("اكتب اسمك الأول عشان أفتكر البن بتاعك");
      location.hash = "#ask";
      return;
    }
    keepBean(t.dataset.id);
    toast("تمام، هعملك خلطات منه");
    render();
  },
  unshelf(t) {
    const l = shelf();
    delete l[t.dataset.id];
    if (me().bags) delete me().bags[t.dataset.id];
    sv();
    render();
  },
  shadd() {
    keepBean($("#sha").value);
    render();
  },
  bagphoto() {
    $("#bagf").value = "";
    $("#bagf").click();
  },
  bagkeep() {
    keepBag();
    BAG = null;
    toast("اتضاف للبن اللي عندك");
    render();
  },
  bagmake() {
    keepBag();
    BAG = null;
    me().useShelf = true;
    ACT.fresh();
  },
});
