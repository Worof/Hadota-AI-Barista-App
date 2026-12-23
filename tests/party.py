"""Browser tests: coffee for guests. Reading orders, the timed plan, the live guide, the guests' own link.
Run: python3 tests/party.py   (needs: pip install playwright && playwright install chromium). SHOTS=folder saves pictures of the screens."""
import json, os, re, subprocess, sys, time
from datetime import datetime
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8800; SHOTS = os.environ.get("SHOTS")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f"http://localhost:{PORT}/"; res, errs = [], []
def chk(n, ok, x=""): print(("PASS " if ok else "FAIL ") + n + (f"  [{x}]" if x else "")); res.append(bool(ok))
SERVER = """window.__c=[];window.__picks=[];Backend.partyStart=async at=>{window.__c.push(['start',at]);window.__open=1;return 'abcdef012345'};Backend.partyEnd=async()=>{window.__c.push(['end']);window.__open=0};Backend.watchParty=cb=>{window.__poll=()=>cb(window.__open?{code:'abcdef012345',picks:window.__picks}:null);window.__poll();return()=>{}};0"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def new(name="محمد", g="m", w=400, at="2027-03-10T18:00:00+02:00"):
            c = b.new_context(viewport={"width": w, "height": 860}, service_workers="block", timezone_id="Africa/Cairo"); pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.clock.install(time=datetime.fromisoformat(at))
            pg.goto(URL); pg.wait_for_timeout(500); pg.click("#quiet")
            if name: pg.fill("#nm", name); pg.click("[data-a=start]"); pg.click(f"[data-a=gset][data-g={g}]"); pg.wait_for_timeout(150)
            return pg
        def shot(pg, n):
            if SHOTS: pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=True)
        pg = new(); ev = pg.evaluate; go = lambda h, w=200: (ev(f"location.hash='{h}'"), pg.wait_for_timeout(w)); txt = lambda s="#view": pg.inner_text(s)
        # ---------- reading ----------
        def rd(t): return [(g["name"], g["n"], g["drink"], g["serve"], g["sugar"], g["decaf"], g["milk"]) for g in ev(f"readParty({json.dumps(t)})")]
        T, H = "turkish", "hot"
        want = {
            "ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي": [("ماما", 1, T, H, "none", False, ""), ("أحمد", 1, "latte", "iced", "medium", False, "whole"), ("", 3, "arabic", H, "none", False, "")],
            "٥ أشخاص، اتنين من غير سكر، واحد ديكاف": [("", 2, T, H, "none", False, ""), ("", 1, T, H, "medium", True, ""), ("", 2, T, H, "medium", False, "")],
            "4 تركي، واحد زيادة": [("", 1, T, H, "sweet", False, ""), ("", 3, T, H, "medium", False, "")], "٣ عربي، ماما تركي سادة، أحمد لاتيه": [("ماما", 1, T, H, "none", False, ""), ("أحمد", 1, "latte", H, "medium", False, "whole"), ("", 3, "arabic", H, "none", False, "")], "احنا ٥، ماما سادة، اتنين لاتيه": [("ماما", 1, T, H, "none", False, ""), ("", 2, "latte", H, "medium", False, "whole"), ("", 2, T, H, "medium", False, "")],
            "٦ أشخاص تركي، تلاتة سادة والباقي مظبوط": [("", 3, T, H, "none", False, ""), ("", 3, T, H, "medium", False, "")],
            "خالتو كابتشينو بلبن شوفان من غير سكر\nعمو محمود إسبريسو دبل": [("خالتو", 1, "cappuccino", H, "none", False, "oat"), ("عمو محمود", 1, "doppio", H, "medium", False, "")],
            "سارة عايزة سبانش لاتيه ساقع وعلي ٢": None, "احنا ٤": [("", 4, T, H, "medium", False, "")], "شخصين فرنش بريس": [("", 2, "french-press", H, "medium", False, "")], "أهلاً يا حدوتة": None, "": [], "٩٠ شخص تركي": [("", 30, T, H, "medium", False, "")]}
        bad = [(t, rd(t)) for t, w in want.items() if w is not None and rd(t) != w]; chk("orders are read right", not bad, str(bad)); chk("a name keeps its spelling, and is never code", rd("أحمد تركي")[0][0] == "أحمد" and "<" not in json.dumps(rd("<b>x</b> تركي")))
        # ---------- the plan ----------
        K = "{ibrik:2,ibriks:1,hobs:2,esp:'espresso',moka:3,french:1000,thermos:1}"
        plan = lambda t, k=K, at="0": ev(f"(()=>{{const P=planParty(readParty({json.dumps(t)}),{k},{at});return{{...P,pots:P.pots.map(p=>({{m:p.m,n:p.n,g:p.g,ml:p.ml,tsp:p.tsp,decaf:p.decaf,sugar:p.sugar}})),jobs:P.jobs.map(j=>({{m:j.m,k:j.pots.length,from:j.from,to:j.to,a:j.a,b:j.b,wait:j.wait}})),steps:P.steps.length,eve:P.eve.length}}}})()")
        P = plan("٥ أشخاص، اتنين من غير سكر، واحد ديكاف"); chk("decaf first, then from no sugar to sweet", [(x["n"], x["sugar"], x["decaf"]) for x in P["pots"]] == [(1, "medium", True), (2, "none", False), (2, "medium", False)] and (P["people"], P["g"], P["gDecaf"], P["ml"], P["tsp"]) == (5, 28, 7, 350, 3), str(P["pots"]))
        M = plan("٣ عربي، ماما تركي سادة، أحمد لاتيه، سارة فرنش بريس"); order = [j["m"] for j in M["jobs"]]; chk("what can wait is started first, the Turkish is made last", order[0] == "dallah" and min(M["jobs"], key=lambda j: j["to"])["m"] == "ibrik", str(order)); one = sum(j["a"] + j["b"] + j["wait"] for j in M["jobs"]); chk("other work goes inside the waiting", M["minutes"] < one, f"{M['minutes']} of {one}")
        chk("no two jobs for one pair of hands, no pot left waiting, no tool used twice", ev("""(()=>{const r=i=>{let x=Math.sin(i*99.7)*1e4;return x-Math.floor(x)};let s=1;const pick=l=>l[Math.floor(r(s++)*l.length)];
          for(let n=0;n<250;n++){const gs=Array.from({length:1+Math.floor(r(s++)*8)},()=>cleanGuest({n:1+Math.floor(r(s++)*4),drink:pick(DRINKS).id,serve:pick(['hot','iced']),sugar:pick(SUGARS)[0],decaf:r(s++)<.3})),k={ibrik:pick([1,2,4]),ibriks:pick([1,2,3]),hobs:pick([1,2,3]),esp:pick(['espresso','moka']),moka:pick([1,3,6]),french:pick([350,1000]),thermos:1},P=planParty(gs,k,0),h=[],tot=gs.reduce((a,g)=>a+g.n,0);
           if(P.people!==Math.min(30,tot)||P.pots.reduce((a,p)=>a+p.n,0)!==P.people)return 'people '+n;
           for(const j of P.jobs){if(j.b)h.push([j.to,j.to+j.b]);h.push([j.from-j.a,j.from]);if(Math.abs(j.from-j.to-j.a-j.b-j.wait)>1e-6)return 'wait '+n;if(j.pots.length>Math.min(k.ibriks,k.hobs)&&j.pots.length>1)return 'pots '+n}
           h.sort((a,b)=>a[0]-b[0]);for(let i=1;i<h.length;i++)if(h[i][0]<h[i-1][1]-1e-6)return 'hands '+n;
           for(let t=0;t<P.minutes;t+=.5){const on=P.jobs.filter(j=>j.to<=t&&j.from>t),c=u=>on.filter(j=>j.use===u).reduce((a,j)=>a+(u==='hob'?j.pots.length:1),0);if(c('hob')>k.hobs||c('machine')>1||c('press')>1)return 'tools '+n+' '+t}
           if(P.pots.some(p=>!(p.g>0)||!(p.ml>0)||p.g>200))return 'amounts '+n}return 'ok'})()""") == "ok")
        two = plan("٨ أشخاص تركي", K.replace("ibriks:1", "ibriks:2")); chk("a second kanaka saves time", two["minutes"] < plan("٨ أشخاص تركي")["minutes"], f"{two['minutes']} < {plan('٨ أشخاص تركي')['minutes']}"); chk("cold brew belongs to the night before", plan("٢ كولد برو")["eve"] == 1 and plan("٢ كولد برو")["steps"] == 0); chk("no espresso machine: the moka pot", plan("٢ لاتيه", K.replace("'espresso'", "'moka'"))["pots"][0]["m"] == "moka"); chk("two singles share one pull", [p["n"] for p in plan("٣ إسبريسو")["pots"]] == [2, 1])
        # ---------- the page ----------
        go("#guests"); chk("an empty party asks who is coming", "مين جاي" in txt()); pg.fill("#gt", "ماما تركي سادة، أحمد لاتيه ساقع، ٣ ضيوف قهوة عربي، خالتو تركي زيادة ديكاف"); pg.click("[data-a=gread]"); pg.wait_for_timeout(150); chk("everybody is on the list", ev("partySize()") == 6 and "أحمد" in txt("#gbody") and "ساقعة" in txt("#gbody")); chk("what to prepare, once for all", "مل لبن" in txt("#gpl") and "ديكاف" in txt("#gpl") and "تمر" in txt("#gpl"), txt("#gpl")[:120].replace("\n", " "))
        sp = lambda x: re.sub(r"\s+", " ", x).strip()
        pg.fill("#gat", "20:00"); pg.dispatch_event("#gat", "change"); pg.wait_for_timeout(400); s = sp(ev("clock(partyPlan().start)")); e8 = sp(ev("clock(arriveAt('20:00'))")); last = sp(ev("[...document.querySelectorAll('.tl time')].at(-1).textContent")); hd = sp(ev("document.querySelector('.tl').previousElementSibling.textContent")); chk("with a time, every step has its clock", ("ابدأ " + s) in hd and last == e8, f"{s} | {hd} | {last} | {e8} | {ev('party().at')}"); shot(pg, "party")
        ev("me().party.guests[0]&&0"); pg.click("[data-a=gedit] >> nth=1"); pg.wait_for_timeout(100); pg.select_option("#ge-drink", "cappuccino"); pg.wait_for_timeout(80); pg.select_option("#ge-milk", "oat"); pg.check("#ge-keep"); shot(pg, "party-edit"); pg.click("[data-a=gsave]"); pg.wait_for_timeout(150); chk("one guest can be changed, and remembered", "كابتشينو" in txt("#gbody") and "الشوفان" in txt("#gbody") and ev("me().people.length") == 1 and ev("party().guests.length") == 4)
        n = ev("partySize()"); pg.click("[data-a=gdel] >> nth=1"); pg.wait_for_timeout(100); chk("and taken off", ev("partySize()") == n - 1); pg.click("[data-a=gwho]"); pg.wait_for_timeout(100); chk("one tap brings a regular back with his order", ev("party().guests.at(-1)")["drink"] == "cappuccino" and ev("party().guests.at(-1)")["milk"] == "oat" and pg.query_selector("[data-a=gwho]") is None)
        t0 = ev("partyPlan().minutes"); pg.click("#gkit summary"); pg.select_option("[data-kit=ibriks]", "3"); pg.wait_for_timeout(80); chk("the kitchen changes the plan and is kept", ev("me().kitchen.ibriks") == 3 and ev("kitchenOf(me()).ibriks") == 3); pg.select_option("[data-kit=esp]", "moka"); pg.wait_for_timeout(100); chk("a moka pot instead of a machine", "الموكا بوت على نار" in txt("#gbody") and pg.is_visible("[data-kit=moka]"))
        ev("keepBean('yemen-mattari','medium');me().bags={'yemen-mattari':{on:'2027-03-01',g:250,left:20}};drawGuests();0"); chk("he checks the beans at home", "مش هيكفي" in txt("#gpl"), [x for x in txt("#gpl").split("\n") if "البن" in x][0]); ev("bags()['yemen-mattari'].left=240;drawGuests();0"); chk("and says when they are enough", "يكفي: فاضل" in txt("#gpl"))
        ev("window.__copied='';navigator.clipboard.writeText=async t=>{window.__copied=t};navigator.share=undefined;0"); pg.click("[data-a=gshare]"); c = ev("window.__copied"); chk("the plan can be sent as text", "قهوة الضيوف (6)" in c and "أحمد: كابتشينو" in c and "<" not in c, c[:60].replace("\n", " ")); pg.reload(); pg.wait_for_timeout(400); pg.click("#quiet"); go("#guests"); chk("the party is still there after closing the app", ev("partySize()") == 6)
        pg.fill("#gt", "٤٠ شخص تركي"); pg.click("[data-a=gread]"); pg.wait_for_timeout(100); chk("never more than thirty", ev("partySize()") == 30); pg.on("dialog", lambda d: d.accept()); pg.click("[data-a=gclear]"); pg.wait_for_timeout(100); chk("a new party starts empty, regulars stay", ev("partySize()") == 0 and ev("me().people.length") == 1)
        # ---------- live ----------
        ev("me().kitchen={};sv();0"); go("#home"); go("#guests"); pg.fill("#gt", "سارة فرنش بريس، ماما تركي سادة، أحمد تركي زيادة"); pg.click("[data-a=gread]"); pg.wait_for_timeout(100); pg.click("[data-a=hostgo]"); pg.wait_for_timeout(200); chk("the guide starts with what waits by itself", "الفرنش بريس" in txt(".bstep"), txt(".bstep")); shot(pg, "host1")
        chk("nothing to wait for at the start", "لسه بدري" not in txt()); pg.click("[data-a=hostnext]"); pg.wait_for_timeout(100); al = txt(".alarms"); chk("its alarm runs", re.search(r"[34]:\d\d", al) is not None, al.replace("\n", " ")); first = txt(".bstep"); chk("Turkish coffee is watched, not timed", "احسب" not in txt("[data-a=hostnext]") and "لسه بدري" in txt()); shot(pg, "host2"); go("#home"); pg.clock.run_for(4 * 60000 + 1500); chk("it rings on another page too", "اضغط الفرنش بريس" in txt("#toast")); go("#host"); chk("and what is ready comes first", "اضغط الفرنش بريس" in txt(".bstep"), f"{first} / {txt('.bstep')}")
        for _ in range(12):
            if not pg.query_selector("[data-a=hostnext]"): break
            pg.click("[data-a=hostnext]"); pg.wait_for_timeout(50)
        chk("then everything is ready", "كله جاهز" in txt(".bstep")); pg.click("[data-a=hostend]"); pg.wait_for_timeout(150); chk("and the guide closes", ev("HS===null&&page()==='guests'")); go("#host"); chk("no plan: it says so", "مفيش خطة" in txt())
        # ---------- the link ----------
        ev("window.__copied='';navigator.clipboard.writeText=async t=>{window.__copied=t};navigator.share=undefined;0"); ev(SERVER); ev("ACCT={id:'U',name:'محمد'};0"); go("#home"); go("#guests"); pg.click("[data-a=invnew]"); pg.wait_for_timeout(200); c = ev("window.__copied"); chk("a link goes out", "#pick/abcdef012345" in c and "محمد عازمك" in c and "شغّال" in txt("#ginv")); k = ev("partySize()")
        ev("window.__picks=[{token:'t1',name:'ليلى',drink:'latte',serve:'iced',sugar:'none',decaf:false,milk:'oat'},{token:'t2',name:'<b>x</b>',drink:'nope',serve:'?',sugar:'?',decaf:0,milk:'?'}];window.__poll();0"); pg.wait_for_timeout(120); chk("choices arrive by themselves, cleaned", ev("partySize()") == k + 2 and "ليلى" in txt("#gbody") and "اختار بنفسه" in txt("#gbody") and pg.query_selector("#gbody b b") is None); shot(pg, "party-link")
        ev("window.__picks[0]={...window.__picks[0],sugar:'sweet'};window.__poll();0"); chk("a changed mind is followed", ev("party().guests.find(g=>g.token==='t1').sugar") == "sweet"); ev("{const g=party().guests.find(g=>g.token==='t1');g.decaf=true;window.__poll()};0"); chk("what the host changed by hand stays", ev("party().guests.find(g=>g.token==='t1').decaf") is True); ev("ACT.gdel({dataset:{id:party().guests.find(g=>g.token==='t2').id}});window.__poll();0"); chk("who was taken off does not come back", ev("partySize()") == k + 1); ev("window.__picks.push({token:'t3',name:'ماما',drink:'arabic',serve:'hot',sugar:'none',decaf:false,milk:''});window.__poll();0"); chk("somebody already on the list is not doubled", ev("partySize()") == k + 1 and ev("party().guests.filter(g=>g.name==='ماما').length") == 1 and ev("party().guests.find(g=>g.name==='ماما').drink") == "arabic")
        pg.click("[data-a=invend]"); pg.wait_for_timeout(100); chk("the link can be closed", ev("window.__c.at(-1)[0]") == "end" and pg.query_selector("[data-a=invnew]") is not None)
        q = new(None); q.evaluate("Backend.partyInfo=async c=>{window.__code=c;return{host:'<i>محمد</i>',at:'2027-03-10T18:00:00Z'}};Backend.partyPick=async(c,g)=>{window.__g=g;return true};location.hash='#pick/abcdef012345'"); q.wait_for_timeout(250); chk("a guest needs no account and no name to open it", "<i>محمد</i> عازمك" in q.inner_text("#view") and q.evaluate("!me()")); q.click("[data-a=pksend]"); chk("only a name", q.evaluate("document.activeElement.id") == "pk-name"); q.fill("#pk-name", "ليلى"); q.select_option("#pk-drink", "latte"); q.wait_for_timeout(80); q.select_option("#pk-serve", "iced"); q.select_option("#pk-milk", "oat"); shot(q, "pick"); q.click("[data-a=pksend]"); q.wait_for_timeout(200); s = q.evaluate("window.__g"); chk("the choice is sent", (s["name"], s["drink"], s["serve"], s["milk"]) == ("ليلى", "latte", "iced", "oat") and re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", s["token"]) is not None and "وصلت" in q.inner_text("#view"))
        tok = s["token"]; q.click("[data-a=pkagain]"); q.select_option("#pk-sugar", "none"); q.click("[data-a=pksend]"); q.wait_for_timeout(150); chk("changing it is the same guest", q.evaluate("window.__g.token") == tok); q.evaluate("PK=null;Backend.partyInfo=async()=>null;location.hash='#home'"); q.wait_for_timeout(80); q.evaluate("location.hash='#pick/ffffffffffff'"); q.wait_for_timeout(200); chk("an old link says so", "خلصت" in q.inner_text("#view")); q.evaluate("location.hash='#pick/<img>'"); q.wait_for_timeout(100); chk("a broken one too", "مش شغّال" in q.inner_text("#view"))
        # ---------- a woman, every size ----------
        f = new("سارة", "f"); f.evaluate("addGuests(readParty('ماما تركي سادة، أحمد لاتيه، ٣ عربي، علي كولد برو، ليلى تركي ديكاف، ٢ فرنش بريس'));party().at='20:30';location.hash='#guests'"); f.wait_for_timeout(200); g = "(()=>{const v=document.querySelector('#view').cloneNode(true);v.querySelectorAll('button,a.btn').forEach(x=>x.remove());return v.textContent})()"; t = f.evaluate(g)
        f.evaluate("ACT.hostgo()"); f.wait_for_timeout(200)
        for _ in range(20):
            t += f.evaluate(g)
            if not f.query_selector("[data-a=hostnext]"): break
            f.click("[data-a=hostnext]"); f.wait_for_timeout(40)
        left = sorted(set(re.findall(r"(?<![ء-ي\u064b-\u0652])(?:حط|صب|صفّي|اضغط|شيل|اسحب|اعمل|استنى|اشطف|اسأل|قدّم|قدّمها|ابدأ|زوّد|اكتب|ضيف|ضيفهم|ابعتلهم|خليك|انت|دوّب|املا)(?![ء-ي\u064b-\u0652])", t)) - {"ضيف", "صفّي"}); chk("a woman is spoken to as a woman", not left, str(left))
        wide = []
        for w in (320, 390, 768, 1280):
            z = new(w=w); z.evaluate("addGuests(readParty('ماما تركي سادة، أحمد لاتيه ساقع، ٣ عربي، ليلى تركي ديكاف'));party().at='20:30';Backend.partyInfo=async()=>({host:'محمد'});0")
            for h in ("#guests", "#host", "#pick/abcdef012345"):
                if h == "#host": z.evaluate("ACT.hostgo()"); z.wait_for_timeout(100); z.click("[data-a=hostnext]")
                else: z.evaluate(f"location.hash='{h}'")
                z.wait_for_timeout(150)
                if z.evaluate("document.documentElement.scrollWidth>innerWidth") or z.evaluate("[...document.querySelectorAll('.card *,.brew *')].some(b=>{const c=(b.closest('.card')||b.closest('.brew')).getBoundingClientRect(),r=b.getBoundingClientRect();return r.width&&(r.left<c.left-1||r.right>c.right+1)})"): wide.append(f"{w}{h}")
                if w in (320, 1280) and h != "#pick/abcdef012345": shot(z, h[1:] + f"-{w}")
        chk("nothing is wider than the screen, 320 to 1280", not wide, str(wide)); chk("no script errors", not errs, str(errs[:3]))
        b.close()
finally: srv.kill()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)
