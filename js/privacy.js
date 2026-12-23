/* What is saved, who sees it and how to delete it, in plain words. Keep it true: when a feature starts sending something new, it is written here in the same change. */
const PRIVACY = [
  ["على جهازك", ["اسمك، وصفاتك، تقييماتك، البن اللي عندك، والفناجين اللي سجّلتها.", "من غير حساب، ده كله بيفضل على الجهاز ده بس."]],
  [
    "لو عملت حساب",
    [
      "بنحفظ إيميلك واسمك، ونسخة من وصفاتك وذوقك عشان تلاقيها على أي جهاز.",
      "كلمة السر بتتحفظ مشفّرة، ومحدش فينا يقدر يقراها.",
      "بنحفظ أرقام عن الاستخدام، زي «اتعملت خلطة»، من غير نص كلامك.",
      "تقييمك بيدخل في متوسط بيساعد الناس اللي ذوقهم قريب منك، من غير اسمك.",
    ],
  ],
  [
    "لما تسأل حدوتة",
    [
      "سؤالك، وكلامكم في نفس المحادثة، وآخر خلطاتك وذوقك بيروحوا لخدمة ذكاء اصطناعي من جوجل عشان ترد. اسمك وإيميلك مش بيروحوا معاهم.",
      "الخدمة المجانية دي ممكن جوجل تستخدم الكلام اللي بيوصلها في تحسين منتجاتها، وناس عندهم ممكن يقروه. فماتكتبش حاجة خاصة.",
      "ممكن سؤالك يروح لخدمة تانية احتياطي لو الأولى مش بترد.",
      "لو اخترت 👎، السؤال والرد بيتحفظوا عشان صاحب التطبيق يصلّح الغلط.",
    ],
  ],
  ["صورة كيس البن", ["الصورة بتوصل لنفس خدمة جوجل عشان تقرا المكتوب عليها، ومش بنحفظها عندنا."]],
  ["الميكروفون", ["مش بيشتغل غير لما تدوس عليه. المتصفح أو شركة الموبايل هي اللي بتحوّل الصوت لكلام، واحنا مش بنحفظ الصوت."]],
  [
    "الحكواتية",
    [
      "منشوراتك العامة وصورها بيشوفها كل اللي عندهم حساب، ورابط الصورة العامة بيفتح لأي حد معاه الرابط.",
      "كلام الترابيزة وصورها للأعضاء بس. لو حد بلّغ عن حاجة، صاحب التطبيق بيشوفها.",
    ],
  ],
  ["لما تبعت وصفة", ["الرابط فيه الوصفة بس، من غير اسمك."]],
  ["الأعطال", ["لو حصل عطل، بيوصلنا نوع العطل واسم المتصفح ورقم النسخة، من غير اسمك ولا اللي كتبته."]],
];
const contactHTML = () => {
  const c = (window.HADOTA_CONFIG || {}).contact;
  return c
    ? `<a href="mailto:${esc(c)}" dir="ltr">${esc(c)}</a>`
    : `<a href="https://github.com/Worof/Hadota-AI-Barista-App/issues" target="_blank" rel="noopener noreferrer">صفحة التطبيق على GitHub</a> (اللي بتكتبه هناك بيظهر للكل)`;
};
V.privacy = () =>
  `${backTo("#more", "القايمة")}${head("الخصوصية", "بنحفظ إيه، ومين بيشوفه، وتمسحه إزاي.")}<div class="split even"><div class="stack">${PRIVACY.map(([h, l]) => `<section><h3>${h}</h3><ul>${l.map(x => `<li>${x}</li>`).join("")}</ul></section>`).join("")}</div><div class="stack"><section class="card"><h3>تمسح بياناتك</h3><p>«امسح وصفاتي وبيانات ذوقي» في القايمة: من الجهاز ومن حسابك.</p><p>${ACCT ? `<a href="#account">صفحة حسابك</a> فيها` : "صفحة حسابك فيها"} «امسح حسابي»، وده بيمسح الحساب وكل اللي نشرته.</p></section><section class="card"><h3>عندك سؤال؟</h3><p>${contactHTML()}</p></section><p class="mute">مش بنبيع بياناتك، ومفيش إعلانات. آخر تعديل: ديسمبر 2026.</p></div></div>`;
PLUG.more.push(() => ["#privacy", "lock", "الخصوصية"]);
const goneBtn = () =>
  Backend.deleteAccount
    ? `<section class="sec"><button class="btn alt danger" data-a="delacct">امسح حسابي</button><p class="mute">بيمسح الحساب ووصفاتك ومنشوراتك وتعليقاتك والترابيزات اللي فتحتها.</p></section>`
    : "";
Object.assign(ACT, {
  async delacct() {
    sheet(
      `<h3>تمسح حسابك نهائي؟</h3><p>هيتمسح: وصفاتك وذوقك، ومنشوراتك وصورك وتعليقاتك، والترابيزات اللي فتحتها بكل الكلام اللي فيها. مفيش رجوع بعد كده.</p><div class="acts"><button class="btn" data-a="delyes">امسح كل حاجة</button><button class="btn alt" data-a="shut">خلّي حسابي</button></div>`,
    );
  },
  async delyes(t) {
    t.disabled = true;
    try {
      clearTimeout(sv.t);
      await dropPush();
      await Backend.deleteAccount();
    } catch (e) {
      logErr(e);
      closeSheet();
      toast("مقدرناش نمسح الحساب. جرّب تاني.");
      return;
    }
    closeSheet();
    ACCT = null;
    watchA();
    unsubAll();
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    DB = { users: {} };
    S.started = false;
    sv();
    toast("حسابك اتمسح");
    location.hash = "#home";
    render();
  },
});
