"""Voice tests (stubbed audio): one Egyptian man speaks - his recordings first, then an Egyptian male device voice, never any other voice. Run: python3 tests/voice.py"""
import subprocess, sys, time, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8793
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def stub(name): return STUB.replace("Microsoft Shakir", name)
STUB = """window.__spoken=[];window.SpeechSynthesisUtterance=function(t){this.text=t};
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{name:'Microsoft Shakir',lang:'ar-EG',voiceURI:'s'}],cancel(){},speak(u){window.__spoken.push(u.text)}}});
window.__audio=[];window.Audio=function(s){Object.defineProperty(this,'src',{get(){return this._s},set(v){this._s=v;if(!v.startsWith('data:'))window.__audio.push(v)}});if(s)this.src=s;this.play=()=>{setTimeout(()=>this.onended&&this.onended(),5);return Promise.resolve()};this.pause=()=>{}};"""
res = []
def chk(n, ok, x=""): print(("PASS " if ok else "FAIL ") + n + (f" [{x}]" if x else "")); res.append(bool(ok))
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def visit(name, clips):
            pg = b.new_context().new_page(); pg.add_init_script(stub(name)); pg.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript"))
            pg.route("**/assets/voice/manifest.json", lambda r: r.fulfill(body=json.dumps(clips), content_type="application/json"))
            pg.goto(f"http://localhost:{PORT}/"); pg.wait_for_timeout(500); pg.click("#enter"); pg.wait_for_timeout(900); return pg
        pg = visit("Microsoft Salma", {}); chk("without recordings, a female or unknown device voice is never used", pg.evaluate("window.__spoken.length") == 0); chk("the caption still types", len(pg.inner_text("#hb")) > 3)
        pg = visit("Microsoft Shakir", {}); chk("without recordings, the device's Egyptian male voice may speak", pg.evaluate("window.__spoken.length") == 1)
        pg = visit("Microsoft Shakir", {"أيوة جاااي": "ar-EG/a.mp3"}); chk("a recording always comes before the device voice", any("a.mp3" in s for s in pg.evaluate("window.__audio")) and pg.evaluate("window.__spoken.length") == 0, json.dumps(pg.evaluate("window.__audio")))
        c = b.new_context(); pg = c.new_page(); pg.add_init_script(STUB); pg.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript")); pg.goto(f"http://localhost:{PORT}/"); pg.wait_for_timeout(700)
        hi = lambda: sum("fdf06a35" in s for s in pg.evaluate("window.__audio"))
        n0 = hi(); pg.mouse.click(15, 15); pg.wait_for_timeout(300); chk("he is silent until you go in, even if you touch the page", n0 == 0 and hi() == 0)
        pg.click("#enter"); pg.wait_for_timeout(900); chk("he says aywa gaaay when you press enter, once", hi() == 1)
        CL = {"أيوة جاااي": "g.mp3", "نورتنا تاني!": "w.mp3", "تحبها سخنة ولا ساقعة؟": "q.mp3", "@محمد": "m.mp3", "@عبدالرحمن": "ar.mp3", "@يمنى": "y.mp3"}
        def named(who, g="m"):
            pg = b.new_context(service_workers="block").new_page(); pg.add_init_script(STUB); pg.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript")); pg.route("**/assets/voice/manifest.json", lambda r: r.fulfill(body=json.dumps(CL), content_type="application/json"))
            pg.goto(f"http://localhost:{PORT}/"); pg.evaluate("([n,g])=>{signIn(n);if(g)me().g=g;sv()}", [who, g]); pg.reload(); pg.wait_for_timeout(500); pg.click("#enter"); pg.wait_for_timeout(2500); return pg, [s.split("/")[-1] for s in pg.evaluate("window.__audio")]
        pg, a = named("محمد علي"); chk("he calls you by your name as you enter", a == ["g.mp3", "m.mp3", "w.mp3"], str(a)); full = a
        pg.evaluate("window.__audio.length=0;speak('طيب يا '+rn()+'، تحبها سخنة ولا ساقعة؟')"); pg.wait_for_timeout(200); chk("and before a question", [s.split("/")[-1] for s in pg.evaluate("window.__audio")] == ["m.mp3", "q.mp3"] and "m.mp3" in full)
        chk("the caption shows the name too", "محمد" in pg.inner_text("#hb"))
        chk("a name written in English works", named("Mohamed")[1] == ["g.mp3", "m.mp3", "w.mp3"]); chk("two-word names work", named("عبد الرحمن")[1] == ["g.mp3", "ar.mp3", "w.mp3"]); chk("spelling differences work", named("يمني")[1] == ["g.mp3", "y.mp3", "w.mp3"])
        chk("someone he has not asked yet is still greeted by name", named("محمد", "")[1] == ["g.mp3", "m.mp3"])
        CL.update({"أكلمك كراجل ولا كست؟": "ask.mp3", "نورتينا تاني!": "wf.mp3", "f:إيه المشروب اللي نفسك فيه؟": "df.mp3", "إيه المشروب اللي نفسك فيه؟": "d.mp3"})
        chk("and is asked, once that is recorded", named("محمد", "")[1] == ["g.mp3", "m.mp3", "ask.mp3"])
        pg, a = named("يمنى", "f"); pg.evaluate("window.__audio.length=0;speak(T.q.drink.ask)"); pg.wait_for_timeout(200); chk("a woman hears the feminine lines", a == ["g.mp3", "y.mp3", "wf.mp3"] and [s.split("/")[-1] for s in pg.evaluate("window.__audio")] == ["df.mp3"], str(a))
        chk("a name he has not recorded is only written, never replaced by another", named("زرقاء")[1] == ["g.mp3", "w.mp3"])
        lines = json.load(open(os.path.join(ROOT, "scripts", "voice-lines.json"), encoding="utf8"))["items"]
        pg = b.new_context().new_page(); pg.add_init_script(STUB); pg.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript")); pg.goto(f"http://localhost:{PORT}/"); pg.wait_for_timeout(400); pg.evaluate("signIn('محمد')")
        miss = pg.evaluate("(have)=>{const S=new Set(have),out=[];for(const q of Object.keys(T.q)){if(!T.q[q].ask)continue;for(const c of T.callouts){for(const s of sentences(c.replace('{{name}}',rn())+T.q[q].ask)) if(!S.has(s)) out.push(s)}}for(const c of T.cheers)for(const s of sentences(T.result.intro.replace('{{name}}',rn())+' '+c))if(!S.has(s))out.push(s);for(const s of sentences(T.lines.intro.replace('{{name}}',rn())))if(!S.has(s))out.push(s);return out}", [i["text"] for i in lines])
        chk("every sentence the app can speak has a line in voice-lines.json (so one rendered voice covers it)", not miss, json.dumps(miss[:3], ensure_ascii=False))
        man = json.load(open(os.path.join(ROOT, "assets/voice/manifest.json"), encoding="utf8"))
        import re
        short = [i["text"] for i in lines if not i.get("say") and not re.match("(طيب|قولّي)، ", i["text"])]
        jokes = re.findall(r'"([^"]*[ء-ي][^"]*)"\]', open(os.path.join(ROOT, "jokes.js"), encoding="utf8").read()); wait = [t for t in jokes if t not in man]; short = [t for t in short if t not in wait]
        pj = b.new_context(service_workers="block").new_page(); pj.add_init_script(STUB); pj.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript")); pj.goto(f"http://localhost:{PORT}/"); pj.wait_for_timeout(400); pj.evaluate("signIn('منى');me().g='f';0")
        off = pj.evaluate("(m)=>[...JOKES,...Object.values(QUIPS)].map(x=>x[1]).filter(t=>m[t]&&JSON.stringify(withName(gv(t)))!==JSON.stringify([m[t]]))", man); chk("each joke plays its own recording, for a woman too", not off, str(off[:3]))
        print("jokes written but not recorded yet:", len(wait), "of", len(jokes))
        chk("every short line has its recording on disk", len(jokes) >= 22 and len(short) == 41 + len(jokes) - len(wait) and all(t in man and os.path.getsize(os.path.join(ROOT, "assets/voice", man[t])) > 3000 for t in short))
        nm = {k: v for k, v in man.items() if k[0] == "@"}; chk("121 names are recorded, each in its own file", len(nm) == 121 and len(set(nm.values())) == 121 and all(os.path.getsize(os.path.join(ROOT, "assets/voice", v)) > 3000 for v in nm.values()))
        pg = b.new_context(service_workers="block").new_page(); pg.add_init_script(STUB); pg.route("**/config.js", lambda r: r.fulfill(body="", content_type="application/javascript")); pg.goto(f"http://localhost:{PORT}/"); pg.wait_for_timeout(400)
        bad = pg.evaluate("(names)=>{const out=[];for(const n of names){signIn(n);if(nameClip()!==VM['@'+n])out.push(n)}for(const [l,n] of Object.entries(LATIN)){signIn(l);if(nameClip()!==VM['@'+n])out.push(l)}return out}", [k[1:] for k in nm]); chk("every name, in Arabic or English letters, finds its own recording", not bad, str(bad[:5]))
        fw = pg.evaluate("""()=>{signIn('منى');me().g='f';const L=[T.hadota.greeting+' يا منى! '+T.lines.welcomeBack.replace(' يا {{name}}',''),'يا منى، أكلمك كراجل ولا كست؟',T.lines.intro.replace('{{name}}','منى'),T.extras.thanksHigh,T.extras.thanksLow,'فهمتك. الخلطة دي على كلامك بالظبط.','أحلى فنجان ليك','بتزغزغني!','صحصحت؟','عينيا ليك',...T.cheers.map(c=>T.result.intro.replace('{{name}}','منى')+' '+c),...Object.values(T.q).filter(q=>q.ask).flatMap(q=>T.callouts.map(c=>c.replace('{{name}}','منى')+q.ask))];
          return{miss:L.filter(l=>!withName(fem(l)).every(Boolean)),f:Object.keys(VM).filter(k=>k.startsWith('f:')).length,male:(me().g='m',withName(T.q.drink.ask)[0]),female:(me().g='f',withName(T.q.drink.ask)[0])}}""")
        chk("a woman hears every line, with her name", not fw["miss"], json.dumps(fw["miss"][:3], ensure_ascii=False)); chk("same spelling, her own recording", fw["f"] == 7 and fw["male"] != fw["female"])
        nm2 = pg.evaluate("""()=>{signIn('منى');const q=['serve','drink','strength','flavor','sweetness'];me().history=[];const L=[callOf('serve',true),...q.map(x=>callOf(x,false))];me().history=[{}];return[L.filter(l=>l.includes('منى')).length,callOf('serve',true).includes('منى'),L.slice(1).every(l=>withName(l+' '+T.q.serve.ask).every(Boolean))]}""")
        chk("the name comes at the start and in the taste question, not in every question", nm2 == [2, False, True], str(nm2))
        b.close()
finally: srv.terminate()
print("ALL PASSED" if all(res) else "FAILURES"); sys.exit(0 if all(res) else 1)
