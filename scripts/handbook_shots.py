"""Pictures of the real screens for docs/HANDBOOK.md. The person is the one of chapter 1, so the pictures and the tables tell the same story. Names and posts are made up; nothing comes from the server.
Run: npm run handbook:shots   (or: python3 scripts/readme_media.py hand)"""
import importlib.util, io, json, os
from PIL import Image
STUB_FROM = "tests/features.py"  # the pretend community server of the tests
def shots(b):
    out = os.path.join(ROOT, "docs", "handbook"); os.makedirs(out, exist_ok=True)
    def person(at="2026-12-24T10:00:00+02:00", stub=False):
        from datetime import datetime
        c = b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, service_workers="block", timezone_id="Africa/Cairo", locale="ar-EG"); pg = c.new_page(); pg.clock.install(time=datetime.fromisoformat(at))
        pg.route("**/config.js", lambda r: r.fulfill(content_type="application/javascript", body="window.HADOTA_CONFIG = {};")); pg.route("**/api.open-meteo.com/**", lambda r: r.fulfill(json={"daily": {"temperature_2m_max": [16.2]}}, headers={"access-control-allow-origin": "*"}))
        if stub: src = open(os.path.join(ROOT, STUB_FROM), encoding="utf8").read(); ns = {}; exec(src[src.index("def STUB"):src.index("def isolate")], ns); pg.add_init_script(ns["STUB"]("u1"))
        pg.goto(URL); pg.wait_for_timeout(500); pg.click("#quiet"); pg.fill("#nm", "محمد"); pg.click("[data-a=start]"); pg.click("[data-a=gset][data-g=m]"); pg.wait_for_timeout(200); pg.evaluate("me().arm='learner';sv();{const s=document.createElement('style');s.textContent='#toast{display:none!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}*{animation-duration:0s!important}';document.head.append(s)}"); return pg
    def shot(pg, name, at=None, gap=70):
        pg.wait_for_timeout(350)
        if at: pg.evaluate("([s,g])=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY-g)}", [at, gap])
        else: pg.evaluate("scrollTo(0,0)")
        pg.wait_for_timeout(250); im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((540, 960), Image.LANCZOS).quantize(128, dither=Image.Dither.NONE); p = os.path.join(out, name + ".png"); im.save(p, optimize=True); print(name, os.path.getsize(p) // 1024, "KB")
    go = lambda pg, h: (pg.evaluate(f"location.hash='{h}'"), pg.wait_for_timeout(350)); ANS = json.dumps(json.loads(os.popen(f"cd {ROOT} && node -e \"import('./scripts/handbook.mjs').then(m=>console.log(JSON.stringify({{...m.ANSWERS,gear:'pourover'}})))\"").read()))
    cup = lambda pg: (pg.evaluate(f"startOrder({{ans:{ANS}}},true)"), pg.wait_for_timeout(300))
    pg = person(); cup(pg); shot(pg, "cup-1", ".slip")
    def say(stars, tag): pg.evaluate(f"ACT.rate({{dataset:{{n:'{stars}',id:rid(S.e)}}}});0"); pg.wait_for_timeout(150); pg.evaluate(f"learnFrom('',['{tag}'],S.e);render();0"); pg.wait_for_timeout(150)
    say(2, "too-acidic"); go(pg, "#recipe/" + pg.evaluate("rid(S.e)")); shot(pg, "opinion", "#ob"); cup(pg); shot(pg, "cup-2", ".tune"); say(3, "too-acidic"); cup(pg); shot(pg, "cup-3", ".slip"); say(5, "perfect"); go(pg, "#usage"); shot(pg, "taste", ".split > .stack")
    print("same blends as the handbook:", pg.evaluate("me().history.map(e=>e.recipe.blend.map(p=>p.percent+'% '+BEANS.find(b=>b.id===p.bean).name.en).join(', '))"))
    pg = person(); go(pg, "#chat")
    for t in ("قهوتي طالعة مُرّة، أعمل إيه؟",): pg.fill("#ci", t); pg.click("#sb"); pg.wait_for_timeout(1200)
    shot(pg, "chat")
    pg = person(); [pg.evaluate(f"remember({json.dumps(t)});0") for t in ("الموكا بوت بتاعتي ٦ فناجين", "مبحبش القرفة", "بحب الشوكولاتة", "بشتغل بالليل")]; go(pg, "#memory"); shot(pg, "memory")
    pg = person(); cup(pg); pg.evaluate("S.e.at-=864e5;me().history.at(-1).rating=4;me().shelf={'yemen-mattari':'medium','brazil-santos':'dark'};me().bags={'yemen-mattari':{on:'2026-12-21',g:250,left:235,ground:0},'brazil-santos':{on:'2026-12-10',g:250,left:80,ground:0}};sv();0"); go(pg, "#shelf"); shot(pg, "shelf")
    pg.evaluate("UI.city='القاهرة';0"); go(pg, "#home"); pg.wait_for_timeout(500); pg.evaluate("location.hash='#more'"); go(pg, "#home"); pg.wait_for_selector(".today"); shot(pg, "today", ".today")
    pg.evaluate("me().cups=[{id:'a',at:Date.now()-5e6,name:'فنجان تركي',mg:50},{id:'b',at:Date.now()-2e6,name:'كوباية فلتر',mg:96}];sv();0"); go(pg, "#caffeine"); shot(pg, "caffeine")
    pg = person("2026-12-24T18:30:00+02:00"); go(pg, "#guests"); pg.fill("#gat", "20:00"); pg.dispatch_event("#gat", "change"); pg.evaluate("addGuests(readParty('ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي'));render();0"); shot(pg, "guests-list", "#gt"); shot(pg, "guests-plan", ".tl")
    pg = person("2026-12-24T18:30:00+02:00", True); go(pg, "#account"); pg.fill("#an", "محمد"); pg.click("[data-a=signup]"); pg.wait_for_timeout(600); go(pg, "#community"); pg.click("[data-a=ctab][data-t=feed]"); pg.wait_for_timeout(300)
    for t in ("أول مرة أجرب يرغاشيفي في الفلتر. ريحة ياسمين بجد!", "حد يعرف مكان بيحمص بن يمني كويس؟"): pg.fill("#pt", t); pg.click("[data-a=ppost]"); pg.wait_for_timeout(500); pg.clock.run_for(60000)
    pg.click("[data-a=plike]"); shot(pg, "community", "#fd"); pg.evaluate("OWN={people:6,chats:14,votes:{up:9,down:1},ratings:{n:11,avg:4.1},errors:[],down:[],reports:[]};0"); go(pg, "#owner"); shot(pg, "owner")
SHOTS = {"hand": shots}
