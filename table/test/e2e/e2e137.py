import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg=c.new_page();pg.set_viewport_size({'width':1857,'height':990});pg.goto(URL);pg.wait_for_timeout(1200)
    print(pg.evaluate("[...document.querySelectorAll('#start > div > *')].map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().width)+' '+getComputedStyle(e).boxSizing)"))
    print(pg.evaluate("$('#start > div').outerHTML.slice(0,1500)"))
    pg.screenshot(path='/tmp/start1.png');c.close()
