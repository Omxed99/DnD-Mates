import tempfile,json
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
SP="['spirit-guardians','moonbeam','web','spike-growth','fog-cloud','stinking-cloud']"
PC="{id:'cl',name:'Cleric',color:'#7aa7ff',x:50,y:50,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:"+SP+",info:{classes:[{name:'cleric',level:9}],abilities:{str:12,dex:10,con:14,int:10,wis:18,cha:10},saveProf:['wis','cha'],prof:4,level:9,speed:30,skills:{},items:[],feats:[],spellAb:'wis',spellDc:16,spellAtk:8,slots:{max:[4,3,3,3,1,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}}"
L="[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    print('castable',pg.evaluate(SP+".map(id=>id+':'+castable(getSpell(id))+':'+hasDmg(getSpell(id)))"))
    pg.evaluate(f"send({{k:'add',defs:defsFor({SP}),t:{PC}}})")
    pg.evaluate("['Goblin Warrior','Goblin Warrior','Goblin Warrior'].forEach(n=>addMonster(CAT.monsters.find(m=>m.name===n)))");pg.wait_for_timeout(300)
    ids=pg.evaluate("S.tokens.filter(t=>t.sheet.mon).map(t=>t.id)")
    pg.evaluate(f"tokById('{ids[0]}').x=300;tokById('{ids[0]}').y=50;tokById('{ids[1]}').x=400;tokById('{ids[1]}').y=300;tokById('{ids[2]}').x=600;tokById('{ids[2]}').y=300;render()")
    # Spirit guardians: cast (no damage), zone follows
    pg.evaluate("selectToken(tokById('cl'));activateSpell(getSpell('spirit-guardians'))");pg.wait_for_timeout(200)
    pg.evaluate("const c=tokenCenter(tokById('cl'));drawAim(c.x,c.y);openCastBar&&openCastBar()");pg.wait_for_timeout(300)
    print('sg stage',pg.evaluate("cast&&cast.stage"),pg.evaluate("$('#cbTitle').textContent"))
    pg.evaluate("$('#cbAuto').click()");pg.wait_for_timeout(500)
    print('zones',pg.evaluate("zones().map(z=>z.n+':'+z.sh+':'+Math.round(z.r)+':'+z.rounds+':'+!!z.follow)"),pg.evaluate(L)[-1])
    pg.evaluate("send({k:'move',id:'cl',x:250,y:50})");pg.wait_for_timeout(800)
    print('SG enter',pg.evaluate(L),'gob hp',pg.evaluate(f"tokById('{ids[0]}').sheet.hp"))
    # Moonbeam at goblin 2
    pg.evaluate("activateSpell(getSpell('moonbeam'))");pg.wait_for_timeout(200)
    pg.evaluate(f"const c=tokenCenter(tokById('{ids[1]}'));drawAim(c.x,c.y);openCastBar()");pg.wait_for_timeout(200)
    print('mb conc before',pg.evaluate("JSON.stringify(tokById('cl').sheet.conc)"))
    pg.evaluate("rollSaves()");pg.wait_for_timeout(3500);pg.evaluate("startRoll(false)");pg.wait_for_timeout(3500);pg.evaluate("$('#cbApply').click()");pg.wait_for_timeout(600)
    print('zones after moonbeam',pg.evaluate("zones().map(z=>z.n)"),'conc',pg.evaluate("JSON.stringify(tokById('cl').sheet.conc)"))
    # Web cube + stinking cloud? cast spike growth (no conc conflict? it's conc) - test spike via direct zone
    pg.evaluate(f"send({{k:'zone',op:'add',z:{{id:'zs',sid:'spike-growth',n:'Spike Growth',src:'cl',srcName:'Cleric',conc:false,sh:'circle',x:625,y:325,r:200,rounds:10,col:'#7a9a4a',dc:16,hit:{{}}}}}})")
    pg.evaluate(f"send({{k:'move',id:'{ids[2]}',x:700,y:300}})");pg.wait_for_timeout(600)
    print('spike',pg.evaluate(L)[-1])
    pg.evaluate(f"send({{k:'zone',op:'add',z:{{id:'zw',sid:'web',n:'Web',src:'cl',srcName:'Cleric',conc:false,sh:'cube',x:0,y:250,s:200,rounds:10,col:'#e8e8e8',dc:16,hit:{{}}}}}})")
    pg.evaluate(f"tokById('{ids[2]}').sheet.info.abilities.dex=1;send({{k:'move',id:'{ids[2]}',x:50,y:300}})");pg.wait_for_timeout(600)
    print('web',pg.evaluate(L)[-1],pg.evaluate(f"fxOf(tokById('{ids[2]}')).map(f=>f.n)"))
    pg.screenshot(path='/tmp/z1.png')
    # combat: start turn in zone -> web start trigger; end turn in moonbeam
    pg.evaluate("cbCreate()");pg.wait_for_timeout(200)
    pg.evaluate(f"cbSend(Object.assign({{}},S.combat,{{l:[{{id:'{ids[2]}',i:20}},{{id:'{ids[1]}',i:15}},{{id:'cl',i:5}}]}}))");pg.wait_for_timeout(200);pg.evaluate("cbBegin()");pg.wait_for_timeout(1800)
    print('turn start log',pg.evaluate(L))
    pg.evaluate("cbAdvance(1)");pg.wait_for_timeout(1500);pg.evaluate("cbAdvance(1)");pg.wait_for_timeout(1500)
    print('moonbeam end-turn',pg.evaluate(L))
    # end concentration removes moonbeam
    pg.evaluate("endConc('cl')");pg.wait_for_timeout(400);print('zones after conc end',pg.evaluate("zones().map(z=>z.n)"))
    print('errs',errs);c.close()
