import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000);pg.set_viewport_size({'width':1300,'height':850})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3000);pg.click('#pkX')
    ns=['Goblin','Goblin Boss','Harpy','Oni','Hobgoblin Captain','Adult Red Dragon','Zombie','Skeleton','Ghost','Brown Bear','Dire Wolf','Knight','Mage','Troll','Ogre','Griffon','Giant Spider','Treant']
    for n in ns: pg.evaluate(f"addMonster(CAT.monsters.find(m=>m.name==='{n}'))")
    pg.wait_for_timeout(3500)
    pg.evaluate("S.tokens.forEach((t,i)=>send({k:'move',id:t.id,x:(1+(i%8)*2)*S.grid,forced:1,y:(1+Math.floor(i/8)*2.5)*S.grid}))");pg.wait_for_timeout(800)
    pg.screenshot(path='/tmp/art3.png');print('errs',errs);c.close()
