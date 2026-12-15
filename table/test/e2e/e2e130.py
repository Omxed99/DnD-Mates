import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000);pg.set_viewport_size({'width':1300,'height':850})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3000);pg.click('#pkX')
    for n in ['Goblin Warrior','Adult Red Dragon','Zombie','Brown Bear','Bandit Captain']:
        pg.evaluate(f"addMonster(CAT.monsters.find(m=>m.name==='{n}'))")
    pg.wait_for_timeout(2500)
    print('auto',pg.evaluate("S.tokens.map(t=>t.name+':'+(t.ico&&t.ico.k)+':'+(t.img?t.img.length:0))"))
    PC="{id:'pc',name:'Mira',color:'#4a7bd0',x:300,y:300,owner:'MG',sheet:{hp:20,maxHp:20,ac:14,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'wizard',level:3}],abilities:{str:8,dex:14,con:12,int:17,wis:12,cha:10},prof:2,level:3,speed:30,skills:{},items:[],feats:[]}}}"
    pg.evaluate(f"send({{k:'add',defs:{{}},t:{PC}}})");pg.wait_for_timeout(300);pg.evaluate("selectToken(tokById('pc'))");pg.wait_for_timeout(300)
    print('btn',pg.evaluate("$('#hudIco')&&$('#hudIco').textContent"))
    pg.evaluate("$('#hudIco').click()");pg.wait_for_timeout(2500)
    print('cells',pg.evaluate("document.querySelectorAll('.icoCell').length"),'sel',pg.evaluate("$('.icoSel').textContent"))
    pg.screenshot(path='/tmp/ico1.png')
    pg.fill('#icoQ','dragon');pg.wait_for_timeout(1500)
    print('dragon cells',pg.evaluate("document.querySelectorAll('.icoCell').length"))
    pg.evaluate("document.querySelectorAll('.icoCell')[2].click()");pg.wait_for_timeout(500);pg.evaluate("$('#icoOk').click()");pg.wait_for_timeout(800)
    print('pc ico',pg.evaluate("tokById('pc').ico&&tokById('pc').ico.k"),pg.evaluate("!!$('#icoModal')"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/ico2.png')
    print('errs',errs);c.close()
