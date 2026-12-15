import tempfile,json,sys
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
TH=sys.argv[1] if len(sys.argv)>1 else 'wood-dark'
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl');localStorage.setItem('gvLook',JSON.stringify({theme:'"+TH+"'}))}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(800);pg.set_viewport_size({'width':1366,'height':820})
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    g=pg.evaluate("S.grid")
    pg.evaluate(f"""(()=>{{const g={g};const mk=(id,x,y)=>{{const m=CAT.monsters.find(m=>m.id===id);const o=monToken(m,x*g,y*g,m.name);o.t.id=id;send({{k:'add',t:o.t,defs:o.defs}})}};
      mk('aboleth',8,2);mk('goblin-warrior',6,4);send({{k:'add',t:{{id:'pc',name:'Pip',color:'#8cf',x:11*g,y:5*g,sheet:{{hp:10,maxHp:10,ac:12,info:{{species:{{id:'halfling'}}}}}}}}}})}})()""")
    pg.evaluate("say('Witaj w GoblinVTT','sys');send({k:'chat',from:'MG',text:'Rzućcie inicjatywę!'})")
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("selectToken(tokById('aboleth'))");pg.wait_for_timeout(300)
    print('theme',pg.evaluate("[document.body.className,$('#themeSel')&&$('#themeSel').value]"))
    pg.screenshot(path=f'/tmp/th_{TH}.png')
    pg.click('#bTray');pg.wait_for_timeout(300);pg.evaluate("rulesOpen()");pg.wait_for_timeout(300);pg.screenshot(path=f'/tmp/th2_{TH}.png')
    print('errs',errs);c.close()
