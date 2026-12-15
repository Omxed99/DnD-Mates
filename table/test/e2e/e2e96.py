import tempfile,json
from playwright.sync_api import sync_playwright
URL='http://localhost:8123/dnd-mates.html'
STUB="""class Peer{constructor(id){this.id=id||('p'+Math.random().toString(36).slice(2,8));this.h={};this.bc=new BroadcastChannel('net');this.pend=null;this.conns={};
 this.bc.onmessage=e=>{const m=e.data;if(m.to!==this.id)return;
  if(m.t==='connect'){const c=this.mk(m.from);this.conns[m.from]=c;this.h.connection&&this.h.connection(c);this.bc.postMessage({to:m.from,from:this.id,t:'accepted'});setTimeout(()=>c._o&&c._o(),10)}
  else if(m.t==='accepted'){const c=this.pend;setTimeout(()=>c._o&&c._o(),10)}
  else if(m.t==='data'){const c=this.conns[m.from];c&&c._d&&c._d(JSON.parse(m.d))}};
 setTimeout(()=>this.h.open&&this.h.open(this.id),0)}
 mk(rem){const me=this;const c={open:true,on(ev,f){if(ev==='open')this._o=f;else if(ev==='data')this._d=f;else if(ev==='close')this._c=f},send(d){me.bc.postMessage({to:rem,from:me.id,t:'data',d:JSON.stringify(d)})}};return c}
 on(e,f){this.h[e]=f}
 connect(id){const c=this.mk(id);this.conns[id]=c;this.pend=c;this.bc.postMessage({to:id,from:this.id,t:'connect'});return c}}"""
def newctx(p,d):
    c=p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'));return c
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp())
    host=c.new_page();errs=[];host.on('pageerror',lambda e:errs.append('H:'+str(e)));host.on('dialog',lambda d:d.accept())
    host.goto(URL);host.fill('#nick','MG');host.click('#go');host.wait_for_timeout(1200)
    rid=host.evaluate('peer.id');print('room',rid)
    pl=c.new_page();pl.on('pageerror',lambda e:errs.append('P:'+str(e)));pl.on('dialog',lambda d:d.accept())
    pl.goto(URL+'#room='+rid);pl.fill('#nick','Ala');pl.click('#go');pl.wait_for_timeout(1500)
    print('player isHost',pl.evaluate('isHost'),'status',pl.evaluate("$('#status').textContent"))
    L="[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"
    host.on('dialog',lambda d:d.accept(d.default_value or 'Test')) if False else None
    PC="""({id:'pc1',name:'Aria',color:'#7aa7ff',x:100,y:100,sheet:{hp:20,maxHp:20,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:3}],abilities:{str:16,dex:14,con:14,int:10,wis:10,cha:10},saveProf:['str','con'],prof:2,level:3,speed:30,skills:{},items:[],feats:[]}}})"""
    host.evaluate(f"send({{k:'add',t:{PC}}});addMonster&&0");host.wait_for_timeout(300)
    host.evaluate("selectToken(tokById('pc1'))");host.wait_for_timeout(200)
    print('owner select',host.evaluate("[...document.querySelectorAll('#hudOwner option')].map(o=>o.value)"))
    host.evaluate("const s=$('#hudOwner select');s.value='Ala';s.dispatchEvent(new Event('change'))");pl.wait_for_timeout(500)
    print('player owner',pl.evaluate("tokById('pc1').owner"),'mine btn',pl.evaluate("!$('#bMine').hidden"),pl.evaluate("myChars().map(t=>t.name)"))
    # reconnect: simulate player connection drop
    pl.evaluate("hostConn._c&&hostConn._c()");pl.wait_for_timeout(300);print('status',pl.evaluate("$('#status').textContent"),pl.evaluate("$('#netDot').className"))
    host.evaluate("send({k:'chat',who:'MG',text:'w trakcie przerwy'})")
    pl.wait_for_timeout(3500);print('after reconnect',pl.evaluate("$('#status').textContent"),'tokens',pl.evaluate("S.tokens.map(t=>t.name)"),'host log',host.evaluate(L)[-1])
    # handout to all + private
    host.evaluate("send({k:'ho',id:'h1',title:'List',text:'Spotkajmy sie o polnocy',img:null,to:null,from:me})");pl.wait_for_timeout(400)
    print('player handout',pl.evaluate("$('#hoView')&&$('#hoView').textContent.slice(0,60)"));pl.evaluate("$('#hoView').remove()")
    host.evaluate("send({k:'ho',id:'h2',title:'Tajne',text:'tylko Ala',img:null,to:'Ala',from:me})");pl.wait_for_timeout(400)
    print('private handout',pl.evaluate("$('#hoView')&&$('#hoView').textContent.slice(0,30)"))
    # journal
    pl.evaluate("jAdd({title:'Notatka gracza',text:'Karczmarz klamie'})");host.wait_for_timeout(400)
    print('host journal',host.evaluate("jr().map(e=>e.title)"))
    host.evaluate("localStorage.setItem('dnd-jr-priv',JSON.stringify([{id:'p1',ts:Date.now(),by:'MG',title:'Sekret MG',text:'x'}]))")
    host.evaluate("jOpen()");pl.evaluate("jOpen()");pl.wait_for_timeout(200)
    print('host sees',host.evaluate("[...document.querySelectorAll('.jrE b')].map(b=>b.textContent)"),'player sees',pl.evaluate("[...document.querySelectorAll('.jrE b')].map(b=>b.textContent)"))
    host.evaluate("cbCreate()");host.wait_for_timeout(200);host.evaluate("cbRoll('all')");host.wait_for_timeout(200);host.evaluate("cbBegin()");host.wait_for_timeout(1200);host.evaluate("cbEnd()");host.wait_for_timeout(500)
    print('combat entry',host.evaluate("jr().filter(e=>e.kind==='combat').map(e=>e.title+' | '+e.text.replace(/\\n/g,' / '))"))
    # campaigns & backups & scenes
    host.evaluate("campSave('Kampania A')");host.wait_for_timeout(600)
    host.evaluate("sceneSave('Karczma')");host.wait_for_timeout(500)
    host.evaluate("addMonster({id:'x',name:'Bandit',cr:'1/8',hp:11,ac:12,resist:[],vulnerable:[],immune:[],spells:[],actions:[],stats:{str:11,dex:12}})");host.wait_for_timeout(300)
    host.evaluate("sceneSave('Las')");host.wait_for_timeout(500)
    sc=host.evaluate("scenes().then(l=>l.map(s=>s.name+':'+s.tokens.length))");print('scenes',sc)
    host.evaluate("window.confirm=()=>false;scenes().then(l=>sceneGo(l[0].id))");pl.wait_for_timeout(800)
    print('after scene go host',host.evaluate("S.tokens.map(t=>t.name)"),'player',pl.evaluate("S.tokens.map(t=>t.name)"))
    host.evaluate("backupNow('manual')");host.wait_for_timeout(400)
    print('keys',host.evaluate("kvKeys().then(k=>k.map(String).filter(x=>!x.startsWith('backup')))"),'backups',host.evaluate("kvKeys().then(k=>k.filter(x=>String(x).startsWith('backup:')).length)"))
    host.evaluate("window.confirm=()=>true;campLoad('Kampania A')");pl.wait_for_timeout(800)
    print('camp loaded',host.evaluate("S.settings.campName"),'player tokens',pl.evaluate("S.tokens.map(t=>t.name)"))
    host.evaluate("$('#bDm').click()");host.wait_for_timeout(800)
    print('dm panel sections',host.evaluate("[...document.querySelectorAll('#dmPanel h4')].map(h=>h.textContent)"))
    host.screenshot(path='/tmp/f1.png')
    print('errs',errs);c.close()
