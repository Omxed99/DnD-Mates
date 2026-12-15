import tempfile,json
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX')
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Bugbear Warrior'));addMonster(CAT.monsters.find(m=>m.name==='Goblin Warrior'))");pg.wait_for_timeout(300)
    pg.evaluate("S.tokens[0].x=50;S.tokens[0].y=50;S.tokens[1].x=100;S.tokens[1].y=50;render()")
    print(pg.evaluate("JSON.stringify(strikeOpts(S.tokens[0])[0])")[:600])
    pg.evaluate("const o=strikeOpts(S.tokens[0])[0];o.hit=40;startStrike(S.tokens[0],o);strikePick(S.tokens[1])");pg.wait_for_timeout(200)
    print('K',pg.evaluate("JSON.stringify({tg:K.tg,rid:K.rid,busy:K.busy})"),pg.evaluate("$('#stPanel').textContent"))
    pg.evaluate("strikeRoll()");pg.wait_for_timeout(6000)
    print(pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"),pg.evaluate("fxOf(S.tokens[1]).map(f=>f.n+JSON.stringify(f.esc||''))"))
    print('errs',errs);c.close()
