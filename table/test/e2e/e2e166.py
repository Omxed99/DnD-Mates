import tempfile,json,re
from playwright.sync_api import sync_playwright
src=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e52.py').read()
STUB=re.search(r'STUB="""(.*?)"""',src,re.S).group(1).replace("send(d){me.bc.postMessage({to:rem,from:me.id,t:'data',d:JSON.stringify(d)})}","send(d){const s=JSON.stringify(d);setTimeout(()=>me.bc.postMessage({to:rem,from:me.id,t:'data',d:s}),90)}")
URL='http://localhost:8123/dnd-mates.html'
ok=[];bad=[]
def chk(n,c,i=''):
    (ok if c else bad).append(n);print(('  OK  ' if c else '  FAIL ')+n+('' if c else '  -> '+str(i)))
def newctx(p):
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'],viewport={'width':1300,'height':800})
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'));return c
PC="{id:'pc1',name:'Aria',color:'#7aa7ff',x:300,y:300,owner:'Ala',sheet:{hp:20,maxHp:20,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:5}],abilities:{str:16,dex:14,con:14,int:10,wis:10,cha:10}}}}"
POS="(()=>{const t=tokById('pc1');return [t.x,t.y]})()"
def hold(pg,keys,ms):
    for k in keys:pg.keyboard.down(k)
    pg.wait_for_timeout(ms)
    for k in keys:pg.keyboard.up(k)
with sync_playwright() as p:
    c=newctx(p)
    host=c.new_page();errs=[];host.on('pageerror',lambda e:errs.append('H:'+str(e)));host.on('dialog',lambda d:d.accept())
    host.goto(URL);host.fill('#nick','MG');host.click('#go');host.wait_for_timeout(1200);rid=host.evaluate('peer.id')
    pl=c.new_page();pl.on('pageerror',lambda e:errs.append('P:'+str(e)));pl.on('dialog',lambda d:d.accept())
    pl.goto(URL+'#room='+rid);pl.fill('#nick','Ala');pl.click('#go');pl.wait_for_timeout(1500)
    host.evaluate(f"S.w=1400;S.h=900;send({{k:'add',t:{PC}}})");pl.wait_for_timeout(600)
    print('== gracz: strzałki')
    pl.bring_to_front();pl.mouse.click(5,400)
    pl.keyboard.press('ArrowRight');pl.wait_for_timeout(40)
    chk('gracz: ruch od razu u siebie, zanim dotrze do MG',pl.evaluate(POS)==[350,300] and host.evaluate(POS)==[300,300],(pl.evaluate(POS),host.evaluate(POS)))
    pl.wait_for_timeout(500)
    chk('krótkie stuknięcie = jedna kratka (u gracza i u MG)',pl.evaluate(POS)==[350,300] and host.evaluate(POS)==[350,300],(pl.evaluate(POS),host.evaluate(POS)))
    chk('echo od MG nie restartuje animacji (żeton stoi w miejscu)',pl.evaluate("$('#t'+'pc1').getAnimations().every(a=>a.playState!=='running')"))
    hold(pl,['ArrowDown'],620);pl.wait_for_timeout(700)
    y=host.evaluate(POS)[1];chk('przytrzymanie = ruch ciągły (≥3 kratki)',y>=450,host.evaluate(POS))
    chk('gracz i MG zgodni po serii kroków',pl.evaluate(POS)==host.evaluate(POS),(pl.evaluate(POS),host.evaluate(POS)))
    st=host.evaluate(POS);hold(pl,['ArrowLeft','ArrowUp'],100);pl.wait_for_timeout(600)
    chk('dwie strzałki = skos',host.evaluate(POS)==[st[0]-50,st[1]-50],(st,host.evaluate(POS)))
    print('== ściana')
    t=host.evaluate(POS);host.evaluate(f"send({{k:'wall',op:'add',w:{{id:'w1',x1:{t[0]+50},y1:{t[1]-100},x2:{t[0]+50},y2:{t[1]+150},type:'wall',open:false}}}})");pl.wait_for_timeout(400)
    pl.keyboard.press('ArrowRight');pl.wait_for_timeout(500)
    chk('ściana zatrzymuje (bez ruchu)',host.evaluate(POS)==t and pl.evaluate(POS)==t,(t,host.evaluate(POS)))
    chk('komunikat o ścianie',any('ściana' in x.lower() or 'wall' in x.lower() for x in pl.evaluate("[...document.querySelectorAll('#log .m')].slice(-2).map(m=>m.textContent)")))
    host.evaluate("send({k:'wall',op:'del',id:'w1'})");pl.wait_for_timeout(300)
    print('== pole tekstowe')
    pl.evaluate("$('#chatIn')?$('#chatIn').focus():document.querySelector('aside input').focus()");t=host.evaluate(POS)
    pl.keyboard.press('ArrowRight');pl.wait_for_timeout(400);chk('w polu tekstowym strzałki nie ruszają postaci',host.evaluate(POS)==t)
    pl.evaluate("document.activeElement.blur()")
    print('== krawędź mapy')
    host.evaluate("send({k:'move',id:'pc1',x:0,y:0})");pl.wait_for_timeout(500);pl.keyboard.press('ArrowLeft');pl.keyboard.press('ArrowUp');pl.wait_for_timeout(500)
    chk('krawędź mapy zatrzymuje',host.evaluate(POS)==[0,0],host.evaluate(POS))
    print('== walka: limit ruchu w turze')
    host.evaluate("send({k:'wall',op:'add',w:{id:'wfar',x1:1200,y1:700,x2:1300,y2:700,type:'wall',open:false}})")
    host.evaluate("cbSend(Object.assign({},S.combat,{l:[{id:'pc1',i:15}],started:true,t:0,r:1}))");pl.wait_for_timeout(600)
    host.evaluate("tokById('pc1').sheet.econ=Object.assign(tokById('pc1').sheet.econ||{},{mv:10});send({k:'sp',id:'pc1',p:{econ:tokById('pc1').sheet.econ}})");pl.wait_for_timeout(500)
    mv0=pl.evaluate("tokById('pc1').sheet.econ&&tokById('pc1').sheet.econ.mv")
    hold(pl,['ArrowRight'],900);pl.wait_for_timeout(800)
    chk('ruch kończy się po wyczerpaniu prędkości (10 ft = 2 kratki)',host.evaluate(POS)==[100,0],(mv0,host.evaluate(POS)))
    chk('ruch odjęty raz (u gracza i MG: 0 ft)',pl.evaluate("tokById('pc1').sheet.econ.mv")==0 and host.evaluate("tokById('pc1').sheet.econ.mv")==0,(pl.evaluate("tokById('pc1').sheet.econ.mv"),host.evaluate("tokById('pc1').sheet.econ.mv")))
    chk('komunikat o braku ruchu',any('ruch' in x.lower() or 'movement' in x.lower() for x in pl.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)")))
    host.evaluate("cbSend(Object.assign({},S.combat,{started:false}))");pl.wait_for_timeout(300)
    print('== MG: zaznaczony żeton')
    host.bring_to_front();host.evaluate("selectToken(tokById('pc1'))");host.mouse.click(700,5)
    host.evaluate("selectToken(tokById('pc1'))");t=host.evaluate(POS);host.keyboard.press('ArrowDown');host.wait_for_timeout(400)
    chk('MG porusza zaznaczonym żetonem',host.evaluate(POS)==[t[0],t[1]+50],host.evaluate(POS))
    print('== płynność: brak skoków przy ruchu ciągłym')
    pl.bring_to_front()
    r=pl.evaluate("""()=>new Promise(ok=>{const e=$('#t'+'pc1');let last=null,maxJump=0,frames=0;const t0=performance.now();
      const f=()=>{const r=e.getBoundingClientRect(),x=r.left+r.top;if(last!=null)maxJump=Math.max(maxJump,Math.abs(x-last));last=x;frames++;if(performance.now()-t0<1100)requestAnimationFrame(f);else ok({maxJump:Math.round(maxJump),frames})};requestAnimationFrame(f)})""")
    pass
    host.evaluate("send({k:'move',id:'pc1',x:300,y:300})");pl.wait_for_timeout(500)
    js="""()=>new Promise(ok=>{const e=$('#t'+'pc1');let last=null,maxJump=0,frames=0,back=0;const t0=performance.now();
      const f=()=>{const r=e.getBoundingClientRect(),x=r.left;if(last!=null){maxJump=Math.max(maxJump,Math.abs(x-last));if(x<last-0.5)back++}last=x;frames++;if(performance.now()-t0<1300)requestAnimationFrame(f);else ok({maxJump:+maxJump.toFixed(1),frames,back})};requestAnimationFrame(f)})"""
    pl.keyboard.down('ArrowRight');res=pl.evaluate(js);pl.keyboard.up('ArrowRight')
    z=pl.evaluate('V.z');chk('ruch ciągły bez skoków (max przeskok na klatkę < pół kratki) i bez cofania',res['maxJump']<25*z+2 and res['back']==0,res)
    chk('brak błędów',not errs,errs[:3])
    c.close()
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
