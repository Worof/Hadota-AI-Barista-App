/* Starts the app: which page is open, what a tap does, the splash screen. Loaded last. */
/* ---- speaking to a woman: every text that appears on the screen passes here, except what people wrote themselves ---- */
let SAIDG = null;
/* a button is the person talking to Hadota ("امسح حسابي", "ظبّطها على ذوقي"), and he is a man, so its words never change either */
const RAW = "button,a.btn,[data-raw],.ptxt,.quote,.cm,.m.me,.bub,#bb,[data-a=askq],script,style,textarea";
function femDOM(n) {
  if (!me() || me().g !== "f") return;
  if (n.nodeType === 3) {
    const p = n.parentElement;
    if (p && !p.closest(RAW)) {
      const t = fem(n.data);
      if (t !== n.data) n.data = t;
    }
    return;
  }
  if (n.nodeType !== 1 || n.closest(RAW)) return;
  for (const e of [n, ...n.querySelectorAll("[placeholder],[aria-label]")])
    for (const a of ["placeholder", "aria-label"]) {
      const v = e.getAttribute(a);
      if (v && fem(v) !== v) e.setAttribute(a, fem(v));
    }
  const w = document.createTreeWalker(n, 4),
    l = [];
  while (w.nextNode()) l.push(w.currentNode);
  l.forEach(femDOM);
}
new MutationObserver(l => l.forEach(m => (m.type === "characterData" ? femDOM(m.target) : m.addedNodes.forEach(femDOM)))).observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
});
femDOM(document.body);
const NAV = [
  ["home", T.nav.home, "home"],
  ["community", "الحكواتية", "people"],
  ["ask", "خلطتك", "pot"],
  ["shop", "البن", "bag"],
  ["blog", T.nav.blog, "book"],
];
/* the section a page belongs to, for the highlighted tab; "" = none of them */
const PARENT = {
  table: "community",
  post: "community",
  product: "shop",
  shoplist: "shop",
  article: "blog",
  guide: "blog",
  recipe: "",
  favorites: "",
  usage: "",
  profile: "",
  more: "",
  account: "",
  chat: "",
  alerts: "",
  brew: "",
  caffeine: "",
  shelf: "",
  owner: "",
  r: "",
  story: "",
  privacy: "",
  memory: "",
  photo: "",
  guests: "",
  host: "",
  pick: "",
  train: "",
};
/* ---- render: routing, say-once, subscriptions ---- */
function render() {
  const p = page(),
    k = V[p] ? p : "home";
  bellUI();
  const nav = PARENT[k] ?? k;
  $("#top").innerHTML = NAV.map(
    n => `<a href="#${n[0]}" class="${n[0] === nav ? "on" : ""}" ${n[0] === nav ? `aria-current="page"` : ""}>${n[1]}</a>`,
  ).join("");
  $("#tabs").innerHTML = NAV.map(
    n =>
      `<a href="#${n[0]}" class="${n[0] === nav ? "on" : ""} ${n[0] === "ask" ? "mid" : ""}" ${n[0] === nav ? `aria-current="page"` : ""}><span>${ic(n[2])}</span>${n[1]}</a>`,
  ).join("");
  if (k === "table") openTable();
  unsubAll();
  $("#view").innerHTML = V[k]();
  talk(false);
  Hadota.place();
  if (ON[k]) ON[k]();
  for (const [id, go] of [
    ["#mi", "sendm"],
    ["#ci", "send"],
    ["#wi", "wish"],
    ["#nm", "start"],
    ["#ap", "signin"],
    ["#mt", "memadd"],
  ]) {
    const el = $(id);
    if (el)
      el.onkeydown = e => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          ACT[go]();
        }
      };
  }
  const nt = $("#nt");
  if (nt)
    nt.ontoggle = () => {
      NT = nt.open;
    };
  const cl = $("#chl");
  if (cl) cl.scrollTop = cl.scrollHeight;
  const b = (wide() && ["ask"].includes(k) && $("#hb")) || $("#bb"); // on wide screens he says it himself
  const asked = k !== "ask" || !me() || me().g;
  if (!asked && b) {
    const l = `يا ${rn()}، أكلمك كراجل ولا كست؟`;
    if (SAIDG !== rn()) {
      SAIDG = rn();
      say(l, b, `أهلاً يا ${rn()}!`);
    } else b.textContent = `أهلاً يا ${rn()}!`;
  }
  if (asked && b && S.q && k === "ask") {
    const q = S.q;
    if (S.saidQ !== q.id) {
      const first = !S.saidQ;
      S.saidQ = q.id;
      const ask = T.q[q.id].ask;
      S.line = callOf(q.id, first);
      say(S.line + " " + ask, b, S.line.replace(/،$/, ""));
      newStep();
    } else b.textContent = gv(S.line.replace(/،$/, ""));
  }
  if (asked && b && !S.q && S.R && k === "ask") {
    if (S.saidR !== S.e.id) {
      S.saidR = S.e.id;
      S.line = T.cheers[Math.floor(Math.random() * 2)];
      say(f(T.result.intro, { name: rn() }) + " " + S.line, b, S.line);
      newStep();
    } else b.textContent = gv(S.line);
  }
  const hb = $("#hb");
  if (hb && hb !== b && !hb.textContent && window._greet) {
    say(window._greet, hb);
    window._greet = 0;
  }
  const gq = $("#gq");
  if (gq)
    gq.oninput = () => {
      GQ = gq.value.trim();
      $("#gl").innerHTML = gList();
      document.querySelectorAll("#view .tabs .tab").forEach(b => {
        const on = !GQ && b.getAttribute("href") === "#guide/" + (tid() || "eg");
        b.classList.toggle("on", on);
      });
    };
  const vl = $("#vl");
  if (vl)
    vl.oninput = () => {
      vol = vl.value / 100;
      audio();
    };
}
let RT = location.hash;
addEventListener("hashchange", () => {
  if (page() !== "guide" || RT.startsWith("#guide")) GQ = "";
  if (page() !== "ask") stopVoice();
  if (location.hash === "#ask" && RT === "#ask") return;
  RT = location.hash;
  render();
  scrollTo(0, 0);
});
document.addEventListener("click", e => {
  const t = e.target.closest("[data-a]");
  if (t && ACT[t.dataset.a] && !t.disabled) {
    Hadota.on(t.dataset.a, t);
    ACT[t.dataset.a](t);
  }
});
$("#enter").textContent = "ادخل القهوة";
soundBtn();
const enter = () => {
  $("#splash").classList.add("hide");
  cafe();
  Hadota.react("wave");
  window._greet =
    T.hadota.greeting + (me() ? ` يا ${rn()}! ` + (me().g ? T.lines.welcomeBack.replace(" يا {{name}}", "") : "أكلمك كراجل ولا كست؟") : "");
  render();
};
$("#enter").onclick = () => {
  if (mute) {
    mute = false;
    audio();
  }
  enter();
};
$("#quiet").onclick = () => {
  mute = true;
  audio();
  enter();
};
if ((window.HADOTA_CONFIG || {}).env === "test") document.body.insertAdjacentHTML("beforeend", '<div class="testmark">نسخة تجربة</div>');
Backend.init()
  .then(a => {
    if (a) afterAuth(a);
  })
  .catch(() => {});
render();
