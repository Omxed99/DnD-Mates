import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    pg.evaluate("window.__r=null;diceFx([{s:6},{s:6},{s:20},{s:8},{s:4},{s:10},{s:12},{s:100}],v=>v.reduce((a,b)=>a+b,0),'Test · emergent',v=>window.__r=v)")
    for i,t in enumerate([450,500,600,1500]):
        pg.wait_for_timeout(t);pg.screenshot(path=f'/tmp/hx{i}.png',clip={'x':150,'y':40,'width':900,'height':520})
    pg.wait_for_timeout(1500)
    print('results',pg.evaluate('window.__r'),'errs',errs)
    # forced replay: faces shown must match the values
    pg.evaluate("diceFx([{v:6,s:6},{v:20,s:20},{v:8,s:8},{v:73,s:100}],null,'replay')")
    pg.wait_for_timeout(4200);pg.screenshot(path='/tmp/hx_forced.png',clip={'x':150,'y':40,'width':900,'height':520})
    print('errs',errs)
    c.close()
