/* Sign in and out. */
const acctNote = () =>
  Backend.kind === "supabase"
    ? "بالحساب خلطاتك تتحفظ وتلاقيها على أي جهاز، وتقدر تنشر وتقعد على ترابيزة في الحكواتية."
    : Backend.kind === "preview"
      ? "اكتب اسمك وفعّل حسابك، وبعدها تدخل الحكواتية."
      : "خلطاتك محفوظة على الجهاز ده. الحكواتية مش متاحة دلوقتي.";
V.account = () => {
  const em = Backend.needsEmail;
  if (ACCT)
    return split(
      `${head("حسابك")}<div class="stack"><div class="card"><div class="phd">${avatar(ACCT.name, ACCT.id)}<div><b>${esc(ACCT.name)}</b><span class="mute">خلطاتك وتقييماتك محفوظة على حسابك.</span></div></div></div><div class="list"><a class="row" href="#usage">${ic("chart")}<span>وصفاتي وذوقي</span>${ic("go")}</a><a class="row" href="#community">${ic("people")}<span>${T.nav.community}</span>${ic("go")}</a></div><button class="btn alt" data-a="logout">تسجيل خروج</button>${blockedList()}${goneBtn()}</div>`,
    );
  return split(
    `${head("حسابك في حدوتة", acctNote())}<div class="card form"><label class="fl" for="an">اسمك</label><input type="text" id="an" maxlength="30" autocomplete="given-name" value="${me() ? esc(me().name) : ""}">${em ? `<label class="fl" for="ae">الإيميل</label><input type="email" id="ae" dir="ltr" autocomplete="email" inputmode="email"><label class="fl" for="ap">كلمة السر</label><input type="password" id="ap" dir="ltr" autocomplete="current-password" aria-describedby="aph"><p class="mute" id="aph">٨ حروف على الأقل</p>` : ""}<button class="btn" data-a="signup">${em ? "اعمل حساب" : "فعّل حسابي"}</button>${em ? `<p class="mute">قبل ما تعمل حساب، شوف <a href="#privacy">بنحفظ إيه عنك</a>.</p>` : ""}${em ? `<button class="btn alt" data-a="signin">عندي حساب، دخّلني</button>` : ""}</div>`,
    stage("", "سيبلي اسمك وأنا أفتكر قهوتك"),
  );
};
async function afterAuth(a) {
  ACCT = a;
  emit("auth", a);
  watchA();
  syncPush();
  learnShared();
  if (!me() || me().name !== a.name) signIn(a.name);
  try {
    const d = await Backend.loadData();
    if (d && d.history && d.history.length >= me().history.length) {
      DB.users[DB.current] = { ...d, g: d.g || me().g, name: a.name };
      sv();
    } else if (d && d.g && !me().g) {
      me().g = d.g;
      sv();
    }
  } catch (e) {}
  emit("ready", a);
  render();
}
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  async signup() {
    const n = $("#an").value.trim();
    if (!n) {
      $("#an").focus();
      return;
    }
    try {
      const em = Backend.needsEmail;
      await afterAuth(await Backend.signUp(em ? $("#ae").value.trim() : "", em ? $("#ap").value : "", n));
      location.hash = "#community";
    } catch (e) {
      toast(errMsg(e));
    }
  },
  async signin() {
    try {
      await afterAuth(await Backend.signIn($("#ae").value.trim(), $("#ap").value));
      location.hash = "#community";
    } catch (e) {
      toast(errMsg(e));
    }
  },
  async logout() {
    await dropPush();
    await Backend.signOut();
    ACCT = null;
    watchA();
    unsubAll();
    location.hash = "#home";
    render();
  },
});
