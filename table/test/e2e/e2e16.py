import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1280,'height':720})
    print('aside parent',pg.evaluate("document.querySelector('aside').parentElement.tagName+'#'+document.querySelector('aside').parentElement.id"),
      'aside box',pg.evaluate("JSON.stringify(document.querySelector('aside').getBoundingClientRect())"),
      'log visible',pg.evaluate("$('#log').offsetParent!==null"),'errs',errs)
    pg.evaluate("send({k:'chat',who:'MG',text:'test chat'})");pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/layout.png')
    c.close()
