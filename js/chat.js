/* Ask Hadota: the conversation. Where the answer comes from is Backend.ask (a real model) or Brain (on the phone). */
/* ---- "Ask Hadota": for signed-in people the real language model answers everything, with the whole chat, his knowledge and the person's taste in front of it.
   His own small brain on the phone answers when there is no account, no internet, or the model is busy, and always answers pregnancy and heart questions with the reviewed text ---- */
let CH = [],
  BIAS = {},
  WAIT = false,
  SRV = 0;
const ASKS = ["أطحن البن إزاي للكنكة؟", "عايز حاجة ساقعة ومش مسكرة", "يعني إيه قهوة مظبوط؟", "أقعد فين في وسط البلد؟", "القهوة طالعة مُرّة ليه؟"];
const whoL = () => (me() && me().g === "f" ? "العميل ست، كلّمها بصيغة المؤنث. " : "");
const SURE = 0.42;
const orderText = a => {
  const d = drinkById(a.drink),
    p = [a.serve === "iced" ? "ساقعة" : "سخنة"],
    L = (k, m) => m[a[k]] && p.push(m[a[k]]);
  L("sweetness", { none: "من غير سكر", light: "سكر خفيف", medium: "مظبوط", sweet: "مسكرة" });
  L("strength", { light: "خفيفة", strong: "تقيلة" });
  L("caffeine", { gentle: "كافيين هادي", kick: "تصحصح" });
  many(a, "flavor").forEach(x => {
    const o = FLAVORS.find(y => y.id === x);
    if (o) p.push("طعم " + A(o.name));
  });
  return A(d.name).replace(/\s*\(.*\)/, "") + "، " + p.join("، ");
};
const orderReply = (o, lead) => {
  const l = lastR(),
    r = Brain.toAnswers(o, l && l.drink),
    all = { ...r.answers, ...(r.wish || {}) };
  if (!drinkById(r.answers.drink)) return null;
  return { text: (lead || "فهمتك.") + (lead ? "" : " اللي يليق على كلامك: " + orderText(all) + "."), order: { ans: r.answers, wish: r.wish } };
};
const cardOf = k => ({ text: k.a, kb: k.id, steps: k.steps || null, src: (k.s || []).map(i => KB_SRC[i]).filter(Boolean), drink: k.go || null });
/* the last blends and how he liked them, for the model */
const tasteCtx = () =>
  ((me() || {}).history || [])
    .slice(-6)
    .reverse()
    .map(e => recipeTitle(e) + (e.rating ? ` (${e.rating} من 5)` : "") + (e.fb && e.fb.text ? `: «${e.fb.text.slice(0, 80)}»` : ""))
    .join("، ");
async function askModel(q, past, x) {
  if (!Backend.ask || !ACCT || Date.now() < SRV || navigator.onLine === false) return null;
  try {
    const r = await Promise.race([
      new Promise(k => setTimeout(k, 45e3)),
      Backend.ask({
        q,
        expert: x,
        ctx: [tasteCtx(), ...PLUG.context.map(fn => fn())].filter(Boolean).join(". "),
        rules: whoL() + ruleLines(me() && me().prefs).join("، "),
        history: past.slice(-20).map(m => ({ role: m.u ? "user" : "assistant", text: m.text + (m.steps ? " " + m.steps.join(" ") : "") })),
      }),
    ]);
    if (r && r.text) {
      const o = r.order && orderReply({ a: r.order, milky: false, nomilk: false }, r.text),
        src = new Map();
      for (const id of r.kb || []) {
        const k = KBX().find(z => z.id === id);
        for (const i of (k && k.s) || []) if (KB_SRC[i]) src.set(i, KB_SRC[i]);
      }
      return {
        text: r.text,
        steps: r.steps || null,
        order: o ? o.order : null,
        map: r.map || undefined,
        src: [...src.values()].slice(0, 4),
        chips: r.next || [],
        keep: r.remember,
        x,
        eng: "model",
      };
    }
    if (r && r.reason === "quota") {
      SRV = Date.now() + 36e5;
      if (!QUOTA) {
        QUOTA = true;
        toast("خلصت أسئلتك الذكية النهارده. هجاوبك من معلوماتي لحد بكره.");
      }
    } else SRV = Date.now() + (r && r.reason === "no-model" ? 6e5 : 3e4);
  } catch (e) {
    SRV = Date.now() + 3e4;
  }
  return null;
}
let QUOTA = false;
const firstQ = l => (l || []).map(k => (k.q || [])[0]).filter(Boolean);
/* one kind of answer of his small brain (brain.js), one entry. A new kind = a new line here */
const REPLY = {
  order: t => orderReply(t.order),
  off: () => ({ text: Brain.OFF, clip: "off", chips: ASKS.slice(0, 2) }),
  where: (t, { sorry }) => ({
    text:
      sorry +
      (t.city
        ? `معنديش أماكن متأكد منها في ${t.city}، ومش هخترعلك اسم من دماغي. دوّر على الخريطة، وابدأ باللي تقييمه عالي وبيقولك البن بتاعه منين ومحمص إمتى.`
        : "معرفش انت فين دلوقتي. الخريطة هتوريك اللي حواليك، أو قولّي اسم مدينتك وأشوف عندي إيه."),
    map: t.city,
    chips: ["ارشحلي كافيه في القاهرة", "اشرب قهوة فين في اسكندرية"],
  }),
  noinfo: t => ({
    text: `معنديش معلومة مؤكدة عن «${t.name}»، ومش هقول رأي من غير مصدر. جرّب مية جرام الأول، وشوف تاريخ التحميص على الكيس.`,
    chips: ["ماركات البن المصرية"],
  }),
  again: t => ({ text: "معلش، فهمتك غلط. قولهالي بكلمة تانية، أو اختار أقرب واحدة لقصدك:", eng: "unsure", chips: firstQ(t.facts) }),
  kb: (t, { sorry, more }) => {
    const c = cardOf(t.kb);
    return { ...c, text: (t.conf >= SURE ? sorry : "") + c.text, chips: more };
  },
  unsure: t => ({
    text: "مش متأكد إني فهمتك صح. قولها بطريقة تانية، أو اختار سؤال قريب:",
    eng: "unsure",
    chips: t.facts && t.facts.length ? firstQ(t.facts).slice(0, 3) : ASKS.slice(0, 3),
  }),
};
/* one question in, one reply out */
async function answer(q) {
  const past = CH.filter(m => m.text),
    lb = [...past].reverse().find(m => !m.u && m.kb),
    la = [...past].reverse().find(m => !m.u),
    lq = past.filter(m => m.u).slice(-2, -1)[0],
    mem = {
      x: (la && la.x) || (lb && lb.x),
      kb: lb && KBX().find(k => k.id === lb.kb),
      kbLast: la && (la.kb || la.x),
      where: !!la && la.map !== undefined,
      q: lq && lq.text,
    },
    t = Brain.think(q, mem, BIAS),
    more = (t.more || [])
      .map(k => (k.q || [])[0])
      .filter(Boolean)
      .slice(0, 2),
    x = t.expert;
  const care = t.type === "kb" && ["pregnant", "heart"].includes(t.kb.id) && mem.kbLast !== t.kb.id;
  if (!care) {
    const r = await askModel(q, past.slice(0, -1), x);
    if (r) return r;
  }
  const r = (REPLY[t.type] || REPLY.unsure)(t, { sorry: t.fixed ? "معاك حق، فهمتك غلط. " : "", more }) || REPLY.unsure(t);
  return { x, eng: "device", ...r };
}
const KBX = () => {
  const l = Brain.entries();
  return l.length ? l : KB;
};
const orderBtns = i =>
  `<div class="mb"><button class="btn sm" data-a="make" data-i="${i}">${ic("pot")}اعملهالي على طول</button><button class="btn alt sm" data-a="tune" data-i="${i}">أكمّل الأسئلة بنفسي</button></div>`;
/* how sure we are, from the number of independent websites (scores: scripts/score_facts.mjs) */
const trust1 = l => {
  const n = new Set(l.map(s => s[1].split("/")[2].split(".").slice(-2).join("."))).size;
  return n >= 3 ? `مؤكدة من ${n} مصادر` : n === 2 ? "مؤكدة من مصدرين" : "من مصدر واحد";
};
const srcHTML = (l, free) =>
  l && l.length
    ? `<p class="src">${free ? "استعان بمعلومات من" : trust1(l)}: ${l.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`).join("، ")}</p>`
    : "";
const stepsHTML = l => (l ? `<ol>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : "");
const bubble = (m, i) =>
  m.u
    ? `<div class="m me">${esc(m.text)}</div>`
    : `<div class="m"><p class="ans">${esc(m.text)}</p>${stepsHTML(m.steps)}${m.order ? orderBtns(i) : m.drink ? `<div class="mb"><button class="btn sm" data-a="quick" data-s="${drinkById(m.drink).serve[0]}" data-id="${m.drink}">${ic("pot")}ظبّطهالي على ذوقي</button></div>` : ""}${m.map !== undefined ? `<div class="mb"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("كافيه قهوة " + m.map)}">${ic("go")}افتح الخريطة</a></div>` : ""}${srcHTML(m.src, m.eng === "model")}${memHTML(m, i)}${m.eng === "unsure" ? "" : `<div class="mf">${canSay(m.kb ? "kb:" + m.kb : m.clip) ? `<button data-a="hear" data-i="${i}" aria-label="اسمع الرد">${ic("sound")}</button>` : ""}<button data-a="aup" data-i="${i}" aria-label="رد مفيد" aria-pressed="${m.vote === 1}">${ic("up")}</button><button data-a="adown" data-i="${i}" aria-label="رد مش مفيد" aria-pressed="${m.vote === -1}">${ic("down1")}</button></div>`}</div>`;
const chips = l => (l && l.length ? `<div class="tags">${l.map(a => `<button class="tag" data-a="askq">${esc(a)}</button>`).join("")}</div>` : "");
V.chat = () => {
  const l = CH[CH.length - 1];
  return split(
    `${head("اسأل حدوتة", "", `<a class="btn alt sm" href="#guide">${ic("book")}دليل القهوة</a>`)}<div class="say sm-only">${FACE}<div><p>اسألني في أي حاجة عن القهوة${me() ? " يا " + nm() : ""}، أو قولّي نفسك في إيه.</p></div></div>
${CH.length ? `<div class="chat" id="chl" role="log" aria-live="polite">${CH.map(bubble).join("")}${WAIT ? `<div class="m dots" aria-label="حدوتة بيفكر"><i></i><i></i><i></i></div>` : ""}</div>${WAIT ? "" : chips(l && l.chips)}` : chips(ASKS)}
<div class="crow"><textarea id="ci" rows="1" maxlength="1000" placeholder="اكتب سؤالك أو طلبك" aria-label="سؤالك"></textarea><button class="btn alt" data-a="mic" aria-label="هسأل بصوتي">${ic("mic")}</button><button class="btn" data-a="send" id="sb" ${WAIT ? "disabled" : ""}>ابعت</button></div>${!Backend.ask ? "" : ACCT ? `<p class="mute fine">كلامك هنا بيتبعت من غير اسمك لذكاء جوجل عشان نرد عليك. ماتكتبش بيانات خاصة.</p>` : `<p class="mute fine">حدوتة دلوقتي بيجاوب من معلوماته بس. <a href="#account">سجّل دخول</a> عشان يفهم أي كلام ويرد عليك أذكى.</p>`}`,
    stage("", CH.length ? "" : "اسألني في أي حاجة عن القهوة"),
  );
};
function voteA(t, v) {
  const m = CH[+t.dataset.i];
  if (!m || m.vote === v) return;
  m.vote = v;
  if (m.kb) {
    BIAS[m.kb] = Math.max(-1.2, Math.min(1, (BIAS[m.kb] || 0) + v * 0.35));
  }
  t.parentNode.querySelectorAll("[data-a=aup],[data-a=adown]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.a === "aup") === (v === 1)));
  if (Backend.voteAnswer && ACCT)
    m.vid = Backend.voteAnswer({ q: m.q, a: m.text, kb: m.kb, expert: m.x, engine: m.eng, vote: v }).catch(e => {
      logErr(e);
      return null;
    });
  const box = t.closest(".m");
  if (box) box.querySelectorAll(".why").forEach(x => x.remove());
  if (v === -1 && box)
    box.insertAdjacentHTML(
      "beforeend",
      `<div class="why tags" role="group" aria-label="إيه المشكلة؟">${Object.entries(WHYS)
        .map(([k, l]) => `<button class="tag" data-a="why" data-i="${t.dataset.i}" data-w="${k}">${l}</button>`)
        .join("")}</div>`,
    );
  track("answer_vote", { vote: v, engine: m.eng, kb: m.kb || null });
  toast(v === 1 ? "تسلم، هفتكر إن ده نفعك" : "شكراً. إيه المشكلة فيه؟");
}
/* ---- actions: a button with data-a="name" runs ACT.name(button) ---- */
Object.assign(ACT, {
  mic() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) {
      toast("المتصفح ده مش بيدعم الميكروفون. جرّب Chrome.");
      return;
    }
    const r = new R();
    r.lang = "ar-EG";
    r.onresult = e => {
      $("#ci").value = e.results[0][0].transcript;
    };
    r.onerror = () => toast("مسمعتش حاجة، جرّب تاني");
    r.start();
    toast("اتكلم دلوقتي…");
  },
  askq(t) {
    const c = $("#ci");
    if (c) {
      c.value = t.textContent;
      ACT.send();
    }
  },
  async send() {
    const ta = $("#ci"),
      q = ta.value.trim().slice(0, 1000);
    if (!q || WAIT) return;
    CH.push({ u: 1, text: q });
    CH = CH.slice(-60);
    WAIT = true;
    render();
    Hadota.react("think");
    const t0 = Date.now();
    let r;
    try {
      r = await answer(q);
    } catch (e) {
      logErr(e);
      r = { text: "حصلت مشكلة وأنا بفكر. ابعتها تاني.", eng: "unsure" };
    }
    const w = calm() ? 0 : 450 - (Date.now() - t0);
    if (w > 0) await new Promise(k => setTimeout(k, w)); // a beat, so his thinking face is seen
    r.q = q;
    r.mem = noteFacts(q, r.keep);
    /* he was only told something: no need for a page of facts about it */
    if (
      r.mem.length &&
      r.eng !== "model" &&
      (r.eng === "unsure" || heardIn(q).some(x => q.trim().endsWith(x) && !/[؟?]/.test(q) && q.length < x.length + 30))
    )
      r = { x: r.x, q, mem: r.mem, text: "تمام، فاهمك.", eng: "device" };
    CH.push(r);
    WAIT = false;
    track("chat_answered", { expert: r.x, engine: r.eng, kb: r.kb || null, order: !!r.order });
    if (page() === "chat") {
      render();
      Hadota.react(r.eng === "unsure" ? "no" : "yes");
      if (!mute && r.eng !== "unsure")
        speak(r.order && r.eng === "device" ? "فهمتك. الخلطة دي على كلامك بالظبط." : r.text, r.kb ? "kb:" + r.kb : r.clip);
    }
  },
  hear(t) {
    const m = CH[+t.dataset.i];
    if (m) speak(m.text, m.kb ? "kb:" + m.kb : m.clip, true);
  },
  aup(t) {
    voteA(t, 1);
  },
  adown(t) {
    voteA(t, -1);
  },
  async why(t) {
    const m = CH[+t.dataset.i];
    t.parentNode.remove();
    toast("وصلت، هنظبطه");
    track("answer_why", { why: t.dataset.w, engine: m.eng });
    const id = await m.vid;
    if (id && Backend.sayWhy) Backend.sayWhy(id, t.dataset.w).catch(logErr);
  },
  make(t) {
    const o = CH[+t.dataset.i].order;
    startOrder(o, true);
  },
  tune(t) {
    startOrder(CH[+t.dataset.i].order, false);
  },
});
