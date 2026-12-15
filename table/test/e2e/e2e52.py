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
    PC="""({id:'pc1',name:'Aria',color:'#7aa7ff',x:100,y:100,owner:'Ala',sheet:{hp:20,maxHp:20,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:5}],abilities:{str:16,dex:14,con:14,int:10,wis:10,cha:10},saveProf:['str','con'],prof:3,level:5,speed:30,skills:{},items:[{kind:'weapon',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',qty:1}],feats:[]}}})"""
    MON="""({id:'gb1',name:'Goblin',color:'#f08a8a',x:200,y:100,hid:true,sheet:{hp:7,maxHp:7,ac:13,resist:[],vulnerable:[],immune:[],spells:[],mon:{name:'Goblin',actions:['Scimitar. Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Slashing damage.'],stats:{dex:14}},info:{abilities:{str:8,dex:14,con:10,int:10,wis:8,cha:8}}}})"""
    host.evaluate(f"send({{k:'add',t:{PC}}});send({{k:'add',t:{MON}}})");pl.wait_for_timeout(500)
    print('host tokens',host.evaluate("S.tokens.map(t=>t.name+(t.hid?'(hid)':''))"),'| player',pl.evaluate("S.tokens.map(t=>t.name)"))
    host.evaluate("toggleHidden(tokById('gb1'))");pl.wait_for_timeout(400)
    print('after reveal player sees',pl.evaluate("S.tokens.map(t=>t.name+':'+!!t.sheet.mon)"))
    host.evaluate("toggleHidden(tokById('gb1'))");pl.wait_for_timeout(400)
    print('after hide player sees',pl.evaluate("S.tokens.map(t=>t.name)"))
    host.evaluate("toggleHidden(tokById('gb1'))");pl.wait_for_timeout(300)
    # fog
    host.evaluate("send({k:'fog',on:true});send({k:'fog',add:['2,2','3,2']})");pl.wait_for_timeout(400)
    print('player fog',pl.evaluate("JSON.stringify(S.fog)"),'canvas',pl.evaluate("!!$('#fogCv')"),'dm btn visible',pl.evaluate("getComputedStyle($('#bDm')).display"))
    # combat
    host.evaluate("cbCreate()");host.wait_for_timeout(300);host.evaluate("cbRoll('all')");host.wait_for_timeout(200)
    host.evaluate("cbSend(Object.assign({},S.combat,{l:S.combat.l.map(x=>x.id==='pc1'?Object.assign({},x,{i:30}):Object.assign({},x,{i:5}))}))");host.wait_for_timeout(200)
    host.evaluate("cbBegin()");host.wait_for_timeout(1500)
    print('player combat',pl.evaluate("JSON.stringify(S.combat&&{s:S.combat.started,r:S.combat.r,t:S.combat.t,n:S.combat.l.length})"),'initBar',pl.evaluate("!$('#initBar').hidden"),'actBar',pl.evaluate("!$('#actBar').hidden"),'econ',pl.evaluate("JSON.stringify(tokById('pc1').sheet.econ)"))
    pl.screenshot(path='/tmp/m1.png')
    # player attack goblin (revealed)
    pl.evaluate("startStrike(tokById('pc1'),strikeOpts(tokById('pc1'))[0])");pl.wait_for_timeout(200)
    pl.evaluate("tokById('gb1').x=150;tokById('gb1').y=100");host.evaluate("tokById('gb1').x=150;tokById('gb1').y=100")
    pl.evaluate("strikePick(tokById('gb1'))");pl.wait_for_timeout(200)
    pl.evaluate("K.mode['gb1']='a';strikeRoll()");pl.wait_for_timeout(7000)
    print('goblin hp host',host.evaluate("tokById('gb1').sheet.hp"),'player',pl.evaluate("tokById('gb1').sheet.hp"),'econ host',host.evaluate("JSON.stringify(tokById('pc1').sheet.econ)"))
    print('host log',host.evaluate("[...document.querySelectorAll('#log .m')].slice(-2).map(m=>m.textContent)"))
    # player ends turn
    pl.evaluate("send({k:'cbnext'})");host.wait_for_timeout(1000)
    print('turn host',host.evaluate("S.combat.t+'/'+S.combat.r"),'player',pl.evaluate("S.combat.t+'/'+S.combat.r"))
    # player move cost
    host.wait_for_timeout(500)
    print('errs',errs);c.close()
