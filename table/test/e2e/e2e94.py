import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000);pg.set_viewport_size({'width':1000,'height':700})
    pg.evaluate("""const a=fxEl('fxBurst',200,200,{width:'160px',height:'160px',marginLeft:'-80px',marginTop:'-80px','--c':'#ff7a2a'});
      const b=fxEl('',450,200,{width:'160px',height:'160px',marginLeft:'-80px',marginTop:'-80px',borderRadius:'50%',background:'radial-gradient(circle,#ff7a2a,transparent 70%)'});
      const d=fxEl('',200,400,{width:'60px',height:'60px',background:'red'});""")
    pg.wait_for_timeout(200)
    print(pg.evaluate("[...document.querySelectorAll('.fxp')].map(e=>getComputedStyle(e).backgroundImage.slice(0,60)+' z'+getComputedStyle(e).zIndex)"))
    print(pg.evaluate("(()=>{const l=$('#fxLayer'),r=l.getBoundingClientRect();return [r.left,r.top,getComputedStyle(l).zIndex,getComputedStyle(l.parentElement).transform, l.parentElement.id]})()"))
    pg.screenshot(path='/tmp/a5.png')
    c.close()
