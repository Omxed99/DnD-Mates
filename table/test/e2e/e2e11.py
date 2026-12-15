import tempfile,json
from playwright.sync_api import sync_playwright
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0].split("def newctx")[0])
STUB="class Peer{constructor(){this.h={};setTimeout(()=>this.h.open&&this.h.open('stol-test'),0)}on(e,f){this.h[e]=f}connect(){return{on(){} }}}"
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'],reduced_motion='reduce')
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'))
    pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(URL);pg.fill('#nick','MG');pg.click('#go');pg.wait_for_timeout(1200)
    res=pg.evaluate("""()=>{const out={};
      for(const s of [4,6,8,10,12,20]){const N=s===20?1600:1000,cnt={};for(let i=0;i<N;i+=10){let got;diceFx([...Array(10)].map(()=>({s})),null,'',v=>got=v);(got||[]).forEach(v=>cnt[v]=(cnt[v]||0)+1)}out[s]=cnt}
      const h={};for(let i=0;i<60;i++){let got;diceFx([{s:100},{s:100},{s:100},{s:100},{s:100}].slice(0,5),null,'',v=>got=v);got.forEach(v=>{const b=v===100?'100':Math.floor((v-1)/25);h[b]=(h[b]||0)+1})}out.d100=h;return out}""")
    import math
    for s in [4,6,8,10,12,20]:
        cnt=res[str(s)];N=sum(cnt.values());e=N/s;chi=sum((cnt.get(str(k),0)-e)**2/e for k in range(1,s+1))
        print(f'd{s}: N={N} chi2={chi:.1f} (df={s-1}) min={min(cnt.get(str(k),0) for k in range(1,s+1))} max={max(cnt.values())} keys_ok={set(map(int,cnt))<=set(range(1,s+1))}')
    print('d100 bins',res['d100'])
    print('errs',errs)
    c.close()
