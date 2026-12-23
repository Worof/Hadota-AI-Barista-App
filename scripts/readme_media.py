"""Makes the moving pictures of the README from the real app: screen recordings, and simulations that run the app's own functions.
Run: python3 scripts/readme_media.py [name ...]   (needs: pip install playwright pillow && playwright install chromium; learning needs tests/results.json from npm run sim)"""
import io, json, os, subprocess, sys, time
from datetime import datetime
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, "docs", "readme"); PORT = 8820; os.makedirs(OUT, exist_ok=True)
URL = f"http://localhost:{PORT}/"; only = set(sys.argv[1:])
HAND = """(()=>{const s=document.createElement('style');s.textContent='.testmark{display:none!important}#tapdot{position:fixed;z-index:99999;width:44px;height:44px;margin:-22px;border-radius:50%;background:rgba(232,184,106,.55);border:2px solid #b8322a;pointer-events:none;opacity:0;transform:scale(.6)}#tapdot.on{opacity:1;transform:none}html{scrollbar-width:none}::-webkit-scrollbar{display:none}';document.head.append(s);const d=document.createElement('div');d.id='tapdot';document.documentElement.append(d);window.__dot=(x,y,on)=>{d.style.left=x+'px';d.style.top=y+'px';d.className=on?'on':'';if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').append(d)}})()"""

class Film:
    def __init__(s, pg, w=360): s.pg, s.w, s.fr = pg, w, []
    def snap(s, ms=100):
        im = Image.open(io.BytesIO(s.pg.screenshot(type="png"))).convert("RGB")
        if im.width != s.w: im = im.resize((s.w, round(im.height * s.w / im.width)), Image.LANCZOS)
        if s.fr and s.fr[-1][0].tobytes() == im.tobytes(): s.fr[-1][1] += ms
        else: s.fr.append([im, ms])
    def play(s, n=6, ms=90):
        for _ in range(n): s.pg.wait_for_timeout(45); s.snap(ms)
    def tap(s, sel, hold=900, n=5, idx=0):
        el = s.pg.locator(sel).nth(idx); b = el.bounding_box()
        if b["y"] < 70 or b["y"] + b["height"] > 610: el.evaluate("e=>e.scrollIntoView({block:'center'})"); s.pg.wait_for_timeout(50); b = el.bounding_box()  # not under the tab bar
        x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        s.pg.evaluate("([x,y])=>__dot(x,y,1)", [x, y]); s.snap(260); el.evaluate("e=>e.click()"); s.pg.evaluate("__dot(0,0,0)"); s.play(n); s.snap(hold)
    def type(s, sel, text, step=3):
        s.pg.click(sel)
        for i in range(step, len(text) + step, step): s.pg.fill(sel, text[:i]); s.snap(85)
        s.snap(500)
    def scroll(s, to, steps=9, hold=1200):
        y0 = s.pg.evaluate("scrollY"); y1 = s.pg.evaluate(f"(()=>{{const e=document.querySelector({json.dumps(to)});return Math.min(document.documentElement.scrollHeight-innerHeight,e.getBoundingClientRect().top+scrollY-80)}})()") if isinstance(to, str) else to
        for i in range(1, steps + 1): k = i / steps; k = k * k * (3 - 2 * k); s.pg.evaluate(f"scrollTo(0,{y0 + (y1 - y0) * k})"); s.snap(60)
        s.snap(hold)
    def save(s, name, colors=96):
        pick = s.fr[:: max(1, len(s.fr) // 8)][:9]; w, h = s.fr[0][0].size; sheet = Image.new("RGB", (w, h * len(pick)))
        for i, (im, _) in enumerate(pick): sheet.paste(im, (0, i * h))
        pal = sheet.quantize(colors, method=Image.Quantize.MEDIANCUT); fr = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im, _ in s.fr]; p = os.path.join(OUT, name + ".gif")
        fr[0].save(p, save_all=True, append_images=fr[1:], duration=[max(20, d) for _, d in s.fr], loop=0, disposal=1, optimize=False); print(name, len(fr), "frames", round(sum(d for _, d in s.fr) / 1000, 1), "s", os.path.getsize(p) // 1024, "KB")

def app(b, at="2026-12-24T18:30:00+02:00", h=720):
    c = b.new_context(viewport={"width": 360, "height": h}, service_workers="block", timezone_id="Africa/Cairo", locale="ar-EG"); pg = c.new_page(); pg.clock.install(time=datetime.fromisoformat(at)); pg.goto(URL); pg.wait_for_timeout(500); pg.evaluate(HAND); pg.click("#quiet"); pg.fill("#nm", "محمد"); pg.click("[data-a=start]"); pg.click("[data-a=gset][data-g=m]"); pg.wait_for_timeout(200)
    pg.evaluate("me().arm='learner';sv();document.querySelector('#toast').classList.add('hide')"); return pg
quiet = "document.querySelector('#toast').classList.add('hide')"

def blend(b):
    pg = app(b); pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(500); f = Film(pg); f.play(4); f.snap(700); f.tap("[data-a=fresh]", 700)
    want = {"serve": "hot", "drink": "latte", "gear": "espresso", "strength": "medium", "aroma": "sweet", "flavor": "caramel", "milk": "oat", "sweetness": "light", "sweetener": "honey", "addons": "none", "roast": "auto", "caffeine": "normal"}
    for _ in range(16):
        q = pg.evaluate("S.q&&{id:S.q.id,m:!!S.q.multi,o:S.q.options(S.ans).map(x=>x.id)}")
        if not q: break
        v = want.get(q["id"]); v = v if v in q["o"] else q["o"][0]; f.tap(f"[data-a=pick][data-id='{v}']", 260 if q["m"] else 420, 2)
        if q["m"]: f.tap("#ct", 380, 2)
    f.snap(700); f.scroll(".mix", hold=1300); f.scroll(".make", hold=1300); f.scroll(".stars", hold=500); f.tap("[data-a=rate][data-n='5']", 1600); f.save("app-blend")
def brew(b):
    pg = app(b); pg.evaluate("startOrder({ans:{serve:'hot',drink:'french-press'}},true)"); pg.wait_for_timeout(400); pg.evaluate("location.hash='#brew/'+rid(S.e)"); pg.wait_for_timeout(300); f = Film(pg); f.snap(1300); f.tap("[data-a=bnext]", 1200, 3); f.tap("[data-a=bnext]", 900, 3); f.tap("[data-a=tgo]", 300, 2)
    for _ in range(12): pg.clock.run_for(1000); f.snap(180)
    for _ in range(11): pg.clock.run_for(20000); f.snap(90)
    pg.clock.run_for(12000); f.play(5); f.snap(1500); pg.evaluate(quiet); f.tap("[data-a=bnext]", 1000, 3); f.save("app-brew", 64)
def memory(b):
    pg = app(b); pg.evaluate("location.hash='#chat'"); pg.wait_for_timeout(300); f = Film(pg); f.snap(700)
    for t in ("الموكا بوت بتاعتي ٦ فناجين", "مبحبش القرفة"): f.type("#ci", t); f.tap("#sb", 100, 10); pg.wait_for_timeout(500); f.play(3); f.snap(1200)
    pg.evaluate("startOrder({ans:{serve:'hot',drink:'latte',gear:'moka'}},true)"); pg.wait_for_timeout(500); f.snap(900); f.scroll(".facts", hold=1100); pg.evaluate("[...document.querySelectorAll('p')].find(x=>x.textContent.includes('على قد الموكا')).id='potn'"); f.scroll("#potn", hold=1900); pg.evaluate("location.hash='#memory'"); f.play(3); f.snap(2000); f.save("app-memory")
def tune(b):
    pg = app(b); pg.evaluate("startOrder({ans:{serve:'hot',drink:'french-press'}},true);S.e.at-=36e5;sv();location.hash='#home'"); pg.wait_for_timeout(400); pg.evaluate("document.querySelector('.rc').scrollIntoView({block:'center'})"); f = Film(pg); f.snap(1100); f.tap("[data-a=qrate][data-n='2']", 1000); f.tap("[data-a=qtag][data-id=too-bitter]", 2200); pg.evaluate(quiet + ";startOrder({ans:{serve:'hot',drink:'french-press'}},true)"); pg.wait_for_timeout(500); f.snap(700); f.scroll(".tune", hold=2400); f.save("app-tune")
def guests(b):
    pg = app(b); pg.evaluate("location.hash='#guests'"); pg.wait_for_timeout(300); pg.fill("#gat", "20:00"); pg.dispatch_event("#gat", "change"); pg.wait_for_timeout(200); f = Film(pg); f.snap(900); f.type("#gt", "ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي", 4); f.tap("[data-a=gread]", 200, 8); pg.wait_for_timeout(300); pg.evaluate(quiet); f.snap(1500); f.scroll("#gpl", hold=1500); f.scroll(".tl", hold=1700); f.scroll("[data-a=hostgo]", hold=1500); f.save("app-guests")
def host(b):
    pg = app(b); pg.evaluate("addGuests(readParty('سارة فرنش بريس، ماما تركي سادة، ٣ ضيوف قهوة عربي'));0"); pg.evaluate("location.hash='#guests'"); pg.wait_for_timeout(200); pg.evaluate("ACT.hostgo()"); pg.wait_for_timeout(300); f = Film(pg); f.snap(1200)
    for _ in range(9):
        if not pg.query_selector("[data-a=hostnext]"): break
        wait = "استنى لما" in pg.inner_text(".bstep") or "لسه بدري" in pg.inner_text(".brew")
        if wait:
            for _ in range(24):
                pg.clock.run_for(30000); f.snap(70)
                if pg.query_selector(".alarms .ring") or not ("استنى لما" in pg.inner_text(".bstep") or "لسه بدري" in pg.inner_text(".brew")): break
            f.play(2); f.snap(900); pg.evaluate(quiet)
        f.tap("[data-a=hostnext]", 900, 3)
    f.snap(1200); f.save("app-host", 64)
def funny(b):
    """his tricks, frame by frame: the page's own animations are set to each moment, so the film is smooth"""
    pg = app(b); pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(500); pg.evaluate("Math.random=()=>.4;{const s=document.createElement('style');s.textContent='.testmark{display:none!important}';document.head.append(s)}"); f = Film(pg, 300)
    y = pg.evaluate("(()=>{const r=document.querySelector('#hb').getBoundingClientRect();scrollTo(0,document.querySelector('.hero .cast').getBoundingClientRect().top+scrollY-140);return 0})()"); pg.wait_for_timeout(200)
    for m, t, ms in (("dance", "الرقصة دي اسمها هز الكنكة", 2400), ("sneeze", "آسف على العطسة، البن دخل في مناخيري", 2200), ("spin", "لفّيت لفّة كاملة، والفناجين لسه مكانها", 1500), ("dizzy", "سبع فناجين بس، وبقيت شايف كل حاجة اتنين", 2200), ("faint", "سمعت كلمة شاي، ووقعت من طولي", 3400), ("sleep", "", 3800)):
        pg.evaluate("([m,t])=>{Hadota.react('');document.querySelector('#hb').textContent=t;Hadota.react(m,99999)}", [m, t])
        for i in range(0, ms, 80): pg.evaluate("t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t})", i); f.snap(80)
        if m != "sleep": f.snap(350)
    f.fr = [[im.crop((0, 40, 300, 350)), d] for im, d in f.fr]; f.save("app-funny", 64)
APP = {"funny": funny, "blend": blend, "brew": brew, "memory": memory, "tune": tune, "guests": guests, "host": host}
if __name__ == "__main__":
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        import importlib.util
        for f, table in (("readme_sims.py", "SIMS"), ("readme_svg.py", "DRAW"), ("handbook_shots.py", "SHOTS")):
            sp = importlib.util.spec_from_file_location(f[:-3], os.path.join(ROOT, "scripts", f)); m = importlib.util.module_from_spec(sp); m.ROOT, m.OUT, m.URL, m.Film, m.app = ROOT, OUT, URL, Film, app; sp.loader.exec_module(m); APP.update(getattr(m, table))
        with sync_playwright() as p:
            b = p.chromium.launch()
            for k, fn in APP.items():
                if not only or k in only: fn(b)
            b.close()
    finally: srv.kill()
