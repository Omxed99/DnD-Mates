import tempfile,json,base64
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
PC="""{id:'%s',name:'%s',color:'#7aa7ff',x:%d,y:%d,owner:'MG',sheet:{hp:%d,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:{str:18,dex:12,con:14,int:10,wis:16,cha:10},saveProf:['wis','cha'],saves:{str:4,dex:1,con:2,int:0,wis:6,cha:3},prof:3,level:%d,speed:30,skills:{},items:%s,feats:[],spellDc:14,spellAtk:6,spellAb:'wis',mastery:[],slots:{max:[4,3,3,2,1,1,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}}"""
SW="[{kind:'weapon',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',qty:1}]"
def log(pg,n=3): return pg.evaluate(f"[...document.querySelectorAll('#log .m')].slice(-{n}).map(m=>m.textContent)")
def hp(pg,i): return pg.evaluate(f"[tokById('{i}').sheet.hp,(tokById('{i}').sheet.info||{{}}).tempHp||0]")
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    print('defs',pg.evaluate("['cure-wounds','healing-word','mass-cure-wounds','heal','false-life','spirit-guardians','spiritual-weapon','ice-storm'].map(id=>{const s=getSpell(id);return id+':'+castable(s)+':'+s.shape+':'+s.dice+'/'+s.type+':'+JSON.stringify(s.scaling)})"))
    sp="['cure-wounds','healing-word','mass-cure-wounds','heal','false-life','spirit-guardians','spiritual-weapon']"
    pg.evaluate(f"send({{k:'add',defs:defsFor({sp}),t:{PC % ('cl','Cleric',50,50,40,sp,'cleric',11,'',11,'[]')}}})")
    pg.evaluate(f"send({{k:'add',t:{PC % ('ft','Champ',100,50,10,'[]','fighter',15,'Champion',15,SW)}}})")
    pg.evaluate(f"send({{k:'add',t:{PC % ('rg','Downed',150,50,0,'[]','rogue',3,'',3,'[]')}}})")
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Goblin Warrior'));S.tokens[3].x=100;S.tokens[3].y=100;render()")
    gid=pg.evaluate("S.tokens[3].id")
    pg.evaluate("addFx('rg',{c:'unconscious',n:'Unconscious',dy:1});tokById('rg').sheet.death={s:1,f:1};render()");pg.wait_for_timeout(200)
    # cure wounds slot 2 on fighter
    pg.evaluate("selectToken(tokById('cl'));activateSpell(getSpell('cure-wounds'))");pg.wait_for_timeout(200)
    pg.evaluate("castSlot=2;addTarget(tokById('ft'));acceptTargets()");pg.wait_for_timeout(200)
    print('label',pg.evaluate("$('#cbTitle').textContent"),'parts',pg.evaluate("castParts(castSpell,2)"))
    pg.evaluate("startRoll(false)");pg.wait_for_timeout(3500);pg.evaluate("$('#cbApply').click()");pg.wait_for_timeout(500)
    print('CURE ft hp',hp(pg,'ft'),log(pg,1))
    # healing word on downed
    pg.evaluate("activateSpell(getSpell('healing-word'));addTarget(tokById('rg'));acceptTargets();startRoll(false)");pg.wait_for_timeout(3500);pg.evaluate("$('#cbApply').click()");pg.wait_for_timeout(600)
    print('HW rg',hp(pg,'rg'),pg.evaluate("[JSON.stringify(tokById('rg').sheet.death),fxOf(tokById('rg')).map(f=>f.n)]"))
    # heal flat at slot 7? slot 6
    pg.evaluate("tokById('ft').sheet.hp=1;render();activateSpell(getSpell('heal'));castSlot=6;addTarget(tokById('ft'));acceptTargets()");pg.wait_for_timeout(200)
    print('heal parts',pg.evaluate("castParts(castSpell,6)"));pg.evaluate("startRoll(false)");pg.wait_for_timeout(1500);pg.evaluate("$('#cbApply').click()");pg.wait_for_timeout(400)
    print('HEAL ft',hp(pg,'ft'))
    # false life self
    pg.evaluate("activateSpell(getSpell('false-life'));castSlot=1;addTarget(tokById('cl'));acceptTargets();startRoll(false)");pg.wait_for_timeout(3000);pg.evaluate("$('#cbApply').click()");pg.wait_for_timeout(400)
    print('FALSE LIFE cl',hp(pg,'cl'),log(pg,1))
    # spiritual weapon attack
    pg.evaluate(f"activateSpell(getSpell('spiritual-weapon'));castSlot=2;addTarget(tokById('{gid}'));acceptTargets()");pg.wait_for_timeout(200)
    print('SW parts',pg.evaluate("castParts(castSpell,2)"),'entries',pg.evaluate("!!cast.entries"))
    pg.evaluate("$('#cbCancel').click()")
    # cover on goblin + champion crit min
    pg.evaluate(f"setCover(tokById('{gid}'),'half')");pg.wait_for_timeout(200)
    print('COVER ac',pg.evaluate(f"acOf(tokById('{gid}'))"),'dex save',pg.evaluate(f"saveMod(tokById('{gid}'),'dex')"))
    print('critMin champ',pg.evaluate("critMin(tokById('ft'),pcStrikeOpts(tokById('ft'))[0])"),'unarmed',pg.evaluate("critMin(tokById('ft'),pcStrikeOpts(tokById('ft')).find(o=>o.unarmed))"),'cleric',pg.evaluate("critMin(tokById('cl'),{w:1})"))
    pg.evaluate(f"startStrike(tokById('ft'),pcStrikeOpts(tokById('ft'))[0]);strikePick(tokById('{gid}'))");pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/v1.png')
    pg.evaluate("strikeClose()")
    # image
    img=pg.evaluate("(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#c33';x.fillRect(0,0,64,64);x.fillStyle='#fff';x.fillRect(20,20,24,24);return c.toDataURL('image/png')})()")
    pg.evaluate(f"send({{k:'tkp',id:'ft',p:{{img:'{img}'}}}});selectToken(tokById('ft'))");pg.wait_for_timeout(300)
    print('IMG class',pg.evaluate("$('#tft').className"),'hud btn',pg.evaluate("$('#hudImg').textContent"))
    # cast bar cover for dex save spell
    pg.evaluate("cbCreate()");pg.wait_for_timeout(200);pg.evaluate("cbRoll('all')");pg.wait_for_timeout(200);pg.evaluate("cbBegin()");pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/v2.png')
    # sheet crit
    pg.evaluate("window.open=()=>null;openSheets(tokById('ft'))");pg.wait_for_timeout(800)
    pg.evaluate("pgNat({kind:'atk',cm:19},19)");pg.wait_for_timeout(200)
    print('crit banner',pg.evaluate("!!document.querySelector('#pgCrit')&&!document.querySelector('#pgCrit').hidden"))
    pg.evaluate("pgRoll('Longsword','1d8+4','',{})");pg.wait_for_timeout(3000)
    print('crit dmg',log(pg,1),'banner after',pg.evaluate("document.querySelector('#pgCrit').hidden"))
    pg.screenshot(path='/tmp/v3.png')
    print('errs',errs);c.close()
