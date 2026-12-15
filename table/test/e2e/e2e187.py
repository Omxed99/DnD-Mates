import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
ok,bad=[],[]
def chk(n,c,info=''):
    (ok if c else bad).append(n);print(('  OK  ' if c else '  FAIL ')+n+('' if c else '  -> '+str(info)[:300]))
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(800)
    print('== kod pokoju szybkiego stołu')
    r=pg.evaluate("""(()=>{DM_NEED=true;localStorage.setItem('vttid','HPP6-7VS2');sessionStorage.removeItem('gvRoomTab');
      const calls=[];const _P=window.Peer;window.Peer=function(id){calls.push(id);return{id,on(){return this},destroy(){},reconnect(){}}};try{Peer=window.Peer}catch(e){}
      startHost();const a=calls[calls.length-1];startHost();const b=calls[calls.length-1];
      sessionStorage.removeItem('gvRoomTab');startHost();const c=calls[calls.length-1];window.Peer=_P;try{Peer=_P}catch(e){}return{a,b,c,ls:localStorage.getItem('vttid')}})()""")
    chk('nowe otwarcie stołu: nowy kod, nie stary z pamięci przeglądarki',r['a']!='HPP6-7VS2' and len(r['a'])==9,r)
    chk('odświeżenie w tej samej karcie: ten sam kod (link graczy działa)',r['b']==r['a'],r)
    chk('kolejne nowe otwarcie: znowu nowy kod',r['c']!=r['a'],r)
    print('== pokój innego konta')
    r=pg.evaluate("""(async()=>{const calls=[];const _P=window.Peer;window.Peer=function(id){calls.push(id);return{id,on(){return this},destroy(){},reconnect(){}}};try{Peer=window.Peer}catch(e){}
      peer={id:'HPP6-7VS2',destroy(){},destroyed:true};roomOwnedBox('HPP6-7VS2');await new Promise(r=>setTimeout(r,50));
      const box=!!document.querySelector('#cgBox');window.Peer=_P;try{Peer=_P}catch(e){}
      return{calls,box,tab:sessionStorage.getItem('gvRoomTab'),log:[...document.querySelectorAll('#log .m')].map(m=>m.innerText).slice(-2).join(' | ')}})()""")
    chk('szybki stół: sam zakłada nowy pokój, bez okienka',len(r['calls'])==1 and r['calls'][0]!='HPP6-7VS2' and not r['box'] and r['tab']==r['calls'][0],r)
    chk('czat podaje nowy kod',r['calls'] and r['calls'][0] in r['log'],r['log'])
    r=pg.evaluate("""(async()=>{CG.id='camp1';S.settings.roomCode='HPP6-7VS2';roomOwnedBox('HPP6-7VS2');await new Promise(r=>setTimeout(r,50));
      const b=document.querySelector('#cgBox');const t=b&&b.innerText;const btns=b?[...b.querySelectorAll('button')].map(x=>x.textContent):[];
      const calls=[];const _P=window.Peer;window.Peer=function(id){calls.push(id);return{id,on(){return this},destroy(){},reconnect(){}}};try{Peer=window.Peer}catch(e){}
      window.cgDirty=window.cgDirty||(()=>{});b&&b.querySelector('button.primary').click();await new Promise(r=>setTimeout(r,50));window.Peer=_P;try{Peer=_P}catch(e){}
      const out={t,btns,calls,code:S.settings.roomCode,dot:document.querySelector('#netDot')&&document.querySelector('#netDot').className};CG.id=null;return out})()""")
    chk('kampania: okienko z wyjaśnieniem i wyborem',r['t'] and 'HPP6-7VS2' in r['t'] and len(r['btns'])==3,r)
    chk('„Nowy kod pokoju”: nowy kod zapisany w kampanii',len(r['calls'])==1 and r['code']==r['calls'][0] and r['code']!='HPP6-7VS2',r)
    print('== nawigacja: nowe otwarcie vs odświeżenie')
    pg.evaluate("sessionStorage.setItem('gvRoomTab','ABCD-EFGH');0")
    pg.reload();pg.wait_for_timeout(1500)
    chk('odświeżenie strony zachowuje kod tej karty',pg.evaluate("sessionStorage.getItem('gvRoomTab')")=='ABCD-EFGH')
    u=pg.url;pg.goto('about:blank');pg.goto(u);pg.wait_for_timeout(1500)
    chk('ponowne otwarcie stołu w tej samej karcie: stary kod zapomniany',pg.evaluate("sessionStorage.getItem('gvRoomTab')") is None)
    chk('brak błędów',not errs,errs[:3]);c.close()
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
