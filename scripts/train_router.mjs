// Trains the gate of brain.js: a softmax classifier over hashed words, word pairs and letter patterns.
// Data: every sample question in knowledge.js + the utterances below, augmented with typos, dropped words and Egyptian openers.
// Run: node scripts/train_router.mjs   -> writes brain-model.js. The held-out check is tests/brain.test.mjs (never used here).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = ["engine.js", "knowledge.js", "brain.js"].map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
const { Brain, KB } = new Function(src + "\nreturn {Brain,KB}")();
const EX = {
 order: "عايز قهوة ساقعة|نفسي في حاجة حلوة|اعملي لاتيه|عايز حاجة تصحصحني|هات فنجان مظبوط|عايزة كابتشينو بلبن شوفان|ظبطلي خلطة|رشحلي مشروب النهارده|عايز قهوة بالكراميل من غير سكر|محتاج حاجة تقيلة للشغل|نفسي في قهوة بالشوكولاتة|اعمللي حاجة ساقعة منعشة|اقترح عليا قهوة|عايز اسبريسو دبل|قهوة تركي سادة لو سمحت|عايز اشرب حاجة خفيفة|كولد برو باللبن|اطلب موكا ساقعة|عايز خلطة جديدة|قهوة سخنة بالبندق|لاتيه بالفانيليا|عايز حاجة فيها توابل وهيل|اختارلي انت|عايز قهوة من غير حموضة|حاجة ساقعة بسكر قليل|فنجان زيادة|عايز فلات وايت|نفسي في قهوة تفوقني",
 bean: "انهي بن انعم|بن كولومبي ولا اثيوبي|احسن بن للاسبريسو|بن كيني طعمه عامل ازاي|يعني ايه سنجل اوريجن|خلطة بن للتركي|البن الاخضر|بن اندونيسي|حموضة بن اثيوبيا|البن الجيد شكله ايه|تحميص وسط ولا غامق للاسبريسو",
 brew: "الطحنة المظبوطة للموكا بوت|كام ثانية للاسبريسو|حرارة الماية كام|ازاي انضف المكنة|البن المطحون يعيش قد ايه|احفظ البن فين|نسبة الماية للبن|ازاي ارغي اللبن|انهي فلتر احسن|مطحنة كهربا ولا يدوي",
 recipe: "طريقة عمل اللاتيه|مقادير الموكا|ازاي اعمل قهوة بالكراميل في البيت|وصفة ايس كوفي|خطوات الكابتشينو|طريقة قهوة باللبن|اعمل فرابيه ازاي|وصفة قهوة للضيوف",
 spice: "هيل قد ايه|توابل القهوة|حبهان في التركي|جوزة الطيب في البن|تحويجة العيد",
 culture: "ليه المصريين بيحبوا القهوة|قراية الفنجان|عادات القهوة عندنا|مين اخترع القهوة|القهوة زمان في مصر|حكاية القهوة|معني كلمة قهوة",
 region: "القهوة في الاردن|بيشربوا القهوة ازاي في الخليج|قهوة عراقي|القهوة الاماراتي|عادات القهوة في السعودية|القهوة في الجزائر|القهوة في سوريا",
 brand: "شركات البن في مصر|بن ابو عوف|ماركة بن كويسة|بن محمصات كبيرة|نوع بن اشتريه من السوبر ماركت|بن البرازيلي ولا شاهين",
 place: "اشرب قهوة فين|كافيه هادي في المعادي|محمصة قريبة|مكان حلو للشغل وقهوة|قهوة بلدي في وسط البلد|كافيهات الزمالك|احسن قهوة في اسوان",
 fix: "القهوة بتفور مني|طعمها وحش|الاسبريسو من غير كريما|القهوة فيها رواسب|طعمها زي الورق|البن بيترسب|قهوتي مش ظابطة|الوش مش بيطلع|القهوة مفيهاش طعم",
 health: "القهوة بتخسس|القهوة علي الريق|حامل وبشرب نسكافيه|القهوة مضرة|كافيين الاسبريسو|القهوة مع الدوا|القهوة للاطفال|بتعبلي معدتي|القهوة والضغط",
 app: "ازاي اغير اسمي|امسح بياناتي|الاشعارات مش شغالة|ازاي انشر صورة|الوضع الليلي فين|انسيت كلمة السر|ازاي اضيف للمفضلة|التطبيق مجاني",
 chat: "هاي|ازي الحال|الله ينور عليك|عرفني عليك|احكيلي نكتة|مساء الفل|وحشتني|بحبك يا حدوتة|تمام|ماشي|حلو اوي|انت جميل|باي|تصبح علي خير|انا زعلان|هههه",
 off: "مين كسب الماتش|درجة الحرارة النهارده|مين اخترع الطيارة|ترجملي جملة|اتعلم برمجة|الاهلي ولا الزمالك|الجو عامل ايه بكره|سعر الدولار|احسن موبايل|حل المعادلة|مين رئيس الجمهورية|اكتبلي كود|اغنية جديدة|فيلم حلو|عاصمة فرنسا|احجزلي طيارة|رايك في السياسة|طريقة عمل المكرونة|وصفة كشري|اشتري عربية ايه|درس انجليزي|سعر الدهب|اخبار النهارده|الامتحان امتي",
};
let seed = 11; const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const OPEN = ["", "", "", "يا حدوتة ", "طب ", "لو سمحت ", "بقولك ايه ", "يا باشا ", "ممكن "];
const typo = (s) => { if (s.length < 6 || rnd() < 0.6) return s; const i = 1 + Math.floor(rnd() * (s.length - 2)); return rnd() < 0.5 ? s.slice(0, i) + s.slice(i + 1) : s.slice(0, i) + s[i] + s.slice(i); };
const drop = (s) => { const w = s.split(" "); if (w.length < 4 || rnd() < 0.6) return s; w.splice(Math.floor(rnd() * w.length), 1); return w.join(" "); };
const base = []; for (const k of KB) for (const q of [...k.q, k.t]) base.push([q, Brain.xOf(k)]); for (const [x, l] of Object.entries(EX)) for (const q of l.split("|")) base.push([q, x]);
const C = Brain.EXPERTS.length, D = Brain.D, count = {}; base.forEach(([, x]) => (count[x] = (count[x] || 0) + 1));
const W = new Float32Array(C * D), B = new Float32Array(C);
for (let ep = 0; ep < 140; ep++) {
  const lr = 1.4 * (1 - ep / 150);
  for (let n = 0; n < base.length; n++) {
    const [q, x] = pick(base), y = Brain.EXPERTS.indexOf(x), e = Brain.embed(pick(OPEN) + typo(drop(q))), z = new Array(C), cw = Math.sqrt(base.length / C / count[x]);
    for (let c = 0; c < C; c++) { let s = B[c]; e.forEach((v, k) => { s += W[c * D + k] * v; }); z[c] = s; }
    const M = Math.max(...z), p = z.map((v) => Math.exp(v - M)), S = p.reduce((a, b) => a + b, 0);
    for (let c = 0; c < C; c++) { const g = (p[c] / S - (c === y ? 1 : 0)) * lr * cw; B[c] -= g * 0.05; e.forEach((v, k) => { W[c * D + k] -= g * v + lr * 2e-4 * W[c * D + k]; }); }
  }
}
const scale = Math.max(...W.map(Math.abs)) / 127, bytes = Buffer.from(Int8Array.from(W, (v) => Math.round(v / scale)).buffer);
fs.writeFileSync(path.join(root, "brain-model.js"), `/* generated by scripts/train_router.mjs: ${C} experts x ${D} features, 8-bit weights */\nconst BRAIN_MODEL=${JSON.stringify({ scale: +scale.toFixed(6), bias: [...B].map((v) => +v.toFixed(4)), w: bytes.toString("base64") })};\n`);
console.log(base.length, "training sentences ->", (bytes.length / 1024).toFixed(0), "KB");
