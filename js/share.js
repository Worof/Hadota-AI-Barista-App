/* A recipe as a link and as a picture. The link carries the recipe itself (#r/...), so it needs no server and says nothing about who made it.
   Whatever comes in a link is somebody else's text: only known ids and sensible numbers get through (openRecipe). */
const b64 = {
  to: s =>
    btoa(String.fromCharCode(...new TextEncoder().encode(s)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, ""),
  from: s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))),
};
const packRecipe = (R, flavors = []) =>
  b64.to(
    JSON.stringify({
      v: 1,
      d: R.drink.id,
      s: R.serve,
      m: R.method,
      b: R.blend.map(p => [p.bean.id, p.percent]),
      r: R.roast,
      o: [R.dose.grams, R.dose.waterMl, R.dose.minutes],
      k: R.milk ? R.milk.id : 0,
      w: [R.sweetness.level, R.sweetness.sweetener || 0],
      a: R.addons,
      f: flavors,
    }),
  );
/* the text of a link -> a recipe, or null */
function openRecipe(code) {
  try {
    if (!code || code.length > 1200) return null;
    const o = JSON.parse(b64.from(code)),
      known = (list, id) => list.some(x => x.id === id),
      d = drinkById(o.d);
    if (o.v !== 1 || !d || !d.serve.includes(o.s) || !d.methods.includes(o.m) || !Object.hasOwn(ROAST_NAMES, o.r) || !Object.hasOwn(TSP, o.w[0]))
      return null;
    const blend = o.b.slice(0, 4).map(([id, percent]) => ({ bean: BEANS.find(b => b.id === id), percent }));
    if (
      !blend.length ||
      blend.some(p => !p.bean || !Number.isInteger(p.percent) || p.percent < 1) ||
      blend.reduce((s, p) => s + p.percent, 0) !== 100
    )
      return null;
    const flavors = o.f.filter(x => known(FLAVORS, x)).slice(0, 5),
      base = doseFor(o.m, d, {}),
      near = (v, b) => typeof v === "number" && v >= b / 3 && v <= b * 14,
      [grams, waterMl, minutes] = o.o;
    if (!near(grams, base.grams) || !near(waterMl, base.waterMl) || !near(minutes, base.minutes)) return null;
    const w = fn => Math.round(blend.reduce((s, p) => s + fn(p.bean) * p.percent, 0) / 100),
      notes = blend.flatMap(p => p.bean.notes);
    return {
      flavors,
      R: {
        drink: d,
        serve: o.s,
        method: o.m,
        blend,
        roast: o.r,
        grind: GRIND[o.m],
        dose: { ...base, shots: o.m === "espresso" ? Math.max(1, Math.min(3, Math.round(grams / 9))) : base.shots, grams, waterMl, minutes },
        milk: d.milkMl > 0 ? { id: known(MILKS, o.k) ? o.k : "whole", ml: d.milkMl } : undefined,
        sweetness: { level: o.w[0], sweetener: known(SWEETENERS, o.w[1]) ? o.w[1] : undefined, tsp: TSP[o.w[0]] },
        addons: o.a.filter(x => known(ADDONS, x)).slice(0, 6),
        profile: { acidity: w(b => b.acidity), body: w(b => b.body), sweet: w(b => b.sweet) },
        aroma: [...new Set(blend.flatMap(p => p.bean.aroma))].slice(0, 3),
        notes: [...new Set([...flavors.filter(x => notes.includes(x)), ...notes])].slice(0, 5),
        x: featuresOf(blend, o.r),
      },
    };
  } catch (e) {
    return null;
  }
}
const linkOf = e => {
  const R = hydrate(e);
  return R ? location.origin + location.pathname + "#r/" + packRecipe(R, many(e.answers || {}, "flavor")) : "";
};
/* ---- pictures: 1080 x 1350, the size WhatsApp, Instagram and Facebook all show whole. Same colours and letters as the app ---- */
const INK = {
  wall: "#2a170d",
  paper: "#fffaf1",
  ink: "#2b1a10",
  mute: "#7b6554",
  line: "#e0cdb2",
  red: "#b8322a",
  gold: "#e8b86a",
  cream: "#f6ead8",
  mix: ["#3b2114", "#8a4b22", "#c8883c", "#3f4a2b"],
};
let FACE_IMG = null;
async function canvasCard(draw) {
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = 1080;
  c.height = 1350;
  c.dir = "rtl";
  await Promise.all(["80px Lalezar", "400 40px Plex", "600 40px Plex"].map(s => document.fonts.load(s, "حدوتة 12"))).catch(() => {});
  FACE_IMG =
    FACE_IMG ||
    (await new Promise(ok => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = "icons/icon-512.png";
    }));
  x.fillStyle = INK.wall;
  x.fillRect(0, 0, 1080, 1350);
  x.direction = "rtl";
  x.textBaseline = "alphabetic";
  const p = {
    x,
    /* one line, made smaller until it fits */
    text(t, at, y, { size = 40, color = INK.ink, font = "400", align = "right", width = 900 } = {}) {
      const set = s => (x.font = font === "big" ? `${s}px Lalezar` : `${font} ${s}px Plex`);
      set(size);
      const w = x.measureText(t).width;
      if (w > width) set(Math.floor((size * width) / w));
      x.fillStyle = color;
      x.textAlign = align;
      x.fillText(t, at, y);
    },
    /* several lines; returns the y of the next one */
    para(t, at, y, o = {}) {
      const { size = 38, width = 900, max = 3 } = o,
        ls = [];
      x.font = `${o.font || "400"} ${size}px Plex`;
      for (const w of t.split(" ")) {
        const l = ls.length ? ls[ls.length - 1] + " " + w : w;
        if (ls.length && x.measureText(l).width <= width) ls[ls.length - 1] = l;
        else ls.push(w);
      }
      ls.slice(0, max).forEach((l, i) => p.text(l + (i === max - 1 && ls.length > max ? "…" : ""), at, y + i * size * 1.5, o));
      return y + Math.min(max, ls.length) * size * 1.5;
    },
    box(a, b, w, h, r, color) {
      x.fillStyle = color;
      x.beginPath();
      x.roundRect(a, b, w, h, r);
      x.fill();
    },
    face(a, b, s) {
      if (FACE_IMG) x.drawImage(FACE_IMG, 70, 50, 380, 400, a, b, s, (s * 400) / 380);
    },
  };
  draw(p);
  p.text("حدوتة", 1010, 1306, { font: "big", size: 60, color: INK.gold });
  p.text(location.host, 70, 1300, { size: 32, color: INK.cream, align: "left", width: 640 });
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error("canvas"))), "image/png"));
}
const recipePicture = R =>
  canvasCard(p => {
    p.face(50, 30, 330);
    p.text(A(R.drink.name).replace(/\s*\(.*\)/, ""), 1010, 200, { font: "big", size: 96, color: INK.cream, width: 610 });
    p.text(`${R.serve === "hot" ? T.result.hot : T.result.iced}، تحميص ${A(ROAST_NAMES[R.roast])}`, 1010, 280, {
      size: 42,
      color: INK.gold,
      width: 610,
    });
    p.box(50, 390, 980, 840, 32, INK.paper);
    let left = 970;
    R.blend.forEach((b, i) => {
      const w = (860 * b.percent) / 100;
      const gap = i < R.blend.length - 1 ? 8 : 0;
      p.box(left - w + gap, 440, w - gap, 30, 8, INK.mix[i]);
      left -= w;
    });
    let y = 550;
    R.blend.forEach((b, i) => {
      p.box(940, y - 28, 30, 30, 8, INK.mix[i]);
      p.text(A(b.bean.name), 915, y, { size: 44, font: "600", width: 640 });
      p.text(b.percent + "%", 110, y, { size: 44, font: "600", align: "left", color: INK.red });
      y += 74;
    });
    p.box(110, y - 24, 860, 3, 0, INK.line);
    y += 52;
    const d = R.dose;
    for (const [k, v] of [
      ["المقدار", `${d.grams} جرام بن على ${d.waterMl} مل ميّه`],
      ["الطحنة", A(GRIND_NAMES[R.grind])],
      [
        T.result.notes,
        R.notes
          .map(n => A((FLAVORS.find(z => z.id === n) || {}).name || ""))
          .filter(Boolean)
          .slice(0, 4)
          .join("، "),
      ],
      ["التحلية", R.sweetness.tsp ? `${R.sweetness.tsp} معلقة صغيرة` : T.result.sugarNone],
    ]) {
      p.text(k, 970, y, { size: 34, color: INK.mute, width: 260 });
      p.text(v, 700, y, { size: 38, font: "600", width: 590 });
      y += 72;
    }
  });
/* the phone's own share sheet when there is one; a computer gets the picture as a file and the link copied */
async function shareOut(blob, name, text, url) {
  const file = new File([blob], name, { type: "image/png" }),
    msg = url ? text + "\n" + url : text;
  if (navigator.canShare && navigator.canShare({ files: [file] }))
    try {
      await navigator.share({ files: [file], text: msg });
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "closed";
    }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  toast("الصورة اتحفظت على جهازك");
  return "saved";
}
PLUG.recipe.push(
  e =>
    `<div class="acts"><button class="btn alt" data-a="sharelink" data-id="${rid(e)}">${ic("share")}ابعت الوصفة</button><button class="btn alt" data-a="sharepic" data-id="${rid(e)}">${ic("photo")}صورة للوصفة</button></div>`,
);
/* ---- the page a link opens ---- */
V.r = () => {
  const o = openRecipe(tid());
  if (!o)
    return `<div class="card empty"><h3>الرابط ده مش كامل</h3><p class="mute">اطلب من صاحبك يبعته تاني، أو اعمل خلطة على ذوقك.</p><a class="btn" href="#ask">اعمل خلطة</a></div>`;
  return `${head("وصفة جاتلك من صاحبك", "جرّبها زي ما هي، أو خلّي حدوتة يعملك واحدة على ذوقك.")}<div class="split"><div>${recipeCards(o.R, { flavor: o.flavors })}</div><div class="stack">${stage("mini lg", "صاحبك ذوقه حلو")}
<section class="card form">${me() ? "" : `<label class="fl" for="rn1">${T.site.hero.nameLabel}</label><input type="text" id="rn1" maxlength="30" autocomplete="given-name" placeholder="${T.site.hero.namePlaceholder}">`}<button class="btn" data-a="keepr">${ic("check")}ضيفها لوصفاتي</button><a class="btn alt" href="#ask" data-a="go">اعملي واحدة على ذوقي</a></section></div></div>`;
};
Object.assign(ACT, {
  async sharelink(t) {
    const e = findE(t.dataset.id),
      url = e && linkOf(e);
    if (!url) return;
    track("recipe_shared", { how: "link", drink: e.drink });
    if (navigator.share)
      try {
        await navigator.share({ title: recipeTitle(e), text: `جرّب ${recipeTitle(e)} من حدوتة`, url });
        return;
      } catch (x) {
        if (x && x.name === "AbortError") return;
      }
    cp(url);
  },
  async sharepic(t) {
    const e = findE(t.dataset.id),
      R = e && hydrate(e);
    if (!R) return;
    t.disabled = true;
    try {
      const how = await shareOut(await recipePicture(R), "hadota-recipe.png", `${recipeTitle(e)} من حدوتة`, linkOf(e));
      track("recipe_shared", { how, drink: e.drink });
    } catch (x) {
      logErr(x);
      toast("مقدرتش أعمل الصورة. جرّب تاني.");
    }
    t.disabled = false;
  },
  keepr() {
    const o = openRecipe(tid()),
      n = $("#rn1");
    if (!o) return;
    if (!me() && !signIn((n && n.value) || "")) {
      n.focus();
      return;
    }
    const m = me(),
      R = o.R,
      e = {
        id: uid2(),
        at: Date.now(),
        recipe: snap(R),
        drink: R.drink.id,
        answers: { serve: R.serve, drink: R.drink.id, flavor: o.flavors },
        blend: R.blend.map(p => ({ bean: p.bean.id, percent: p.percent })),
        x: R.x,
        roast: R.roast,
        method: R.method,
        gift: 1,
      };
    m.history = [...m.history, e].slice(-50);
    sv();
    track("recipe_received", { drink: e.drink });
    toast("اتضافت لوصفاتك");
    location.hash = "#recipe/" + rid(e);
  },
});
