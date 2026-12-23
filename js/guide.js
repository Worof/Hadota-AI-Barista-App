/* The coffee guide, and what the server knows that this copy of the app does not. */
/* ---- the coffee guide ---- */
let GQ = "";
const gCard = k =>
  `<details class="card gd" id="g-${k.id}"><summary>${esc(k.t)}</summary><p>${esc(k.a)}</p>${stepsHTML(k.steps)}<div class="acts">${canSay("kb:" + k.id) ? `<button class="btn alt sm" data-a="ghear" data-id="${k.id}">${ic("sound")}اسمعها من حدوتة</button>` : ""}${k.go && drinkById(k.go) ? `<button class="btn sm" data-a="quick" data-s="${drinkById(k.go).serve[0]}" data-id="${k.go}">${ic("pot")}ظبّطها على ذوقي</button>` : ""}</div>${srcHTML((k.s || []).map(i => KB_SRC[i]).filter(Boolean))}</details>`;
const gList = () => {
  const w = Brain.words(GQ),
    cur = tid() || "eg",
    l = KBX().filter(
      k =>
        k.sec && (w.length ? w.every(x => Brain.words([k.t, k.k, (k.q || []).join(" "), k.a].join(" ")).some(y => y.startsWith(x))) : k.sec === cur),
    );
  return l.length
    ? `<div class="gl">${l.map(gCard).join("")}</div>`
    : `<div class="card empty"><h3>ملقيتش «${esc(GQ)}» في الدليل</h3><p class="mute">اسأل حدوتة عنها، يمكن يعرف.</p><a class="btn" href="#chat">اسأل حدوتة</a></div>`;
};
V.guide = () => {
  const cur = tid() || "eg";
  return `${head("دليل القهوة", "قهوة مصر والعالم العربي: حكايات ووصفات وماركات وأماكن. الأسعار والمواعيد بتتغير، فاسأل المكان قبل ما تنزل.")}<div class="gs"><label class="vh" for="gq">دوّر في الدليل</label><input type="text" id="gq" value="${esc(GQ)}" placeholder="دوّر: هيل، الفيشاوي، قهوة سعودي" enterkeyhint="search"></div><nav class="tabs" aria-label="أقسام الدليل">${KB_SEC.map(([k, l]) => `<a class="tab ${k === cur && !GQ ? "on" : ""}" href="#guide/${k}" ${k === cur && !GQ ? `aria-current="page"` : ""}>${l}</a>`).join("")}</nav><div id="gl">${gList()}</div>`;
};
/* what the server knows that this copy of the app does not: edited answers, votes, and everybody's average taste */
function learnShared() {
  if (Backend.knowledge)
    Backend.knowledge()
      .then(r => {
        if (!r || r.length < 20) return;
        const own = new Map(KB.map(k => [k.id, k]));
        Brain.build(
          r.map(k => {
            const o = own.get(k.id);
            return {
              ...(o || {}),
              id: k.id,
              x: k.expert,
              sec: k.section,
              t: k.title,
              k: k.keywords,
              q: k.questions,
              a: k.answer,
              steps: k.steps || undefined,
              edited: !!o && o.a !== k.answer,
            };
          }),
        );
      })
      .catch(() => {});
  if (Backend.answerScores)
    Backend.answerScores()
      .then(b => {
        BIAS = { ...b, ...BIAS };
      })
      .catch(() => {});
  if (Backend.tastePrior)
    Backend.tastePrior()
      .then(p => {
        PRIOR = p;
      })
      .catch(() => {});
}
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  ghear(t) {
    const k = KBX().find(x => x.id === t.dataset.id);
    if (k) speak(k.a, k.edited ? "" : "kb:" + k.id, true);
  },
});
