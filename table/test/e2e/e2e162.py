import tempfile,json,re,time,urllib.request
from playwright.sync_api import sync_playwright
B='http://localhost:8787'
STUB="class Peer{constructor(id){this.id=id;this.open=false;this.h={};setTimeout(()=>{this.open=true;this.h.open&&this.h.open(id)},0)}on(e,f){this.h[e]=f;return this}connect(){return{on(){}}}destroy(){}}"
ok=[];bad=[]
def chk(name,cond,info=''):
    (ok if cond else bad).append(name);print(('  OK  ' if cond else '  FAIL ')+name+('' if cond else '  -> '+str(info)))
def ctx(p,site=True):
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
    c.route('**/peerjs*',lambda r:r.fulfill(body=STUB,content_type='application/javascript'))
    if site:c.add_init_script("try{localStorage.setItem('gvSite','1')}catch(e){}")
    return c
def page(c):
    pg=c.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)));pg.on('dialog',lambda d:d.accept());return pg
EMAIL='mg%d@example.com'%int(time.time()*1000)
with sync_playwright() as p:
    print('== strona tytułowa')
    c=ctx(p);pg=page(c)
    pg.goto(B+'/');pg.wait_for_selector('#bPlay')
    chk('hero ma przycisk otwarcia stołu',pg.is_visible('#bPlay'))
    pg.fill('#joinCode','abcd-efgh');pg.press('#joinCode','Enter');pg.wait_for_url(re.compile('/table'))
    chk('dołączenie kodem → /table#room=ABCD-EFGH',pg.url.endswith('/table#room=ABCD-EFGH'),pg.url)
    pg.wait_for_selector('#go');pg.wait_for_timeout(800)
    chk('gracz nie musi się logować (brak 🔒)','🔒' not in pg.evaluate("$('#go').textContent"),pg.evaluate("$('#go').textContent"))
    pg.goto(B+'/#room=WXYZ-2345');pg.wait_for_url(re.compile('/table#room=WXYZ-2345'))
    chk('stary link /#room= przekierowuje na stół',True)
    print('== stół bez logowania (MG)')
    pg.goto(B+'/table');pg.wait_for_selector('#go');pg.wait_for_timeout(800)
    chk('ekran startowy mówi o koncie MG','🔒' in pg.evaluate("$('#go').textContent"),pg.evaluate("$('#go').textContent"))
    pg.click('#go');pg.wait_for_url(re.compile(r'/\?login=1'))
    chk('kliknięcie → logowanie z powrotem na /table','next=%2Ftable' in pg.url,pg.url)
    pg.wait_for_selector('#authDlg[open]');chk('okno logowania otwarte',True)
    print('== rejestracja')
    pg.click('#authDlg .tabs button[data-m=register]')
    pg.fill('#aForm input[name=name]','Jan MG');pg.fill('#aForm input[name=email]',EMAIL)
    pg.fill('#aForm input[name=password]','tajne-haslo-123');pg.fill('#aForm input[name=password2]','tajne-haslo-123')
    pg.click('#aGo');pg.wait_for_url(re.compile('/table$'),timeout=20000);pg.wait_for_selector('#dmWho')
    chk('po rejestracji wraca na /table jako MG','Jan MG' in pg.inner_text('#dmWho'),pg.inner_text('#dmWho'))
    pg.click('#go');pg.wait_for_selector('#roomChip',timeout=8000);pg.wait_for_timeout(500)
    code=pg.inner_text('#roomChip').replace('🔑','').strip()
    chk('szybki stół: kod pokoju XXXX-XXXX',re.fullmatch(r'[A-Z2-9]{4}-[A-Z2-9]{4}',code),code)
    chk('link dla graczy = /table#room=KOD',pg.evaluate('roomLink()')==B+'/table#room='+code,pg.evaluate('roomLink()'))
    chk('SRD wczytane samo',pg.evaluate('CAT.monsters.length')>200,pg.evaluate('CAT.monsters.length'))
    pg.evaluate("S.tokens.push({id:'loc1',name:'Lokalny',x:50,y:50,color:'#fff'});save()");pg.wait_for_timeout(900)
    print('== kampanie')
    pg.goto(B+'/campaigns');pg.wait_for_selector('#main:not([hidden])')
    pg.fill('#newName','Kopalnia Phandelver');pg.press('#newName','Enter');pg.wait_for_selector('.camp')
    chk('kampania na liście','Kopalnia Phandelver' in pg.inner_text('#list'))
    cid=pg.get_attribute('.camp','data-id')
    pg.click('.camp a.primary');pg.wait_for_url(re.compile(r'/table\?c='));pg.wait_for_selector('#roomChip',timeout=15000);pg.wait_for_timeout(800)
    chk('stół z kampanii startuje sam (bez ekranu startowego)',pg.evaluate("!document.querySelector('#start')"))
    chk('nazwa kampanii w ustawieniach',pg.evaluate('S.settings.campName')=='Kopalnia Phandelver',pg.evaluate('S.settings.campName'))
    code1=pg.evaluate('S.settings.roomCode')
    chk('kampania ma własny kod pokoju',bool(re.fullmatch(r'[A-Z2-9]{4}-[A-Z2-9]{4}',code1 or '')) and code1 in pg.inner_text('#roomChip'),code1)
    chk('lokalny szybki stół nie wczytany do kampanii',pg.evaluate("!S.tokens.some(t=>t.id==='loc1')"))
    print('== zapis w chmurze bez treści paczek')
    pg.evaluate("""()=>{const m=CAT.monsters.find(x=>x.name==='Goblin Warrior')||CAT.monsters.find(x=>/goblin/i.test(x.name));window.__m=m;
      const mon=monSnap(m);mon.uses={'Nimble Escape':1};
      const info={classes:[{name:'fighter',level:3}],abilities:{str:16,dex:12,con:14,int:10,wis:10,cha:8},items:[]};
      const it=itemCatalog().find(i=>i.desc&&i.desc.length>40);window.__it=it;invAdd(info,it.id,1);info.items[0].note='od kowala';
      S.tokens.push({id:'g1',name:m.name,x:100,y:100,color:'#a33',sheet:{hp:5,maxHp:mon.hp||7,ac:mon.ac||12,resist:[],vulnerable:[],immune:[],spells:[],mon}});
      S.tokens.push({id:'pc1',name:'Bohater',x:150,y:100,color:'#7af',owner:'MG',sheet:{hp:20,maxHp:20,ac:16,resist:[],vulnerable:[],immune:[],spells:[],info}});
      const sp=CAT.spells.find(s=>s.name==='Fireball');window.__sp=sp;S.defs=S.defs||{};S.defs[sp.id]=sp;S.defs['homebrew-x']={id:'homebrew-x',name:'Mój czar',desc:'własny'};
      S.tokens.push({id:'ed1',name:'Zmieniony',x:200,y:100,color:'#a33',sheet:{hp:5,maxHp:7,ac:12,resist:[],vulnerable:[],immune:[],spells:[],mon:Object.assign(monSnap(m),{name:'Herszt goblinów',ac:17})}});
      save()}""")
    pg.wait_for_timeout(700)
    chk('autozapis zaplanowany (☁ zmiany)',pg.evaluate('CG.dirty'),pg.inner_text('#cgChip'))
    pg.evaluate('cgSave()');pg.wait_for_function('!CG.saving&&!CG.dirty',timeout=10000)
    chk('chip pokazuje „zapisano”','zapisano' in pg.inner_text('#cgChip') or 'saved' in pg.inner_text('#cgChip'),pg.inner_text('#cgChip'))
    raw=pg.evaluate("fetch('/api/campaigns/%s/data').then(r=>r.text())"%cid)
    mdesc=pg.evaluate("(__m.actions||[]).concat(__m.traits||[],__m.bonusActions||[]).map(a=>typeof a==='string'?a:a.desc).filter(d=>d&&d.length>25).map(d=>JSON.stringify(d).slice(1,-1))")
    chk('w chmurze brak opisów akcji potwora',mdesc and not any(d in raw for d in mdesc),mdesc[:1])
    chk('w chmurze brak opisu czaru z paczki',pg.evaluate('__sp.desc') not in raw)
    chk('w chmurze brak opisu przedmiotu z paczki',pg.evaluate('__it.desc') not in raw)
    d=json.loads(raw)
    g=[t for t in d['tokens'] if t['id']=='g1'][0]['sheet']['mon']
    chk('potwór zapisany jako odnośnik + stan (uses)',g.get('__ref') and g['__p'].get('uses')=={'Nimble Escape':1},g)
    chk('czar homebrew zostaje w całości, SRD jako odnośnik','homebrew-x' in d['defs'] and pg.evaluate('__sp.id') in d['__defRefs'],list(d.get('defs',{}).keys()))
    ed=[t for t in d['tokens'] if t['id']=='ed1'][0]['sheet']['mon']
    chk('zmiany MG w statblocku zapisane',ed['__p'].get('name')=='Herszt goblinów' and ed['__p'].get('ac')==17 and 'actions' not in ed['__p'],ed['__p'])
    print('== ponowne otwarcie')
    pg.reload();pg.wait_for_selector('#roomChip',timeout=15000);pg.wait_for_timeout(800)
    chk('ten sam kod pokoju po odświeżeniu',pg.evaluate('S.settings.roomCode')==code1 and pg.evaluate('peer.id')==code1,pg.evaluate('peer&&peer.id'))
    r=pg.evaluate("""()=>{const g=S.tokens.find(t=>t.id==='g1').sheet.mon,e=S.tokens.find(t=>t.id==='ed1').sheet.mon,pc=S.tokens.find(t=>t.id==='pc1').sheet.info.items[0];
      return{full:JSON.stringify(g.actions)===JSON.stringify(__m.actions),uses:g.uses,ename:e.name,eac:e.ac,eact:JSON.stringify(e.actions)===JSON.stringify(__m.actions),
        it:pc.desc===__it.desc&&pc.note==='od kowala'&&pc.ref===__it.id,sp:S.defs[__sp.id]&&S.defs[__sp.id].desc===__sp.desc,hb:S.defs['homebrew-x']&&S.defs['homebrew-x'].desc}}""".replace('__m','CAT.monsters.find(x=>x.id===S.tokens.find(t=>t.id==="g1").sheet.mon.id)').replace('__sp','CAT.spells.find(s=>s.name==="Fireball")').replace('__it','itemCatalog().find(i=>i.id===S.tokens.find(t=>t.id==="pc1").sheet.info.items[0].ref)'))
    chk('statblock odtworzony z paczki',r['full'] and r['uses']=={'Nimble Escape':1},r)
    chk('zmiany MG odtworzone',r['ename']=='Herszt goblinów' and r['eac']==17 and r['eact'],r)
    chk('przedmiot odtworzony (opis z paczki + notatka)',r['it'],r)
    chk('czary odtworzone (SRD + homebrew)',r['sp'] and r['hb']=='własny',r)
    print('== brakująca paczka')
    pg.evaluate("""()=>{clearTimeout(CG.t);CG.dirty=false;CG.ready=false;const d=JSON.parse(JSON.stringify(cgRedact(S)));d.tokens.push({id:'x1',name:'Obcy',x:10,y:10,sheet:{hp:30,maxHp:30,ac:15,mon:{__ref:'moja-paczka-smok',__p:{},__del:[],name:'Smok z mojej paczki',cr:'10',ac:18,hp:200,size:'Huge'}}});
      return fetch('/api/campaigns/%s/data',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(d)})}"""%cid)
    pg.reload();pg.wait_for_selector('#cgBox',timeout=15000)
    chk('ostrzeżenie o brakującej paczce','Smok z mojej paczki' in pg.inner_text('#cgBox'),pg.inner_text('#cgBox'))
    x=pg.evaluate("S.tokens.find(t=>t.id==='x1').sheet.mon")
    chk('zaślepka zachowuje nazwę i podstawy',x['name']=='Smok z mojej paczki' and x['ac']==18 and x.get('missing')==1,x)
    pg.evaluate("save()");pg.wait_for_timeout(600);pg.evaluate("CG.dirty=true");pg.evaluate('cgSave()');pg.wait_for_function('!CG.saving',timeout=10000)
    raw2=pg.evaluate("fetch('/api/campaigns/%s/data').then(r=>r.json())"%cid)
    x2=[t for t in raw2['tokens'] if t['id']=='x1'][0]['sheet']['mon']
    chk('zaślepka nie nadpisuje odnośnika przy zapisie',x2.get('__ref')=='moja-paczka-smok' or x2.get('id')=='moja-paczka-smok',x2)
    print('== lokalna gra nietknięta')
    loc=pg.evaluate("kvGet('campaign').then(s=>s&&s.tokens.map(t=>t.id))")
    chk('IndexedDB „campaign” = szybki stół, nie kampania',loc and 'loc1' in loc and 'g1' not in loc,loc)
    print('== cudza kampania')
    c2=ctx(p);p2=page(c2);p2.goto(B+'/table?c='+cid);p2.wait_for_timeout(1500)
    chk('niezalogowany nie wczytuje kampanii',p2.evaluate("!window.S||!S.tokens.some(t=>t.id==='g1')"))
    c2.close()
    errs=[e for e in pg.errs]
    chk('brak błędów strony',not errs,errs[:3])
    c.close()
print('RESULT',len(ok),'ok',len(bad),'fail',bad)
