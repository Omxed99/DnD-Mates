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
    print('przycisk gracza',pl.evaluate("!!$('#bResync')"))
    pl.evaluate("window.__st=0;const c=hostConn,o=c._d;c._d=function(d){if(d&&d.t==='state')window.__st++;return o.apply(this,arguments)};0")
    pl.evaluate("for(let i=0;i<30;i++)hostConn.send({t:'need'})");host.wait_for_timeout(1500)
    print('stany do gracza po 30 żądaniach',pl.evaluate("__st"),'wpisy w czacie MG',host.evaluate("[...document.querySelectorAll('#log .m')].filter(m=>/Ala/.test(m.innerText)&&/stan|state/i.test(m.innerText)).length"))
    host.evaluate("playersOpen()");host.wait_for_timeout(200)
    host.evaluate("[...$('#plBox').querySelectorAll('.plRow button')][0].click()");host.wait_for_timeout(600);print('MG wysyła jednemu',pl.evaluate("__st"))
    host.evaluate("$('#plBox .hbBtns .primary').click();$('#plBox .hbBtns .primary').click()");host.wait_for_timeout(600);print('MG wszystkim x2 -> +1',pl.evaluate("__st"))
    print('errs',errs);c.close()
