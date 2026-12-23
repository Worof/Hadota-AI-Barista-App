/* Taste training: a few minutes each with things from the kitchen. Learn one difference, then prove it blind with three cups, two of them the same (the "triangle test" that professional tasters use). */
const LESSONS = [
  {
    id: "sour",
    t: "حامض ولا مُرّ؟",
    why: "أكتر حاجتين بيتلخبطوا، وكل واحدة علاجها عكس التانية.",
    need: ["نص كوباية ميّه عليها كام نقطة لمون", "شاي تقيل من غير سكر، أو حتة شيكولاتة غامقة"],
    do: [
      "خد رشفة من ميّة اللمون. الحامض بيخلّي ريقك يجري على جناب لسانك.",
      "اشرب ميّه، وخد رشفة من الشاي. المُرّ بيقعد في آخر لسانك وبينشّف.",
      "دلوقتي خد رشفة من قهوتك: ريقك جري ولا بقك نشف؟",
    ],
    learn: "حامضة زيادة: الميّه ماخدتش كفاية من البن، فنعّم الطحنة أو زوّد الوقت. مُرّة زيادة: خدت أكتر من اللازم، فاعمل العكس.",
    a: "قهوة عادية",
    b: "نفس القهوة وعليها نقطتين لمون",
    tags: ["too-acidic", "too-bitter"],
  },
  {
    id: "body",
    t: "خفيف ولا تقيل؟",
    why: "القوام إحساس في البق، مش طعم.",
    need: ["كوباية ميّه", "كوباية لبن"],
    do: [
      "خد رشفة ميّه وحرّكها في بقك. خفيفة وبتختفي بسرعة.",
      "خد رشفة لبن وعمل نفس الحاجة. بيملى البق ويسيب طبقة.",
      "خد رشفة من قهوتك: أقرب للميّه ولا للبن؟",
    ],
    learn: "عايزها أتقل: بن أكتر، أو كنكة وفرنش بريس بدل الفلتر الورق. عايزها أخف: العكس.",
    a: "قهوة عادية",
    b: "نفس القهوة وعليها معلقتين ميّه سخنة",
    tags: ["too-heavy", "too-light"],
  },
  {
    id: "sweet",
    t: "الحلاوة من غير سكر",
    why: "البن الكويس فيه حلاوة خفيفة لوحده.",
    need: ["كوبايتين ميّه", "ربع معلقة صغيرة سكر"],
    do: [
      "دوّب السكر في كوباية منهم، ودوق الاتنين.",
      "ركّز في أول لحظة وآخر لحظة، الحلاوة بتبان فيهم.",
      "دوق القهوة من غير سكر وهي دافية، مش سخنة قوي. الحلاوة بتبان أكتر لما تهدا.",
    ],
    learn: "لو حسيت بالحلاوة لوحدها، جرّب تقلّل السكر نص معلقة. ولو القهوة مُرّة ومفيهاش حلاوة، غالباً البن غامق زيادة.",
    a: "ميّه بس",
    b: "ميّه دايب فيها ربع معلقة سكر",
    tags: ["not-sweet", "too-sweet"],
  },
  {
    id: "aroma",
    t: "الطعم اللي في مناخيرك",
    why: "الفواكه والمكسرات والورد في القهوة كلها ريحة.",
    need: ["فنجان قهوة", "حتة شيكولاتة أو مكسرات أو فاكهة من البيت"],
    do: [
      "اقفل مناخيرك بإيدك وخد رشفة. هتحس بمُرّ أو حامض بس.",
      "سيب مناخيرك وانت بتبلع. الطعم كله هيرجع مرة واحدة.",
      "شم الحاجة اللي من البيت، وبعدها القهوة. في حاجة شبهها؟",
    ],
    learn: "لما حدوتة يسألك عن الطعم، فكّر في الريحة الأول: فاكهة، مكسرات، ورد، ولا دخان؟",
    a: "",
    b: "",
    tags: [],
  },
];
let TR = null; // the blind test that is going on: {id, odd, twin}
const trained = () => (me() && me().train) || {};
const lessonOf = id => LESSONS.find(l => l.id === id);
const newTest = (id, rnd = Math.random) => ({ id, odd: 1 + Math.floor(rnd() * 3), of: rnd() < 0.5 ? "a" : "b" });
V.train = () => {
  if (!me()) return V.ask();
  const l = lessonOf(tid());
  if (!l)
    return split(
      `${backTo("#more", "القايمة")}${head("درّب لسانك", "كل درس دقايق بحاجات من المطبخ. لما تعرف توصف الطعم، حدوتة يعرف يظبطه.")}<div class="list">${LESSONS.map(
        x => {
          const r = trained()[x.id];
          return `<a class="rrow" href="#train/${x.id}"><span><b>${x.t}</b><span class="mute">${r ? (r.tries ? `عرفتها ${r.right} من ${r.tries}` : "خلصته") : x.why}</span></span>${r && (r.right || !x.a) ? ic("check") : ""}<span class="chev">${ic("go")}</span></a>`;
        },
      ).join("")}</div>`,
      stage("", "دوق معايا"),
    );
  const T1 = TR && TR.id === l.id ? TR : null,
    cup = n => ((n === T1.odd) === (T1.of === "a") ? l.a : l.b);
  const test = !l.a
    ? `<button class="btn" data-a="trdone" data-id="${l.id}">${ic("check")}خلصت الدرس</button>`
    : !T1
      ? `<section class="card"><h3>اختبر نفسك</h3><p>تلات فناجين: اتنين زي بعض وواحد مختلف. خلّي حد في البيت يجهّزهم من غير ما تشوف، أو اكتب الرقم تحت كل فنجان ولفّهم.</p><button class="btn" data-a="trgo" data-id="${l.id}">ابدأ الاختبار</button></section>`
      : T1.ask
        ? `<section class="card"><h3>أنهي فنجان مختلف؟</h3><p class="mute">رشفة صغيرة من كل واحد، وميّه بينهم.</p><div class="acts">${[1, 2, 3].map(n => `<button class="btn alt" data-a="trpick" data-n="${n}">فنجان ${n}</button>`).join("")}</div></section>`
        : `<section class="card"><h3>جهّز الفناجين</h3><p class="mute">الجزء ده للي بيجهّز. اللي هيدوق مايبصّش.</p><dl class="kvs">${[1, 2, 3].map(n => `<div><dt>فنجان ${n}</dt><dd>${cup(n)}</dd></div>`).join("")}</dl><button class="btn" data-a="trask">جاهزين</button></section>`;
  return split(
    `${backTo("#train", "الدروس")}${head(l.t, l.why)}<div class="stack"><section class="card"><h3>هات</h3><ul>${l.need.map(x => `<li>${x}</li>`).join("")}</ul><h3>جرّب</h3><ol class="make">${l.do.map(x => `<li><span>${x}</span></li>`).join("")}</ol></section><div class="warn">${ic("info")}<p>${l.learn}</p></div>${test}</div>`,
    stage("", T1 && T1.ask ? "ركّز" : ""),
  );
};
/* next to the words he asks people to choose from */
const trainHint = () => {
  const d = trained();
  return d.sour && d.body ? "" : `<p class="mute">مش متأكد حامضة ولا مُرّة؟ <a href="#train/sour">درس دقيقتين</a> يعرّفك الفرق.</p>`;
};
PLUG.more.push(() => ["#train", "star", "درّب لسانك", 0, 1]);
Object.assign(ACT, {
  trgo(t) {
    TR = newTest(t.dataset.id);
    render();
  },
  trask() {
    TR.ask = 1;
    render();
  },
  trpick(t) {
    const u = me(),
      ok = +t.dataset.n === TR.odd,
      r = trained()[TR.id] || { right: 0, tries: 0 };
    u.train = { ...trained(), [TR.id]: { right: r.right + (ok ? 1 : 0), tries: r.tries + 1 } };
    sv();
    track("taste_test", { lesson: TR.id, ok });
    toast(ok ? "صح! لسانك شاطر." : `المختلف كان فنجان ${TR.odd}. عادي، جرّبها تاني.`);
    Hadota.react(ok ? "party" : "sad");
    TR = null;
    render();
  },
  trdone(t) {
    me().train = { ...trained(), [t.dataset.id]: { right: 0, tries: 0 } };
    sv();
    location.hash = "#train";
  },
});
