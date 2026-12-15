# Postacie graczy przy koncie: karta między sesjami (/table?pc=…), autozapis, wzięcie postaci do gry i aktualizacja z konta.
# Wymaga lokalnego serwera Workera (:8787, rejestracja otwarta) — uruchamia go table/test/run.sh.
import tempfile, json, re, time
from playwright.sync_api import sync_playwright
D = __import__('os').path.dirname(__import__('os').path.abspath(__file__))
STUB = re.search(r'STUB="""(.*?)"""', open(D + '/e2e52.py').read(), re.S).group(1)
B = 'http://localhost:8787'
ok = []; bad = []
def chk(n, c, i=''):
    (ok if c else bad).append(n); print(('  OK  ' if c else '  FAIL ') + n + ('' if c else '  -> ' + str(i)[:300]))
def page(c):
    pg = c.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); return pg
API = "async([m,p,b])=>{const r=await fetch(p,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return {s:r.status,j:await r.json().catch(()=>null)}}"
def api(pg, m, p, b=None): return pg.evaluate(API, [m, p, b])
def wait(fn, ms=15000, step=500):
    t = time.time()
    while time.time() - t < ms / 1000:
        v = fn()
        if v: return v
        time.sleep(step / 1000)
    return fn()
def wizard(pg):
    for i in range(14):
        if pg.evaluate("document.getElementById('pcWiz').hidden"): return True
        pg.evaluate("[...document.querySelectorAll('#wzBody select')].forEach(s=>{if(!s.value&&s.options.length>1){s.value=s.options[1].value;s.dispatchEvent(new Event('change'))}});0")
        pg.evaluate("(()=>{const i=document.querySelector('#wzBody input[type=text]');if(i&&!i.value){i.value='Ola Łuczniczka';i.dispatchEvent(new Event('input'))}})()")
        pg.wait_for_timeout(150)
        if pg.evaluate("document.getElementById('wzNext').disabled"):
            print('   kreator stoi na kroku', pg.evaluate("wz&&wz.step"), pg.evaluate("document.getElementById('wzBody').innerText.slice(0,200)")); return False
        pg.click('#wzNext'); pg.wait_for_timeout(300)
    return pg.evaluate("document.getElementById('pcWiz').hidden")

EMAIL = 'gracz%d@example.com' % int(time.time() * 1000)
with sync_playwright() as p:
    c = p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox'], viewport={'width': 1300, 'height': 850})
    c.route('**/peerjs*', lambda r: r.fulfill(body=STUB, content_type='application/javascript'))
    c.add_init_script("try{localStorage.setItem('gvSite','1');localStorage.setItem('lang','pl')}catch(e){}")
    pg = page(c); pg.goto(B + '/'); pg.wait_for_timeout(500)
    pg.evaluate("async(e)=>{const {pbkdfKey}=await import('/assets/kdf.js');const key=await pbkdfKey(e,'tajnehaslo1');const r=await fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,name:'Ola',key})});return r.status}", EMAIL)
    chk('zalogowany', api(pg, 'GET', '/api/me')['s'] == 200)

    print('== nowa postać między sesjami: /table?pc=new')
    pg.goto(B + '/table?pc=new'); pg.wait_for_timeout(2500)
    chk('tryb karty: bez ekranu startowego, z paskiem konta', not pg.is_visible('#start') and pg.is_visible('#pcBar'))
    chk('kreator postaci otwarty od razu', pg.evaluate("!document.getElementById('pcWiz').hidden"))
    chk('kreator przeszedł do końca', wizard(pg))
    cid = wait(lambda: (lambda r: r['j']['characters'][0]['id'] if r['j'] and r['j']['characters'] else None)(api(pg, 'GET', '/api/characters')))
    chk('postać zapisała się na koncie', bool(cid), cid)
    chk('adres zmienił się na ?pc=<id>', wait(lambda: pg.url.endswith('/table?pc=' + str(cid)), 6000), pg.url)
    tok = pg.evaluate("S.tokens[0].id"); name = pg.evaluate("S.tokens[0].name")
    lst = api(pg, 'GET', '/api/characters')['j']['characters'][0]
    chk('lista ma klasę i poziom', lst['summary']['lvl'] == 1 and lst['summary']['cls'] != '' and lst['tok'] == tok, lst)
    chk('bez pokoju (brak połączenia z serwerem pokoju)', pg.evaluate("!peer||!peer.open"))
    # zmiana na karcie → autozapis
    pg.evaluate("(()=>{const t=S.tokens[0];send({k:'sheet',id:t.id,sheet:Object.assign({},t.sheet,{hp:3})})})()")
    got = wait(lambda: (lambda r: r['j']['data']['tokens'][0]['sheet']['hp'] == 3)(api(pg, 'GET', '/api/characters/' + cid)), 12000)
    chk('zmiana PW zapisuje się na koncie', got)
    chk('pasek pokazuje „zapisano”', wait(lambda: 'zapisano' in pg.inner_text('#pcState'), 6000), pg.inner_text('#pcState'))
    pg.evaluate("(()=>{const t=S.tokens[0];const s=JSON.parse(JSON.stringify(t.sheet));s.info.classes[0].level=2;send({k:'sheet',id:t.id,sheet:s})})()")
    chk('awans widać na liście postaci', wait(lambda: api(pg, 'GET', '/api/characters')['j']['characters'][0]['summary']['lvl'] == 2, 12000))
    pg.reload(); pg.wait_for_timeout(2500)
    chk('po odświeżeniu: ta sama postać z kontem (PW 3, poziom 2)', pg.evaluate("S.tokens.length===1&&S.tokens[0].sheet.hp===3&&S.tokens[0].sheet.info.classes[0].level===2"), pg.evaluate("JSON.stringify(S.tokens.map(t=>[t.name,t.sheet.hp]))"))
    chk('karta postaci otwiera się sama', pg.evaluate("!document.getElementById('sheetModal').hidden"))
    chk('lokalna szybka gra nietknięta (tryb karty nie zapisuje stołu w przeglądarce)', pg.evaluate("typeof save==='function'&&save.toString().length<20"))

    print('== w sesji: weź postać do gry')
    host = page(c); host.goto(B + '/table'); host.wait_for_timeout(1500); host.fill('#nick', 'MG'); host.click('#go'); host.wait_for_timeout(1500)
    rid = host.evaluate('peer.id')
    pl = page(c); pl.goto(B + '/table#room=' + rid); pl.wait_for_timeout(1200); pl.fill('#nick', 'Ola'); pl.click('#go'); pl.wait_for_timeout(2000)
    chk('gracz ma przycisk „Moje postacie”', pl.is_visible('#bMyChars'))
    pl.click('#bMyChars'); pl.wait_for_timeout(1200)
    chk('lista postaci z konta', name in pl.inner_text('#pcDlg'), pl.inner_text('#pcDlg'))
    pl.click('#pcDlg .pcRow button'); pl.wait_for_timeout(1500)
    ht = host.evaluate(f"(t=>t?[t.owner,t.sheet.hp,t.sheet.info.classes[0].level]:null)(S.tokens.find(x=>x.id==='{tok}'))")
    chk('postać trafiła na stół MG jako postać gracza', ht == ['Ola', 3, 2], ht)
    # MG zmienia PW → zapis u gracza na koncie
    host.evaluate(f"(()=>{{const t=S.tokens.find(x=>x.id==='{tok}');send({{k:'sheet',id:t.id,sheet:Object.assign({{}},t.sheet,{{hp:1}})}})}})()")
    chk('stan z sesji trafia na konto gracza', wait(lambda: api(pl, 'GET', '/api/characters/' + cid)['j']['data']['tokens'][0]['sheet']['hp'] == 1, 14000))

    print('== awans między sesjami, potem aktualizacja przy stole')
    d = api(pl, 'GET', '/api/characters/' + cid)['j']['data']; d['tokens'][0]['sheet']['info']['classes'][0]['level'] = 3; d['tokens'][0]['sheet']['hp'] = 9
    api(pl, 'PUT', '/api/characters/' + cid, {'name': name, 'tok': tok, 'summary': {'cls': 'X 3', 'lvl': 3}, 'data': d})
    pl.reload(); pl.wait_for_timeout(1200); pl.fill('#nick', 'Ola'); pl.click('#go')
    chk('gracz widzi pytanie o różnicę wersji', wait(lambda: pl.is_visible('.pcLink'), 12000))
    hv = host.evaluate(f"S.tokens.find(x=>x.id==='{tok}').sheet.info.classes[0].level")
    chk('przed decyzją stół się nie zmienia (i konto nie jest nadpisywane)', hv == 2 and api(pl, 'GET', '/api/characters/' + cid)['j']['data']['tokens'][0]['sheet']['info']['classes'][0]['level'] == 3, hv)
    pl.click('.pcLink button.primary'); pl.wait_for_timeout(1500)
    ht = host.evaluate(f"(t=>[t.sheet.info.classes[0].level,t.sheet.hp,t.owner,t.x>0])(S.tokens.find(x=>x.id==='{tok}'))")
    chk('wersja z konta u MG (poziom 3, PW 9), pozycja i właściciel zostają', ht == [3, 9, 'Ola', True], ht)
    chk('… i u gracza', pl.evaluate(f"S.tokens.find(x=>x.id==='{tok}').sheet.info.classes[0].level") == 3)
    # zasada „za zgodą MG”
    host.evaluate("S.settings.rules=Object.assign({},S.settings.rules,{pccreate:'ask'});send({k:'settings',settings:S.settings});0")
    d['tokens'][0]['sheet']['info']['classes'][0]['level'] = 4
    api(pl, 'PUT', '/api/characters/' + cid, {'name': name, 'tok': tok, 'summary': {'cls': 'X 4', 'lvl': 4}, 'data': d})
    pl.click('#bMyChars'); pl.wait_for_timeout(1200)
    chk('postać przy stole: przycisk „Zaktualizuj z konta”', 'Zaktualizuj' in pl.inner_text('#pcDlg'))
    pl.click('#pcDlg .pcRow button'); pl.wait_for_timeout(1200)
    chk('MG dostaje pytanie o aktualizację', host.is_visible('.plAsk'))
    host.click('.plAsk button'); host.wait_for_timeout(800)
    chk('po zgodzie MG: poziom 4', host.evaluate(f"S.tokens.find(x=>x.id==='{tok}').sheet.info.classes[0].level") == 4)

    print('== strona „Moje kampanie”')
    pg.goto(B + '/campaigns'); pg.wait_for_timeout(1500)
    txt = pg.inner_text('#chars')
    chk('sekcja „Moje postacie” z kartą', name in txt and 'Otwórz kartę' in txt, txt)
    pg.click('#chars .camp a.primary'); pg.wait_for_url(re.compile(r'/table\?pc=h')); pg.wait_for_timeout(2500)
    chk('„Otwórz kartę” prowadzi do karty postaci', pg.evaluate("S.tokens.length===1&&S.tokens[0].sheet.info.classes[0].level===4"))
    errs = pg.errs + host.errs + pl.errs
    chk('bez błędów strony', not errs, errs[:3])
    c.close()
print('RESULT', len(ok), 'ok', len(bad), 'fail', bad)
