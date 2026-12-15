import tempfile
from playwright.sync_api import sync_playwright
URL='http://localhost:8123/dnd-mates.html'
STUB="class Peer{constructor(){this.h={};setTimeout(()=>this.h.open&&this.h.open('stol-test'),0)}on(e,f){this.h[e]=f}connect(){return{on(){} }}}"
def newctx(p,d):
    c=p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'));return c
def start(c):
    pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.accept('Test-żeton') if d.type=='prompt' else d.accept())
    pg.goto(URL);pg.fill('#nick','MG');pg.click('#go');return pg,errs
with sync_playwright() as p:
    print('== A: czysty start, import, żeton, odświeżenie')
    d=tempfile.mkdtemp();c=newctx(p,d);pg,errs=start(c);pg.wait_for_timeout(1500)
    print(' isHost',pg.evaluate('isHost'),'err',errs)
    pg.click('#hTitle');pg.wait_for_timeout(400);pg.evaluate("$('#bTok').click()");pg.wait_for_timeout(300)
    print(' tokeny po + Żeton:',pg.evaluate('S.tokens.map(t=>t.name)'))
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../fixtures/sample-pack.json');pg.wait_for_timeout(800)
    print(' log:',pg.evaluate("[...document.querySelectorAll('#log .m')].map(m=>m.textContent).slice(-1)"))
    pg.wait_for_timeout(900)  # save debounce
    pg.reload();pg.fill('#nick','MG');pg.click('#go');pg.wait_for_timeout(1500)
    print(' po odświeżeniu: tokeny',pg.evaluate('S.tokens.map(t=>t.name)'),'katalog',pg.evaluate('[CAT.spells.length,CAT.monsters.length,CAT.feats.length]'))
    c.close()
    print('== B: stara karta (v2) trzyma bazę')
    c=newctx(p,tempfile.mkdtemp())
    old=c.new_page();old.goto('http://localhost:8123/sample-pack.json')
    old.evaluate("""()=>new Promise(ok=>{const r=indexedDB.open('stol-rpg',2);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('kv');d.createObjectStore('maps',{keyPath:'id'})};r.onsuccess=()=>{window.__old=r.result;ok()}})""")
    pg,errs=start(c);pg.wait_for_timeout(5000)
    print(' isHost',pg.evaluate('isHost'),'status:',pg.evaluate("document.querySelector('#status').textContent"),'err',errs)
    pg.click('#hTitle');pg.wait_for_timeout(400);pg.evaluate("$('#bTok').click()");pg.wait_for_timeout(300)
    print(' tokeny:',pg.evaluate('S.tokens.map(t=>t.name)'))
    print(' log:',pg.evaluate("[...document.querySelectorAll('#log .m')].map(m=>m.textContent)"))
    c.close()
