/* Keeping El Hakawateya a nice place: report something, stop seeing somebody, and the owner's list of what was reported. The rules themselves are on the server (010). */
const REASONS = [
  ["spam", "إعلان أو كلام متكرر"],
  ["abuse", "شتيمة أو تنمّر"],
  ["sexual", "محتوى جنسي"],
  ["danger", "تهديد أو حاجة خطر"],
  ["other", "حاجة تانية"],
];
const KINDOF = { post: "منشور", comment: "تعليق", message: "رسالة" };
let BLOCKED = [];
/* the small "…" next to what somebody else wrote */
const flagBtn = (kind, id, uid, name, cls = "") =>
  ACCT && uid !== ACCT.id && Backend.report
    ? `<button class="flag ${cls}" data-a="flag" data-k="${kind}" data-id="${esc(id)}" data-u="${esc(uid)}" data-n="${esc(name)}" aria-label="بلّغ أو احظر">${ic("dots")}</button>`
    : "";
function sheet(html) {
  let d = $("#sheet");
  if (!d) {
    document.body.insertAdjacentHTML("beforeend", '<dialog id="sheet" class="card"></dialog>');
    d = $("#sheet");
    d.addEventListener("click", e => e.target === d && d.close());
  }
  d.innerHTML = html;
  if (!d.open) d.showModal();
  return d;
}
const closeSheet = () => {
  const d = $("#sheet");
  if (d && d.open) d.close();
};
const again = () => {
  const p = page();
  if (p === "table" && TT === "chat") watchM();
  else if (FW) watchF(FS);
  for (const id of Object.keys(OC)) {
    if (CMW[id]) CMW[id]();
    CMW[id] = Backend.watchComments(id, l => {
      CM[id] = l;
      updC(id);
    });
  }
};
const loadBlocks = () =>
  Backend.blocks
    ? Backend.blocks()
        .then(l => {
          BLOCKED = l;
          if (page() === "account") render();
        })
        .catch(logErr)
    : null;
on("auth", () => {
  BLOCKED = [];
  if (ACCT) loadBlocks();
});
const blockedList = () =>
  BLOCKED.length
    ? `<section class="sec"><h3>ناس حظرتهم</h3><div class="list">${BLOCKED.map(b => `<div class="rrow"><span><b data-raw>${esc(b.name)}</b></span><button class="btn alt sm" data-a="unblock" data-u="${esc(b.id)}">فك الحظر</button></div>`).join("")}</div></section>`
    : "";
/* the owner's part: what people reported, and what to do with it */
const reportsHTML = l =>
  `<section class="sec"><h3>بلاغات الناس</h3>${
    (l || []).length
      ? l
          .map(
            r =>
              `<div class="note"><small>${KINDOF[r.kind]}، ${r.n} بلاغ، ${r.reasons.map(x => (REASONS.find(y => y[0] === x) || ["", x])[1]).join("، ")}</small><p data-raw><b>${esc(r.name || "؟")}</b><br>${esc(r.body || "(صورة أو فيديو)")}</p><div class="acts"><button class="btn sm" data-a="judge" data-k="${r.kind}" data-id="${esc(r.target)}" data-r="1">امسحه</button><button class="btn alt sm" data-a="judge" data-k="${r.kind}" data-id="${esc(r.target)}">سيبه</button></div></div>`,
          )
          .join("")
      : `<p class="mute">مفيش بلاغات.</p>`
  }</section>`;
Object.assign(ACT, {
  flag(t) {
    const { k, id, u, n } = t.dataset,
      at = `data-k="${k}" data-id="${esc(id)}" data-u="${esc(u)}" data-n="${esc(n)}"`;
    sheet(
      `<h3>إيه المشكلة؟</h3><p class="mute">البلاغ بيوصل لصاحب التطبيق بس، واللي كتب الكلام مش هيعرف مين بلّغ.</p><div class="list">${REASONS.map(([r, l]) => `<button class="row" data-a="report" ${at} data-r="${r}"><span>${l}</span></button>`).join("")}</div><div class="acts"><button class="btn alt danger" data-a="block" ${at}>حظر <span data-raw>${esc(n)}</span></button><button class="btn alt" data-a="shut">إلغاء</button></div>`,
    );
  },
  shut() {
    closeSheet();
  },
  async report(t) {
    const { k, id, r } = t.dataset;
    closeSheet();
    try {
      const ok = await Backend.report(k, id, r);
      toast(ok ? "البلاغ وصل، تسلم. لو مش عايز تشوف كلامه تاني، دوس «حظر»." : "مقدرناش نسجّل البلاغ ده.");
      again();
    } catch (e) {
      toast(errM(e));
    }
  },
  async block(t) {
    const { u, n } = t.dataset;
    closeSheet();
    try {
      await Backend.block(u);
      toast(`مش هتشوف كلام ${n} تاني. فك الحظر من صفحة حسابك.`);
      loadBlocks();
      again();
    } catch (e) {
      toast(errM(e));
    }
  },
  async unblock(t) {
    try {
      await Backend.unblock(t.dataset.u);
      loadBlocks();
    } catch (e) {
      toast(errM(e));
    }
  },
  async judge(t) {
    const { k, id, r } = t.dataset;
    if (r && !confirm("تمسحه نهائي؟ مفيش رجوع بعد المسح.")) return;
    try {
      await Backend.moderate(k, id, !!r);
      OWN.reports = OWN.reports.filter(x => !(x.kind === k && x.target === id));
      render();
    } catch (e) {
      toast(errM(e));
    }
  },
});
