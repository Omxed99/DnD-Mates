import tempfile,subprocess,time,sys
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
PC="""({id:'pc1',name:'Aria',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:20,maxHp:20,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'wizard',level:3}],abilities:{str:10,dex:14,con:14,int:16,wis:10,cha:10},saveProf:['int','wis'],prof:2,level:3,speed:30,skills:{},items:[],feats:[]}}})"""
GB="""({id:'gb1',name:'Goblin',color:'#f08a8a',x:200,y:100,sheet:{hp:7,maxHp:7,ac:13,resist:[],vulnerable:[],immune:[],spells:[],info:{abilities:{str:8,dex:14,con:10,int:10,wis:8,cha:8}}}})"""
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1366,'height':800})
    pg.evaluate(f"send({{k:'add',t:{PC}}});send({{k:'add',t:{GB}}})");pg.wait_for_timeout(300)
    print('tokens',pg.evaluate("S.tokens.map(t=>t.name)"))
    # conditions
    pg.evaluate("addFx('pc1',{c:'poisoned',r:3})");pg.wait_for_timeout(200)
    print('mode poisoned atk',pg.evaluate("atkModeOf(tokById('pc1'),tokById('gb1'),{melee:true})"),'| vs poisoned',pg.evaluate("atkModeOf(tokById('gb1'),tokById('pc1'),{melee:true})"))
    pg.evaluate("addFx('gb1',{c:'prone'})");pg.wait_for_timeout(100)
    print('pc vs prone adjacent',pg.evaluate("atkModeOf(tokById('pc1'),tokById('gb1'),{melee:true,dist:5})"),'far',pg.evaluate("atkModeOf(tokById('pc1'),tokById('gb1'),{melee:false,dist:30})"))
    pg.evaluate("addFx('gb1',{c:'paralyzed',r:2})");pg.wait_for_timeout(100)
    print('autocrit',pg.evaluate("autoCritVs(tokById('pc1'),tokById('gb1'),true)"),'af dex',pg.evaluate("autoFailSave(tokById('gb1'),'dex')"))
    pg.evaluate("addFx('pc1',{c:'exhaustion'})");print('exh pen',pg.evaluate("d20Pen(tokById('pc1'))"),'save con',pg.evaluate("saveMod(tokById('pc1'),'con')"))
    # combat
    pg.evaluate("selectToken(tokById('pc1'))");pg.click('#bCombat');pg.wait_for_timeout(300)
    pg.click('#cbPanel .primary');pg.wait_for_timeout(300)
    print('combat list',pg.evaluate("S.combat.l.length"))
    pg.click('#cbPanel button:has-text("Roll NPCs")');pg.click('#cbPanel button:has-text("Roll PCs")');pg.wait_for_timeout(200)
    pg.click('#cbPanel button:has-text("Begin")');pg.wait_for_timeout(1500)
    print('started',pg.evaluate("S.combat.started"),'order',pg.evaluate("S.combat.l.map(x=>tokById(x.id).name+':'+Math.round(x.i))"))
    print('econ',pg.evaluate("JSON.stringify(curTurnTok().sheet.econ)"),'bar visible',pg.evaluate("!$('#actBar').hidden"),pg.evaluate("!$('#initBar').hidden"))
    pg.screenshot(path='/tmp/c1.png')
    # damage / death
    pg.evaluate("dealDmg(tokById('pc1'),25,'slashing')");pg.wait_for_timeout(500)
    print('pc after',pg.evaluate("JSON.stringify([tokById('pc1').sheet.hp,tokById('pc1').sheet.death,fxOf(tokById('pc1')).map(f=>f.n)])"))
    pg.evaluate("dealDmg(tokById('pc1'),3,'slashing')");pg.wait_for_timeout(300)
    print('death fail',pg.evaluate("JSON.stringify(tokById('pc1').sheet.death)"))
    pg.evaluate("applyDeathRoll(tokById('pc1'),15)");pg.wait_for_timeout(200)
    print('death after save',pg.evaluate("JSON.stringify(tokById('pc1').sheet.death)"))
    pg.evaluate("applyDeathRoll(tokById('pc1'),20)");pg.wait_for_timeout(300)
    print('nat20',pg.evaluate("JSON.stringify([tokById('pc1').sheet.hp,tokById('pc1').sheet.death,fxOf(tokById('pc1')).map(f=>f.n)])"))
    # concentration
    pg.evaluate("addFx('gb1',{c:'restrained',n:'Entangle',r:10,conc:1,src:'pc1'})");pg.wait_for_timeout(200)
    print('conc',pg.evaluate("JSON.stringify(tokById('pc1').sheet.conc)"),'fx on gb',pg.evaluate("fxOf(tokById('gb1')).map(f=>f.n)"))
    pg.evaluate("dealDmg(tokById('pc1'),0.5,'fire')")
    pg.evaluate("tokById('pc1').sheet.hp=10;dealDmg(tokById('pc1'),4,'fire')");pg.wait_for_timeout(500)
    print('after conc check',pg.evaluate("JSON.stringify(tokById('pc1').sheet.conc)"),pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"))
    # strike via custom option
    pg.evaluate("fxOf(tokById('gb1')).forEach(f=>removeFx('gb1',f.id))");pg.wait_for_timeout(200)
    pg.evaluate("tokById('pc1').sheet.fx=[];render()")
    pg.evaluate("startStrike(tokById('pc1'),{kind:'atk',name:'Longsword',hit:30,melee:true,reach:10,parts:[{n:1,s:8,f:3,type:'slashing'}]})");pg.wait_for_timeout(200)
    pg.evaluate("strikePick(tokById('gb1'))");pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/c2.png')
    pg.evaluate("strikeRoll()");pg.wait_for_timeout(6000)
    print('goblin hp',pg.evaluate("tokById('gb1').sheet.hp"),'dead',pg.evaluate("tokById('gb1').sheet.dead"),pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"))
    # next turn
    pg.evaluate("cbAdvance(1)");pg.wait_for_timeout(600);print('turn',pg.evaluate("S.combat.t+'/'+S.combat.r"))
    pg.screenshot(path='/tmp/c3.png')
    print('errs',errs)
    c.close()
