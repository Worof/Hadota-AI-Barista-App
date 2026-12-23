"""Cuts one recording of all the jokes (jokes.js, in order) into one mp3 per joke and adds them to assets/voice/manifest.json.
Run: python3 scripts/cut_jokes.py recording.mp3   (needs numpy and ffmpeg). scripts/joke-timings.json = the word times the voice service gave for that recording.
The cut is made at the quietest moment between two jokes. Anything that does not fit (words, length, no silence) stops the script before a file is written."""
import hashlib, json, os, re, subprocess, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "../assets/voice"); R = 16000
rd = lambda p: open(os.path.join(here, p), encoding="utf8").read()
lines = re.findall(r'"([^"]*[ء-ي][^"]*)"\]', rd("../jokes.js")); words = json.loads(rd("joke-timings.json")); plain = lambda t: re.sub(r"[^ء-ي]", "", t)
spans, i = [], 0
for l in lines:
    n = len(l.split()); w = words[i:i + n]; assert plain("".join(x[0] for x in w)) == plain(l), f"the recording says something else than: {l}"; spans.append([w[0][1], w[-1][2]]); i += n
assert i == len(words), "words left over"
src = sys.argv[1]; x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"]), np.float32); L = len(x) / R
assert abs(L - spans[-1][1]) < 2, f"another recording: {L:.1f} s instead of {spans[-1][1]:.1f} s"
H = R // 100; e = np.array([np.sqrt(np.mean(x[k:k + H] ** 2)) for k in range(0, len(x) - H, H)]); e = np.convolve(e, np.ones(3) / 3, "same"); loud = np.percentile(e, 80); cuts = [0.0]
for a, b in zip(spans, spans[1:]):
    p, q = int((a[1] - .35) * 100), int((b[0] + .12) * 100); k = p + int(np.argmin(e[p:q])); assert e[k] < loud * .25, f"no silence at {a[1]:.1f} s"; cuts.append(k / 100)
cuts.append(L); mf = os.path.join(root, "manifest.json"); m = json.load(open(mf, encoding="utf8")); jobs = []
for l, a, b in zip(lines, cuts, cuts[1:]):
    s = np.where(e[int(a * 100):int(b * 100)] > loud * .06)[0]; a, b = a + max(0, s[0] / 100 - .06), min(b, a + s[-1] / 100 + .14); assert .8 < b - a < 7, (l, b - a); jobs.append((l, a, b))
for l, a, b in jobs:
    f = "ar-EG/khaled-" + hashlib.sha1(l.encode()).hexdigest()[:8] + ".mp3"; fade = b - a - .06
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", src, "-af", f"afade=t=in:d=0.02,afade=t=out:st={fade:.3f}:d=0.06,loudnorm=I=-16:TP=-1.5", "-ac", "1", "-ar", "44100", "-b:a", "64k", os.path.join(root, f)]); m[l] = f; print(f"{b - a:.1f} s  {l}")
open(mf, "w", encoding="utf8").write("{\n" + ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v)}" for k, v in m.items()) + "\n}\n")
