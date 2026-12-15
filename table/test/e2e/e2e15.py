import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    pg.evaluate("diceFx([{v:6,s:6},{v:73,s:100}],null,'replay')")
    for t in [300,600,900,1500,2500,3500]:
        pg.wait_for_timeout(t if t==300 else 600)
        print(t,pg.evaluate("(()=>{const cv=$('#diceCv'),d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<d.length;i+=40)if(d[i]>0)n++;return [cv.style.display,n]})()"))
    c.close()
