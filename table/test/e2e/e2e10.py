import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1200,'height':720})
    pg.evaluate("window.__cl=0;const oc=clack;window.clack=function(v,k){window.__cl++;};")
    pg.evaluate("diceFx([{v:5,s:6},{v:17,s:20},{v:8,s:8},{v:73,s:100},{v:100,s:100},{v:10,s:100}],0,'Test')")
    for i,t in enumerate([400,500,500,1800]):
        pg.wait_for_timeout(t);pg.screenshot(path=f'/tmp/tr{i}.png',clip={'x':100,'y':60,'width':1000,'height':440})
    print('clack events fired',pg.evaluate('window.__cl'),'errs',errs)
    print(pg.evaluate("[100,1,10,99,73].map(v=>{const t=Math.floor((v===100?0:v)/10)*10,u=(v===100?0:v)%10;return v+':'+(t===0?'00':t)+'+'+u+'='+((t+u)||100)})"))
    print('toggle',pg.evaluate("(()=>{$('#bSnd').click();const a=sndOn;$('#bSnd').click();return [a,sndOn,$('#bSnd').textContent]})()"))
    c.close()
