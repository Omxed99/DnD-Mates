import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
ok=[];bad=[]
def chk(n,c,i=''):
    (ok if c else bad).append(n);print(('  OK  ' if c else '  FAIL ')+n+('' if c else '  -> '+str(i)))
D3STUB="""const log=[];let pend=null;window.__d3log=log;
export default {ready:async()=>!window.__d3NoGL,setTheme(n){log.push(['theme',n])},finish(){if(pend){const p=pend;pend=null;p()}},clear(){},_selfTest(){},
 roll(dice,opts){log.push(['roll',JSON.parse(JSON.stringify(dice)),{label:opts.label,total:opts.total,imp:typeof opts.onImpact,area:typeof opts.area==='function'&&opts.area().width>0}]);if(window.__d3Fail)return Promise.reject(Error('x'));
  return new Promise(res=>{const done=()=>res(dice.map(d=>d.v));pend=done;setTimeout(()=>{if(pend===done){pend=null;done()}},window.__d3Delay||150)})}};"""
CALL="""([dice,total,label])=>new Promise(res=>{const t0=performance.now();diceFx(dice,total==='fn'?(v=>v.reduce((a,b)=>a+b,0)+3):total,label,v=>res({v,ms:performance.now()-t0}))})"""
def run(p,init=''):
    c=newctx(p,tempfile.mkdtemp());c.route('**/dice3d.js',lambda r:r.fulfill(body=D3STUB,content_type='application/javascript'))
    if init:c.add_init_script(init)
    pg,errs=start(c);pg.wait_for_timeout(600);return c,pg,errs
with sync_playwright() as p:
    print('== wczytanie modułu')
    c,pg,errs=run(p)
    pg.wait_for_function("D3_ST==='ok'",timeout=8000);chk('moduł 3D wczytuje się sam po starcie',True)
    chk('motyw kości ustawiony przy starcie',pg.evaluate("__d3log.some(x=>x[0]==='theme'&&x[1]==='ivory')"))
    print('== rzuty')
    r=pg.evaluate(CALL,[[{'s':20,'v':17},{'s':6,'v':4},{'s':100,'v':100}],'fn','Atak'])
    last=pg.evaluate("__d3log.filter(x=>x[0]==='roll').at(-1)")
    chk('wymuszone wyniki trafiają do 3D bez zmian',last[1]==[{'s':20,'v':17},{'s':6,'v':4},{'s':100,'v':100}],last)
    chk('suma z modyfikatorem i etykieta w podpisie',last[2]['total']==124 and last[2]['label']=='Atak',last[2])
    chk('dźwięk odbić podpięty, rzut ograniczony do mapy',last[2]['imp']=='function' and last[2]['area'] is True,last[2])
    chk('wynik wraca do stołu po zatrzymaniu kości',r['v']==[17,4,100] and r['ms']>=100,r)
    chk('kości 2D nie są rysowane przy rzucie 3D',pg.evaluate("!document.querySelector('#diceCv')||document.querySelector('#diceCv').style.display!=='block'"))
    rs=[pg.evaluate(CALL,[[{'s':12},{'s':4},{'s':10}],None,''])['v'] for _ in range(15)]
    sent=pg.evaluate("__d3log.filter(x=>x[0]==='roll').slice(-15).map(x=>x[1].map(d=>d.v))")
    chk('losowe wyniki: te same w 3D i w stole, w zakresie kości',sent==[x for x in rs] and all(1<=a<=12 and 1<=b<=4 and 1<=c2<=10 for a,b,c2 in rs),(rs[:3],sent[:3]))
    chk('bez sumy (null) podpis bez liczby',pg.evaluate("__d3log.filter(x=>x[0]==='roll').at(-1)[2].total")is None)
    n0=pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")
    r=pg.evaluate(CALL,[[{'s':3,'v':2}],None,'k3'])
    chk('kość spoza zestawu (k3): rzut 2D, wynik zachowany',r['v']==[2] and pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")==n0 and pg.evaluate("document.querySelector('#diceCv').style.display")=='block',r)
    r=pg.evaluate(CALL,[[{'s':6}]*25,None,''])
    chk('ponad 24 kości: rzut 2D',len(r['v'])==25 and pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")==n0)
    r=pg.evaluate(CALL,[[{'s':6,'v':9}],None,''])
    chk('wynik spoza zakresu kości: rzut 2D zamiast błędu',r['v']==[9] and pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")==n0,r)
    print('== nakładające się rzuty')
    r=pg.evaluate("""new Promise(res=>{window.__d3Delay=1500;const out=[];diceFx([{s:20,v:5}],null,'',v=>out.push(['a',v[0],performance.now()]));
      setTimeout(()=>diceFx([{s:20,v:11}],null,'',v=>{out.push(['b',v[0],performance.now()]);window.__d3Delay=0;res(out)}),200)})""")
    chk('drugi rzut kończy pierwszy od razu, oba wyniki dochodzą raz, w kolejności',[x[:2] for x in r]==[['a',5],['b',11]] and r[1][2]-r[0][2]>1000,r)
    print('== błąd modułu')
    r=pg.evaluate("window.__d3Fail=1;0") or pg.evaluate(CALL,[[{'s':8,'v':7}],None,'x'])
    chk('błąd 3D: ten sam wynik pokazany w 2D',r['v']==[7] and pg.evaluate("document.querySelector('#diceCv').style.display")=='block',r)
    pg.evaluate("window.__d3Fail=0")
    print('== ustawienia')
    pg.evaluate("lookOpen()");pg.wait_for_selector('#d3ModeSel')
    chk('ustawienia: wybór trybu i wyglądu kości',pg.evaluate("$('#d3ThemeSel').options.length")==9 and pg.evaluate("$('#d3ModeSel').value")=='on')
    pg.select_option('#d3ThemeSel','galaxy')
    chk('zmiana wyglądu od razu w module i zapamiętana',pg.evaluate("__d3log.at(-1)[0]==='theme'&&__d3log.at(-1)[1]==='galaxy'&&localStorage.getItem('gvDiceTheme')==='galaxy'"))
    pg.select_option('#d3ModeSel','off');n0=pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")
    r=pg.evaluate(CALL,[[{'s':20,'v':3}],None,''])
    chk('tryb 2D: rzut bez modułu 3D',r['v']==[3] and pg.evaluate("__d3log.filter(x=>x[0]==='roll').length")==n0)
    chk('ustawienia kości synchronizują się z kontem',pg.evaluate("PREF_KEYS.includes('gvDice3d')&&PREF_KEYS.includes('gvDiceTheme')"))
    pg.select_option('#d3ModeSel','on')
    chk('brak błędów strony',not errs,errs[:3]);c.close()
    print('== urządzenie bez WebGL2 / tryb wyłączony przy starcie')
    c,pg,errs=run(p,"window.__d3NoGL=1")
    pg.wait_for_function("D3_ST==='fail'",timeout=8000)
    r=pg.evaluate(CALL,[[{'s':20,'v':8}],None,''])
    chk('bez WebGL2: kości 2D',r['v']==[8] and pg.evaluate("document.querySelector('#diceCv').style.display")=='block')
    pg.evaluate("lookOpen()");pg.wait_for_selector('#d3ModeSel')
    chk('ustawienia mówią, że 3D nie działa na tym urządzeniu',pg.evaluate("[...$('#lookBox').querySelectorAll('.smd')].some(d=>/3D/.test(d.textContent))"))
    c.close()
    c,pg,errs=run(p,"localStorage.setItem('gvDice3d','off')");pg.wait_for_timeout(2600)
    chk('tryb 2D zapisany: moduł 3D w ogóle się nie wczytuje',pg.evaluate("D3_ST")=='idle' and pg.evaluate("typeof __d3log")=='undefined')
    chk('brak błędów strony',not errs,errs[:3]);c.close()
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
