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
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp())
    host=c.new_page();errs=[];host.on('pageerror',lambda e:errs.append('H:'+str(e)));host.on('dialog',lambda d:d.accept())
    host.goto(URL);host.fill('#nick','MG');host.click('#go');host.wait_for_timeout(1200)
    rid=host.evaluate('peer.id')
    pl=c.new_page();pl.on('pageerror',lambda e:errs.append('P:'+str(e)));pl.on('dialog',lambda d:d.accept())
    pl.goto(URL+'#room='+rid);pl.fill('#nick','Ala');pl.click('#go');pl.wait_for_timeout(1500)
    host.click('#hTitle');host.wait_for_timeout(200);host.evaluate("$('#bPacks').click()");host.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');host.wait_for_timeout(3000);host.click('#pkX')
    me=pl.evaluate('me')
    PC="{id:'pc1',name:'Brak',color:'#7aa7ff',x:100,y:100,owner:'%s',sheet:{hp:40,maxHp:40,ac:16,resist:[],vulnerable:[],immune:[],spells:['fire-bolt','cure-wounds'],info:{classes:[{name:'barbarian',level:5}],abilities:{str:16,dex:12,con:14,int:8,wis:10,cha:10},prof:3,level:5,speed:30,skills:{},items:[{uid:'w1',kind:'weapon',ref:'greataxe',name:'Greataxe',cat:'martial',dice:'1d12',dtype:'slashing',props:['heavy','two-handed'],equipped:true,qty:1},{uid:'a1',kind:'armor',name:'Plate Armor',cat:'heavy',base:18,dexMax:0,equipped:true,qty:1}],feats:[]}}}"%me
    host.evaluate(f"send({{k:'add',defs:{{}},t:{PC}}})");host.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Goblin Warrior')||CAT.monsters[0])");host.wait_for_timeout(400)
    gb=host.evaluate("S.tokens.find(t=>!isPc(t)).id")
    host.evaluate(f"const G=S.grid;tokById('pc1').x=5*G;tokById('pc1').y=5*G;tokById('{gb}').x=6*G;tokById('{gb}').y=5*G;tokById('{gb}').hid=false;render();send({{k:'sp',id:'{gb}',p:{{}}}})");host.wait_for_timeout(300)
    # 1) przycisk przywołań
    pl.evaluate("selectToken(tokById('pc1'))");pl.wait_for_timeout(300)
    print('summon btn (barbarian)',pl.evaluate("[...document.querySelectorAll('#hudSum button')].map(b=>b.textContent)"))
    # 2) Rage w płytówce
    pl.evaluate("(()=>{const t=tokById('pc1'),info=t.sheet.info;const d=resDefs(info).find(r=>r.act==='rage');resUse({t,info,commit:()=>{},heal:()=>{}},d)})()");pl.wait_for_timeout(300)
    print('rage heavy',pl.evaluate("hasC(tokById('pc1'),'raging')"),pl.evaluate(L%1))
    # 3) walka
    host.evaluate("cbCreate()");host.wait_for_timeout(200)
    host.evaluate(f"cbSend(Object.assign({{}},S.combat,{{l:[{{id:'pc1',i:20}},{{id:'{gb}',i:5}}],started:true,t:1,r:1}}))");host.wait_for_timeout(400)
    pl.evaluate(f"const o=pcStrikeOpts(tokById('pc1'))[0];startStrike(tokById('pc1'),o);strikePick(tokById('{gb}'));strikeRoll();0");pl.wait_for_timeout(500)
    print('not my turn',pl.evaluate(L%1))
    pl.evaluate("try{strikeClose()}catch(e){};K=null;0")
    host.evaluate("cbSend(Object.assign({},S.combat,{t:0}));turnStart('pc1');0");host.wait_for_timeout(500)
    for i in range(3):
        pl.evaluate(f"const o=pcStrikeOpts(tokById('pc1'))[0];startStrike(tokById('pc1'),o);strikePick(tokById('{gb}'));strikeRoll();0");pl.wait_for_timeout(2200);pl.evaluate("try{strikeClose()}catch(e){};K=null;0");pl.wait_for_timeout(300)
        print('atk',i+1,'econ',pl.evaluate("JSON.stringify((({a,atk,b})=>({a,atk,b}))(econOf(tokById('pc1'))))"),pl.evaluate(L%1)[0][:90])
    pl.evaluate("activateSpell(getSpell('fire-bolt'))");pl.wait_for_timeout(200);print('cast after attacks',pl.evaluate("!!castSpell"),pl.evaluate(L%1))
    # 4) drzwi
    host.evaluate("send({k:'wall',op:'add',w:{id:'d1',type:'door',x1:350,y1:300,x2:350,y2:350,open:false}})");host.wait_for_timeout(400)
    pl.evaluate("render()");pl.wait_for_timeout(200)
    print('door btn',pl.evaluate("document.querySelectorAll('.doorB').length"))
    pl.evaluate("document.querySelector('.doorB').click()");pl.wait_for_timeout(600)
    print('door open?',host.evaluate("walls().find(w=>w.id==='d1').open"),'ask box',host.evaluate("!!document.querySelector('#doorAsk')"),pl.evaluate(L%1))
    pl.evaluate("send({k:'wall',op:'upd',id:'d1',p:{open:true}})");pl.wait_for_timeout(500)
    print('forced send open?',host.evaluate("walls().find(w=>w.id==='d1').open"))
    host.evaluate("[...document.querySelectorAll('#doorAsk button')][0].click()");host.wait_for_timeout(500)
    print('after DM ok',host.evaluate("walls().find(w=>w.id==='d1').open"),pl.evaluate("walls().find(w=>w.id==='d1').open"))
    print('errs',errs);c.close()
