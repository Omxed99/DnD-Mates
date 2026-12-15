import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def pc(id,name,cls,lv,ab,extra='',spells='[]',items='[]',feats='[]',sub=''):
    return "{id:'%s',name:'%s',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:%s,saveProf:[],prof:3,level:%d,speed:30,skills:{},items:%s,feats:%s,spellAb:'wis',spellDc:14,spellAtk:6,slots:{max:[4,3,3,1,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}%s}}}"%(id,name,spells,cls,lv,sub,ab,lv,items,feats,extra)
AB="{str:16,dex:16,con:14,int:16,wis:16,cha:14}"
LS="[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1}]"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.on('dialog',lambda d:d.accept())
    for t in [pc('pa','Ser Bran','paladin',5,AB,spells="['searing-smite','shining-smite','divine-favor','magic-weapon']",items=LS,feats="['dueling']"),
              pc('cl','Aria','cleric',7,AB,spells="['aid','death-ward','warding-bond','stoneskin','dispel-magic','cure-wounds']",sub='Life Domain'),
              pc('ro','Lis','rogue',7,AB),pc('ba','Grom','barbarian',9,AB,items=LS),pc('wz','Ozz','wizard',5,AB,spells="['misty-step','fire-bolt']",sub='Evoker'),pc('so','Ida','sorcerer',3,AB)]:
        pg.evaluate(f"send({{k:'add',defs:defsFor({spells if False else '[]'}),t:{t}}})")
    pg.evaluate("send({k:'add',defs:defsFor(['searing-smite','shining-smite','divine-favor','magic-weapon','aid','death-ward','warding-bond','stoneskin','dispel-magic','cure-wounds','misty-step','fire-bolt','counterspell']),t:{id:'zz',name:'x',x:0,y:0,color:'#000'}})")
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Archmage'))");pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Ogre'))");pg.wait_for_timeout(300)
    am=pg.evaluate("S.tokens.find(t=>t.name==='Archmage').id");og=pg.evaluate("S.tokens.find(t=>t.name==='Ogre').id")
    print('archmage knows cs',pg.evaluate(f"knowsCS(tokById('{am}'))"))
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('pa',5,5);P('{og}',6,5);P('cl',4,5);P('ro',3,3);P('ba',8,8);P('wz',2,8);P('so',2,10);P('{am}',6,10);P('zz',30,30);render()")
    # Aid
    pg.evaluate("applyRiders({sid:'aid',cid:'cl',ids:['pa','ro'],slot:3})");pg.wait_for_timeout(300)
    print('aid',pg.evaluate("[tokById('pa').sheet.maxHp,tokById('pa').sheet.hp,fxOf(tokById('pa')).map(f=>f.n)]"))
    pg.evaluate("const t=tokById('ro');send({k:'sp',id:'ro',p:{fx:fxOf(t).filter(f=>!f.aid)}})");pg.wait_for_timeout(200);print('aid removed',pg.evaluate("[tokById('ro').sheet.maxHp,tokById('ro').sheet.hp]"))
    # Stoneskin + Dispel
    pg.evaluate("applyRiders({sid:'stoneskin',cid:'cl',ids:['ro'],slot:4,conc:true})");pg.wait_for_timeout(200)
    print('stoneskin',pg.evaluate("resistAdjust(tokById('ro').sheet,'slashing',10)"))
    pg.evaluate("applyRiders({sid:'dispel-magic',cid:'cl',ids:['ro'],slot:3})");pg.wait_for_timeout(300)
    print('dispel',pg.evaluate("fxOf(tokById('ro')).map(f=>f.n)"),pg.evaluate(L%1))
    # Death Ward
    pg.evaluate("applyRiders({sid:'death-ward',cid:'cl',ids:['ro'],slot:4})");pg.wait_for_timeout(200)
    pg.evaluate(f"send({{k:'atk',aid:'{og}',an:'Ogre',wn:'Club',res:[{{id:'ro',t:'a',r:15,m:5,ac:15,mode:'n',out:'hit',parts:[[60,'bludgeoning']]}}],dice:[],total:45,who:me}})");pg.wait_for_timeout(300)
    print('death ward hp',pg.evaluate("tokById('ro').sheet.hp"),pg.evaluate("fxOf(tokById('ro')).map(f=>f.n)"),pg.evaluate(L%1))
    # Warding bond
    pg.evaluate("applyRiders({sid:'warding-bond',cid:'cl',ids:['pa'],slot:2})");pg.wait_for_timeout(200)
    hc=pg.evaluate("tokById('cl').sheet.hp");pg.evaluate(f"send({{k:'atk',aid:'{og}',an:'Ogre',wn:'Club',res:[{{id:'pa',t:'a',r:15,m:5,ac:15,mode:'n',out:'hit',parts:[[10,'bludgeoning']]}}],dice:[],total:10,who:me}})");pg.wait_for_timeout(300)
    print('bond',pg.evaluate("[tokById('pa').sheet.hp,acOf(tokById('pa'))]"),'cleric',hc,pg.evaluate("tokById('cl').sheet.hp"))
    # Magic weapon + dueling + divine favor
    print('opts before',pg.evaluate("pcStrikeOpts(tokById('pa')).map(o=>o.name+' '+o.hit+' '+JSON.stringify(o.parts[0]))"))
    pg.evaluate("applyRiders({sid:'magic-weapon',cid:'pa',ids:['pa'],slot:3});applyRiders({sid:'divine-favor',cid:'pa',ids:['pa'],slot:1})");pg.wait_for_timeout(300)
    print('opts after',pg.evaluate("pcStrikeOpts(tokById('pa')).map(o=>o.name+' '+o.hit+' '+JSON.stringify(o.parts[0]))"),pg.evaluate("fxOf(tokById('pa')).map(f=>f.n)"))
    # Searing smite
    pg.evaluate(f"const o=pcStrikeOpts(tokById('pa'))[0];startStrike(tokById('pa'),o);strikePick(tokById('{og}'));K.opt.hit=40;stRender()");pg.wait_for_timeout(200)
    print('smite sel',pg.evaluate("[...document.querySelectorAll('#stPanel select')].map(s=>[...s.options].map(o=>o.text).join('/'))"),pg.evaluate("$('#stPanel .stOpts').innerText"))
    pg.evaluate("K.smsp='searing-smite|s2';stRender()");pg.screenshot(path='/tmp/v26_strike.png')
    pg.evaluate("strikeRoll()");pg.wait_for_timeout(6000);pg.evaluate("try{strikeClose()}catch(e){}")
    print('after smite',pg.evaluate(f"fxOf(tokById('{og}')).map(f=>f.n)"),pg.evaluate("tokById('pa').sheet.info.slots.used.slice(0,3)"),pg.evaluate(L%3))
    pg.evaluate(f"turnStart('{og}')");pg.wait_for_timeout(800);print('burn',pg.evaluate(L%3))
    # Danger Sense / Brutal
    print('danger sense',pg.evaluate("cflags(tokById('ba')).sadv.dex"))
    pg.evaluate("addFx('ba',{c:'raging',n:'Rage',r:10})");pg.wait_for_timeout(100)
    pg.evaluate(f"const o=pcStrikeOpts(tokById('ba'))[0];startStrike(tokById('ba'),o);strikePick(tokById('{og}'));stRender()");pg.wait_for_timeout(200)
    print('brutal',pg.evaluate("[...document.querySelectorAll('#stPanel label')].some(l=>/Brutal/.test(l.textContent))"));pg.evaluate("strikeClose()")
    # Evasion
    pg.evaluate("send({k:'atk',aid:'zz',an:'Trap',wn:'Fire',res:[{id:'pa',t:'s',r:15,m:3,mode:'n',dc:13,pass:true,out:'pass',parts:[[10,'fire']]}],dice:[],total:10,who:me,dc:13,ab:'dex',half:true})")
    hr=pg.evaluate("tokById('ro').sheet.hp");pg.evaluate("send({k:'atk',aid:'zz',an:'Trap',wn:'Fire',res:[{id:'ro',t:'s',r:15,m:3,mode:'n',dc:13,pass:true,out:'pass',parts:[[10,'fire']]},{id:'pa',t:'s',r:2,m:3,mode:'n',dc:13,pass:false,out:'fail',parts:[[20,'fire']]}],dice:[],total:20,who:me,dc:13,ab:'dex',half:true})");pg.wait_for_timeout(300)
    print('evasion ro',hr,pg.evaluate("tokById('ro').sheet.hp"),pg.evaluate(L%1))
    # Innate Sorcery
    pg.evaluate("const t=tokById('so'),i=t.sheet.info;resUse({t,info:i,commit:()=>send({k:'sp',id:t.id,p:{info:i}}),heal:()=>0},resDefs(i).find(d=>d.id==='inn'))");pg.wait_for_timeout(300)
    print('innate',pg.evaluate("fxOf(tokById('so')).map(f=>f.n)"),pg.evaluate("tokById('so').sheet.info.resUsed"))
    # Misty Step
    pg.evaluate("send({k:'cast',caster:me,cid:'wz',sid:'misty-step',spell:'Misty Step',type:null,total:0,ids:['wz'],per:[],slot:2})");pg.wait_for_timeout(600)
    print('tp mode',pg.evaluate("!!TPK&&document.body.classList.contains('tpMode')"))
    pg.evaluate("tpTo(9,8)");pg.wait_for_timeout(300);print('tp far',pg.evaluate("[tokById('wz').x/S.grid,tokById('wz').y/S.grid]"),pg.evaluate(L%1))
    pg.evaluate("tpTo(6,8)");pg.wait_for_timeout(400);print('tp ok',pg.evaluate("[tokById('wz').x/S.grid,tokById('wz').y/S.grid]"),pg.evaluate(L%1))
    # Counterspell
    pg.evaluate("selectToken(tokById('wz'));activateSpell(getSpell('fire-bolt'))");pg.wait_for_timeout(300)
    pg.evaluate(f"cast.targets=['{am}'];syncPickHits();acceptTargets()");pg.wait_for_timeout(300)
    print('cast stage',pg.evaluate("cast&&cast.stage"),'cands',pg.evaluate("csCands(tokById('wz')).map(t=>t.name)"))
    pg.evaluate("startRoll()");pg.wait_for_timeout(500)
    print('rx box',pg.evaluate("[...document.querySelectorAll('.rxBox')].map(b=>b.innerText.replace(/\\n/g,' | '))"))
    pg.screenshot(path='/tmp/v26_cs.png')
    pg.evaluate("(()=>{const o=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=0;return a}return o(a)};window.__o=o;return 0})()");pg.evaluate("[...document.querySelectorAll('.rxBox button')].find(b=>/Counterspell/.test(b.textContent)).click()");pg.wait_for_timeout(800)
    pg.evaluate("crypto.getRandomValues=window.__o;0");print('cs result',pg.evaluate("cast?cast.stage:'cancelled'"),pg.evaluate(L%3))
    print('slots am',pg.evaluate(f"JSON.stringify(econOf(tokById('{am}')))"),'castbar',pg.evaluate("$('#castBar').hidden"));print('errs',errs);c.close()
