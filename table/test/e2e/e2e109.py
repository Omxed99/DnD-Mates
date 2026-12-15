import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.set_viewport_size({'width':1400,'height':900});pg.wait_for_timeout(2000)
    pg.click('#hTitle');pg.wait_for_timeout(400)
    print('bar',pg.evaluate("[...$('#hdrTools').querySelectorAll(':scope > *, :scope > .host-only > *')].filter(e=>e.offsetParent).map(e=>e.textContent.trim().replace(/\\s+/g,' ').slice(0,25))"))
    for m in ['hmSess','hmData','hmChar']:
        pg.click(f'#{m} .hmBtn');pg.wait_for_timeout(250)
        print(m,pg.evaluate(f"[...$('#{m}')._p.children].map(e=>e.textContent.trim().replace(/\\s+/g,' ').slice(0,30))"))
        pg.screenshot(path=f'/tmp/v26_{m}.png')
    pg.click('#hmData .hmBtn');pg.wait_for_timeout(200);pg.evaluate("$('#bSun').click()");pg.wait_for_timeout(200)
    print('sun',pg.evaluate("S.settings.sun"),'closed',pg.evaluate("$('#hmData')._p.hidden"))
    pg.click('#hmData .hmBtn');pg.wait_for_timeout(200);pg.evaluate("$('#bPacks').click()");pg.wait_for_timeout(400);print('packs open',pg.evaluate("!!document.querySelector('#pkX')&&$('#pkX').offsetParent!==null"))
    pg.evaluate("$('.langSel').value='pl';$('.langSel').dispatchEvent(new Event('change'))");pg.wait_for_timeout(400)
    print('pl',pg.evaluate("[...document.querySelectorAll('.hmBtn')].map(b=>b.textContent.trim())"))
    print('errs',errs);c.close()
