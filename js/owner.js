/* The owner's page (#owner): errors on people's phones, the answers they did not like, and a few totals. The server returns nothing to anybody else. */
let OWN = null;
const WHYS = { wrong: "معلومة غلط", missed: "مافهمنيش", short: "ناقص", long: "طويل" };
on("auth", () => {
  OWN = null;
  if (Backend.ownerReport)
    Backend.ownerReport()
      .then(r => {
        OWN = r;
        if (r && ["owner", "more"].includes(page())) render();
      })
      .catch(() => {});
});
PLUG.more.push(() => (OWN ? ["#owner", "chart", "لوحة صاحب التطبيق", OWN.errors.length + (OWN.reports || []).length] : null));
V.owner = () => {
  if (!OWN) return `<div class="card empty"><h3>الصفحة دي لصاحب التطبيق بس</h3><a class="btn" href="#home">الرئيسية</a></div>`;
  const n = (v, l) => `<div><b>${v}</b>${l}</div>`;
  return `${backTo("#more", "القايمة")}${head("لوحة صاحب التطبيق")}<div class="stats">${n(OWN.people, "حساب")}${n(OWN.chats, "سؤال في أسبوع")}${n(OWN.ratings.n, "تقييم")}${n(`${OWN.votes.up} / ${OWN.votes.down}`, "عجبه / معجبوش")}</div>
${reportsHTML(OWN.reports)}<div class="split even"><section><h3>أعطال عند الناس</h3>${OWN.errors.length ? OWN.errors.map(e => `<div class="note" data-raw><small>${tstr(e.last_at)}، ${e.n} مرة، نسخة ${esc(e.version)}</small><p dir="ltr"><b>${esc(e.message)}</b></p><p class="mute" dir="ltr">${esc(e.place)} · ${esc(e.page)} · ${esc(e.browser)}</p></div>`).join("") : `<p class="mute">مفيش أعطال.</p>`}</section>
<section><h3>ردود معجبتش الناس</h3>${OWN.down.length ? OWN.down.map(d => `<div class="note" data-raw><small>${tstr(d.at)}${d.why ? `، ${WHYS[d.why]}` : ""}</small><p><b>${esc(d.q)}</b></p><p class="mute">${esc(d.a)}</p></div>`).join("") : `<p class="mute">لسه مفيش.</p>`}</section></div>`;
};
