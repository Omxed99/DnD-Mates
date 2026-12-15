# Kopie na stronie „Moje kampanie”: poprzednie wersje (przywracanie), pobranie kopii wszystkiego i wczytanie jej z pliku.
# Wymaga lokalnego serwera Workera (:8787) — uruchamia go table/test/run.sh.
import tempfile, json, time
from playwright.sync_api import sync_playwright
B = 'http://localhost:8787'
ok = []; bad = []
def chk(n, c, i=''):
    (ok if c else bad).append(n); print(('  OK  ' if c else '  FAIL ') + n + ('' if c else '  -> ' + str(i)[:300]))
API = "async([m,p,b])=>{const r=await fetch(p,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return {s:r.status,j:await r.json().catch(()=>null)}}"
EMAIL = 'kopia%d@example.com' % int(time.time() * 1000)
with sync_playwright() as p:
    br = p.chromium.launch(); c = br.new_context(accept_downloads=True); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto(B + '/'); pg.evaluate("localStorage.setItem('lang','pl')")
    pg.evaluate("async(e)=>{const {pbkdfKey}=await import('/assets/kdf.js');const key=await pbkdfKey(e,'tajnehaslo1');await fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,name:'Ola',key})})}", EMAIL)
    cid = pg.evaluate(API, ['POST', '/api/campaigns', {'name': 'Smoki'}])['j']['campaign']['id']
    pg.evaluate(API, ['PUT', f'/api/campaigns/{cid}/data', {'tokens': [], 'n': 1}])
    pg.evaluate(API, ['PUT', f'/api/campaigns/{cid}/data', {'tokens': [], 'n': 2}])
    hid = pg.evaluate(API, ['POST', '/api/characters', {'name': 'Aria', 'tok': 't1', 'summary': {'cls': 'Fighter 3', 'lvl': 3}}])['j']['character']['id']
    pg.evaluate(API, ['PUT', '/api/characters/' + hid, {'name': 'Aria', 'tok': 't1', 'data': {'tokens': [{'id': 't1', 'name': 'Aria'}]}}])
    pg.goto(B + '/campaigns'); pg.wait_for_timeout(1200)
    print('== poprzednie wersje')
    pg.click('#list .camp [data-a=ver]'); pg.wait_for_timeout(600)
    chk('okno kopii z jedną wersją', pg.is_visible('#verDlg') and pg.locator('#verL .invItem').count() == 1, pg.inner_text('#verDlg'))
    pg.screenshot(path='/tmp/bk1.png')
    pg.click('#verL .invItem button'); pg.wait_for_timeout(800)
    chk('przywrócono wersję sprzed zapisu', pg.evaluate(API, ['GET', f'/api/campaigns/{cid}/data'])['j']['n'] == 1)
    chk('poprzedni stan odłożony (2 wersje)', len(pg.evaluate(API, ['GET', f'/api/campaigns/{cid}/versions'])['j']['versions']) == 2)
    pg.click('#chars .camp [data-a=ver]'); pg.wait_for_timeout(600)
    chk('postać: okno kopii (jeszcze bez wersji)', 'Nie ma jeszcze kopii' in pg.inner_text('#verDlg'))
    pg.click('#verX')
    print('== kopia wszystkiego')
    with pg.expect_download() as di: pg.click('a[href="/api/backup"]')
    path = tempfile.mktemp(suffix='.json'); di.value.save_as(path); bk = json.load(open(path))
    chk('pobrany plik ma kampanię i postać', bk['goblinvtt'] == 'backup' and bk['campaigns'][0]['name'] == 'Smoki' and bk['characters'][0]['name'] == 'Aria', bk)
    chk('nazwa pliku z datą', di.value.suggested_filename.startswith('goblinvtt-kopia-'), di.value.suggested_filename)
    pg.evaluate(API, ['DELETE', '/api/characters/' + hid])
    pg.set_input_files('#bkFile', path); pg.wait_for_timeout(2000)
    cs = pg.evaluate(API, ['GET', '/api/campaigns'])['j']['campaigns']; hs = pg.evaluate(API, ['GET', '/api/characters'])['j']['characters']
    chk('wczytanie: kampania jako „(kopia)” z danymi', any(x['name'] == 'Smoki (kopia)' for x in cs), [x['name'] for x in cs])
    chk('wczytanie: usunięta postać wróciła', len(hs) == 1 and hs[0]['name'] == 'Aria' and hs[0]['tok'] == 't1', hs)
    kid = next(x['id'] for x in cs if x['name'] == 'Smoki (kopia)')
    chk('dane kampanii z kopii', pg.evaluate(API, ['GET', f'/api/campaigns/{kid}/data'])['j']['n'] == 1)
    pg.set_input_files('#bkFile', path); pg.wait_for_timeout(2000)
    chk('ponowne wczytanie nie dubluje postaci', len(pg.evaluate(API, ['GET', '/api/characters'])['j']['characters']) == 1)
    chk('bez błędów strony', not errs, errs)
    br.close()
print('RESULT', len(ok), 'ok', len(bad), 'fail', bad)
