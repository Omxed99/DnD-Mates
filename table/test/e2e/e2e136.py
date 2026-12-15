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
    print('btn visible player',pl.evaluate("$('#bMyPc').offsetParent!==null"),'host',host.evaluate("$('#bMyPc').offsetParent!==null"))
    def make(name):
        pl.click('#bMyPc');pl.wait_for_timeout(300)
        pl.evaluate(f"wz.name='{name}';wz.classes=[{{name:'fighter',level:3}}];wz.subclass='Champion';ABIL_KEYS.forEach((k,i)=>wz.arr[k]=[15,14,13,12,10,8][i]);wz.step=wzSteps().length-1;wzRender()");pl.wait_for_timeout(300)
        pl.click('#wzNext');pl.wait_for_timeout(800)
    make('Ala Wojowniczka')
    print('host tokens',host.evaluate(f"S.tokens.filter(t=>t.owner==='{me}').map(t=>t.name+'@'+t.x+','+t.y+' sub:'+t.sheet.info.subclass)"))
    print('player sel',pl.evaluate("selected&&selected.name"),'log',host.evaluate(L%1))
    host.evaluate("send({k:'setting',key:'rules',val:Object.assign({},S.settings.rules||{},{pccreate:'ask'})})");host.wait_for_timeout(300)
    make('Druga');print('pending',host.evaluate("!!document.querySelector('.plAsk')"),host.evaluate("S.tokens.some(t=>t.name==='Druga')"),pl.evaluate(L%1))
    host.screenshot(path='/tmp/pc1.png')
    host.evaluate("document.querySelector('.plAsk button').click()");host.wait_for_timeout(500);print('after ok',pl.evaluate("S.tokens.some(t=>t.name==='Druga')"),host.evaluate(L%1))
    host.evaluate("send({k:'setting',key:'rules',val:Object.assign({},S.settings.rules||{},{pccreate:'off'})})");host.wait_for_timeout(300)
    pl.click('#bMyPc');pl.wait_for_timeout(300);print('off',pl.evaluate(L%1),pl.evaluate("$('#pcWiz').hidden"))
    print('player tokens',pl.evaluate("S.tokens.map(t=>t.name+'@'+t.x+','+t.y)"));pl.screenshot(path='/tmp/pc2.png')
    print('errs',errs);c.close()
