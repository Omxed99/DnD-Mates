import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    pg.evaluate("diceFx([...Array(8)].map(()=>({v:1+Math.floor(Math.random()*6),s:6})).concat([{v:17,s:20},{v:3,s:8},{v:12,s:12}]),48,'Test · Fireball')")
    for i,t in enumerate([250,500,500,600,1500]):
        pg.wait_for_timeout(t);pg.screenshot(path=f'/tmp/dice{i}.png',clip={'x':0,'y':60,'width':1200,'height':420})
    pg.wait_for_timeout(2500)
    print('hidden after',pg.evaluate("[$('#diceCv').style.display,$('#diceFx').hidden]"),'errs',errs)
    # perf: 24 dice frame time
    pg.evaluate("window.__f=0;(function t(){window.__f++;requestAnimationFrame(t)})();diceFx([...Array(24)].map(()=>({v:1+Math.floor(Math.random()*6),s:6})),80,'x')")
    pg.wait_for_timeout(2000);print('frames in 2s with 24 dice',pg.evaluate('window.__f'))
    c.close()
