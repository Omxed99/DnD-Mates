import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def pc(id,name,cls,lv,ab,extra='',spells='[]',items='[]',feats='[]',sub=''):
    return "{id:'%s',name:'%s',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:%s,saveProf:[],prof:3,level:%d,speed:30,skills:{},items:%s,feats:%s,spellAb:'wis',spellDc:14,spellAtk:6,slots:{max:[4,3,3,1,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}%s}}}"%(id,name,spells,cls,lv,sub,ab,lv,items,feats,extra)
AB="{str:16,dex:16,con:14,int:16,wis:16,cha:14}"
LS="[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1}]"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
W="[{uid:'ft',kind:'weapon',ref:'flame-tongue',name:'Flame Tongue (Longsword)',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1},{uid:'md',kind:'weapon',ref:'mace-of-disruption',name:'Mace of Disruption',equipped:true,cat:'simple',dice:'1d6',dtype:'bludgeoning',props:[],qty:1},{uid:'fb',kind:'weapon',ref:'frost-brand',name:'Frost Brand (Longsword)',equipped:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],qty:1},{uid:'sf',kind:'gear',name:'Staff of Frost',qty:1,desc:'This staff has 10 charges. While holding it, you can expend 1 or more of its charges to cast one of the following spells from it, using your spell save DC: Cone of Cold (5 charges), Fog Cloud (1 charge), Ice Storm (4 charges), or Wall of Ice (4 charges). The staff regains 1d6 + 4 expended charges daily at dawn.'},{uid:'cx',kind:'gear',name:'Odd Rod',qty:1,desc:'A rod that hums. The rod has 3 charges and regains all expended charges daily at dawn. As an action you can expend 1 charge to cast the Fireball spell (save DC 15) from it.'}]"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl')}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.on('dialog',lambda d:d.accept())
    pg.evaluate("send({k:'add',t:"+pc('fi','Wojo','fighter',5,AB,items=W)+"})")
    for nm in ['Ogre','Zombie']:
        pg.evaluate(f"addMonster(CAT.monsters.find(m=>m.name==='{nm}'))");pg.wait_for_timeout(200)
    og=pg.evaluate("S.tokens.find(t=>t.name==='Ogre').id");zb=pg.evaluate("S.tokens.find(t=>t.name==='Zombie').id")
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('fi',5,5);P('{og}',6,5);P('{zb}',5,6);render()")
    def ex(wn,tg,pre=''):
        return pg.evaluate(f"(()=>{{try{{strikeClose()}}catch(e){{}};const o=pcStrikeOpts(tokById('fi')).find(x=>x.name.startsWith('{wn}'));startStrike(tokById('fi'),o);strikePick(tokById('{tg}'));{pre}stRender();return {{lab:[...document.querySelectorAll('#stPanel .stOpts label,#stPanel .stOpts small')].map(l=>l.textContent.trim()),ex:stExtraParts(tokById('{tg}')).map(x=>x.n+'d'+x.s+' '+x.type)}}}})()")
    r=ex('Flame',og);print('flame off',r);assert any('Flame' in x for x in r['lab']) and not r['ex']
    r=ex('Flame',og,"K.wxOn=true;");print('flame on',r);assert '2d6 fire' in r['ex']
    r=ex('Mace',og);print('mace vs ogre',r);assert not r['ex']
    r=ex('Mace',zb);print('mace vs zombie',r);assert '2d6 radiant' in r['ex']
    r=ex('Frost',og);print('frost',r);assert '1d6 cold' in r['ex']
    pg.evaluate("try{strikeClose()}catch(e){}")
    print('charges staff',pg.evaluate("JSON.stringify(chargeOf(tokById('fi').sheet.info.items.find(i=>i.uid==='sf')))"))
    print('charges rod',pg.evaluate("JSON.stringify(chargeOf(tokById('fi').sheet.info.items.find(i=>i.uid==='cx')))"))
    st=pg.evaluate("chargeOf(tokById('fi').sheet.info.items.find(i=>i.uid==='sf'))");assert st['max']==10 and len(st['c']['spells'])==4
    # karta
    pg.evaluate("openSheetModal(tokById('fi'))");pg.wait_for_timeout(2500)
    print('stat',pg.evaluate("(sdoc.querySelector('#pgStat')||{}).textContent"))
    print('bio',pg.evaluate("!!sdoc.querySelector('#pgBio')"),pg.evaluate("sdoc.querySelectorAll('#pgBio textarea').length"))
    print('item buttons',pg.evaluate("[...sdoc.querySelectorAll('.pgCharge .pgUse')].map(b=>b.textContent)"))
    pg.evaluate("sdoc.querySelector('#pgStat .pgHi').click()");pg.wait_for_timeout(1500);print('hi',pg.evaluate("tokById('fi').sheet.hi"),pg.evaluate("sdoc.querySelector('#pgStat .pgHi').className"));assert pg.evaluate("tokById('fi').sheet.hi")==1
    pg.evaluate("const s=sdoc.querySelector('#pgStat .pgCondAdd');s.value='poisoned';s.onchange()");pg.wait_for_timeout(1500)
    print('cond',pg.evaluate("fxOf(tokById('fi')).map(f=>f.c)"),pg.evaluate("[...sdoc.querySelectorAll('#pgStat .pgCond')].map(x=>x.textContent)"));assert 'poisoned' in pg.evaluate("fxOf(tokById('fi')).map(f=>f.c)")
    pg.evaluate("const s=sdoc.querySelector('#pgStat .pgCondAdd');s.value='exhaustion';s.onchange()");pg.wait_for_timeout(1200)
    pg.evaluate("const s=sdoc.querySelector('#pgStat .pgCondAdd');s.value='exhaustion';s.onchange()");pg.wait_for_timeout(1200);print('exh',pg.evaluate("exhLv(tokById('fi'))"));assert pg.evaluate("exhLv(tokById('fi'))")==2
    pg.evaluate("sdoc.querySelector('#pgStat .pgCond button').click()");pg.wait_for_timeout(1200);print('po usunięciu',pg.evaluate("fxOf(tokById('fi')).map(f=>f.c)"))
    pg.evaluate("const ta=sdoc.querySelector('#pgBio textarea');ta.value='Wysoki, blizna';ta.oninput()");pg.wait_for_timeout(1500);print('bio save',pg.evaluate("JSON.stringify(tokById('fi').sheet.info.bio)"))
    # 0 PW -> rzuty śmierci
    pg.evaluate("dealDmg(tokById('fi'),tokById('fi').sheet.hp,'slashing')");pg.wait_for_timeout(1800)
    print('death',pg.evaluate("(sdoc.querySelector('#pgStat .pgDeath')||{}).textContent"))
    pg.evaluate("sdoc.querySelectorAll('#pgStat .pips.bad button')[1].click()");pg.wait_for_timeout(1200);print('death obj',pg.evaluate("JSON.stringify(tokById('fi').sheet.death)"));assert pg.evaluate("tokById('fi').sheet.death.f")==2
    # użycie ładunku z różdżki z opisu
    pg.evaluate("const b=[...sdoc.querySelectorAll('.pgCharge .pgUse')].find(b=>/Fireball/.test(b.textContent));b.click()");pg.wait_for_timeout(1500)
    print('rod after',pg.evaluate("tokById('fi').sheet.info.items.find(i=>i.uid==='cx').ch"),pg.evaluate(L%1))
    print('errs',errs);assert not errs
    print('OK')
