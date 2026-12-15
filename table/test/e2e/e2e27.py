import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000)
    pg.set_viewport_size({'width':1366,'height':760})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    print('cat',pg.evaluate("[CAT.species.length,CAT.feats.length]"))
    pg.evaluate("$('#bNewPc').click()");pg.wait_for_timeout(200)
    pg.locator('#wzBody select').first.select_option('warlock');pg.locator('#wzBody input[type=number]').first.fill('5');pg.locator('#wzBody input[type=number]').first.dispatch_event('change')
    pg.click('#wzNext');pg.wait_for_timeout(200)
    print('step',pg.evaluate("$('#wzSteps b').textContent"))
    pg.locator('#wzBody select').nth(0).select_option('tiefling');pg.wait_for_timeout(200)
    pg.locator('#wzBody select').nth(1).select_option('infernal');pg.wait_for_timeout(200)
    pg.locator('#wzBody select').filter(has=pg.locator('option[value=alert]')).select_option('alert')
    pg.screenshot(path='/tmp/wz_origin.png')
    print('origin text',pg.evaluate("[...document.querySelectorAll('#wzBody .smd')].map(e=>e.textContent).slice(0,3).join(' | ')"))
    pg.click('#wzNext');pg.click('text=Recommended for this class');pg.evaluate("wz.step=wzSteps().indexOf('wzSpells');wzRender()");pg.wait_for_timeout(200)
    pg.click('#wzNext');pg.wait_for_timeout(200)       # spells
    pg.click('#wzNext');pg.wait_for_timeout(400)       # finish -> create
    print('token',pg.evaluate("(()=>{const t=S.tokens[S.tokens.length-1],i=t.sheet.info;return JSON.stringify({hp:t.sheet.maxHp,resist:t.sheet.resist,sp:t.sheet.spells,species:i.species,speed:i.speed,feats:i.feats,hpSp:i.hpSpecies})})()"))
    # level up to 6 -> ASI not; go 5->6 fine; check feat option appears at 8? use level to 7 then 8
    pg.evaluate("selected.sheet.info.classes[0].level=7;deriveInfo(selected.sheet.info)")
    pg.click('#hudLvl');pg.wait_for_timeout(300)
    print('steps',pg.evaluate("$('#wzSteps').textContent"))
    pg.click('#wzNext');pg.wait_for_timeout(200)
    pg.locator('#wzBody select').nth(0).select_option('grappler') if False else None
    print('feat options',pg.evaluate("[...document.querySelectorAll('#wzBody select')[0].options].map(o=>o.textContent).join(' | ')"))
    pg.locator('#wzBody select').nth(0).select_option('defense') if pg.evaluate("[...document.querySelectorAll('#wzBody select')[0].options].some(o=>o.value==='defense')") else None
    print('errs',errs)
