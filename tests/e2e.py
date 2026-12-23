"""Browser end-to-end test: real Chromium, real UI. Run:  pip install playwright && playwright install chromium && python3 tests/e2e.py"""
import subprocess, sys, time, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8791
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
fails, errs = [], []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  [{extra}]" if extra else "")); ok or fails.append(name)
def run_flow(pg):
    for _ in range(14):
        if pg.query_selector("[data-a=rate]"): return True
        opts = pg.query_selector_all(".opt[data-id]")
        if not opts: return False
        opts[0].click(); pg.wait_for_timeout(80)
        c = pg.query_selector("[data-a=cont]")
        if c and not c.is_disabled(): c.click()
        pg.wait_for_timeout(120)
    return bool(pg.query_selector("[data-a=rate]"))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 420, "height": 900}); pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))

        # Simulate an unconfigured backend for this E2E test only.
        pg.route(
            "**/config.js",
            lambda route: route.fulfill(
                status=200,
                content_type="application/javascript",
                body="window.HADOTA_CONFIG = {};",
            ),
        )

        pg.goto(f"http://localhost:{PORT}/"); pg.wait_for_timeout(500)
       
        check("splash shows the enter button", pg.query_selector("#enter") is not None)
        pg.click("#enter"); pg.wait_for_timeout(600)
        check("home renders with the animated character", pg.query_selector("#view .chr img") is not None)
        pg.evaluate("Hadota.react('')"); pg.mouse.move(5, 600); pg.wait_for_timeout(250); lx = pg.evaluate("parseFloat(Hadota.el.style.getPropertyValue('--ex'))"); pg.mouse.move(415, 600); pg.wait_for_timeout(250)
        check("Hadota's eyes follow the pointer", lx < 0 < pg.evaluate("parseFloat(Hadota.el.style.getPropertyValue('--ex'))"))
        bx = pg.evaluate("(()=>{const r=document.querySelector('#view .hs').getBoundingClientRect();return [r.left+12,r.bottom-8]})()"); pg.mouse.click(*bx); pg.wait_for_timeout(100)
        check("clicking the floor makes Hadota walk there", pg.evaluate("Hadota.el.classList.contains('walk')&&parseFloat(Hadota.el.style.getPropertyValue('--x'))<0"))
        pg.click("#view .chr"); pg.wait_for_timeout(100)
        check("tapping Hadota makes him react", pg.evaluate("[...Hadota.el.classList].some(c=>c.startsWith('m-'))"))
        pg.fill("#nm", "محمد"); pg.click("[data-a=start]"); pg.wait_for_timeout(300); pg.click("[data-a=gset][data-g=m]"); pg.wait_for_timeout(200)
        jk = pg.evaluate("""()=>{const J=[...JOKES,...Object.values(QUIPS)].map(x=>x[1]),l=[];const n=Date.now;let t=n();Date.now=()=>t;for(let i=0;i<45;i++){t+=5000;l.push(Hadota.poke())}const j=l.filter(x=>J.includes(x)),q=[];for(let i=0;i<6;i++){t+=300;q.push(Hadota.poke())}Hadota.react('sleep');t+=9000;const w=Hadota.poke();Date.now=n;return{all:new Set(j).size,twice:l.some((x,i)=>x===l[i-1]),combo:q.filter(x=>x===QUIPS.combo[1]).length===1,woke:w===QUIPS.woke[1]}}""")
        check("tapping him tells every joke before one comes back, and never the same twice in a row", jk["all"] >= 18 and not jk["twice"], str(jk)); check("too much tickling, and waking him up, have their own answers", jk["combo"] and jk["woke"])
        pg.evaluate("Hadota.react('')")
        check("the same Hadota follows to the next page", pg.evaluate("document.querySelectorAll('.chr').length===1&&!!document.querySelector('#view .face .chr')"))
        pg.evaluate("(()=>{const u=me();u.arm='learner';sv()})()")   # make the test independent of the A/B hash
        check("questionnaire reaches a result", run_flow(pg))
        check("result shows blend, roast, grind and tahweeg", all(t in pg.inner_text("#view") for t in ["خلطتك", "التحميص", "التحويجة"]))
        check("feedback box is at the end of the result", pg.query_selector("[data-a=fbsend]") is not None)
        pg.click("[data-a=rate][data-n='2']"); pg.wait_for_timeout(200)
        check("rating is saved and learned", pg.evaluate("me().history.slice(-1)[0].rating") == 2 and pg.evaluate("me().model.n") == 1)
        pg.click("[data-a=ftag][data-id='too-bitter']"); pg.fill("#fbt", "القهوة طعمها محروق أوي"); pg.click("[data-a=fbsend]"); pg.wait_for_timeout(200)
        prefs = pg.evaluate("me().prefs")
        check("tags + Arabic text move the taste offset (roast lighter)", bool(prefs) and prefs["pr"] <= -0.5, json.dumps(prefs))
        check("user sees what will change next time", "هفتّح التحميص" in pg.inner_text("#view"))
        check("a feedback event is tracked without the free text", pg.evaluate("DB.log.filter(e=>e.name==='opinion_sent').length") == 1 and "محروق" not in pg.evaluate("JSON.stringify(DB.log)"))
        pg.evaluate("location.hash='#usage'"); pg.wait_for_timeout(300)
        check("usage page shows what Hadota learned", "حدوتة لاحظ إيه" in pg.inner_text("#view") and "تحميص أفتح" in pg.inner_text("#view"))
        check("control arm gets no personalisation", pg.evaluate("recommend({serve:'hot',drink:'espresso',gear:'espresso'},newModel(12),undefined).prefs.pr===0"))
        pg.evaluate("location.hash='#account'"); pg.wait_for_timeout(200); pg.fill("#an", "محمد"); pg.click("[data-a=signup]"); pg.wait_for_timeout(400)
        check("without a server the community says so in plain words, no developer text", "الحكواتية مش متاحة دلوقتي" in pg.inner_text("#view") and "config.js" not in pg.inner_text("#view"))
        pg.evaluate("location.hash='#more'"); pg.wait_for_timeout(200); pg.click("[data-a=theme]"); pg.click("[data-a=big]")
        pg.reload(); pg.wait_for_timeout(800)
        check("theme and text size are remembered", pg.evaluate("document.documentElement.dataset.theme==='dark'&&document.body.classList.contains('big')"))
        check("session and learning survive a reload", pg.evaluate("!!me()&&me().history.length>0&&me().prefs.pr<=-0.5"))
        # deleting the taste data: the server goes first, and nothing is claimed if it fails
        pg.on("dialog", lambda d: d.accept()); pg.click("#enter"); pg.evaluate("ACCT={id:'u',name:'محمد'};window.__del=0;Backend.deleteData=async()=>{throw new Error('offline')};location.hash='#more'"); pg.wait_for_timeout(200)
        pg.click("[data-a=wipe]"); pg.wait_for_timeout(200)
        check("a failed server delete keeps the local data and says so", pg.evaluate("!!me()") and "مقدرناش" in pg.inner_text("#toast"))
        pg.evaluate("Backend.deleteData=async()=>{window.__del++};0"); pg.click("[data-a=wipe]"); pg.wait_for_timeout(300)
        check("delete removes the data from the account and the device", pg.evaluate("window.__del===1&&!me()&&Object.keys(DB.users).length===0"))
        check("no JavaScript errors", not errs, "; ".join(errs[:2]))
        b.close()
finally:
    srv.terminate()
print("\n" + ("ALL PASSED" if not fails else str(len(fails)) + " FAILED")); sys.exit(1 if fails else 0)
