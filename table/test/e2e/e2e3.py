import tempfile
from playwright.sync_api import sync_playwright
STUB="class Peer{constructor(){this.h={};setTimeout(()=>this.h.open&&this.h.open('stol-test'),0)}on(e,f){this.h[e]=f}connect(){return{on(){} }}}"
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'],viewport={'width':1300,'height':800})
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'))
    pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8123/dnd-mates.html');pg.fill('#nick','MG');pg.click('#go');pg.wait_for_timeout(1200)
    # czarodziej w (0,0), cel w (250,0) => 250px = 50 ft od czarodzieja, cel2 daleko
    pg.evaluate("""()=>{
      send({k:'add',t:{id:'cas',name:'Mag',color:'#8ea2ff',x:0,y:0,sheet:{hp:20,maxHp:20,ac:10,resist:[],vulnerable:[],immune:[],spells:['fireball']}}});
      send({k:'add',t:{id:'tgt',name:'Cel',color:'#f08a8a',x:250,y:0,sheet:{hp:100,maxHp:100,ac:10,resist:[],vulnerable:[],immune:[],spells:[]}}});
      send({k:'add',t:{id:'far',name:'Daleko',color:'#f08a8a',x:600,y:400,sheet:{hp:100,maxHp:100,ac:10,resist:[],vulnerable:[],immune:[],spells:[]}}});
      selectToken(S.tokens[0]); activateSpell(getSpell('fireball'));}""")
    pg.wait_for_timeout(300)
    bb=pg.locator('#ttgt').bounding_box();cx,cy=bb['x']+bb['width']/2,bb['y']+bb['height']/2
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.up();pg.wait_for_timeout(200)
    def snap():return pg.evaluate("({locked:aimLocked,bar:!$('#castBar').hidden,hits:[...document.querySelectorAll('.tok.hit')].map(e=>e.id),circle:[...document.querySelectorAll('#aoe circle')].map(c=>[+(+c.getAttribute('cx')).toFixed(0),+(+c.getAttribute('cy')).toFixed(0)])})")
    print('po kliknięciu    :',snap())
    # ruch myszy w stronę przycisków (przez całą mapę, w tym nad "Daleko")
    far=pg.locator('#tfar').bounding_box()
    for x,y in [(far['x']+20,far['y']+20),(650,700),(650,760)]:
        pg.mouse.move(x,y,steps=8)
    print('po ruchu myszy   :',snap())
    # klik w inne miejsce = przesunięcie celu (na "Daleko")
    pg.mouse.move(far['x']+far['width']/2,far['y']+far['height']/2);pg.mouse.down();pg.mouse.up();pg.wait_for_timeout(200)
    print('po kliku gdzie indziej:',snap())
    # wróć na Cel i rzuć
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.up();pg.wait_for_timeout(200)
    print('znów na Cel      :',snap())
    pg.mouse.move(650,760,steps=5)
    pg.evaluate("if(!$('#cbSaveBox').hidden)$('#cbSaves').click()");pg.wait_for_function('cast&&!cast.busy',timeout=12000);pg.click('#cbAuto');pg.wait_for_function('cast&&!cast.busy&&cast.stage==="dmg"',timeout=12000);pg.click('#cbApply');pg.wait_for_timeout(300)
    print('HP po rzucie     :',pg.evaluate("S.tokens.map(t=>t.name+' '+t.sheet.hp)"),'locked:',pg.evaluate('aimLocked'),'castSpell:',pg.evaluate('castSpell'))
    # anuluj
    pg.evaluate("selectToken(S.tokens[0]);activateSpell(getSpell('fireball'))")
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.up();pg.wait_for_timeout(150)
    pg.click('#cbCancel');print('po Anuluj        :',snap(),'| celownik znów podąża za myszą:',end=' ')
    pg.mouse.move(far['x']+far['width']/2,far['y']+far['height']/2,steps=4);print(snap()['circle'])
    print('błędy:',errs)
    c.close()
