"""The simulations of the README, drawn frame by frame. Loaded by readme_media.py, which sets ROOT, OUT, URL, Film and app. Every number comes from the app's own functions or from tests/results.json."""
import json, os
C = dict(bg="#fffaf1", ink="#2b1a10", mute="#7b6554", line="#e0cdb2", red="#b8322a", gold="#c8883c", olive="#3f4a2b", brown="#8a4b22", soft="#f0dfc4", grey="#a89a88")
F = "font-family='Plex,Segoe UI,Helvetica,Arial,sans-serif'"
def t(x, y, s, size=15, fill="ink", w=400, a="start", extra=""): return f"<text x='{x:.1f}' y='{y:.1f}' font-size='{size}' font-weight='{w}' fill='{C.get(fill, fill)}' text-anchor='{a}' {extra}>{s}</text>"
def stage(b, w, h):
    c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1); pg = c.new_page(); pg.goto(URL + "style.css"); pg.set_content(f"<link rel=stylesheet href='{URL}style.css'><style>body{{margin:0;background:{C['bg']}}}svg{{display:block}}</style><div id=x></div>"); pg.wait_for_timeout(400); f = Film(pg, w)
    def draw(inner, ms):
        pg.evaluate("h=>{document.querySelector('#x').innerHTML=h}", f"<svg width='{w}' height='{h}' viewBox='0 0 {w} {h}' {F} direction='ltr'><rect width='{w}' height='{h}' fill='{C['bg']}'/>{inner}</svg>"); f.snap(ms)
    draw(t(10, 20, "a", w=600), 0); pg.wait_for_timeout(300); f.fr.clear(); return f, draw

def learning(b):
    R = json.load(open(os.path.join(ROOT, "tests", "results.json"))); o = R["out"]; W, H, L, T, B, RR = 900, 460, 60, 92, 400, 660; n = R["sessions"]
    S = [("oracle (upper bound)", "Best possible cup", "grey", "6 5"), ("learner v2 + tags (shipped)", "Hadota", "red", ""), ("rules only", "Coffee rules only", "gold", ""), ("random", "Random beans", "olive", "2 5")]
    sm = {k: [sum(v["mean"][max(0, i - 1):i + 2]) / len(v["mean"][max(0, i - 1):i + 2]) for i in range(n)] for k, v in o.items()}
    x = lambda i: L + (RR - L) * i / (n - 1); y = lambda v: B - (v - 2.5) / 2 * (B - T); f, draw = stage(b, W, H)
    for fr in range(0, n + 1):
        m = min(fr, n - 1); g = t(L - 34, 34, "He gets better at your taste, cup after cup", 22, w=600) + t(L - 34, 60, f"{R['users']} simulated people × {len(R['seeds'])} runs, each with a hidden taste Hadota never sees. Average stars.", 15, "mute")
        for v in (2.5, 3, 3.5, 4, 4.5): g += f"<line x1='{L}' x2='{RR}' y1='{y(v)}' y2='{y(v)}' stroke='{C['line']}'/>" + t(L - 10, y(v) + 5, f"{v:g}", 14, "mute", a="end")
        for i in (0, 9, 19, 29): g += t(x(i), B + 24, f"cup {i + 1}", 14, "mute", a="middle")
        for k, l, c, d in S:
            p = " ".join(f"{x(i):.1f},{y(sm[k][i]):.1f}" for i in range(m + 1)); hot = k.startswith("learner")
            g += f"<polyline points='{p}' fill='none' stroke='{C[c]}' stroke-width='{4 if hot else 2.2}' stroke-dasharray='{d}' stroke-linejoin='round' stroke-linecap='round'/><circle cx='{x(m):.1f}' cy='{y(sm[k][m]):.1f}' r='{6 if hot else 4}' fill='{C[c]}'/>" + t(x(m) + 14, y(sm[k][m]) + 5 + {"rules only": -5, "random": 9}.get(k, 0), f"{l}  <tspan font-weight='600'>{sm[k][m]:.2f}</tspan>", 16 if hot else 14, c if c != "grey" else "mute", 600 if hot else 400)
        draw(g, 110 if fr < n else 2600)
    f.save("sim-learning", 48)

def dialin(b):
    pg = app(b); D = pg.evaluate("""()=>{let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};const N=400,K=9,P=[];
      for(let i=0;i<N;i++){const ideal=(r()*2-1)*2.75;let t=null;const e=[];for(let k=0;k<K;k++){const g=t?t.g:0,d=g-ideal;e.push(d);if(Math.abs(d)>.5){let tag=d>0?'too-acidic':'too-bitter';if(r()<.1)tag=tag==='too-acidic'?'too-bitter':'too-acidic';t=cure(t,'espresso',tag)}}P.push(e)}
      return P}"""); pg.context.close()
    W, H = 900, 430; K = len(D[0]); f, draw = stage(b, W, H); show = D[:130]; x0, x1, cy, k = 70, 560, 250, 42; hit = [sum(abs(p[c]) <= .5 for p in D) / len(D) for c in range(K)]
    pos = lambda i: x0 + 14 + (i * 7919 % 460)
    def frame(c, q, ms):
        g = t(36, 34, "“Too bitter” fixes your next cup", 22, w=600) + t(36, 60, "Each dot is a person whose perfect grind is unknown. One complaint, one change, and one complaint in ten is wrong.", 15, "mute")
        g += f"<rect x='{x0}' y='{cy - k / 2}' width='{x1 - x0}' height='{k}' rx='8' fill='{C['soft']}'/>" + t(x0 - 34, 104, "tastes sour: grind too coarse", 14, "mute") + t(x0 - 34, 410, "tastes bitter: grind too fine", 14, "mute") + t(x1 + 12, cy + 5, "just right", 14, "olive", 600)
        for i, p in enumerate(show):
            v = p[c] if q is None else p[c] + (p[c + 1] - p[c]) * q; ok = abs(v) <= .5; g += f"<circle cx='{pos(i)}' cy='{cy - v * k:.1f}' r='5' fill='{C['olive'] if ok else C['red']}' fill-opacity='.8'/>"
        h = hit[c] if q is None else hit[c] + (hit[c + 1] - hit[c]) * q
        g += t(690, 200, f"cup {c + 1}", 20, "mute") + t(690, 268, f"{h * 100:.0f}%", 62, "red", extra="font-family='Lalezar,Plex'") + t(690, 296, "within half a click", 15, "mute") + t(690, 316, "of their perfect grind", 15, "mute"); draw(g, ms)
    for c in range(K):
        frame(c, None, 750 if c < K - 1 else 2600)
        if c < K - 1:
            for q in (.2, .45, .7, .9): frame(c, q, 60)
    print("dialin", [round(h, 2) for h in hit]); f.save("sim-dialin", 40)

def party(b):
    pg = app(b); P = pg.evaluate("""()=>{const G=readParty('٣ عربي، ماما تركي سادة، بابا تركي زيادة، أحمد لاتيه، سارة فرنش بريس'),p=planParty(G,{ibrik:2,ibriks:1,hobs:2,esp:'espresso',moka:3,french:1000,thermos:1},0);return{people:p.people,pots:p.pots.length,m:p.minutes,jobs:p.jobs.map(j=>({m:j.m,s:j.pots[0].sugar,a:j.a,w:j.wait,b:j.b,from:j.from,to:j.to,n:j.pots.reduce((x,y)=>x+y.n,0)}))}}"""); pg.context.close()
    N = {"dallah": "Arabic coffee × 3", "french": "French press", "espresso": "Latte", "ibrik": "Turkish"}; SU = {"none": ", no sugar", "sweet": ", sweet", "medium": "", "": ""}; J = P["jobs"]; M = P["m"]; seq = sum(j["a"] + j["w"] + j["b"] for j in J)
    W, H, L, RR, T, rh = 900, 130 + 54 * len(J) + 70, 190, 850, 104, 54; X = lambda mn: L + (RR - L) * mn / M; f, draw = stage(b, W, H)
    def bar(x, y, w, now, c, soft):
        vis = max(0, min(w, X(now) - x)); s = f"<rect x='{x:.1f}' y='{y}' width='{w:.1f}' height='30' rx='7' fill='{C[c]}' fill-opacity='.13'/>"
        return s + (f"<rect x='{x:.1f}' y='{y}' width='{vis:.1f}' height='30' rx='7' fill='{C[c]}' fill-opacity='{.38 if soft else 1}'/>" if vis > 1 else "")
    steps = list(range(0, M * 2 + 1))
    for q in steps:
        now = q / 2; g = t(36, 34, f"{P['people']} guests, {P['pots']} pots, one pair of hands", 22, w=600) + t(36, 60, f"Planned backwards from the moment of serving: {M} minutes instead of {seq:g} one after the other.", 15, "mute")
        for i, j in enumerate(J):
            y = T + i * rh; s = M - j["from"]; g += t(L - 16, y + 21, N[j["m"]] + SU[j["s"]], 15, a="end") + bar(X(s), y, X(s + j["a"]) - X(s) - 2, now, "red", 0)
            if j["w"]: g += bar(X(s + j["a"]), y, X(s + j["a"] + j["w"]) - X(s + j["a"]) - 2, now, "gold", 1)
            if j["b"]: e = s + j["a"] + j["w"]; g += bar(X(e), y, max(4, X(e + j["b"]) - X(e) - 2), now, "red", 0)
        yb = T + rh * len(J)
        for mn in range(0, M + 1, 5): g += t(X(mn), yb + 22, f"{mn}", 14, "mute", a="middle")
        g += t(X(M) + 4, yb + 44, "minutes", 14, "mute", a="end") + f"<rect x='{L}' y='{yb + 33}' width='16' height='13' rx='3' fill='{C['red']}'/>" + t(L + 23, yb + 45, "your hands", 14, "mute") + f"<rect x='{L + 120}' y='{yb + 33}' width='16' height='13' rx='3' fill='{C['gold']}' fill-opacity='.5'/>" + t(L + 143, yb + 45, "works by itself, with a timer", 14, "mute")
        g += f"<line x1='{X(now):.1f}' x2='{X(now):.1f}' y1='{T - 12}' y2='{yb + 4}' stroke='{C['ink']}' stroke-width='2'/>"
        if now >= M: g += t(X(M) - 4, T - 18, "everything ready", 15, "olive", 600, "end")
        draw(g, 2600 if q == steps[-1] else 110)
    print("party", M, seq); f.save("sim-party", 40)
SIMS = {"learning": learning, "dialin": dialin, "party": party}
