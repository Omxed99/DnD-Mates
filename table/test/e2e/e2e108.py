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
    host.goto(URL);host.fill('#nick','MG');host.click('#go');host.wait_for_timeout(1200);rid=host.evaluate('peer.id')
    pl=c.new_page();pl.on('pageerror',lambda e:errs.append('P:'+str(e)));pl.on('dialog',lambda d:d.accept())
    pl.goto(URL+'#room='+rid);pl.fill('#nick','Ala');pl.click('#go');pl.wait_for_timeout(9000)
    PC="{id:'pc1',name:'Ala',color:'#7aa7ff',x:100,y:100,owner:'Ala',sheet:{hp:30,maxHp:30,ac:14,resist:[],vulnerable:[],immune:[],spells:['misty-step'],info:{classes:[{name:'wizard',level:5}],abilities:{str:10,dex:14,con:12,int:16,wis:10,cha:10},saveProf:[],prof:3,level:5,speed:30,skills:{},items:[],feats:[],spellAb:'int',spellDc:14,spellAtk:6,slots:{max:[4,3,2,0,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}}"
    host.evaluate(f"send({{k:'add',defs:{{}},t:{PC}}})");host.wait_for_timeout(800)
    host.evaluate("applyRiders({sid:'aid',cid:'pc1',ids:['pc1'],slot:2})");host.wait_for_timeout(800)
    print('aid host/player',host.evaluate("[tokById('pc1').sheet.maxHp,tokById('pc1').sheet.hp]"),pl.evaluate("[tokById('pc1').sheet.maxHp,tokById('pc1').sheet.hp]"))
    host.evaluate("send({k:'atk',aid:'pc1',an:'x',wn:'Trap',res:[{id:'pc1',t:'a',r:15,m:5,ac:10,mode:'n',out:'hit',parts:[[7,'fire']]}],dice:[],total:7,who:me})");host.wait_for_timeout(800)
    print('dmg host/player',host.evaluate("tokById('pc1').sheet.hp"),pl.evaluate("tokById('pc1').sheet.hp"))
    pl.evaluate("send({k:'cast',caster:me,cid:'pc1',sid:'misty-step',spell:'Misty Step',type:null,total:0,ids:['pc1'],per:[],slot:2})");pl.wait_for_timeout(1200)
    print('player tp mode',pl.evaluate("!!TPK"),'host',host.evaluate("!!TPK"))
    pl.evaluate("tpTo(4,2)");pl.wait_for_timeout(1200)
    print('pos host/player',host.evaluate("[tokById('pc1').x/S.grid,tokById('pc1').y/S.grid]"),pl.evaluate("[tokById('pc1').x/S.grid,tokById('pc1').y/S.grid]"))
    print('errs',errs);c.close()
