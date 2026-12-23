/* Everything Hadota says and hears: the typed caption, the recordings, the cafe sound, the microphone. Another voice service means changing speak() only. */
const CAFE = "url:assets/cafe.mp3";
/* say(): speaks `t`; the caption types `shown` (the question itself is always on screen at once, nobody waits for it) */
let speaking = false;
let mute = !!UI.mute,
  vol = typeof UI.vol === "number" ? UI.vol : 0.35,
  ac,
  gain,
  tk = 0;
const talk = o => Hadota.talk(o || speaking);
function say(t, el, shown) {
  if (!el) return;
  t = gv(t);
  const my = ++tk,
    c = shown === undefined ? t : gv(shown);
  if (!mute) speak(t);
  if (calm()) {
    el.textContent = c;
    return;
  }
  el.textContent = "";
  talk(true);
  let i = 0;
  const iv = setInterval(() => {
    if (my !== tk || !el.isConnected) {
      clearInterval(iv);
      return;
    }
    el.textContent = c.slice(0, ++i);
    if (i >= c.length) {
      clearInterval(iv);
      if (my === tk) talk(false);
    }
  }, 32);
}
async function cafe() {
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    gain = ac.createGain();
    gain.gain.value = 0;
    gain.connect(ac.destination);
    const raw = CAFE.startsWith("url:") ? await (await fetch(CAFE.slice(4))).arrayBuffer() : Uint8Array.from(atob(CAFE), c => c.charCodeAt(0)).buffer;
    const b = await ac.decodeAudioData(raw);
    const s = ac.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.connect(gain);
    s.start();
    gain.gain.setTargetAtTime(mute ? 0 : vol, ac.currentTime, 0.6);
  } catch (e) {
    try {
      const a = new Audio(CAFE.startsWith("url:") ? CAFE.slice(4) : "data:audio/mpeg;base64," + CAFE);
      a.loop = true;
      a.volume = mute ? 0 : vol;
      a.play();
      window._a = a;
    } catch (_) {}
  }
}
function audio() {
  if (gain) gain.gain.setTargetAtTime(mute ? 0 : vol, ac.currentTime, 0.2);
  if (window._a) window._a.volume = mute ? 0 : vol;
  if (mute) stopVoice();
  UI.mute = mute;
  UI.vol = vol;
  uiSave();
  soundBtn();
}
function soundBtn() {
  const b = $("#mb");
  b.innerHTML = ic(mute ? "muted" : "sound");
  b.setAttribute("aria-label", mute ? T.app.unmute : T.app.mute);
}
/* ---- sound: one Egyptian male voice, and silence when you leave the app ---- */
/* recordings are found by their words, so "أيوة جاااي" and "أيوة جاااي!" are the same line */
let VM = null;
const vkey = t => (t.startsWith("kb:") ? t : t.replace(/[.!؟?،\s]+$/, ""));
const VMP = fetch("assets/voice/manifest.json")
  .then(r => (r.ok ? r.json() : {}))
  .catch(() => ({}))
  .then(j => {
    VM = Object.fromEntries(Object.entries(j).map(([k, v]) => [vkey(k), v]));
  });
/* "f:..." is the same sentence said to a woman when only the sound differs ("نفسك" is "nafsak" or "nafsik") */
const clip1 = k => (me() && me().g === "f" && VM["f:" + k]) || VM[k],
  clipOf = t => VM && (clip1(vkey(t)) || clip1(vkey(t.replace(/^(طيب|تمام|حلو|قولّي|قوليلي)، /, ""))));
/* one player for everything he says. Phones allow sound only from a player that was started by a tap, so the first tap anywhere starts it, silently */
const VOICE = new Audio();
VOICE.preload = "auto";
const unlock = () => {
  VOICE.src =
    "data:audio/wav;base64," +
    btoa("RIFF\x2c\x04\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x08\x04\0\0" + "\x80".repeat(1032));
  const p = VOICE.play();
  if (p) p.catch(() => {});
};
document.addEventListener(
  "click",
  () => {
    if (!speaking) unlock();
  },
  { capture: true, once: true },
);
/* he calls people by name: one recording per first name, under "@name" in the manifest. A name without a recording stays in the caption only */
const LATIN = {
  mohamed: "محمد",
  mohammed: "محمد",
  muhammad: "محمد",
  mohammad: "محمد",
  mohamad: "محمد",
  ahmed: "أحمد",
  ahmad: "أحمد",
  mahmoud: "محمود",
  mahmood: "محمود",
  mostafa: "مصطفى",
  mustafa: "مصطفى",
  moustafa: "مصطفى",
  ali: "علي",
  aly: "علي",
  hassan: "حسن",
  hasan: "حسن",
  hussein: "حسين",
  ibrahim: "إبراهيم",
  youssef: "يوسف",
  yousef: "يوسف",
  yusuf: "يوسف",
  omar: "عمر",
  khaled: "خالد",
  khalid: "خالد",
  karim: "كريم",
  kareem: "كريم",
  tarek: "طارق",
  tariq: "طارق",
  amr: "عمرو",
  amro: "عمرو",
  hisham: "هشام",
  hesham: "هشام",
  walid: "وليد",
  waleed: "وليد",
  sameh: "سامح",
  sherif: "شريف",
  yasser: "ياسر",
  ayman: "أيمن",
  ashraf: "أشرف",
  islam: "إسلام",
  eslam: "إسلام",
  abdallah: "عبدالله",
  abdullah: "عبدالله",
  abdelrahman: "عبدالرحمن",
  abdulrahman: "عبدالرحمن",
  marwan: "مروان",
  ziad: "زياد",
  zeyad: "زياد",
  adam: "آدم",
  seif: "سيف",
  hamza: "حمزة",
  yassin: "ياسين",
  yaseen: "ياسين",
  mazen: "مازن",
  bassem: "باسم",
  ramy: "رامي",
  rami: "رامي",
  hany: "هاني",
  hani: "هاني",
  wael: "وائل",
  tamer: "تامر",
  ehab: "إيهاب",
  emad: "عماد",
  adel: "عادل",
  saeed: "سعيد",
  said: "سعيد",
  salah: "صلاح",
  gamal: "جمال",
  kamal: "كمال",
  magdy: "مجدي",
  samir: "سمير",
  nabil: "نبيل",
  fouad: "فؤاد",
  mina: "مينا",
  george: "جورج",
  peter: "بيتر",
  michael: "مايكل",
  fady: "فادي",
  fadi: "فادي",
  belal: "بلال",
  bilal: "بلال",
  anas: "أنس",
  moaz: "معاذ",
  worof: "وروف",
  youmna: "يمنى",
  yomna: "يمنى",
  yumna: "يمنى",
  ola: "علا",
  anwar: "أنور",
  anwer: "أنور",
  samah: "سماح",
  fatma: "فاطمة",
  fatima: "فاطمة",
  mariam: "مريم",
  maryam: "مريم",
  sara: "سارة",
  sarah: "سارة",
  nour: "نور",
  noor: "نور",
  aya: "آية",
  heba: "هبة",
  hiba: "هبة",
  mona: "منى",
  salma: "سلمى",
  yasmin: "ياسمين",
  yasmine: "ياسمين",
  nada: "ندى",
  dina: "دينا",
  rania: "رانيا",
  reham: "ريهام",
  riham: "ريهام",
  shaimaa: "شيماء",
  shimaa: "شيماء",
  eman: "إيمان",
  iman: "إيمان",
  asmaa: "أسماء",
  hoda: "هدى",
  huda: "هدى",
  amira: "أميرة",
  nourhan: "نورهان",
  norhan: "نورهان",
  rana: "رنا",
  mai: "مي",
  may: "مي",
  hagar: "هاجر",
  jana: "جنى",
  malak: "ملك",
  farah: "فرح",
  laila: "ليلى",
  layla: "ليلى",
  habiba: "حبيبة",
  menna: "منة",
  mennah: "منة",
  esraa: "إسراء",
  israa: "إسراء",
  alaa: "آلاء",
  zeinab: "زينب",
  zainab: "زينب",
  noha: "نهى",
  nadia: "نادية",
  soad: "سعاد",
  abeer: "عبير",
  marwa: "مروة",
  ghada: "غادة",
  hala: "هالة",
  radwa: "رضوى",
  rawan: "روان",
  bassant: "بسنت",
  basant: "بسنت",
  shahd: "شهد",
  yara: "يارا",
  lina: "لينا",
  reem: "ريم",
  dalia: "داليا",
  engy: "إنجي",
  maria: "ماريا",
  marina: "مارينا",
  christine: "كريستين",
  hanan: "حنان",
  wafaa: "وفاء",
  safaa: "صفاء",
  naglaa: "نجلاء",
  rahma: "رحمة",
  khadija: "خديجة",
  aisha: "عائشة",
  soha: "سهى",
  lamia: "لمياء",
  jihan: "جيهان",
  gihan: "جيهان",
};
const nkey = n => normAr(n).replace(/[^ء-يa-z]/gi, "");
let NCL = null,
  NCV = null;
function nameClip() {
  if (!VM || !me()) return "";
  if (NCV !== VM) {
    NCV = VM;
    NCL = new Map(
      Object.keys(VM)
        .filter(k => k[0] === "@")
        .map(k => [nkey(k.slice(1)), VM[k]]),
    );
  }
  const w = rn().trim().split(/\s+/),
    a = x => NCL.get(nkey(LATIN[x.toLowerCase().replace(/[^a-z]/g, "")] || x));
  return w.length > 1 && /^(عبد|abd|abdel|abdul|abdal)$/i.test(w[0]) ? a(w[0] + w[1]) || "" : a(w[0]) || "";
}
const spoken = t => {
  const n = rn();
  return t
    .split("يا " + n)
    .join("")
    .split(n)
    .join("")
    .replace(/\s+/g, " ")
    .replace(/\s([!،.؟?])/g, "$1")
    .replace(/^[\s،,]+/, "")
    .trim();
};
const sentences = t =>
  spoken(t)
    .split(/(?<=[.!؟?])\s+/)
    .map(x => x.trim())
    .filter(Boolean);
/* "نورتنا تاني يا محمد!" = the line, then the name; "طيب يا محمد، ..." = the name, then the line */
function withName(t) {
  const n = "يا " + rn(),
    c = nameClip(),
    out = [];
  for (const raw of t.split(/(?<=[.!؟?])\s+/)) {
    const i = c ? raw.indexOf(n) : -1,
      b = spoken(raw).replace(/^[!،.\s]+$/, ""),
      first =
        i >= 0 &&
        !raw
          .slice(0, i)
          .replace(/طيب|تمام|حلو|قولّي|قوليلي/, "")
          .trim();
    if (first) out.push(c);
    if (b) out.push(clipOf(b));
    if (i >= 0 && !first) out.push(c);
  }
  return out;
}
function stopVoice() {
  vk++;
  VOICE.onended = VOICE.onerror = null;
  try {
    VOICE.pause();
  } catch (e) {}
  try {
    if (window.speechSynthesis) speechSynthesis.cancel();
  } catch (e) {}
  if (speaking) hold(false);
}
function playClips(l, my) {
  let i = 0;
  const nx = () => {
    if (my !== vk) return;
    if (i >= l.length) {
      hold(false);
      return;
    }
    VOICE.onended = nx;
    VOICE.onerror = () => my === vk && hold(false);
    VOICE.src = l[i++];
    hold(true);
    const p = VOICE.play();
    if (p) p.catch(() => my === vk && hold(false));
  };
  nx();
}
/* One man speaks: (1) his recorded clips, (2) the same kind of Egyptian male voice from the server for new sentences, (3) only when there are no
   recordings at all, the device's Egyptian male voice if it has one. No other voice is ever used; without one of these the caption is enough. */
const SHAKIR = () => {
  if (VM && Object.keys(VM).length) return null;
  try {
    return speechSynthesis.getVoices().find(v => /^ar[-_]EG/i.test(v.lang) && /shakir/i.test(v.name)) || null;
  } catch (e) {
    return null;
  }
};
let vk = 0,
  VOFF = 0;
/* a "listen" button is shown only when he really has a voice for it */
const canSay = key => !!((VM && key && VM[key]) || SHAKIR() || (Backend.voice && ACCT && Date.now() > VOFF));
function hold(on) {
  speaking = on;
  Hadota.talk(on);
  if (gain && !mute) gain.gain.setTargetAtTime(on ? vol * 0.3 : vol, ac.currentTime, 0.25);
}
async function speak(t, key, forced) {
  t = gv(t);
  stopVoice();
  const my = vk,
    go = l => playClips(l, my);
  if (!VM) {
    await VMP;
    if (my !== vk) return;
  }
  if (key && VM[key]) return go(["assets/voice/" + VM[key]]);
  const GQL = "أكلمك كراجل ولا كست؟";
  if (t.includes(GQL) && !clipOf(GQL)) t = t.replace(GQL, "").trim(); // not recorded yet: greet anyway, the question is on the screen
  const ss = withName(t);
  if (ss.length && ss.every(Boolean)) return go(ss.map(x => "assets/voice/" + x)); // "طيب، ..." uses the plain question's recording
  if (Backend.voice && ACCT && Date.now() > VOFF)
    try {
      const b = await Backend.voice(spoken(t));
      if (my !== vk) return;
      if (b) return go([URL.createObjectURL(b)]);
      VOFF = Date.now() + 6e5;
    } catch (e) {
      VOFF = Date.now() + 6e5;
    }
  const v = SHAKIR();
  if (v && my === vk) {
    const u = new SpeechSynthesisUtterance(spoken(t));
    u.voice = v;
    u.lang = v.lang;
    u.pitch = 0.95;
    u.onstart = () => my === vk && hold(true);
    u.onend = u.onerror = () => my === vk && hold(false);
    speechSynthesis.speak(u);
    return;
  }
  if (forced) toast("الرد ده لسه مالوش تسجيل صوتي");
}
function hushAudio(hide) {
  try {
    if (hide) {
      if (ac && ac.state === "running") ac.suspend();
      if (window._a) window._a.pause();
      stopVoice();
    } else {
      if (ac && ac.state === "suspended") ac.resume();
      if (window._a && !mute) window._a.play().catch(() => {});
    }
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => hushAudio(document.hidden));
addEventListener("pagehide", () => hushAudio(true));
addEventListener("pageshow", () => hushAudio(false));
function listen(cb) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) {
    toast("المتصفح ده مش بيدعم تسجيل الصوت. جرّب Chrome أو Edge.");
    return;
  }
  const r = new R();
  r.lang = "ar-EG";
  r.interimResults = false;
  r.maxAlternatives = 3;
  r.onresult = e => cb([...e.results[0]].map(x => x.transcript));
  r.onerror = e => toast(e.error === "not-allowed" ? "اسمح للمتصفح باستخدام الميكروفون." : "مسمعتش حاجة، جرّب تاني");
  try {
    r.start();
    toast("سامعك… قول إجابتك");
  } catch (e) {}
}
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  mute() {
    mute = !mute;
    audio();
    if (page() === "more") render();
  },
});
