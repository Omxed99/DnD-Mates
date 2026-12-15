import tempfile,sys
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000)
    pg.click('#hTitle');pg.wait_for_timeout(500)
    for i in range(60): pg.evaluate("say('Linia testowa '+Math.random(),'sys')")
    pg.evaluate("(typeof genMap==='function')&&0")
    for w,h in [(1366,600),(1280,480),(1536,700)]:
        pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(400)
        print(w,h,pg.evaluate('[document.documentElement.scrollHeight,document.body.scrollHeight]'),pg.evaluate("['#log','.dice','.expr','.chat','body','#app','main'].map(s=>{const e=document.querySelector(s);if(!e)return s+':none';const r=e.getBoundingClientRect();return s+':'+Math.round(r.top)+'-'+Math.round(r.bottom)})"))
        pg.screenshot(path=f'/tmp/lay{w}.png')
    print('sizes',pg.evaluate("[document.documentElement.scrollHeight,innerHeight]"));print(pg.evaluate("[...document.querySelectorAll('input')].filter(i=>i.offsetParent&&i.getBoundingClientRect().left>900&&(i.className=='expr'||i.className=='chat')).map(i=>(i.id||i.className)+'|'+i.placeholder+'|'+Math.round(i.getBoundingClientRect().top))"))
    print('errs',errs);c.close()
