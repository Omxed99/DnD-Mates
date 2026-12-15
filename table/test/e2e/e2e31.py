import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000)
    pg.set_viewport_size({'width':1366,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate('window.open=()=>null')
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    # create legacy-style token via wizard with no species
    pg.evaluate("$('#bNewPc').click()");pg.wait_for_timeout(200)
    pg.locator('#wzBody select').first.select_option('sorcerer');pg.locator('#wzBody input[type=number]').first.fill('3');pg.locator('#wzBody input[type=number]').first.dispatch_event('change')
    pg.click('#wzNext');pg.click('#wzNext');pg.click('text=Recommended for this class');pg.evaluate("wz.step=wzSteps().indexOf('wzFinish');wzRender()");pg.wait_for_timeout(200)
    pg.click('#wzNext');pg.wait_for_timeout(400)
    print('hp',pg.evaluate("selected.sheet.maxHp"))
    pg.click('#hudEdit');pg.wait_for_timeout(400);pg.click('#pgEdit')
    # choose species dwarf in sheet
    pg.locator('#smChar select').filter(has=pg.locator('option[value=dwarf]')).select_option('dwarf');pg.wait_for_timeout(200)
    print('line',pg.evaluate("[...document.querySelectorAll('.hpLine')].map(e=>e.textContent)"))
    pg.locator('#smChar select').filter(has=pg.locator('option[value=alert]')).select_option('alert');pg.wait_for_timeout(200)
    pg.locator('.shCard:has-text("Subclass") input[placeholder]').fill('Draconic Sorcery');pg.locator('.shCard:has-text("Subclass") input[placeholder]').dispatch_event('change');pg.wait_for_timeout(200)
    pg.screenshot(path='/tmp/sheet3.png')
    pg.click('.hpLine ~ button');pg.evaluate('peClose()');pg.click('#smClose');pg.wait_for_timeout(400)
    print('after save',pg.evaluate("JSON.stringify({hp:selected.sheet.maxHp,race:selected.sheet.info.race,feats:selected.sheet.info.feats,per:selected.sheet.info.hpSpecies})"))
    pg.click('#hudLvl');pg.wait_for_timeout(300)
    print('lu',pg.evaluate("[...document.querySelectorAll('#wzBody .smd')].map(e=>e.textContent).find(t=>t.startsWith('HP +'))"))
    pg.click('#wzNext');pg.wait_for_timeout(200);print(pg.evaluate("$('#wzSteps').textContent"))
    pg.evaluate("document.querySelector('#wzClose').click()")
    # polish ui
    pg.evaluate("document.querySelector('#lang')&&0")
    print('errs',errs)
