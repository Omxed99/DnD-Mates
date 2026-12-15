import tempfile,json,re
from playwright.sync_api import sync_playwright
src=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e166.py').read()
exec(src.split("with sync_playwright")[0])
D3STUB="""const log=[];let pend=null;window.__d3log=log;
export default {ready:async()=>true,setTheme(n){},finish(){if(pend){const p=pend;pend=null;p()}},clear(){},
 roll(dice,opts){log.push(JSON.parse(JSON.stringify(dice)));return new Promise(res=>{const done=()=>res(dice.map(d=>d.v));pend=done;setTimeout(()=>{if(pend===done){pend=null;done()}},120)})}};"""
with sync_playwright() as p:
    c=newctx(p);c.route('**/dice3d.js',lambda r:r.fulfill(body=D3STUB,content_type='application/javascript'))
    host=c.new_page();errs=[];host.on('pageerror',lambda e:errs.append('H:'+str(e)));host.on('dialog',lambda d:d.accept())
    host.goto(URL);host.fill('#nick','MG');host.click('#go');host.wait_for_timeout(1200);rid=host.evaluate('peer.id')
    pl=c.new_page();pl.on('pageerror',lambda e:errs.append('P:'+str(e)));pl.on('dialog',lambda d:d.accept())
    pl.goto(URL+'#room='+rid);pl.fill('#nick','Marek');pl.click('#go');pl.wait_for_timeout(1500)
    for pg in (host,pl):pg.wait_for_function("D3_ST==='ok'",timeout=8000)
    host.evaluate("d3Theme=()=>'emerald'");pl.evaluate("d3Theme=()=>'sapphire'")
    T="__d3log.at(-1)&&__d3log.at(-1).map(d=>d.theme||'-').join(',')"
    print('== rzut gracza')
    n=host.evaluate("__d3log.length");pl.evaluate("roll('2d6')");pl.wait_for_timeout(900)
    chk('gracz widzi swój rzut we własnym kolorze (bez nadpisania)',pl.evaluate(T)=='-,-',pl.evaluate(T))
    chk('MG widzi rzut Marka w jego kolorze (szafir)',host.evaluate("__d3log.length")==n+1 and host.evaluate(T)=='sapphire,sapphire',host.evaluate(T))
    chk('te same wyniki u MG i gracza',host.evaluate("__d3log.at(-1).map(d=>d.v)")==pl.evaluate("__d3log.at(-1).map(d=>d.v)"))
    print('== rzut MG')
    n=pl.evaluate("__d3log.length");host.evaluate("roll('1d20')");host.wait_for_timeout(900)
    chk('gracz widzi rzut MG w kolorze MG (szmaragd)',pl.evaluate("__d3log.length")==n+1 and pl.evaluate(T)=='emerald',pl.evaluate(T))
    chk('MG widzi swój rzut po swojemu',host.evaluate(T)=='-')
    print('== po rzucie')
    pl.evaluate("diceFx([{s:8,v:3}],null,'',()=>{})");pl.wait_for_timeout(400)
    chk('lokalny rzut po cudzym znów we własnym kolorze',pl.evaluate(T)=='-',pl.evaluate(T))
    host.evaluate("d3Theme=()=>'galaxy'");n=pl.evaluate("__d3log.length");host.evaluate("roll('1d12')");host.wait_for_timeout(900)
    chk('zmiana wyglądu u MG widoczna od następnego rzutu',pl.evaluate(T)=='galaxy',pl.evaluate(T))
    chk('nieznany wygląd z sieci ignorowany',pl.evaluate("(()=>{apply({k:'roll',who:'X',expr:'1d6',rolls:[4],total:4,dt:'<b>zly'});return __d3log.at(-1).map(d=>d.theme||'-').join(',')})()")=='-')
    chk('brak błędów',not errs,errs[:3])
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
