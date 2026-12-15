import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def wait_idle(pg): pg.wait_for_function('!cast||!cast.busy',timeout=15000)
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1400,'height':800})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate('window.open=()=>null')
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    print('slots tests',pg.evaluate("JSON.stringify([computeSlots([{name:'wizard',level:5}]).max.join(),computeSlots([{name:'warlock',level:11}]).pact,computeSlots([{name:'sorcerer',level:3},{name:'paladin',level:4}]).max.join()])"))
    pg.evaluate("""()=>{const g=S.grid;const base={resist:[],vulnerable:[],immune:[]};
      send({k:'add',defs:defsFor(['eldritch-blast','fireball','scorching-ray']),t:{id:'wl',name:'Lock',color:'#8ab4f8',x:0,y:0,sheet:{...base,hp:50,maxHp:50,ac:12,spells:['eldritch-blast','scorching-ray','fireball'],info:{cls:'Warlock 11',race:'Elf',abilities:{cha:18,str:10,dex:10,con:10,int:10,wis:10}}}}});
      send({k:'add',t:{id:'a',name:'Alpha',color:'#f00',x:g,y:0,sheet:{...base,hp:100,maxHp:100,ac:10,spells:[]}}});
      send({k:'add',t:{id:'b',name:'Beta',color:'#0f0',x:g*2,y:0,sheet:{...base,hp:100,maxHp:100,ac:10,spells:[]}}});
      render()}""")
    pg.evaluate("selectToken(S.tokens.find(t=>t.id==='wl'))");pg.wait_for_timeout(200)
    print('hud',pg.evaluate("[$('#hudInfo').textContent,$('#hudSlots').textContent,$('#hudRest').hidden]"))
    # open sheet modal and save -> info derived
    pg.click('#hudEdit');pg.wait_for_timeout(200);pg.click('#pgEdit')
    print('modal',pg.evaluate("[...document.querySelectorAll('#smChar .smd')].map(e=>e.textContent).join('|')"),errs)
    pg.evaluate('peClose()');pg.click('#smClose');pg.wait_for_timeout(300)
    print('info',pg.evaluate("JSON.stringify(selected.sheet.info)"))
    # eldritch blast beams at lvl 11
    pg.evaluate("activateSpell(getSpell('eldritch-blast'))")
    print('EB rayMax',pg.evaluate("rayMax(castSpell,castSlot)"),'slotwrap hidden',pg.evaluate("$('#cbSlotWrap').hidden"))
    pg.click('#cbCancel')
    pg.evaluate("activateSpell(getSpell('fireball'))");pg.wait_for_timeout(200)
    print('choices',pg.evaluate("JSON.stringify(slotChoices().map(c=>c.v+':'+c.label))"),'bar hidden',pg.evaluate("$('#castBar').hidden"))
    pg.evaluate("fillSlotSelect()");print('opts',pg.evaluate("[...$('#cbSlot').options].map(o=>o.textContent).join('|')"))
    pg.click('#hudLong')
    print('hud',pg.evaluate("[$('#hudInfo').textContent,$('#hudSlots').textContent]"))
    print('errs',errs)
