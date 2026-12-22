"""Cuts the recordings of names ("يا محمد! يا أحمد! ...") into one mp3 per name and adds them to assets/voice/manifest.json as "@name".
Run: python3 scripts/cut_names.py recording1.mp3 recording2.mp3 ...   (needs numpy and ffmpeg)
It cuts on the silences between names. scripts/name-timings.json holds the word timings ElevenLabs gave for each recording (a file is found by its length);
they run a little late, so they only confirm which name each part is. Any doubt stops the script: nobody may be called by another name."""
import hashlib, json, os, subprocess, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "../assets/voice"); T = json.load(open(os.path.join(here, "name-timings.json"), encoding="utf8"))
mf = os.path.join(root, "manifest.json"); m = json.load(open(mf, encoding="utf8")); jobs = []
def parts(src):
    x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]), np.float32)
    e = 20 * np.log10(np.sqrt((x[: len(x) // 160 * 160].reshape(-1, 160) ** 2).mean(1)) + 1e-6); on = np.flatnonzero(e > e.max() - 42); out = [[on[0], on[0]]]
    for i in on[1:]:
        if i - out[-1][1] > 25: out.append([i, i])     # a quarter of a second of silence ends a name
        else: out[-1][1] = i
    return [(a / 100, (b + 1) / 100) for a, b in out if b - a > 15], len(x) / 16000
for src in sys.argv[1:]:
    p, dur = parts(src); hit = [t for t in T if abs(t["seconds"] - dur) < .3]
    if len(hit) != 1: sys.exit(f"{src}: {dur}s matches {len(hit)} known recordings")
    names = hit[0]["names"]
    if "key" in names[0]:     # whole sentences may hold a pause (after a comma): join the parts that belong to one sentence
        own = [min(range(len(names)), key=lambda k: max(names[k]["s"] - (a + b) / 2, (a + b) / 2 - names[k]["e"], 0)) for a, b in p]
        p = [(min(a for (a, b), o in zip(p, own) if o == k), max(b for (a, b), o in zip(p, own) if o == k)) if k in own else (0, 0) for k in range(len(names))]
        if any(b == 0 for a, b in p) or own != sorted(own): sys.exit(f"{src}: the parts do not line up with the sentences")
    if len(p) != len(names): sys.exit(f"{src}: {len(names)} names but {len(p)} spoken parts")
    for i, (n, (a, b)) in enumerate(zip(names, p)):
        mid = (n["s"] + n["e"]) / 2; best = min(range(len(p)), key=lambda k: abs(sum(p[k]) / 2 - mid))
        if best != i: sys.exit(f"{src}: part {i + 1} does not line up with {n['name']}")
        jobs.append((src, n.get("key") or "@" + n["name"], max(0, a - .03), min(dur, b + .05)))
for src, name, a, b in jobs:
    f = "ar-EG/khaled-n-" + hashlib.sha1(name.lstrip("@").encode()).hexdigest()[:8] + ".mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", src, "-af", f"afade=t=in:d=0.01,afade=t=out:st={b - a - .04:.3f}:d=0.04,loudnorm=I=-18:TP=-2,volume=-2.6dB", "-ar", "44100", "-ac", "1", "-b:a", "64k", os.path.join(root, f)], check=True)
    m[name] = f
open(mf, "w", encoding="utf8").write("{\n" + ",\n".join(json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v) for k, v in m.items()) + "\n}")
print(len(jobs), "names")
