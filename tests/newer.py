"""Browser tests: rating in one tap, brewing together, caffeine, beans at home, why an answer was bad, the owner's page, the test copy.
Run: python3 tests/newer.py   (needs: pip install playwright && playwright install chromium)"""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8797
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f"http://localhost:{PORT}/"; res, errs = [], []
def chk(n, ok, x=""): print(("PASS " if ok else "FAIL ") + n + (f"  [{x}]" if x else "")); res.append(bool(ok))
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def new(name="محمد", g="m", w=400):
            c = b.new_context(viewport={"width": w, "height": 860}, service_workers="block"); pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(URL); pg.wait_for_timeout(500); pg.click("#quiet"); pg.fill("#nm", name); pg.click("[data-a=start]"); pg.click(f"[data-a=gset][data-g={g}]"); pg.wait_for_timeout(150); pg.evaluate("me().arm='learner';sv()"); return pg
        pg = new(); go = lambda h, w=250: (pg.evaluate(f"location.hash='{h}'"), pg.wait_for_timeout(w)); ev = pg.evaluate; txt = lambda s="#view": pg.inner_text(s)
        chk("the test copy never talks to the real server, and says what it is", ev("Backend.kind") == "local" and ev("HADOTA_CONFIG.env") == "test" and pg.is_visible(".testmark"))
        # the server's part is replaced by a list of what the app asked it to do
        ev("window.__c=[];ACCT={id:'U',name:'محمد'};for(const k of ['remind','cancelReminder','rateRecipe','sayWhy'])Backend[k]=async(...a)=>{window.__c.push([k,...a])};Backend.voteAnswer=async v=>{window.__c.push(['vote',v.vote]);return 7};0"); did = lambda k: ev(f"window.__c.filter(x=>x[0]==='{k}')")
        cup = lambda d="turkish": (ev(f"startOrder({{ans:{{serve:'hot',drink:'{d}'}}}},true)"), pg.wait_for_timeout(300))
        # ---------- rating ----------
        cup(); chk("a new cup asks the server for a reminder in an hour", did("remind")[-1][1]["minutes"] == 60)
        go("#home"); chk("the first page does not ask about a cup made a minute ago", pg.query_selector("[data-a=qrate]") is None)
        ev("me().history.at(-1).at-=36e5;0"); go("#more"); go("#home"); n0 = ev("me().model.n"); pg.click("[data-a=qrate][data-n='2']"); pg.wait_for_timeout(200)
        chk("one tap rates it and he learns", ev("me().history.at(-1).rating") == 2 and ev("me().model.n") == n0 + 1 and len(did("cancelReminder")) == 1 and len(did("rateRecipe")) == 1)
        pg.click("[data-a=qtag][data-id=too-bitter]"); pg.wait_for_timeout(200); chk("a second tap says what was wrong, and the taste changes", ev("me().prefs.pr") < 0 and ev("me().history.at(-1).fb.tags[0]") == "too-bitter", txt("#toast")); chk("then the card is gone", pg.query_selector(".rc") is None)
        cup("latte"); ev("me().history.at(-1).at-=36e5;0"); go("#more"); go("#home"); pg.click("[data-a=qskip]"); pg.wait_for_timeout(100); chk("«not made yet» puts it away without a rating", pg.query_selector(".rc") is None and ev("me().history.at(-1).rating===undefined"))
        ev("location.hash='#recipe/'+rid(me().history.at(-1))"); pg.wait_for_timeout(200); pg.click("[data-a=rate][data-n='5']"); pg.wait_for_timeout(150); chk("an old recipe can be rated from its own page", ev("me().history.at(-1).rating") == 5)
        # ---------- brewing together ----------
        cup("french-press"); pg.click("a[href^='#brew/']"); pg.wait_for_timeout(250); chk("brewing shows one step at a time", "1 من" in txt() and pg.query_selector("#tm") is None)
        pg.click("[data-a=bnext]"); pg.click("[data-a=bnext]"); pg.wait_for_timeout(100); chk("a timer where the coffee waits", txt("#tm") == "4:00"); pg.click("[data-a=tgo]"); pg.wait_for_timeout(1300); chk("it counts down", txt("#tm") in ("3:58", "3:59"), txt("#tm"))
        go("#home"); ev("BR.end=Date.now()+300;0"); pg.wait_for_timeout(900); chk("it rings even on another page", "الوقت خلص" in txt("#toast") and ev("BR.end") == 0)
        pg.wait_for_timeout(900); ev("mute=false;window.__said=[];window.__pc=playClips;playClips=l=>{window.__said.push(...l)};BR.end=Date.now()+200;clearInterval(BRT);BRT=setInterval(tick,100);0"); pg.wait_for_timeout(1700); said = ev("window.__said"); chk("and Hadota says it with his own recording", len(said) == 1 and os.path.getsize(os.path.join(ROOT, said[0])) > 3000, str(said)); ev("mute=true;playClips=window.__pc;0")
        ev("history.back()"); pg.wait_for_timeout(250); chk("and the place is kept", "3 من" in txt())
        while pg.query_selector("[data-a=bnext]"): pg.click("[data-a=bnext]"); pg.wait_for_timeout(60)
        pg.click("[data-a=bdone]"); pg.wait_for_timeout(300); chk("finishing counts the cup and moves the reminder closer", ev("me().cups.length") == 1 and did("remind")[-1][1]["minutes"] == 25)
        cup("cold-brew"); ev("location.hash='#brew/'+rid(S.e)"); pg.wait_for_timeout(200); pg.click("[data-a=bnext]"); pg.wait_for_timeout(100); chk("14 hours are a clock time, not a countdown", "هتبقى جاهزة" in txt() and pg.query_selector("#tm") is None)
        # ---------- caffeine ----------
        go("#home"); s0 = ev("cafSum(cupsOn())"); chk("the first page shows today's caffeine", f"{s0} من 400" in txt(".cafs")); go("#caffeine"); pg.click("[data-a=cup][data-i='1']"); pg.wait_for_timeout(100); chk("one tap adds a cup", ev("cafSum(cupsOn())") == s0 + 63)
        pg.click("[data-a=uncup] >> nth=0"); pg.wait_for_timeout(100); chk("and it can be taken back", ev("cafSum(cupsOn())") == s0); ev("addCup('x',500);render()"); chk("past the limit he says so", "عديت" in txt() and "كفاية" in txt("#toast")); chk("yesterday does not count", ev("cafSum(cupsOn(Date.now()-864e5))") == 0)
        chk("the evening is late, the morning is not", ev("[isLate(20),isLate(2),isLate(9)].join()") == "true,true,false")
        # ---------- beans at home ----------
        go("#shelf"); pg.select_option("#sha", "uganda-robusta"); pg.click("[data-a=shadd]"); pg.wait_for_timeout(100); pg.select_option("[data-shelf=uganda-robusta]", "dark"); cup(); chk("blends use only the beans at home, with their roast", ev("S.e.blend.map(b=>b.bean).join()") == "uganda-robusta" and ev("S.e.roast") == "dark" and "عندك في البيت" in txt())
        ev("reset();render()"); pg.wait_for_timeout(200); pg.click("[data-a=useshelf]"); pg.wait_for_timeout(100); cup("latte"); chk("one switch goes back to every bean", ev("S.e.home===undefined&&S.e.blend[0].bean!=='uganda-robusta'")); chk("the chat knows what is at home", "أوغندا" in ev("PLUG.context.map(f=>f()).join()"))
        ev("window.__img='';Backend.readBag=async u=>{window.__img=u;return{found:true,name:'<b>Yemen</b>',roast:'medium',beans:['yemen-mattari','nope'],notes:[]}};0"); go("#shelf")
        pg.set_input_files("#bagf", os.path.join(ROOT, "icons/icon-512.png")); pg.wait_for_timeout(700); chk("a photo goes out small and as a picture", ev("window.__img.startsWith('data:image/jpeg;base64,')&&window.__img.length<900000")); chk("what is on the bag is shown as text", "<b>Yemen</b>" in txt("#bagr") and "اليمن" in txt("#bagr"))
        pg.click("[data-a=bagkeep]"); pg.wait_for_timeout(150); chk("and one tap keeps the bean", ev("me().shelf['yemen-mattari']") == "medium" and ev("me().shelf.nope===undefined"))
        ev("Backend.readBag=async()=>({found:false});0"); pg.set_input_files("#bagf", os.path.join(ROOT, "icons/icon-192.png")); pg.wait_for_timeout(600); chk("no bag in the photo: he says so", "مش شايف" in txt("#toast"))
        # ---------- why an answer was bad ----------
        go("#chat"); pg.fill("#ci", "يعني إيه قهوة مظبوط؟"); pg.click("#sb"); pg.wait_for_timeout(900); pg.click("[data-a=adown]"); pg.wait_for_timeout(150); chk("thumbs down asks why", len(pg.query_selector_all("[data-a=why]")) == 4)
        pg.click("[data-a=why][data-w=wrong]"); pg.wait_for_timeout(150); chk("and the reason is saved with that vote", did("sayWhy") == [["sayWhy", 7, "wrong"]] and pg.query_selector(".why") is None)
        # ---------- the owner's page ----------
        go("#owner"); chk("nobody else can open the owner's page", "لصاحب التطبيق بس" in txt())
        ev("Backend.ownerReport=async()=>({people:9,chats:41,votes:{up:3,down:1},ratings:{n:6},errors:[{message:'<img src=x onerror=window.__x=1>',place:'chat.js:3',page:'chat',version:'1.1.0',browser:'Chrome',n:4,last_at:'2026-12-23T01:00:00Z'}],down:[{at:'2026-12-23T01:00:00Z',q:'سؤال',a:'رد',why:'wrong'}]});emit('auth',{});0"); pg.wait_for_timeout(200); chk("the owner sees errors and bad answers, as text", "onerror" in txt() and "معلومة غلط" in txt() and ev("window.__x") is None)
        # ---------- old saved data, a woman, every size ----------
        ev("DB.users[DB.current]={name:'محمد',createdAt:1,g:'m',history:[{at:Date.now()-36e5,drink:'latte',answers:{}}],model:newModel(12),bag:[]};sv();0"); [go(h, 120) for h in ("#home", "#usage", "#caffeine", "#shelf", "#more", "#brew/x")]; ev("location.hash='#recipe/'+rid(me().history[0])"); pg.wait_for_timeout(150); chk("data saved by an older version still opens", "الوصفة" in txt() or "رأيك" in txt())
        f = new("سارة", "f"); f.evaluate("startOrder({ans:{serve:'hot',drink:'turkish'}},true)"); f.wait_for_timeout(300); f.evaluate("me().history.at(-1).at-=36e5;addCup('x',50);keepBean('brazil-santos')"); t = ""
        for h in ("#home", "#caffeine", "#shelf"): f.evaluate(f"location.hash='{h}'"); f.wait_for_timeout(200); t += f.inner_text("#view")
        f.evaluate("location.hash='#brew/'+rid(me().history.at(-1))"); f.wait_for_timeout(200); t += f.inner_text("#view"); chk("a woman is spoken to as a woman on the new pages", "شربتي إيه؟" in t and "سجّلي" in t and "اعملي خلطة" not in t and "شربت إيه" not in t)
        for w in (320, 768, 1280):
            f.set_viewport_size({"width": w, "height": 860}); bad = []
            for h in ("#home", "#caffeine", "#shelf", "#more", "#brew/" + f.evaluate("rid(me().history.at(-1))")):
                f.evaluate(f"location.hash='{h}'"); f.wait_for_timeout(120); o = f.evaluate("document.documentElement.scrollWidth-innerWidth")
                if o > 1: bad.append(f"{h}:{o}")
            chk(f"nothing sticks out at {w}px", not bad, " ".join(bad))
        chk("no script errors", not errs, "; ".join(errs[:3])); b.close()
finally: srv.terminate()
print(f"{sum(res)} of {len(res)} passed"); sys.exit(0 if res and all(res) else 1)
