import tempfile,json
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl')}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(2000);pg.set_viewport_size({'width':1366,'height':900})
    pg.evaluate("rulesOpen()");pg.wait_for_timeout(200)
    print('tryby',pg.evaluate("[...document.querySelectorAll('.rpBtn')].map(b=>b.querySelector('b').textContent+(b.classList.contains('on')?'*':''))"))
    print('grupy',pg.evaluate("[...document.querySelectorAll('.rulesGrp summary')].map(s=>s.textContent)"))
    pg.screenshot(path='/tmp/rules.png')
    pg.evaluate("[...document.querySelectorAll('.rpBtn')][3].click()");pg.wait_for_timeout(400)
    print('po Lekka',pg.evaluate("[JSON.stringify(S.settings.rules),rm('diag'),rm('tsize'),[...document.querySelectorAll('.rpBtn')].findIndex(b=>b.classList.contains('on'))]"))
    pg.evaluate("const s=[...document.querySelectorAll('.rulesRow select')][0];s.value='euclid';s.dispatchEvent(new Event('change'))");pg.wait_for_timeout(400)
    print('po zmianie jednej',pg.evaluate("[rm('diag'),[...document.querySelectorAll('.rpBtn')].find(b=>b.classList.contains('on')).querySelector('b').textContent]"))
    print('zapis w kampanii',pg.evaluate("JSON.stringify(JSON.parse(JSON.stringify(S)).settings.rules)"))
    print('errs',errs);c.close()
