import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
SP="['fireball','magic-missile','cure-wounds','lightning-bolt','spirit-guardians']"
PC="{id:'w',name:'Aria',color:'#7aa7ff',x:%d,y:%d,owner:'MG',sheet:{hp:60,maxHp:60,ac:15,resist:[],vulnerable:[],immune:[],spells:"+SP+",info:{classes:[{name:'wizard',level:9}],abilities:{str:16,dex:16,con:14,int:18,wis:12,cha:10},saveProf:['int','wis'],prof:4,level:9,speed:30,skills:{},items:[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],qty:1}],feats:[],spellAb:'int',spellDc:17,spellAtk:9,slots:{max:[4,3,3,3,1,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}}"
def runcast(pg):
    for b in ['#cbAccept','#cbSaves','#cbAtks','#cbAuto']:
        pg.evaluate(f"(()=>{{const e=$('{b}');if(e&&!e.hidden&&e.offsetParent)e.click()}})()");pg.wait_for_timeout(150)
        try: pg.wait_for_function('!cast||!cast.busy',timeout=15000)
        except Exception: pass
    pg.evaluate("(()=>{const e=$('#cbApply');if(e&&!e.hidden&&e.offsetParent)e.click()})()")
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.on('dialog',lambda d:d.accept())
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.evaluate(f"send({{k:'add',defs:defsFor({SP}),t:{PC%(150,150)}}})")
    pg.evaluate("['Goblin Warrior','Goblin Minion','Goblin Boss'].forEach(n=>addMonster(CAT.monsters.find(m=>m.name===n)))");pg.wait_for_timeout(400)
    g1,g2,orc=pg.evaluate("S.tokens.filter(t=>t.sheet.mon).map(t=>t.id)")
    pg.evaluate(f"tokById('{g1}').x=450;tokById('{g1}').y=350;tokById('{g2}').x=500;tokById('{g2}').y=400;tokById('{orc}').x=200;tokById('{orc}').y=150;render()")
    # fireball
    pg.evaluate(f"selectToken(tokById('w'));activateSpell(getSpell('fireball'));const c=tokenCenter(tokById('{g1}'));drawAim(c.x,c.y);openCastBar()");pg.wait_for_timeout(300);runcast(pg);pg.wait_for_timeout(350)
    print('canvas',pg.evaluate("[!!$('#vfxCv'),VX.ps.length,VX.fx.length]"))
    pg.wait_for_timeout(200);pg.screenshot(path='/tmp/vfx_fireball.png')
    print('cast chat:',pg.evaluate(L%1))
    pg.wait_for_timeout(4500)
    # magic missile
    pg.evaluate(f"selectToken(tokById('w'));activateSpell(getSpell('magic-missile'));addTarget(tokById('{orc}'));addTarget(tokById('{g2}'));openCastBar()");pg.wait_for_timeout(300);runcast(pg);pg.wait_for_timeout(300)
    print('mm',pg.evaluate("[VX.ps.length,VX.fx.length]"));pg.screenshot(path='/tmp/vfx_mm.png');print('mm chat:',pg.evaluate(L%1))
    pg.wait_for_timeout(3000)
    # melee crit
    pg.evaluate(f"const o=pcStrikeOpts(tokById('w')).find(o=>o.name==='Longsword');startStrike(tokById('w'),o);K.uses='free';strikePick(tokById('{orc}'))");pg.wait_for_timeout(200)
    pg.evaluate("K.opt.hit=30;strikeRoll()");pg.wait_for_timeout(3600);pg.evaluate(f"animAtk({{aid:'w',wn:'Longsword',res:[{{id:'{orc}',t:'a',out:'crit',parts:[[12,'slashing']]}}],melee:true,dt:'slashing'}})");pg.wait_for_timeout(330);print('crit fx',pg.evaluate("[VX.ps.length,VX.fx.length]"))
    pg.screenshot(path='/tmp/vfx_melee.png');print('atk chat:',pg.evaluate(L%2));pg.evaluate("try{strikeClose()}catch(e){}")
    pg.wait_for_timeout(2000)
    # heal
    pg.evaluate("tokById('w').sheet.hp=20");pg.evaluate("selectToken(tokById('w'));activateSpell(getSpell('cure-wounds'));addTarget(tokById('w'));openCastBar()");pg.wait_for_timeout(300);runcast(pg);pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/vfx_heal.png');print('heal chat:',pg.evaluate(L%1))
    # roll
    pg.evaluate("send({k:'roll',who:'Aria',tok:'w',expr:'Perception 1d20+3',rolls:[20],total:23})");pg.wait_for_timeout(300);print('roll chat:',pg.evaluate(L%1))
    # spirit guardians zone ambient
    pg.evaluate("selectToken(tokById('w'));activateSpell(getSpell('spirit-guardians'));const c=tokenCenter(tokById('w'));drawAim(c.x,c.y);openCastBar()");pg.wait_for_timeout(300);runcast(pg);pg.wait_for_timeout(1500)
    print('zones',pg.evaluate("[zones().map(z=>z.sid),VX.raf>0,VX.ps.length]"));pg.screenshot(path='/tmp/vfx_sg.png')
    pg.evaluate("send({k:'sp',id:'"+g2+"',p:{hp:0}})")
    print('errs',errs);c.close()
