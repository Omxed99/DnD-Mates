import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(800);pg.click('#hTitle')
    g=pg.evaluate("S.grid")
    pg.evaluate(f"send({{k:'add',t:{{id:'big',name:'Big',color:'#f88',x:{g}*4,y:{g}*4,size:'Huge',sheet:{{hp:10,maxHp:10,ac:10}}}}}})");pg.wait_for_timeout(200)
    print('pola',pg.evaluate("tokPts(tokById('big')).length"))
    # strefa o promieniu 1 pola przy rogu (4,4): środek istoty (5.5,5.5) poza strefą, róg w środku
    print('strefa przy rogu',pg.evaluate(f"inZone({{sh:'circle',x:{g}*4.5,y:{g}*3.6,r:{g}*1}},tokById('big'))"),'daleko',pg.evaluate(f"inZone({{sh:'circle',x:{g}*0.5,y:{g}*0.5,r:{g}*1}},tokById('big'))"))
    print('errs',errs);c.close()
