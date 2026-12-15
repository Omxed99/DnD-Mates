import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    pg.evaluate("diceFx([{v:6,s:6},{v:20,s:20},{v:8,s:8},{v:73,s:100},{v:3,s:4},{v:12,s:12},{v:10,s:10}],null,'replay')")
    pg.wait_for_timeout(2300);pg.screenshot(path='/tmp/hx_forced.png',clip={'x':250,'y':60,'width':700,'height':420})
    print('errs',errs);c.close()
