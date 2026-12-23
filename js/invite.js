/* Guests choose for themselves: the host sends a link (#pick/code), and each choice shows up on the host's list. No account for the guest; the server forgets it all after three days (012). */
let INV = null, // the host's open link: {code}
  PK = null; // the guest's page
const inviteLink = code => location.origin + location.pathname + "#pick/" + code;
const inviteHTML = () =>
  !Backend.partyStart
    ? ""
    : !ACCT
      ? `<p class="mute">بحساب، تقدر تبعت لضيوفك رابط يختاروا منه قهوتهم بنفسهم. <a href="#account">سجّل دخول</a></p>`
      : INV
        ? `<section class="card"><h3>رابط العزومة شغّال</h3><p class="mute">كل اللي يفتحه يختار قهوته، وهتظهر هنا لوحدها. بيتقفل بعد ٣ أيام.</p><div class="acts"><button class="btn" data-a="invsend">${ic("share")}ابعت الرابط</button><button class="btn alt" data-a="invend">اقفله</button></div></section>`
        : `<button class="btn alt" data-a="invnew">${ic("share")}خلّي ضيوفك يختاروا بنفسهم</button>`;
const drawInvite = () => {
  const el = $("#ginv");
  if (el) el.innerHTML = inviteHTML();
};
function takePicks(picks) {
  const G = party();
  let news = "";
  for (const p of picks || []) {
    if (!p.token || G.gone.includes(p.token)) continue;
    const g = cleanGuest({ ...p, id: undefined, n: 1 });
    g.pick = wants(g); // so a later change by the host is not undone
    const i = G.guests.findIndex(x => x.token === p.token || (!x.token && x.name && x.n === 1 && normAr(x.name) === normAr(g.name)));
    if (i < 0) {
      if (partySize() >= G_MAX) continue;
      G.guests.push(g);
      news = g.name;
    } else if (wants(G.guests[i]) !== wants(g) || G.guests[i].token !== p.token) {
      if (G.guests[i].token === p.token && G.guests[i].pick === wants(g)) continue; // the host changed it by hand after the guest chose
      G.guests[i] = { ...g, id: G.guests[i].id };
      news = g.name;
    }
  }
  if (!news) return;
  keepParty();
  if (page() === "guests") {
    drawGuests();
    toast(`${news} اختار قهوته`);
  }
}
const watchParty = () => {
  if (!Backend.watchParty || !ACCT) return;
  sub(
    "party",
    Backend.watchParty(r => {
      const was = INV && INV.code;
      INV = r && r.code ? { code: r.code } : null;
      if (was !== (INV && INV.code)) drawInvite();
      if (r) takePicks(r.picks);
    }),
  );
};
ON.guests = watchParty;
function endInvite() {
  if (!INV) return;
  INV = null;
  Backend.partyEnd().catch(logErr);
}
async function sendLink() {
  const url = inviteLink(INV.code),
    text = `${ACCT.name} عازمك على قهوة. اختار قهوتك من هنا:`;
  if (navigator.share)
    try {
      await navigator.share({ title: "قهوة الضيوف", text, url });
      return;
    } catch (x) {
      if (x && x.name === "AbortError") return;
    }
  cp(text + "\n" + url);
}
Object.assign(ACT, {
  async invnew(t) {
    t.disabled = true;
    try {
      INV = { code: await Backend.partyStart(arriveAt(party().at)) };
      track("invite", {});
      drawInvite();
      await sendLink();
    } catch (e) {
      t.disabled = false;
      toast(errM(e));
    }
  },
  async invsend() {
    await sendLink();
  },
  invend() {
    endInvite();
    drawInvite();
    toast("الرابط اتقفل");
  },
});
/* ---- the guest's page ---- */
const PICKS = "hadota.picks";
const myPicks = () => {
  try {
    return JSON.parse(localStorage.getItem(PICKS)) || {};
  } catch (e) {
    return {};
  }
};
function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
}
V.pick = () => {
  const code = tid();
  if (!Backend.partyInfo || !/^[a-f0-9]{12}$/.test(code))
    return `<div class="card empty"><h3>الرابط ده مش شغّال هنا</h3><p class="mute">اطلب رابط جديد من صاحب العزومة.</p><a class="btn" href="#home">الرئيسية</a></div>`;
  if (!PK || PK.code !== code) {
    const old = myPicks()[code],
      last = lastR();
    PK = {
      code,
      st: "wait",
      sent: !!old,
      g: cleanGuest(old || { name: me() ? me().name : "", drink: last && last.drink }),
      token: (old && old.token) || newToken(),
    };
    Backend.partyInfo(code)
      .then(r => {
        PK.st = r && r.host ? "open" : "gone";
        PK.host = r && r.host;
        PK.at = r && r.at;
      })
      .catch(e => {
        logErr(e);
        PK.st = "err";
      })
      .then(() => page() === "pick" && render());
  }
  if (PK.st === "wait") return `<p class="mute" role="status">بنفتح العزومة…</p>`;
  if (PK.st !== "open")
    return `<div class="card empty"><h3>${PK.st === "gone" ? "العزومة دي خلصت" : "مقدرناش نفتح العزومة"}</h3><p class="mute">${PK.st === "gone" ? "الرابط بيشتغل ٣ أيام بس. اطلب واحد جديد من صاحب العزومة." : "اتأكد من النت وأعد تحميل الصفحة."}</p><a class="btn" href="#home">الرئيسية</a></div>`;
  const when = PK.at && Date.parse(PK.at) > Date.now() - 36e5 ? `الميعاد ${tstr(PK.at)}. ` : "";
  if (PK.sent)
    return split(
      `${head("وصلت!")}<div class="stack"><section class="card" role="status"><p><b data-raw>${esc(PK.host)}</b> هيعملك: <b>${wants(PK.g)}</b>.</p><div class="acts"><button class="btn alt" data-a="pkagain">غيّر اختياري</button><a class="btn" href="#home">افتح حدوتة</a></div></section></div>`,
      stage("", "ذوقك حلو"),
    );
  return split(
    `<div class="ph"><div><h2><span data-raw>${esc(PK.host)}</span> عازمك على قهوة</h2><p class="lead">${when}اختار قهوتك، وهتلاقيها جاهزة.</p></div></div><section class="card form"><label class="fl" for="pk-name">اسمك</label><input type="text" id="pk-name" maxlength="30" autocomplete="given-name" value="${esc(PK.g.name)}">${guestForm(PK.g, "pk")}<button class="btn" data-a="pksend">ابعت اختياري</button><p class="mute">اسمك واختيارك بيظهروا لصاحب العزومة بس، وبيتمسحوا من عندنا بعد ٣ أيام.</p></section>`,
    stage("", "تحبها إزاي؟"),
  );
};
document.addEventListener("change", e => {
  if (!e.target.dataset || e.target.dataset.gf !== "pk") return;
  PK.g = readForm({ ...PK.g, name: $("#pk-name").value }, "pk");
  if (e.target.id === "pk-drink") {
    render();
    $("#pk-drink").focus();
  }
});
Object.assign(ACT, {
  async pksend(t) {
    PK.g = readForm({ ...PK.g, name: $("#pk-name").value }, "pk");
    if (!PK.g.name) return $("#pk-name").focus();
    t.disabled = true;
    try {
      const ok = await Backend.partyPick(PK.code, { ...PK.g, token: PK.token });
      if (!ok) {
        PK.st = "gone";
        return render();
      }
      PK.sent = true;
      try {
        localStorage.setItem(PICKS, JSON.stringify({ [PK.code]: { ...PK.g, token: PK.token } }));
      } catch (x) {}
      Hadota.react("party");
      render();
    } catch (e) {
      logErr(e);
      t.disabled = false;
      toast("مقدرناش نبعت اختيارك. جرّب تاني.");
    }
  },
  pkagain() {
    PK.sent = false;
    render();
  },
});
