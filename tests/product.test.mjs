// Beans at home, caffeine, brewing times, error reports, and the promises between the files (docs/ARCHITECTURE.md).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm";
const rd = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const E = new Function(rd("engine.js") + ";return {recommend,BEANS,DRINKS,newModel,nextQuestion,ROAST_NAMES}")(), T = new Function(rd("data.js") + ";return T")();
const ans = (drink, x = {}) => { const d = E.DRINKS.find((y) => y.id === drink); return { drink, serve: d.serve[0], gear: d.methods[0], ...x }; };
test("beans at home: only they are used, for every drink, with the roast he has", () => {
  for (const d of E.DRINKS) for (const have of [{ "brazil-santos": "dark" }, { "yemen-mattari": "", "uganda-robusta": "dark" }]) { const r = E.recommend(ans(d.id), E.newModel(12), undefined, have); assert.equal(r.blend.reduce((s, p) => s + p.percent, 0), 100, d.id); for (const p of r.blend) assert.ok(p.bean.id in have); const own = have[r.blend[0].bean.id]; if (own) assert.equal(r.roast, own); assert.ok(r.x.every((v) => v >= 0 && v <= 1)); }
  assert.deepEqual(E.recommend(ans("latte")).blend, E.recommend(ans("latte"), undefined, undefined, {}).blend);   // an empty list changes nothing
});
const sandbox = (files, extra = "") => { const c = vm.createContext({ console, PLUG: { home: [], ask: [], recipe: [], bean: [], more: [], context: [] }, V: {}, ON: {}, ACT: {}, me: () => null }); vm.runInContext(rd("engine.js") + rd("data.js"), c); for (const f of files) vm.runInContext(rd(f), c); return vm.runInContext(`(${extra})`, c); };
test("caffeine: a shot is about 63 mg, robusta about double, a pot is shared", () => {
  const { caffeineOf, dayOf } = sandbox(["js/caffeine.js"], "{caffeineOf,dayOf}"), cup = (method, grams, bean) => caffeineOf({ recipe: { method, dose: { grams }, blend: [{ bean, percent: 100 }] } });
  assert.equal(cup("espresso", 9, "brazil-santos"), 65); assert.equal(cup("espresso", 9, "uganda-robusta"), 125); assert.equal(cup("ibrik", 7, "brazil-santos"), 50); assert.equal(cup("dallah", 25, "ethiopia-yirgacheffe"), 20); assert.equal(caffeineOf({}), 0);
  assert.equal(dayOf(new Date(2026, 11, 23, 2).getTime()), dayOf(new Date(2026, 11, 22, 20).getTime()));   // two in the morning is still last night
});
test("brewing: every wait belongs to a real step, and its words say so", () => {
  const { WAITS, waitOf } = sandbox(["js/brew.js"], "{WAITS,waitOf}"); assert.deepEqual(Object.keys(WAITS).sort(), Object.keys(T.steps).sort());
  for (const [m, w] of Object.entries(WAITS)) for (const i of Object.keys(w)) assert.ok(/\{\{min\}\}|ثانية|دقايق|دقيقة|ساعة/.test(T.steps[m][i]), m + i + T.steps[m][i]);
  assert.equal(waitOf("french", 2, 4), 240); assert.equal(waitOf("french", 0, 4), 0); assert.equal(waitOf("new-one", 0, 4), 0);
});
test("error reports: real bugs only, once, with nothing personal", () => {
  const sent = [], c = vm.createContext({ console: { error() {} }, window: { HADOTA_CONFIG: { supabaseUrl: "https://s", supabaseKey: "k" } }, location: { hash: "#chat/x" }, navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14) Chrome/140.0" }, addEventListener() {}, fetch: async (u, o) => { sent.push([u, JSON.parse(o.body), o.headers]); } });
  vm.runInContext(rd("js/errors.js"), c); const R = vm.runInContext("Report", c), e = Object.assign(new Error("x failed for sara@x.co 01012345678"), { stack: "Error\n at a (https://h.app/js/chat.js:33:4)" });
  assert.equal(R.send(e), true); assert.equal(R.send(e), false); for (const m of ["Failed to fetch", "Invalid login credentials", "Script error."]) assert.equal(R.send(new Error(m)), false);
  assert.equal(sent.length, 1); assert.deepEqual(sent[0][1], { message: "x failed for (mail) (number)", place: "chat.js:33", page: "chat", version: JSON.parse(rd("package.json")).version, browser: "Chrome 140, Android" }); assert.ok(!("Authorization" in sent[0][2]));
  for (let i = 0; i < 20; i++) R.send(new Error("bug " + "abcdefghijklmnopqrst"[i])); assert.equal(sent.length, 5);
});
test("every page file is loaded, kept for offline use, and in one place only", () => {
  const html = rd("index.html"), sw = rd("sw.js"); for (const f of fs.readdirSync(new URL("../js/", import.meta.url))) { assert.ok(html.includes(`src="js/${f}"`), f); assert.ok(sw.includes(`"js/${f}"`), f); }
  for (const m of sw.matchAll(/"([\w./-]+\.(?:js|css|webp|mp3|woff2|png|html|webmanifest))"/g)) assert.ok(fs.existsSync(new URL("../" + m[1], import.meta.url)), m[1]);
});
test("every button has an action, and every link a page", () => {
  const all = fs.readdirSync(new URL("../js/", import.meta.url)).map((f) => rd("js/" + f).replace(/\/\*[\s\S]*?\*\//g, "")).join("\n") + rd("index.html"), acts = new Set([...all.matchAll(/^ {2}(?:async )?(\w+)\(\w*\) \{/gm)].map((m) => m[1])), pages = new Set([...all.matchAll(/^V\.(\w+) =/gm)].map((m) => m[1]));
  for (const [, a] of all.matchAll(/data-a="(\w+)"/g)) assert.ok(acts.has(a), "no action: " + a); for (const [, p] of all.matchAll(/href="#(\w+)/g)) assert.ok(pages.has(p), "no page: " + p);
});
test("the three data stores keep the same promises, so any of them can stand in for another", () => {
  const make = (extra) => { const w = { HADOTA_CONFIG: {}, ...extra }; return new Function("window", "localStorage", "claude", "addEventListener", rd("backend.js") + ";return Backend")(w, { getItem: () => null, setItem() {}, removeItem() {} }, w.claude, () => {}); };
  const need = ["init", "signUp", "signIn", "signOut", "loadData", "saveData", "deleteData", "watchTables", "watchMessages", "create", "request", "cancelRequest", "vote", "leave", "remove", "say", "watchFeed", "post", "like", "unlike", "comment", "watchComments", "deletePost", "myActivity"];
  const src = rd("backend.js"), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a))); for (const [n, s] of [["supabase", cut('SB={kind:', "/* ---- preview")], ["preview", cut("const PV={", "/* ---- local")], ["local", cut("const LC={", "const pick=")]]) for (const m of need) assert.ok(new RegExp(`[{,\\s]${m}(?:\\(|:)`).test(s), n + " has no " + m);
  assert.equal(make({}).kind, "local"); assert.equal(make({ claude: { use: async () => null } }).kind, "preview");
});
test("the handbook says what the app does: its tables are fresh, its links and pictures exist, every table of the database is named", async () => {
  const { fill } = await import("../scripts/handbook.mjs"), h = rd("docs/HANDBOOK.md"); assert.equal(fill(h), h, "run: npm run handbook");
  const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-");
  for (const f of ["README.md", "docs/HANDBOOK.md"]) {
    const at = new URL("../" + f, import.meta.url), t = rd(f);
    for (const [, x, y] of t.matchAll(/\]\(([^)\s]+)\)|src="([^"]+)"/g)) { const u = x || y; if (/^https?:|^mailto:/.test(u)) continue; const [file, hash] = u.split("#"), to = file ? new URL(file, at) : at; assert.ok(fs.existsSync(to), f + " -> " + u); if (hash) assert.ok([...fs.readFileSync(to, "utf8").matchAll(/^#+ (.+)$/gm)].some((m) => slug(m[1]) === hash), f + " -> " + u); }
  }
  const sql = [rd("supabase/schema.sql"), ...fs.readdirSync(new URL("../supabase/migrations/", import.meta.url)).map((f) => rd("supabase/migrations/" + f))].join("\n"), names = new Set([...sql.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map((m) => m[1]));
  for (const n of names) assert.ok(h.includes("`" + n + "`"), n); assert.ok(h.includes(`The ${names.size} tables`));
  for (const v of ["BEANS", "DRINKS"]) assert.ok(E[v].length); assert.ok(h.includes(`each of the ${E.BEANS.length} beans`));
});
