/* Brewing with wet hands: "اللي بعدها", "ابدأ الوقت", "وقّف". The phone's own speech recognition does the listening, so it is free and not in every browser. */
let EARS = null,
  EARS_ON = false,
  EARS_BAD = 0;
const HearAPI = () => window.SpeechRecognition || window.webkitSpeechRecognition;
/* a sentence -> the button it means. The longest-lived mistake is hearing "ابدا" inside another word, so whole words only */
const ORDERS = [
  ["bdone", /(^| )(خلصت|خلصنا|تمت)( |$)/],
  ["bback", /(^| )(اللي قبلها|قبلها|ارجع|ارجعي|رجعني|رجعيني|السابقه|back)( |$)/],
  ["stop", /(^| )(وقف|وقفي|اقف|ستوب|استني|استنا|stop)( |$)/],
  ["start", /(^| )(ابدا|ابدئي|ابدء|شغل|شغلي|كمل الوقت|احسب|start)( |$)/],
  ["bnext", /(^| )(اللي بعدها|بعدها|بعدو|بعده|التاليه|التالي|كمل|كملي|next)( |$)/],
];
const orderOf = said => {
  const t = normAr(said) // first, so the shadda in "وقّف" does not cut the word in two
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ");
  return (ORDERS.find(o => o[1].test(t)) || [""])[0];
};
function obey(what) {
  if (page() !== "brew" || !BR) return false;
  const running = !!BR.end,
    has = a => !!document.querySelector(`#view [data-a=${a}]`);
  const a = what === "start" ? (running ? "" : "tgo") : what === "stop" ? (running ? "tgo" : "") : what === "bnext" && !has("bnext") ? "" : what;
  if (!a || !has(a)) return false;
  ACT[a]();
  return true;
}
function deaf() {
  EARS_ON = false;
  const r = EARS;
  EARS = null;
  if (r) {
    r.onend = r.onerror = r.onresult = null;
    try {
      r.stop();
    } catch (e) {}
  }
}
function hear() {
  const R = HearAPI(),
    r = (EARS = new R());
  r.lang = "ar-EG";
  r.continuous = true;
  r.interimResults = false;
  r.maxAlternatives = 3;
  r.onresult = e => {
    EARS_BAD = 0;
    if (speaking) return; // that was Hadota, not the user
    const alts = [...e.results[e.results.length - 1]].map(x => x.transcript),
      what = alts.map(orderOf).find(Boolean);
    if (what && obey(what)) toast("سمعتك: " + alts.find(orderOf).trim());
  };
  r.onerror = e => {
    if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) {
      deaf();
      toast("اسمح للمتصفح باستخدام الميكروفون.");
      if (page() === "brew") render();
    } else if (e.error !== "no-speech") EARS_BAD++;
  };
  /* phones stop listening after a silence, so it is started again while the page is open */
  r.onend = () => {
    if (EARS !== r) return;
    if (page() !== "brew" || EARS_BAD > 3) {
      deaf();
      if (page() === "brew") {
        toast("السماعة وقفت. دوس عليها تاني لو محتاجها.");
        render();
      }
      return;
    }
    setTimeout(() => EARS === r && !document.hidden && hear(), 300);
  };
  try {
    r.start();
  } catch (e) {
    logErr(e);
    deaf();
  }
}
PLUG.brew.push(() =>
  HearAPI()
    ? `<div class="ears"><button class="btn alt" data-a="ears" aria-pressed="${EARS_ON}">${ic("mic")}${EARS_ON ? "وقّف السماعة" : "إيدي مشغولة، اسمعني"}</button><p class="mute">${EARS_ON ? "سامعك. قول «اللي بعدها» أو «ابدأ الوقت» أو «وقّف» أو «اللي قبلها»." : "وانت بتعمل القهوة قول «اللي بعدها» من غير لمس الشاشة. المتصفح هو اللي بيحوّل صوتك لكلام."}</p></div>`
    : "",
);
Object.assign(ACT, {
  ears() {
    if (EARS_ON) deaf();
    else {
      EARS_ON = true;
      EARS_BAD = 0;
      hear();
    }
    render();
  },
});
addEventListener("hashchange", () => page() !== "brew" && EARS_ON && deaf());
document.addEventListener("visibilitychange", () => {
  if (!EARS_ON) return;
  if (document.hidden && EARS) EARS.stop();
  else if (!document.hidden && page() === "brew") hear();
});
