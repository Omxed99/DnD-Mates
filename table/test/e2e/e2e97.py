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
    L="[...document.querySelectorAll('#log .m')].slice(-2).map(m=>m.textContent)"
    PC="""({id:'pc1',name:'Aria',color:'#7aa7ff',x:100,y:200,owner:'Ala',sheet:{hp:20,maxHp:20,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:3}],abilities:{str:16,dex:14,con:14,int:10,wis:10,cha:10},saveProf:['str','con'],prof:2,level:3,speed:30,skills:{},items:[],feats:[],darkvision:0}}})"""
    GB="""({id:'gb',name:'Goblin',color:'#f08a8a',x:500,y:200,sheet:{hp:7,maxHp:7,ac:13,resist:[],vulnerable:[],immune:[],spells:[],mon:{name:'Goblin',senses:'Darkvision 60 ft.',actions:[]},info:{abilities:{dex:14}}}})"""
    host.evaluate(f"send({{k:'add',t:{PC}}});send({{k:'add',t:{GB}}})");pl.wait_for_timeout(400)
    vis=lambda: pl.evaluate("$('#tgb')&&$('#tgb').style.visibility")
    host.evaluate("send({k:'fog',on:true});send({k:'vis',p:{los:true,light:'bright'}})");pl.wait_for_timeout(400)
    print('no walls: goblin visible?',vis())
    host.evaluate("send({k:'wall',op:'add',w:{id:'w1',x1:300,y1:0,x2:300,y2:900,type:'wall'}})");pl.wait_for_timeout(400)
    print('wall: goblin visible?',vis())
    host.evaluate("send({k:'wall',op:'upd',id:'w1',p:{type:'door',open:true}})");pl.wait_for_timeout(400)
    print('open door: visible?',vis())
    host.evaluate("send({k:'wall',op:'upd',id:'w1',p:{open:false}})");pl.wait_for_timeout(300)
    pl.evaluate("send({k:'move',id:'pc1',x:400,y:200})");pl.wait_for_timeout(300)
    print('move through closed door blocked:',pl.evaluate("tokById('pc1').x"),pl.evaluate(L)[-1][:60])
    host.evaluate("send({k:'wall',op:'upd',id:'w1',p:{open:true}})");pl.wait_for_timeout(300)
    # darkness: goblin 300px away (30ft) not lit
    host.evaluate("send({k:'vis',p:{light:'dark'}})");pl.wait_for_timeout(400)
    print('dark, no light:',vis())
    pl.evaluate("send({k:'tkp',id:'pc1',p:{light:{kind:'torch',b:20,d:20,col:'#ffb04a'}}})");pl.wait_for_timeout(400)
    print('dark + torch 40ft:',vis())
    pl.evaluate("send({k:'tkp',id:'pc1',p:{light:null}})");host.evaluate("send({k:'light',op:'add',l:{id:'l1',x:525,y:225,b:10,d:10,col:'#fff'}})");pl.wait_for_timeout(400)
    print('dark + lamp at goblin:',vis())
    print('host revealed cells',host.evaluate("(S.fog.rev||[]).length"),'player rev',pl.evaluate("(S.fog.rev||[]).length"))
    # difficult terrain cost
    host.evaluate("send({k:'terr',add:['3,4','4,4','5,4'],rem:[]})");host.wait_for_timeout(200)
    print('path cost 0->6 over 3 difficult',host.evaluate("pathCost({x:0,y:200},{x:300,y:200})"),host.evaluate("pathCost({x:0,y:0},{x:300,y:0})"))
    host.evaluate("$('#bDm').click()");host.wait_for_timeout(500)
    print('dm map ui',host.evaluate("!!$('#dmMap')"),host.evaluate("[...document.querySelectorAll('#dmMap [data-mt]')].length"))
    host.screenshot(path='/tmp/m1.png');pl.screenshot(path='/tmp/m2.png')
    print('errs',errs);c.close()
