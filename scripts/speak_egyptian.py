"""Records Hadota's voice: an Egyptian-accented male voice for every line he can say and every answer in knowledge.js.
Model: Supertonic 3 (MIT licence, runs on a normal computer, no account). Each sentence is recorded a few times, a speech recogniser
listens to every take, and the take it understands best is kept.

  pip install sherpa-onnx numpy        (and ffmpeg)
  download and unpack into one folder from https://github.com/k2-fsa/sherpa-onnx/releases :
    tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2     asr-models/sherpa-onnx-whisper-small.tar.bz2
  node scripts/voice-lines.mjs && python3 scripts/speak_egyptian.py FOLDER

Only new or changed sentences are recorded again."""
import difflib, glob, hashlib, json, os, re, subprocess, sys
import numpy as np, sherpa_onnx as S
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, "assets/voice"); M = sys.argv[1]
VOICE, SPEED, TAKES, LOOK = 6, 1.03, 3, "v2"
D = glob.glob(M + "/sherpa-onnx-supertonic-3*/")[0]; W = glob.glob(M + "/sherpa-onnx-whisper-small/")[0]; f = lambda k: glob.glob(D + k)[0]
T = S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(supertonic=S.OfflineTtsSupertonicModelConfig(duration_predictor=f("duration*.onnx"), text_encoder=f("text_enc*.onnx"), vector_estimator=f("vector*.onnx"), vocoder=f("vocoder*.onnx"), tts_json=f("tts.json"), unicode_indexer=f("unicode*"), voice_style=f("voice*")), num_threads=2)))
EAR = S.OfflineRecognizer.from_whisper(encoder=W + "small-encoder.int8.onnx", decoder=W + "small-decoder.int8.onnx", tokens=W + "small-tokens.txt", language="ar", num_threads=2)

# --- Cairo spelling: the qaf becomes a glottal stop and the jim a hard g, except in words Egyptians say formally
KEEP = r"قاهر|ثقاف|قانون|قرآن|عراق|قطر|استقلال|موسيق|القوام|قوام|قائم|القرن(?!ف)|بقرن|قارة|مقهى|قناة|اقتصاد|القرآن"
FIX = {"إسبريسو": "إسبرِسّو", "كنكة": "كَنَكة", "الكنكة": "الكَنَكة", "الوش": "الوِشّ", "وش": "وِشّ", "مية": "مَيّة", "ميّه": "مَيّة", "بن": "بُنّ", "البن": "البُنّ", "انت": "إنتَ", "مظبوط": "مَظبوط", "إيه": "إيه", "اوي": "أوي", "V60": "في سِكستي", "جاااي": "جايّ", "وهنا": "وهَنا", "بالهنا": "بالهَنا", "تتشرب": "تِتشِرِب", "السكر": "السُكَّر", "صحة": "صَحّة"}
def cairo(t):
    out = []
    for w in t.split(" "):
        m = re.match(r"^([\W_]*)(.*?)([\W_]*)$", w); a, c, z = m.groups()
        c = FIX.get(c, c)
        if not re.search(KEEP, c): c = c.replace("قّ", "أّ").replace("ق", "أ")
        out.append(a + c.replace("ج", "g") + z)
    return " ".join(out)
norm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^\u0621-\u064Aa-z0-9 ]", "", re.sub(r"[\u064B-\u0652]", "", s.lower()))).translate(str.maketrans("أإآىةق", "ااايها")).replace("غ", "ج").replace("g", "ج").replace("ك", "ج").strip()
def take(t):
    g = S.GenerationConfig(); g.sid = VOICE; g.speed = SPEED; g.num_steps = 12; g.extra["lang"] = "ar"
    a = T.generate(t, g); return np.array(a.samples, np.float32), a.sample_rate
def hear(a, r):
    s = EAR.create_stream(); s.accept_waveform(r, np.concatenate([np.zeros(r // 4, np.float32), a, np.zeros(r // 2, np.float32)])); EAR.decode_stream(s); return s.result.text
def trim(a, r):
    e = np.abs(a) > .012; i = np.where(e)[0]
    return a if not len(i) else a[max(0, i[0] - r // 40): i[-1] + r // 12]
def sentence(t):
    best = (-1, None, 0); say = cairo(t)
    for _ in range(TAKES if len(t) > 25 else TAKES * 3):      # short lines are harder: more tries
        a, r = take(say); q = difflib.SequenceMatcher(None, norm(hear(a, r)), norm(t)).ratio()
        if q > best[0]: best = (q, trim(a, r), r)
        if q > .9: break
    return best
def record(text):
    parts, scores = [], []
    for s in [x for x in re.split(r"(?<=[.!؟?:])\s+", text) if x.strip()]:
        q, a, r = sentence(s); scores.append(q); parts += [a, np.zeros(int(r * .24), np.float32)]
    return np.concatenate(parts[:-1]), r, float(np.mean(scores))

lines = [(i["text"], i.get("say") or i["text"]) for i in json.load(open(os.path.join(ROOT, "scripts/voice-lines.json"), encoding="utf8"))["items"]]
os.makedirs(OUT + "/ar-EG", exist_ok=True); man, low = {}, []
for n, (key, text) in enumerate(lines):
    name = "ar-EG/" + hashlib.sha1(f"{LOOK}|{VOICE}|{text}".encode()).hexdigest()[:10] + ".mp3"; path = f"{OUT}/{name}"; man[key] = name
    if not os.path.exists(path):
        a, r, q = record(text)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(r), "-ac", "1", "-i", "-", "-af", "highpass=f=70,equalizer=f=180:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-16:TP=-1.5", "-ar", "24000", "-b:a", "40k", path], input=a.astype("<f4").tobytes(), check=True)
        if q < .7: low.append((round(q, 2), key))
        print(n + 1, "/", len(lines), key[:50], round(q, 2), flush=True)
json.dump(man, open(OUT + "/manifest.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
for p in glob.glob(OUT + "/ar-EG/*.mp3"):
    if "ar-EG/" + os.path.basename(p) not in man.values(): os.remove(p)
print("worth listening to:", *sorted(low), sep="\n")
