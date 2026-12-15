import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(800);pg.click('#hTitle')
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    pg.evaluate("ENC.list=[{id:'adult-red-dragon',n:1},{id:'ogre',n:2},{id:'goblin-warrior',n:3}];try{encPlace(false)}catch(e){}");pg.wait_for_timeout(600)
    r=pg.evaluate("(()=>{const g=S.grid,cells=new Map();let clash=0;S.tokens.forEach(t=>{const c=tokCells(t),x=Math.round(t.x/g),y=Math.round(t.y/g);for(let i=0;i<c;i++)for(let j=0;j<c;j++){const k=(x+i)+','+(y+j);if(cells.has(k))clash++;cells.set(k,t.name)}});return [S.tokens.map(t=>t.name+':'+tokCells(t)),clash]})()")
    print('rozstawienie',r)
    print('środek smoka',pg.evaluate("(()=>{const t=S.tokens.find(t=>/Dragon/.test(t.name));const c=tokenCenter(t);return [c.x-t.x,S.grid*1.5]})()"))
    print('errs',errs);c.close()
