import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1500)
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500)
    print('catalog',pg.evaluate('[CAT.spells.length,CAT.monsters.length,CAT.feats.length]'))
    print('castable',pg.evaluate('CAT.spells.filter(castable).length'))
    print('fireball',pg.evaluate("JSON.stringify((()=>{const s=CAT.spells.find(s=>s.id==='fireball');return {dice:s.dice,scaling:s.scaling,save:s.save,half:s.half,level:s.level}})())"))
    print('parts',pg.evaluate("castParts(CAT.spells.find(s=>s.id==='fireball'),5)"))
    print('monster',pg.evaluate("(()=>{const m=CAT.monsters.find(m=>m.id.includes('adult-red'))||CAT.monsters[0];return m.name+' '+!!m.stats+' '+m.actions.length})()"))
    print('details',pg.evaluate("monsterDetails(CAT.monsters[5]).length+' '+spellDetails(CAT.spells.find(s=>s.id==='fireball')).length"))
    # UI catalog
    pg.click('#bCat') if pg.query_selector('#bCat') else None
    print('errs',errs)
    c.close()
