import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000);pg.set_viewport_size({'width':1366,'height':768})
    pg.click('#hTitle');pg.wait_for_timeout(500);pg.evaluate("$('#bDm').click()");pg.wait_for_timeout(1500)
    print(pg.evaluate("[...$('#dmPanel').children].map(e=>e.tagName+(e.id?'#'+e.id:'')+(e.className?'.'+e.className:'')+':'+(e.tagName==='H4'?e.textContent:(e.textContent||'').slice(0,25)))"))
    print('h',pg.evaluate("$('#dmPanel').scrollHeight"))
    pg.screenshot(path='/tmp/dm1.png')
    print(pg.evaluate("[...document.querySelectorAll('#dmPanel details.dmSec')].map(d=>d.dataset.tab+':'+d.dataset.k+':'+d.hidden)"))
    pg.click('.dmTabs [data-t=map]');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/dm2.png')
    pg.click('.dmTabs [data-t=camp]');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/dm3.png')
    pg.click('.dmTabs [data-t=play]');pg.wait_for_timeout(200);pg.evaluate("render();dmRefresh()");pg.wait_for_timeout(800);print('after refresh',pg.evaluate("document.querySelectorAll('#dmPanel details.dmSec').length"),pg.evaluate("[...document.querySelectorAll('#dmPanel h4')].filter(h=>h.parentElement.tagName!=='SUMMARY').length"))
    print('errs',errs);c.close()
