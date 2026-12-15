import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def pc(id,name,cls,lv,ab,extra='',spells='[]',items='[]',feats='[]',sub=''):
    return "{id:'%s',name:'%s',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:%s,saveProf:[],prof:3,level:%d,speed:30,skills:{},items:%s,feats:%s,spellAb:'wis',spellDc:14,spellAtk:6,slots:{max:[4,3,3,1,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}%s}}}"%(id,name,spells,cls,lv,sub,ab,lv,items,feats,extra)
AB="{str:16,dex:16,con:14,int:16,wis:16,cha:14}"
LS="[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1}]"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl')}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    add=lambda *a,**k: pg.evaluate("send({k:'add',t:"+pc(*a,**k)+"})")
    SP="[{uid:'sp1',kind:'weapon',name:'Spear',equipped:true,cat:'simple',dice:'1d6',vers:'1d8',dtype:'piercing',props:['thrown','versatile'],qty:1}]"
    add('so','Sor','sorcerer',5,AB,spells="['chromatic-orb']");add('ft','Wojo','fighter',5,AB,items=SP,feats="['polearm-master','boon-combat-prowess']")
    for nm in ['Ogre','Zombie','Goblin Warrior']:
        pg.evaluate(f"addMonster(CAT.monsters.find(m=>m.name==='{nm}'))");pg.wait_for_timeout(150)
    ids=pg.evaluate("S.tokens.filter(t=>t.sheet.mon).map(t=>t.id)");a,b,cc=ids
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('so',2,5);P('{a}',7,5);P('{b}',9,5);P('{cc}',20,5);P('ft',12,12);render()")
    # --- Chromatic Orb: wymuszony dublet ---
    pg.evaluate(f"selectToken(tokById('so'));CHROM_T=0;")
    pg.evaluate("const _r=Math.random;window.__rig=1")
    pg.evaluate(f"(()=>{{selectToken(tokById('so'));activateSpell(getSpell('chromatic-orb'))}})()");pg.wait_for_timeout(500)
    tp=pg.evaluate("!!$('#typePick')");print('typePick',tp)
    if tp: pg.evaluate("$('#typePick button').click()");pg.wait_for_timeout(300)
    pg.evaluate(f"addTarget(tokById('{a}'));acceptTargets()");pg.wait_for_timeout(300)
    # ręcznie ustaw wynik ataku i obrażenia z dubletem
    pg.evaluate("cast.entries[0].out='hit';cast.entries[0].r=15;cast.entries[0].m=5;cast.entries[0].ac=11;cast.attacked=true;cast.stage='dmg';cast.entries[0].dice=[{v:4,s:8},{v:4,s:8},{v:2,s:8}];cast.entries[0].flat=0;cast.dice=cast.entries[0].dice;renderCast()")
    pg.evaluate("finalizeCast()");pg.wait_for_timeout(1500)
    box=pg.evaluate("($('#orbLeap')||{}).textContent");print('orb box',box);assert box and 'Zombie' in box and 'Goblin' not in box
    pg.evaluate("[...document.querySelectorAll('#orbLeap button')].find(b=>/Zombie/.test(b.textContent)).click()");pg.wait_for_timeout(6000)
    print('log',pg.evaluate(L%4));assert any('przeskok' in x for x in pg.evaluate(L%4))
    # --- Reactive Strike ---
    pg.evaluate(f"cbSend(Object.assign({{}},S.combat,{{l:[{{id:'ft',i:20}},{{id:'{cc}',i:5}},{{id:'so',i:3}}],started:true,t:0,r:1}}))");pg.wait_for_timeout(500)
    pg.evaluate(f"const t=tokById('{cc}');const prev={{x:t.x,y:t.y}};t.x=13*S.grid;t.y=12*S.grid;oaCheck(t,prev)");pg.wait_for_timeout(300)
    print('pam',pg.evaluate("($('#pamBox')||{}).textContent"));assert pg.evaluate("!!$('#pamBox')")
    pg.evaluate("$('#pamBox button.primary').click()");pg.wait_for_timeout(300);print('strike uses',pg.evaluate("K&&K.uses"),pg.evaluate("K&&K.opt.name"));pg.evaluate("strikeClose()")
    # --- Combat Prowess ---
    print('cp offer',pg.evaluate(f"(()=>{{let got=null;const r=hiOffer(tokById('ft'),tokById('{cc}'),[3],'n',5,{{melee:true}},v=>got=v);return [r]}})()"))
    pg.wait_for_timeout(200);print('cp econ',pg.evaluate("tokById('ft').sheet.econ.cp"),pg.evaluate(L%1))
    # --- Tactical Mind ---
    pg.evaluate("openSheetModal(tokById('ft'))");pg.wait_for_timeout(2500)
    pg.evaluate("pgRoll('Siła test','1d20+3','',{kind:'check',ab:'str'})");pg.wait_for_timeout(3500)
    print('tm',pg.evaluate("($('#tmBox')||{}).textContent"));assert pg.evaluate("!!$('#tmBox')")
    pg.evaluate("$('#tmBox button.primary').click()");pg.wait_for_timeout(3500);pg.evaluate("$('#tmBox button.primary').click()");pg.wait_for_timeout(500)
    print('sw used',pg.evaluate("tokById('ft').sheet.info.resUsed"),pg.evaluate(L%2))
    # --- karta Cechy ---
    print('ftBar',pg.evaluate("!!sdoc.querySelector('#ftBar')"),pg.evaluate("sdoc.querySelectorAll('#pgFeat>section.pgCard').length"))
    pg.evaluate("const i=sdoc.querySelector('#ftBar input');i.value='polearm';i.oninput()");pg.wait_for_timeout(200)
    vis=pg.evaluate("[...sdoc.querySelectorAll('#pgFeat>section.pgCard')].filter(s=>!s.hidden).map(s=>(s.querySelector('h3')||{}).textContent)");print('po filtrze',vis);assert vis
    pg.evaluate("const i=sdoc.querySelector('#ftBar input');i.value='';i.oninput();sdoc.querySelector('#ftBar button').click()");pg.wait_for_timeout(200)
    print('zwinięte',pg.evaluate("sdoc.querySelectorAll('#pgFeat>section.ftFold').length"))
    print('boons res',pg.evaluate("resDefs(tokById('ft').sheet.info).map(d=>d.id).join(',')"))
    print('errs',errs);assert not errs
    print('OK')
