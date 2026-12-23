/* A photo of the cup or of the grind -> a careful guess at what to change. The server looks at the picture and forgets it (supabase/functions/read-cup). */
let PH = { what: "cup", tool: "", taste: "" },
  PHR = null,
  PHW = false;
const PH_TASTE = [
  ["bitter", "مُرّة"],
  ["sour", "حامضة"],
  ["weak", "خفيفة"],
  ["heavy", "تقيلة"],
  ["fine", "حلوة"],
];
const PH_SURE = { low: "تخمين بس", medium: "احتمال كويس", high: "باينة في الصورة" };
/* a file from the phone -> a small jpeg as text, the way the server wants it */
async function smallPhoto(file, side = 1024) {
  const b = await shrink(file, side, 0.75);
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = no;
    r.readAsDataURL(b);
  });
}
const phOut = () =>
  PHW
    ? `<div class="card" role="status"><p>ببص على الصورة…</p></div>`
    : PHR
      ? `<section class="card" role="status"><h3>اللي شايفه</h3>${PHR.sees ? `<p>${esc(PHR.sees)}</p>` : ""}${PHR.tips.length ? `<ol class="make">${PHR.tips.map(t => `<li><span>${t.why ? `<b>${esc(t.why)}</b><br>` : ""}${esc(t.fix)}</span></li>`).join("")}</ol>` : ""}<p class="mute">${PH_SURE[PHR.sure]}. الصورة مابتبينش الطعم ولا الحرارة، فجرّب حاجة واحدة في المرة.</p></section>`
      : "";
V.photo = () => {
  if (!Backend.readCup || !ACCT)
    return split(
      `${backTo("#more", "القايمة")}${head("صوّر قهوتك")}<div class="card empty"><h3>محتاجة حساب</h3><p class="mute">بالحساب تقدر تصوّر الفنجان أو الطحنة، وحدوتة يقولك إيه اللي ممكن يتظبط.</p><a class="btn" href="#account">سجّل دخول أو اعمل حساب</a></div>`,
    );
  const tag = (k, v, l) =>
    `<button class="tag ${PH[k] === v ? "on" : ""}" data-a="phset" data-k="${k}" data-v="${v}" aria-pressed="${PH[k] === v}">${l}</button>`;
  return split(
    `${backTo("#more", "القايمة")}${head("صوّر قهوتك", "هقولك إيه اللي ممكن يتظبط. تخمين شاطر، مش قياس.")}<div class="stack"><section class="card"><h3>هتصوّر إيه؟</h3><div class="tags">${tag("what", "cup", "الفنجان")}${tag("what", "grind", "البن المطحون")}</div><label class="fl" for="pht">معمولة بإيه؟</label><select id="pht"><option value="">مش مهم</option>${Object.keys(
      BREWER,
    )
      .map(m => `<option value="${m}" ${PH.tool === m ? "selected" : ""}>${A(METHOD_NAMES[m])}</option>`)
      .join(
        "",
      )}</select>${PH.what === "cup" ? `<h3 class="fl">طعمها كان عامل إزاي؟</h3><div class="tags">${PH_TASTE.map(([v, l]) => tag("taste", v, l)).join("")}</div>` : ""}<div class="acts"><button class="btn" data-a="phgo" ${PHW ? "disabled" : ""}>${ic("photo")}صوّر</button></div><input type="file" id="phf" accept="image/*" class="hide" aria-label="صورة القهوة"><p class="mute">${PH.what === "grind" ? "افرد شوية بن على ورقة بيضا وجنبهم عملة معدن، وصوّر من فوق في نور كويس." : "صوّر من فوق في نور كويس، والقهوة لسه معمولة."} الصورة بتتبعت لذكاء جوجل ومش بنحتفظ بيها، فماتصوّرش ناس.</p></section>${phOut()}</div>`,
    stage("", PHR ? "" : "وريني كده"),
  );
};
async function lookAt(file) {
  PHW = true;
  PHR = null;
  render();
  Hadota.react("think");
  let r = null;
  try {
    r = await Backend.readCup({ image: await smallPhoto(file), ...PH, taste: PH.what === "cup" ? PH.taste : "", woman: me().g === "f" });
  } catch (e) {
    logErr(e);
  }
  PHW = false;
  if (r && r.found) PHR = r;
  if (page() === "photo") {
    render();
    Hadota.react(r && r.found ? "yes" : "no");
  }
  if (!r || !r.found)
    toast(
      r && r.reason === "quota"
        ? "خلصت صور النهارده. جرّب بكره."
        : !r || r.reason
          ? "مقدرتش أشوف الصورة دلوقتي. جرّب بعد شوية."
          : PH.what === "grind"
            ? "مش شايف بن مطحون في الصورة. قرّب شوية وجرّب تاني."
            : "مش شايف قهوة في الصورة. قرّب شوية وجرّب تاني.",
    );
  track("photo_read", { what: PH.what, ok: !!(r && r.found) });
}
document.addEventListener("change", e => {
  if (e.target.id === "phf" && e.target.files[0]) lookAt(e.target.files[0]);
  if (e.target.id === "pht") PH.tool = e.target.value;
});
PLUG.more.push(() => ["#photo", "photo", "صوّر قهوتك", 0, 1]);
Object.assign(ACT, {
  phset(t) {
    const { k, v } = t.dataset;
    PH[k] = PH[k] === v && k !== "what" ? "" : v;
    PHR = null;
    render();
  },
  phgo() {
    $("#phf").value = "";
    $("#phf").click();
  },
});
