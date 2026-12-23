// The browser files are classic scripts that share one scope, so every top-level name of one file is a known global in the others.
import fs from "node:fs"; import * as espree from "espree";
const html = fs.readFileSync(new URL("index.html", import.meta.url), "utf8"), files = [...html.matchAll(/<script src="((?!https?:)[^"]+)"/g)].map((m) => m[1]);
const names = (n) => n.type === "FunctionDeclaration" || n.type === "ClassDeclaration" ? [n.id.name] : n.type === "VariableDeclaration" ? n.declarations.flatMap((d) => (d.id.type === "Identifier" ? [d.id.name] : [])) : [];
const own = {}, shared = {}; for (const f of files) { own[f] = espree.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"), { ecmaVersion: "latest" }).body.flatMap(names); for (const n of own[f]) shared[n] = "writable"; }
const twice = Object.entries(files.flatMap((f) => own[f]).reduce((a, n) => ((a[n] = (a[n] || 0) + 1), a), {})).filter(([, n]) => n > 1).map(([n]) => n);
if (twice.length) throw new Error("declared in two files: " + twice.join(", "));
const list = (s) => Object.fromEntries(s.split(" ").map((x) => [x, "readonly"]));
const web = list("window document location navigator localStorage console fetch setTimeout clearTimeout setInterval clearInterval requestAnimationFrame matchMedia getComputedStyle addEventListener scrollTo confirm atob btoa URL Blob FileReader Image Audio FormData AbortController MutationObserver Notification SpeechSynthesisUtterance speechSynthesis innerWidth innerHeight self caches clients claude supabase history performance crypto TextEncoder TextDecoder File");
const rules = { "no-undef": "error", "no-dupe-keys": "error", "no-unreachable": "error", "no-const-assign": "error", "no-dupe-args": "error", "no-redeclare": "off", "no-self-assign": "error", "no-unsafe-negation": "error", "use-isnan": "error", "valid-typeof": "error", "no-dupe-else-if": "error", "no-duplicate-case": "error", "no-func-assign": "error", "no-import-assign": "error" };
const node = list("console process URL Buffer setTimeout clearTimeout setInterval clearInterval fetch AbortController AbortSignal TextEncoder structuredClone performance crypto");
export default [
  { ignores: ["node_modules/", "reference-src/", "variants/", "supabase/functions/**/*.ts"] },
  { files: files.filter((f) => f !== "brain-model.js"), languageOptions: { sourceType: "script", ecmaVersion: "latest", globals: { ...web, ...shared } }, rules },
  { files: ["sw.js"], languageOptions: { sourceType: "script", globals: web }, rules },
  { files: ["scripts/**/*.mjs", "tests/**/*.mjs", "supabase/functions/**/*.js", "data/**/*.mjs", "*.mjs"], languageOptions: { globals: node }, rules },
];
