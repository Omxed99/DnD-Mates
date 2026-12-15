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
    pg.on('dialog',lambda d:d.accept())
    add=lambda *a,**k: pg.evaluate("send({k:'add',t:"+pc(*a,**k)+"})")
    add('cl','Kler','cleric',7,AB,items=LS);add('pa','Pal','paladin',11,AB,items=LS);add('rg','Łow','ranger',5,AB,items=LS,sub='Hunter');add('ro','Łotr','rogue',11,AB,items=LS.replace("props:['versatile']","props:['finesse']"))
    add('wz','Mag','wizard',10,AB,sub='Evoker');add('wl','Wl','warlock',5,AB,extra=",invocations:['agonizing-blast']");add('dr','Dru','druid',7,AB);add('so','Sor','sorcerer',6,AB,sub='Draconic Sorcery')
    add('ba','Barb','barbarian',11,"{str:16,dex:14,con:30,int:8,wis:10,cha:8}",items=LS)
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Ogre'))");pg.wait_for_timeout(300);og=pg.evaluate("S.tokens.find(t=>t.name==='Ogre').id")
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('cl',5,5);P('{og}',6,5);P('pa',7,5);P('rg',6,6);P('ro',5,6);P('ba',7,6);render()")
    ex=lambda who:pg.evaluate(f"(()=>{{const o=pcStrikeOpts(tokById('{who}'))[0];startStrike(tokById('{who}'),o);strikePick(tokById('{og}'));stRender();const r={{lab:[...document.querySelectorAll('#stPanel .stOpts label,#stPanel .stOpts small')].map(l=>l.textContent.trim()),ex:stExtraParts(tokById('{og}')).map(x=>x.n+'d'+x.s+' '+x.type)}};return r}})()")
    r=ex('cl');print('cleric',r);assert any('Divine Strike' in x for x in r['lab']) and '1d8 radiant' in r['ex']
    pg.evaluate("strikeClose()");r=ex('pa');print('paladin',r);assert '1d8 radiant' in r['ex']
    pg.evaluate("strikeClose()");r=ex('rg');print('ranger pełne PW',r);assert not any('Colossus' in x for x in r['lab'])
    pg.evaluate(f"strikeClose();tokById('{og}').sheet.hp-=5");r=ex('rg');print('ranger ranny cel',r);assert any('Colossus' in x for x in r['lab'])
    # trafienie i log
    pg.evaluate(f"strikeClose();const o=pcStrikeOpts(tokById('cl'))[0];startStrike(tokById('cl'),o);strikePick(tokById('{og}'));K.opt.hit=40;stRender();strikeRoll()");pg.wait_for_timeout(4500)
    print('log',pg.evaluate(L%3));assert 'Divine Strike' in ' '.join(pg.evaluate(L%3))
    pg.evaluate("try{strikeClose()}catch(e){}")
    # Cunning Strike
    pg.evaluate(f"const o=pcStrikeOpts(tokById('ro')).find(x=>x.fin)||pcStrikeOpts(tokById('ro'))[0];startStrike(tokById('ro'),o);strikePick(tokById('{og}'));K.sneak=true;stRender()")
    print('sneak przed',pg.evaluate("sneakInfo()"),pg.evaluate("[...document.querySelectorAll('#stPanel .stOpts label')].map(l=>l.textContent.trim()).filter(t=>/Cunning|Sneak/.test(t))"))
    pg.evaluate("K.cs=['trip','poison'];stRender()");sn=pg.evaluate("sneakInfo()");print('sneak po',sn);assert sn['n']==sn['full']-2
    pg.evaluate("K.opt.hit=40;strikeRoll()");pg.wait_for_timeout(4500);lg=' '.join(pg.evaluate(L%4));print('log ro',pg.evaluate(L%4));assert 'Cunning Strike' in lg
    pg.evaluate("try{strikeClose()}catch(e){}")
    # czary
    def cp(who,sid,slot):return pg.evaluate(f"(()=>{{selectToken(tokById('{who}'));return castParts(getSpell('{sid}'),{slot})}})()")
    pg.evaluate("const i=tokById('cl').sheet.info;i.cfo={cl7:'potent'};send({k:'sp',id:'cl',p:{info:i}})")
    print('sacred flame',cp('cl','sacred-flame',0));assert cp('cl','sacred-flame',0)[-1]=='3'
    print('fireball evoker',cp('wz','fireball',3));assert cp('wz','fireball',3)[-1]=='3'
    print('magic missile evoker (bez)',cp('wz','magic-missile',1))
    print('eldritch blast',cp('wl','eldritch-blast',0));assert cp('wl','eldritch-blast',0)[-1]=='2'
    print('produce flame druid',cp('dr','produce-flame',0))
    pg.evaluate("const i=tokById('so').sheet.info;i.cfo={aff:'fire'};send({k:'sp',id:'so',p:{info:i}})")
    print('fire bolt draconic',cp('so','fire-bolt',0),'ray of frost',cp('so','ray-of-frost',0))
    print('upDice',pg.evaluate("JSON.stringify(upDice(getSpell('fireball'),3,tokById('wz').sheet.info))"))
    # Foe Slayer / Precise Hunter
    add('r20','R20','ranger',20,AB)
    print('foe slayer',pg.evaluate("makeFx({c:'hex',n:'Hunter’s Mark',dm:'1d6',src:'r20'}).dm"));assert pg.evaluate("makeFx({c:'hex',n:'Hunter’s Mark',dm:'1d6',src:'r20'}).dm")=='1d10'
    pg.evaluate(f"addFx('{og}',{{c:'hex',n:'Hunter’s Mark',dm:'1d6',src:'r20'}})");pg.wait_for_timeout(200);print('precise',pg.evaluate(f"atkModeOf(tokById('r20'),tokById('{og}'),{{melee:true,dist:5}})"))
    # Relentless Rage
    pg.evaluate("send({k:'setting',key:'rules',val:{rrage:'auto'}})");pg.wait_for_timeout(100)
    pg.evaluate("addFx('ba',{c:'raging',n:'Rage'})");pg.wait_for_timeout(200);print('rage',pg.evaluate("!!cflags(tokById('ba')).rage"))
    pg.evaluate("dealDmg(tokById('ba'),tokById('ba').sheet.hp+3,'slashing')");pg.wait_for_timeout(800)
    hb=pg.evaluate("tokById('ba').sheet.hp");print('po relentless',hb,pg.evaluate(L%2));assert hb==22
    # Sorcerous Restoration
    pg.evaluate("const i=tokById('so').sheet.info;i.resUsed={sp:5};send({k:'sp',id:'so',p:{info:i}})");pg.wait_for_timeout(100)
    pg.evaluate("shortRestTok(tokById('so'))");pg.wait_for_timeout(300);print('SP used',pg.evaluate("tokById('so').sheet.info.resUsed.sp"),pg.evaluate(L%1));assert pg.evaluate("tokById('so').sheet.info.resUsed.sp")==2
    pg.evaluate("shortRestTok(tokById('so'))");pg.wait_for_timeout(300);assert pg.evaluate("tokById('so').sheet.info.resUsed.sp")==2
    # karta
    pg.evaluate("openSheetModal(tokById('cl'))");pg.wait_for_timeout(2500)
    kt=pg.evaluate("(()=>{const s=sdoc.querySelector('#pgCfo');return s&&s.textContent.slice(0,200)})()");print('karta',kt);assert kt and 'Blessed Strikes' in kt
    pg.evaluate("const s=[...sdoc.querySelectorAll('#pgCfo select')][0];s.value='strike';s.onchange()");pg.wait_for_timeout(300);print('cfo',pg.evaluate("JSON.stringify(smInfo.cfo)"),pg.evaluate("sdoc.querySelectorAll('#pgCfo select').length"))
    print('rules row',pg.evaluate("RULE_GROUPS[1][1].join(',')"))
    print('errs',errs);assert not errs
    print('OK')
