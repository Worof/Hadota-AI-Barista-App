"""Cuts the recordings of names ("يا محمد! يا أحمد! ...") into one mp3 per name and adds them to assets/voice/manifest.json as "@name".
Run: python3 scripts/cut_names.py recording1.mp3 recording2.mp3 ...
scripts/name-timings.json holds the word timings ElevenLabs gave for each recording; a file is matched to them by its exact length, so nobody is called by another name."""
import hashlib, json, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "../assets/voice"); T = json.load(open(os.path.join(here, "name-timings.json"), encoding="utf8"))
mf = os.path.join(root, "manifest.json"); m = json.load(open(mf, encoding="utf8"))
for src in sys.argv[1:]:
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src])); hit = [t for t in T if abs(t["seconds"] - dur) < .3]
    if len(hit) != 1: sys.exit(f"{src}: {dur}s matches {len(hit)} known recordings, nothing written for it")
    for n in hit[0]["names"]:
        a, b = max(0, n["s"] - .06), min(n["e"] + .18, n["next"] - .02); f = "ar-EG/khaled-n-" + hashlib.sha1(n["name"].encode()).hexdigest()[:8] + ".mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-to", str(b), "-i", src, "-af", f"afade=t=out:st={b - a - .06}:d=.06,loudnorm=I=-18:TP=-2", "-ar", "44100", "-ac", "1", "-b:a", "64k", os.path.join(root, f)], check=True)
        m["@" + n["name"]] = f
    print(src, len(hit[0]["names"]), "names")
open(mf, "w", encoding="utf8").write("{\n" + ",\n".join(json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v) for k, v in m.items()) + "\n}")
