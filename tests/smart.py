"""Browser tests for the chat brain, blends from plain words, notifications, the guide and the voice order.
Run: python3 tests/smart.py   (needs: pip install playwright && playwright install chromium)"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8796
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
URL = f"http://localhost:{PORT}/"
AUDIO = "window.__audio=[];window.Audio=function(s){Object.defineProperty(this,'src',{get(){return this._s},set(v){this._s=v;if(!v.startsWith('data:'))window.__audio.push(v)}});if(s)this.src=s;this.play=()=>{setTimeout(()=>this.onended&&this.onended(),5);return Promise.resolve()};this.pause=()=>{}};"
res, errs = [], []
def chk(n, ok, x=""): print(("PASS " if ok else "FAIL ") + n + (f"  [{x}]" if x else "")); res.append(bool(ok))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 420, "height": 900}, service_workers="block")
        ctx.route("**/config.js", lambda r: r.fulfill(content_type="application/javascript", body="window.HADOTA_CONFIG = {};"))     # never the real project
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.add_init_script(AUDIO); pg.goto(URL); pg.wait_for_timeout(500); pg.evaluate("VM=Object.fromEntries(KB.map(k=>['kb:'+k.id,'t/'+k.id+'.mp3']));0"); pg.click("#enter"); pg.evaluate("signIn('محمد');me().g='m';0")
        go = lambda h, w=300: (pg.evaluate(f"location.hash='{h}'"), pg.wait_for_timeout(w))
        def ask(q): pg.fill("#ci", q); pg.click("#sb"); pg.wait_for_timeout(900); return pg.query_selector_all("#chl .m:not(.me)")[-1].inner_text()
        # ---------- chat ----------
        go("#chat"); chk("he answers from his own knowledge, offline", "عالريحة رشة" in ask("يعني إيه قهوة مظبوط؟")); chk("and shows his source", pg.query_selector("#chl .src a[href^='https://']") is not None)
        chk("and says the answer with his recorded voice", pg.evaluate("window.__audio.some(s=>s.endsWith(VM['kb:sugar']))"))
        r = ask("نفسي في حاجة ساقعة بالكراميل ومش مسكرة"); chk("an order is understood", "ساقعة" in r and "سكر خفيف" in r and "كراميل" in r, r[:80].replace("\n", " "))
        pg.click("#chl [data-a=make] >> nth=-1"); pg.wait_for_timeout(500); a = pg.evaluate("S.ans"); chk("one tap makes that blend", pg.evaluate("!!S.R") and a["serve"] == "iced" and a["sweetness"] == "light" and "caramel" in a.get("flavor", []), json.dumps(a))
        go("#chat"); pg.click("#chl [data-a=tune] >> nth=-1"); pg.wait_for_timeout(500); chk("or he asks only what is missing", pg.evaluate("S.q&&!['serve','drink','sweetness','flavor'].includes(S.q.id)"), pg.evaluate("S.q&&S.q.id"))
        go("#chat"); chk("unclear words get an honest answer and suggestions", "مش متأكد" in ask("بلابلابلا زرقطوني") and len(pg.query_selector_all("#view .tags [data-a=askq]")) > 0)
        chk("off-topic is politely turned back to coffee", "برّه" in ask("مين هيكسب الانتخابات"))
        ask("<img src=x onerror=window.__x=1>"); chk("typed HTML stays text", pg.evaluate("window.__x") is None)
        pg.evaluate("window.__asked=[];ACCT={id:'U',name:'محمد'};Backend.ask=async m=>{window.__asked.push(m);return{text:'رد من السيرفر <b>',order:{drink:'latte',serve:'iced'}}};0")
        r = ask("يعني إيه قهوة مظبوط؟"); chk("signed in: the real model answers first", "رد من السيرفر <b>" in r and pg.evaluate("window.__asked.length") == 1)
        n0 = pg.evaluate("window.__asked.length"); r = ask("انا حامل اشرب قهوة كام"); chk("pregnancy always gets the reviewed answer, without the model", pg.evaluate("window.__asked.length") == n0 and "دكتور" in r)
        pg.evaluate("window.__a2=Backend.ask;Backend.ask=async m=>({text:'سطر\\nتاني',steps:['صب','استنى'],order:null,map:'طنطا',next:['وبعدين؟'],kb:['v60','nope']});0"); r = ask("طريقة الفلتر"); chk("steps, sources, a map and next questions are shown", "استنى" in r and "وبعدين؟" in pg.inner_text("#view .tags") and pg.query_selector("#chl .m:last-child a[href*='maps']") is not None and pg.query_selector("#chl .m:last-child .src a") is not None)
        pg.evaluate("Backend.ask=async()=>({text:'',reason:'quota'});0"); r = ask("يعني إيه قهوة مظبوط؟"); chk("when the daily questions are used up he answers by himself and says so", "عالريحة رشة" in r and "بكره" in pg.inner_text("#toast"))
        pg.evaluate("SRV=0;Backend.ask=async()=>{throw new Error('offline')};0"); r = ask("سر الوش ايه"); chk("no internet: his own brain answers", "نار هادية" in r); pg.evaluate("SRV=0;Backend.ask=window.__a2;0")
        r = ask("زرقطوني بلابلا"); m = pg.evaluate("window.__asked.at(-1)")
        chk("it gets the chat so far, but no name or id", len(m["history"]) > 0 and "محمد" not in json.dumps(m, ensure_ascii=False)); chk("and its order can be made too", pg.query_selector("#chl .m:last-child [data-a=make]") is not None)
        pg.evaluate("window.__v=[];Backend.voteAnswer=async v=>{window.__v.push(v)};0"); pg.click("#chl [data-a=adown] >> nth=0"); chk("a thumbs-down is remembered and sent", pg.evaluate("window.__v[0].vote") == -1 and pg.evaluate("BIAS.sugar") < 0)
        # ---------- blend in his own words ----------
        go("#home"); pg.evaluate("reset();0"); go("#ask"); pg.fill("#wi", "تركي مظبوط بتحميص غامق"); pg.click("[data-a=wish]"); pg.wait_for_timeout(500); chk("the first question also takes a sentence", pg.evaluate("S.R&&S.R.drink.id==='turkish'&&S.R.roast") == "dark", pg.evaluate("S.R&&S.R.roast"))
        pg.evaluate("window.__r=[];Backend.rateRecipe=async r=>{window.__r.push(r)};0"); pg.click("[data-a=rate][data-n='5']"); chk("a rating is shared as numbers only", pg.evaluate("window.__r[0].x.length===12&&window.__r[0].reward===1&&!('text' in window.__r[0])"))
        w = pg.evaluate("(()=>{const m=newModel(12);PRIOR={n:30,A:m.A.map(r=>r.map(v=>v*30)),b:Array(12).fill(6)};const a=warm(m),z={...m,n:9};return[a.n,a.b[0],warm(z)===z]})()"); chk("a newcomer starts from the average taste, then his own ratings lead", w == [1.5, .6000000000000001, True] or (w[0] == 1.5 and abs(w[1] - .6) < 1e-6 and w[2]), str(w))
        # ---------- notifications ----------
        pg.evaluate("""window.__read=0;window.__cb=null;Backend.watchAlerts=cb=>{window.__cb=cb;cb([]);return()=>{}};Backend.readAlerts=async()=>{window.__read++};Backend.mutedAlerts=async()=>[];Backend.muteAlerts=async m=>{window.__m=m};Backend.savePush=async()=>{};UI.news='2099-01-01';watchA();0""")
        go("#home"); chk("no badge when there is nothing new", "hide" in pg.get_attribute("#bn", "class"))
        pg.evaluate("window.__cb([{id:2,kind:'comment',text:'<i>تحفة</i>',n:1,post:'p1',table:null,at:new Date().toISOString(),read:false,name:'سارة'},{id:1,kind:'like',text:'',n:3,post:'p1',table:null,at:new Date(Date.now()-1e4).toISOString(),read:false,name:'منى'}]);0")
        chk("a new comment shows at once: badge and message", pg.inner_text("#bn") == "2" and "سارة علّق على منشورك" in pg.inner_text("#toast"))
        go("#alerts"); t = pg.inner_text("#al"); chk("the list says who did what", "<i>تحفة</i>" in t and "منى و2 كمان عجبهم منشورك" in t); chk("each one opens its post", pg.get_attribute("#al a", "href") == "#post/p1")
        pg.click("[data-a=amute][data-k=like]"); pg.wait_for_timeout(100); chk("a kind can be switched off", pg.evaluate("window.__m") == ["like"]); pg.wait_for_timeout(1400); chk("opening the page marks them read", pg.evaluate("window.__read") == 1 and "hide" in pg.get_attribute("#bn", "class"))
        go("#home"); go("#chat"); pg.evaluate("window.__ba=Backend.ask;Backend.ask=null;CH=[];render();0"); r1 = ask("طب ايه احسن مكان اشرب فيه قهوة في كفر الشيخ"); r2 = ask("انا بقول في كفر الشيخ مش اسكندرية")
        chk("a city he does not know: he says so and opens the map", "كفر الشيخ" in r1 and "إسكندرية" not in r1 and "كفر" in pg.evaluate("decodeURIComponent(document.querySelector('#chl a[href*=\"google.com/maps\"]').href)")); chk("a correction is accepted", "معاك حق" in r2 and "إسكندرية" not in r2)
        pg.evaluate("me().g='f';CH=[];render();0"); r3 = ask("القهوة طالعة مرة ليه، اعمل ايه"); chk("a woman is answered in the feminine, her own words untouched", "جربي" in r3 and "اعمل ايه" in pg.inner_text("#chl .me")); pg.evaluate("me().g='m';Backend.ask=window.__ba;CH=[];render();0")
        # ---------- inviting people to allow notifications ----------
        pg.evaluate("""window.__s=0;window.__t=0;window.__perm='default';window.__sub=null;Object.defineProperty(Notification,'permission',{configurable:true,get:()=>window.__perm});Notification.requestPermission=async()=>window.__perm='granted';
          const reg={pushManager:{getSubscription:async()=>window.__sub,subscribe:async o=>window.__sub={endpoint:'https://push/1',key:o.applicationServerKey.length,unsubscribe:async()=>{window.__sub=null}}}};
          Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{ready:Promise.resolve(reg),getRegistration:async()=>reg,addEventListener(){}}});
          Backend.pushKey=async()=>'BE_v_FUv-1rI1tNhE1qydFE1zGpzgO25sUatNONNBCdaWXKYUOQe83Ul3QlQf4SNO4liTKdNGXhz6WShLdCbtno';Backend.savePush=async()=>{window.__s++};Backend.testPush=async()=>{window.__t++;return true};Backend.dropPush=async()=>{};0""")
        pg.evaluate("syncPush()"); go("#home"); chk("home invites a signed-in person, without asking the browser by itself", pg.query_selector(".pask [data-a=pushon]") is not None and pg.evaluate("window.__perm") == "default")
        pg.click(".pask [data-a=pushlater]"); go("#home"); chk("later hides it", pg.query_selector(".pask") is None); pg.evaluate("UI.pushLater=0;0"); go("#more"); go("#home")
        pg.click(".pask [data-a=pushon]"); pg.wait_for_timeout(200); chk("one tap registers the phone and sends a first notification", pg.evaluate("[window.__s,window.__t,window.__sub.key]") == [1, 1, 65] and pg.query_selector(".pask") is None)
        pg.evaluate("window.__sub=null;0"); pg.evaluate("syncPush()"); chk("a lost registration comes back on the next visit", pg.evaluate("window.__s") == 2 and pg.evaluate("!!window.__sub"))
        pg.evaluate("window.__h={sent_at:'2026-12-23T08:00:00Z',shown_at:'2026-12-23T08:00:01Z',fail:null};Backend.pushHealth=async()=>({...window.__h});Backend.testPush=async(d,w)=>{window.__t++;window.__w=[d,w];return true};0"); go("#alerts"); pg.wait_for_timeout(100); chk("the page says when this device last showed one", "آخر إشعار ظهر" in pg.inner_text("#ph")); pg.click("[data-a=pushtest]"); pg.wait_for_timeout(100); chk("a trial can be sent from the bell page, for this device, with time to close the app", pg.evaluate("window.__t") == 2 and pg.evaluate("window.__w") == ["https://push/1", 10] and "في الطريق" in pg.inner_text("#ph"))
        late = lambda: (pg.evaluate("UI.pushTry.at-=6e4;loadHealth()"), pg.wait_for_timeout(80), pg.inner_text("#ph"))[2]; chk("not even sent: it says so", "ماخرجش" in late()); pg.evaluate("window.__h.sent_at='2026-12-23T09:00:00Z';0"); chk("sent but never shown: what to check on the phone", "ماظهّروش" in late() and pg.query_selector("#ph details[open] li") is not None); pg.evaluate("window.__h.shown_at='2026-12-23T09:00:01Z';0"); chk("shown: all is well", "آخر إشعار ظهر" in late()); pg.evaluate("window.__h.fail='403 no';0"); chk("refused: switch it off and on", "شغّلها تاني" in late())
        pg.click("[data-a=pushoff]"); pg.wait_for_timeout(100); pg.evaluate("syncPush()"); chk("switching it off stays off", pg.evaluate("window.__sub===null&&window.__s===2"))
        # ---------- guide ----------
        go("#guide/eg"); chk("the guide lists Egypt first", len(pg.query_selector_all("#gl details")) >= 5); pg.fill("#gq", "الفيشاوي"); pg.wait_for_timeout(150); chk("search finds a place", "الفيشاوي" in pg.inner_text("#gl")); pg.click("#gl summary"); pg.evaluate("window.__audio.length=0"); pg.click("[data-a=ghear]"); pg.wait_for_timeout(100); chk("he reads it aloud", pg.evaluate("window.__audio.length") == 1)
        go("#more"); go("#guide/recipe"); chk("leaving clears the search", pg.input_value("#gq") == "" and "تركي" in pg.inner_text("#gl"))
        pg.evaluate("window.__vm=VM;VM={};0"); go("#guide/eg"); chk("without a voice there is no listen button", pg.query_selector("[data-a=ghear]") is None); pg.evaluate("VM=window.__vm;0")
        # ---------- voice order ----------
        pg.evaluate("window.__audio.length=0;window.__vq=[];Backend.voice=async t=>{window.__vq.push(t);return new Blob(['x'.repeat(900)],{type:'audio/mpeg'})};0"); pg.evaluate("speak('جملة جديدة مالهاش تسجيل يا محمد.')"); pg.wait_for_timeout(200)
        chk("a new sentence uses the server's Egyptian voice, without the user's name", pg.evaluate("window.__audio.length===1&&window.__audio[0].startsWith('blob:')&&!window.__vq[0].includes('محمد')"))
        pg.evaluate("window.__audio.length=0;mute=true;0"); go("#chat"); ask("القهوة طالعة مُرّة ليه؟"); chk("mute means silence", pg.evaluate("window.__audio.length") == 0)
        ctx.close()
        # ---------- a push message arrives while the app is closed ----------
        sw = open(os.path.join(ROOT, "sw.js"), encoding="utf8").read(); pg = b.new_page(); pg.goto("about:blank")
        out = pg.evaluate("""async src=>{const H={},shown=[],opened=[];const self={addEventListener:(k,f)=>{H[k]=f},registration:{scope:'https://x.app/',showNotification:async(t,o)=>{shown.push([t,o])}},clients:{matchAll:async()=>[],openWindow:async u=>{opened.push(u)}},skipWaiting(){} };
          new Function('self','caches','location',src)(self,{},{origin:'https://x.app'});let w;H.push({data:{json:()=>({title:'سارة علّق على منشورك',body:'تحفة',url:'#post/p1'})},waitUntil:p=>{w=p}});await w;H.push({data:{json:()=>({title:'x',url:'https://evil.example'})},waitUntil:p=>{w=p}});await w;
          H.notificationclick({notification:{close(){},data:shown[0][1].data},waitUntil:p=>{w=p}});await w;return{t:shown[0][0],u:opened[0],bad:shown[1][1].data.url}}""", sw)
        ack = pg.evaluate("""async src=>{const H={},sent=[];const self={addEventListener:(k,f)=>{H[k]=f},registration:{scope:'https://x.app/',pushManager:{getSubscription:async()=>({endpoint:'https://push/1'})},showNotification:async()=>{sent.push('shown')}}};
          new Function('self','caches','location','fetch',src)(self,{},{origin:'https://x.app'},async(u,o)=>{sent.push([u,JSON.parse(o.body)])});let w;for(const ack of['https://abc.supabase.co/functions/v1/send-push','https://evil.example/functions/v1/send-push']){H.push({data:{json:()=>({title:'x',ack})},waitUntil:p=>{w=p}});await w}return sent}""", sw)
        chk("the device reports what it showed, after showing it, and only to our server", ack == ["shown", ["https://abc.supabase.co/functions/v1/send-push", {"shown": "https://push/1"}], "shown"], str(ack))
        chk("a push shows a notification that opens the post", out["t"].startswith("سارة") and out["u"] == "https://x.app/#post/p1"); chk("a push cannot open another site", out["bad"] == "#alerts")
        chk("no script errors", not errs, "; ".join(errs[:3])); b.close()
finally: srv.terminate()
print(f"{sum(res)} of {len(res)} passed"); sys.exit(0 if all(res) else 1)
