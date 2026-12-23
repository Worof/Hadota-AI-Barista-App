// Counts everything the README says in numbers, from the code itself. Run: npm run readme:stats  -> docs/readme/stats.json
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { execSync } from "node:child_process";
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), rd = (f) => fs.readFileSync(path.join(R, f), "utf8"), ls = (d, re) => fs.readdirSync(path.join(R, d), { recursive: true }).map(String).filter((f) => re.test(f)).map((f) => path.join(d, f));
const lines = (fs2) => fs2.reduce((s, f) => s + rd(f).split("\n").length, 0), bytes = (fs2) => fs2.reduce((s, f) => s + fs.statSync(path.join(R, f)).size, 0), n = (re, s) => (s.match(re) || []).length;
const E = new Function(rd("engine.js") + "\nreturn {BEANS,DRINKS,FLAVORS,ADDONS,MILKS,QUESTIONS}")(), KB = new Function(rd("knowledge.js") + "\nreturn {KB,KB_SRC}")();
const js = ["engine.js", "data.js", "knowledge.js", "brain.js", "brain-model.js", "gender.js", "backend.js", "hadota.js", "config.js", "sw.js", ...ls("js", /\.js$/)], sql = ["supabase/schema.sql", ...ls("supabase/migrations", /\.sql$/)], fn = ls("supabase/functions", /\.(ts|js)$/), tests = ls("tests", /\.(py|mjs)$/);
const all = sql.map(rd).join("\n"), uniq = (re) => new Set([...all.matchAll(re)].map((m) => m[1])).size, manifest = JSON.parse(rd("assets/voice/manifest.json")), html = rd("index.html"), scripts = [...html.matchAll(/<script src="((?!https?:)[^"]+)"/g)].map((m) => m[1]);
const old = fs.existsSync(path.join(R, "docs/readme/stats.json")) ? JSON.parse(rd("docs/readme/stats.json")).checks : null;
const out = {
  version: JSON.parse(rd("package.json")).version,
  catalog: { beans: E.BEANS.length, origins: new Set(E.BEANS.map((b) => b.origin.ar)).size, drinks: E.DRINKS.length, flavours: E.FLAVORS.length, addons: E.ADDONS.length, milks: E.MILKS.length, questions: E.QUESTIONS.length, answers: KB.KB.length, sources: Object.keys(KB.KB_SRC).length },
  code: { appFiles: js.length, appLines: lines(js), featureFiles: ls("js", /\.js$/).length, functionFiles: fn.length, functionLines: lines(fn), sqlFiles: sql.length, sqlLines: lines(sql), testFiles: tests.length, testLines: lines(tests), runtimeDependencies: Object.keys(JSON.parse(rd("package.json")).dependencies || {}).length },
  database: { tables: uniq(/create table (?:if not exists )?public\.(\w+)/g), functions: uniq(/create or replace function public\.(\w+)/g), policies: uniq(/create policy ("[^"]+" on [\w.]+)/g), triggers: uniq(/create trigger (\w+ (?:after|before)[^;]*? on public\.\w+)/g), migrations: ls("supabase/migrations", /\.sql$/).length },
  edge: ls("supabase/functions", /index\.ts$/).map((f) => f.split(path.sep)[2]),
  voice: { clips: new Set(Object.values(manifest)).size, names: Object.keys(manifest).filter((k) => k[0] === "@").length },
  weight: { firstLoadKB: Math.round(bytes([...scripts, "index.html", "style.css"]) / 1024), scripts: scripts.length },
  checks: old,
};
// --run counts the checks by running them (about 6 minutes); without it the last counts are kept
if (process.argv.includes("--run")) {
  const sh = (c) => { try { return execSync(c + " 2>&1", { cwd: R, encoding: "utf8", maxBuffer: 1e8 }); } catch (e) { throw new Error(c + " failed:\n" + String(e.stdout).slice(-600)); } }, tap = (c) => +sh(c).match(/# pass (\d+)/)[1];
  out.checks = { "logic (Node)": tap("npm test"), "database (Postgres)": tap("npm run test:db"), "analytics (Python)": +sh("npm run test:py").match(/Ran (\d+)/)[1], browser: Object.fromEntries(tests.filter((f) => f.endsWith(".py")).map((f) => [path.basename(f, ".py"), n(/^PASS/gm, sh("python3 " + f))])) };
}
try { out.git = { commits: +execSync("git rev-list --count HEAD", { cwd: R }), }; } catch { /* a copy without git */ }
fs.writeFileSync(path.join(R, "docs/readme/stats.json"), JSON.stringify(out, null, 1) + "\n"); console.log(JSON.stringify(out, null, 1));
