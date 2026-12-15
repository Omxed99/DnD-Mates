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
    PC="""({id:'pc1',name:'Aria',color:'#7aa7ff',x:100,y:100,owner:'Ala',sheet:{hp:30,maxHp:30,ac:12,resist:[],vulnerable:[],immune:[],spells:['shield','hellish-rebuke'],info:{classes:[{name:'warlock',level:5},{name:'wizard',level:1}],abilities:{str:10,dex:14,con:14,int:12,wis:10,cha:16},saveProf:['wis','cha'],prof:3,level:6,speed:30,skills:{},items:[],feats:[],spellAb:'cha',spellDc:14,spellAtk:6,slots:{max:[2,0,0,0,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}})"""
    MON="""({id:'gb1',name:'Orc',color:'#f08a8a',x:150,y:100,sheet:{hp:15,maxHp:15,ac:13,resist:[],vulnerable:[],immune:[],spells:[],mon:{name:'Orc',actions:['Greataxe. Melee Attack Roll: +5, reach 5 ft. Hit: 9 (1d12 + 3) Slashing damage.'],stats:{str:16,dex:12}},info:{abilities:{str:16,dex:12,con:16,int:7,wis:11,cha:10}}}})"""
    host.evaluate(f"send({{k:'add',t:{PC}}});send({{k:'add',t:{MON}}})");pl.wait_for_timeout(500)
    print('names',host.evaluate("conns.map(c=>c.__name)"),'player targets',pl.evaluate("whTargets()"),'host targets',host.evaluate("whTargets()"))
    pl.evaluate("send({k:'wh',from:me,to:'DM',text:'sekret dla MG'})");host.evaluate("send({k:'wh',from:me,to:'Ala',text:'odpowiedz MG'})");pl.wait_for_timeout(500)
    L="[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"
    print('host log',host.evaluate(L));print('pl log',pl.evaluate(L))
    host.evaluate("hidRolls=true;send({k:'roll',who:'MG',expr:'1d20',rolls:[17],total:17})");pl.wait_for_timeout(400)
    print('hidden roll pl',pl.evaluate(L)[-1],'| host',host.evaluate(L)[-1])
    host.evaluate("hidRolls=false")
    host.evaluate("window.__rx=null;rxGate(tokById('gb1'),tokById('pc1'),15,12,'hit',(o,rx)=>window.__rx=[o,rx])");pl.wait_for_timeout(800)
    print('player prompt',pl.evaluate("[...document.querySelectorAll('.rxBox')].map(b=>b.textContent.slice(0,140))"),'host prompt',host.evaluate("document.querySelectorAll('.rxBox').length"))
    pl.evaluate("document.querySelector('.rxBox .primary').click()");host.wait_for_timeout(800)
    print('gate result',host.evaluate("JSON.stringify(window.__rx)"),'slots',host.evaluate("tokById('pc1').sheet.info.slots.used[0]"),'fx',host.evaluate("fxOf(tokById('pc1')).map(f=>f.n)"),'ac',host.evaluate("acOf(tokById('pc1'))"))
    host.evaluate("const o=strikeOpts(tokById('gb1'))[0];o.hit=30;startStrike(tokById('gb1'),o);strikePick(tokById('pc1'));strikeRoll()");pl.wait_for_timeout(4500)
    print('full strike: prompt?',pl.evaluate("document.querySelectorAll('.rxBox').length"),'log',host.evaluate(L)[-1][:120])
    host.evaluate("strikeClose()")
    # opportunity attack: combat started, Aria moves away from Orc
    host.evaluate("cbCreate()");host.wait_for_timeout(200);host.evaluate("cbSend(Object.assign({},S.combat,{l:[{id:'pc1',i:20},{id:'gb1',i:5}]}))");host.wait_for_timeout(200);host.evaluate("cbBegin()");host.wait_for_timeout(1500)
    pl.evaluate("send({k:'move',id:'pc1',x:0,y:100})");host.wait_for_timeout(700)
    print('OA prompt host',host.evaluate("[...document.querySelectorAll('.rxBox')].map(b=>b.textContent.slice(0,90))"),'player',pl.evaluate("document.querySelectorAll('.rxBox').length"))
    # export/import char
    pl.evaluate("window.__dl=null;URL.createObjectURL=(b=>{window.__dl=b;return 'blob:x'})");pl.evaluate("exportChar(tokById('pc1'))");pl.wait_for_timeout(300)
    txt=pl.evaluate("window.__dl.text()");pl.evaluate(f"importChar(new File([{json.dumps(txt)}],'a.json'))");pl.wait_for_timeout(600)
    print('imported',host.evaluate("S.tokens.map(t=>t.name+':'+t.owner)"))
    pl.evaluate("importChar(new File(['{\"x\":1}'],'b.json'))");pl.wait_for_timeout(300);print('bad',pl.evaluate(L)[-1])
    # party rest
    host.evaluate("tokById('pc1').sheet.hp=3;window.confirm=()=>true;partyRest('long')");host.wait_for_timeout(500)
    print('after long rest',pl.evaluate("[tokById('pc1').sheet.hp,tokById('pc1').sheet.info.slots.used[0]]"))
    print('errs',errs);c.close()
