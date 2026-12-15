import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    print('faces',pg.evaluate("[4,6,8,10,12,20,100].map(s=>s+':'+dieGeom(s).F.length+'/'+dieGeom(s).V.length)"))
    pg.evaluate("diceFx([{v:5,s:6},{v:3,s:6},{v:17,s:20},{v:8,s:8},{v:2,s:4},{v:10,s:10},{v:12,s:12},{v:6,s:6},{v:20,s:20},{v:1,s:6}],62,'Test · 3D')")
    for i,t in enumerate([300,350,400,500,1500]):
        pg.wait_for_timeout(t);pg.screenshot(path=f'/tmp/d3_{i}.png',clip={'x':100,'y':80,'width':800,'height':360})
    pg.wait_for_timeout(2500)
    print('hidden',pg.evaluate("[$('#diceCv').style.display,$('#diceFx').hidden]"),'errs',errs)
    pg.evaluate("window.__f=0;(function t(){window.__f++;requestAnimationFrame(t)})();diceFx([...Array(24)].map(()=>({v:1+Math.floor(Math.random()*20),s:20})),80,'x')")
    pg.wait_for_timeout(2000);print('frames in 2s, 24 d20',pg.evaluate('window.__f'))
    c.close()
