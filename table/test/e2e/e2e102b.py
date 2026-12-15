import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
STUB2=STUB.replace("constructor(){","constructor(...a){window.__pa=JSON.stringify(a);")
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB2,content_type='application/javascript'))
    pg=c.new_page();pg.goto(URL);pg.evaluate("localStorage.setItem('dmIce',JSON.stringify({urls:['turn:x.example:3478'],username:'u',credential:'p'}))")
    pg.reload();pg.fill('#nick','MG');pg.click('#go');pg.wait_for_timeout(800);print('host args',pg.evaluate("window.__pa"))
    p2=c.new_page();p2.goto(URL+'#room=stol-abc');p2.fill('#nick','Ola');p2.click('#go');p2.wait_for_timeout(800);print('player args',p2.evaluate("window.__pa"))
    c.close()
