import time,re
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e162.py').read().split("with sync_playwright")[0])
EMAIL='pw%d@example.com'%int(time.time()*1000)
REG="""async([e,pw])=>{const {pbkdfKey}=await import('/assets/kdf.js');const key=await pbkdfKey(e,pw);return (await fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,key,name:'Ola'})})).status}"""
LOGIN="""async([e,pw])=>{const {pbkdfKey}=await import('/assets/kdf.js');const key=await pbkdfKey(e,pw);return (await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,key})})).status}"""
def submit(pg,old,new):
    pg.fill('#passF input[name=old]',old);pg.fill('#passF input[name=nw]',new);pg.click('#passF button')
    pg.wait_for_function("document.querySelector('#passErr').textContent.length>0",timeout=20000);t=pg.inner_text('#passErr');pg.evaluate("document.querySelector('#passErr').textContent=''");return t
with sync_playwright() as p:
    c=ctx(p);pg=page(c);pg.goto(B+'/');pg.wait_for_selector('#bPlay')
    chk('rejestracja',pg.evaluate(REG,[EMAIL,'stare-haslo-1'])==200)
    c2=ctx(p);pg2=page(c2);pg2.goto(B+'/');pg2.wait_for_selector('#bPlay')
    chk('logowanie na drugim urządzeniu',pg2.evaluate(LOGIN,[EMAIL,'stare-haslo-1'])==200)
    pg.goto(B+'/campaigns');pg.wait_for_selector('#main:not([hidden])')
    chk('formularz zmiany hasła widoczny z polem „obecne hasło”',pg.is_visible('#passF') and pg.is_visible('#passF input[name=old]'))
    pg.fill('#passF input[name=old]','x');pg.fill('#passF input[name=nw]','krot');pg.click('#passF button');pg.wait_for_timeout(300)
    chk('za krótkie nowe hasło: formularz nie wysyła (min. 8 znaków)',pg.evaluate("!document.querySelector('#passF input[name=nw]').checkValidity()") and pg.inner_text('#passErr')=='',pg.inner_text('#passErr'))
    t=submit(pg,'zle-haslo-99','nowe-haslo-22');chk('złe obecne hasło: jasny komunikat','Obecne hasło' in t or 'current password' in t,t)
    t=submit(pg,'stare-haslo-1','nowe-haslo-22');chk('poprawna zmiana: komunikat o wylogowaniu innych urządzeń','zmienione' in t or 'changed' in t,t)
    pg.reload();pg.wait_for_selector('#main:not([hidden])');chk('to urządzenie zostaje zalogowane',pg.is_visible('#passF'))
    s2=pg2.evaluate("fetch('/api/me').then(r=>r.status)");chk('drugie urządzenie wylogowane',s2==401,s2)
    chk('stare hasło już nie działa',pg2.evaluate(LOGIN,[EMAIL,'stare-haslo-1'])==401)
    chk('nowe hasło działa',pg2.evaluate(LOGIN,[EMAIL,'nowe-haslo-22'])==200)
    chk('brak błędów strony',not pg.errs and not pg2.errs,pg.errs+pg2.errs)
    c.close();c2.close()
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
