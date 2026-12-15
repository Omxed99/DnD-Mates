import tempfile
from playwright.sync_api import sync_playwright
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0].split("def newctx")[0])
STUB="class Peer{constructor(){this.h={};setTimeout(()=>this.h.open&&this.h.open('stol-test'),0)}on(e,f){this.h[e]=f}connect(){return{on(){} }}}"
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'],reduced_motion='reduce')
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'))
    pg=c.new_page();pg.goto(URL);pg.fill('#nick','MG');pg.click('#go');pg.wait_for_timeout(1000)
    r=pg.evaluate("""()=>{const out={};for(const s of [4,6,8,10,12,20]){const g=dieGeom(s),N=60000,cnt=g.F.map(()=>0);
      for(let i=0;i<N;i++){const M=randRot();let b=-2,bi=0;g.F.forEach((f,j)=>{const z=mulV(M,f.n)[2];if(z>b){b=z;bi=j}});cnt[bi]++}
      const e=N/g.F.length;out[s]={faces:g.F.length,chi:cnt.reduce((a,c)=>a+(c-e)*(c-e)/e,0),min:Math.min(...cnt)/e,max:Math.max(...cnt)/e}}return out}""")
    for s,v in r.items(): print(s,v)
    c.close()
