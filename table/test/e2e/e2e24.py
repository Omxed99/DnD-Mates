import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def wait_idle(pg): pg.wait_for_function('!cast||!cast.busy',timeout=15000)
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1400,'height':800})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    pg.evaluate("""()=>{const g=S.grid;const base={resist:[],vulnerable:[],immune:[]};
      const mk=(id,name,cx,cy,sheet)=>send({k:'add',defs:defsFor(sheet.spells),t:{id,name,color:'#8ab4f8',x:cx*g,y:cy*g,sheet}});
      mk('pc','Mage',0,0,{...base,hp:50,maxHp:50,ac:12,spells:['fire-bolt','sacred-flame','thunderwave'],info:{cls:'Sorcerer 5',level:5,spellAtk:7,spellDc:15,abilities:{cha:18,str:10,dex:10,con:10,int:10,wis:10}}});
      mk('a','Alpha',1,0,{...base,hp:100,maxHp:100,ac:10,spells:[]});
      mk('b','Beta',2,0,{...base,hp:100,maxHp:100,ac:10,spells:[]});render()}""")
    pg.wait_for_timeout(300)
    m=pg.evaluate("(()=>{const r=$('#map').getBoundingClientRect();return [r.left,r.top,V.z]})()");g=pg.evaluate('S.grid')
    at=lambda cx,cy:(m[0]+(cx*g+g/2)*m[2],m[1]+(cy*g+g/2)*m[2])
    pg.evaluate("selectToken(S.tokens.find(t=>t.id==='pc'));activateSpell(getSpell('fire-bolt'))")
    x,y=at(1,0);pg.mouse.move(x,y);pg.mouse.down();pg.mouse.up();pg.click('#cbAccept');pg.wait_for_timeout(150)
    pg.select_option('#cbAtkMode','a');pg.wait_for_timeout(100)
    print('mode btn',pg.evaluate("document.querySelector('.mdb').textContent"),pg.evaluate("cast.entries[0].mode"))
    pg.click('#cbAtks');wait_idle(pg)
    print('adv entry',pg.evaluate("JSON.stringify(cast.entries.map(e=>[e.r,e.alt,e.mode]))"),pg.evaluate("document.querySelector('#cbSaveTbl, #castBar').innerText.match(/d20[^\\n]*/)[0]"))
    pg.click('#cbCancel')
    # saves: per target modes
    pg.evaluate("selectToken(S.tokens.find(t=>t.id==='pc'));activateSpell(getSpell('thunderwave'))")
    x,y=at(3,0);pg.mouse.move(x,y);pg.mouse.down();pg.mouse.up();pg.wait_for_timeout(200)
    print('targets',pg.evaluate("aim.hitIds"))
    pg.evaluate("cast.sm={a:'d',b:'a'};renderCast()")
    pg.click('#cbSaves');wait_idle(pg)
    print('saves',pg.evaluate("JSON.stringify(Object.entries(cast.saves).map(([k,s])=>[k,s.r,s.alt,s.mode]))"))
    pg.evaluate("document.querySelectorAll('.mdb').length")
    print('errs',errs)
