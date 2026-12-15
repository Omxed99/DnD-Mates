import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    types=pg.evaluate("Object.keys(MG_TYPES)")
    for t in types:
        r=pg.evaluate(f"""(async()=>{{MGS.type='{t}';MGS.mons='auto';MGS.list=[];mgGen(true);MGS.list=mgPickMonsters();await mgApply();
          const g=S.grid,tk=new Set(),sp=mgFreeNear(MGS.G,MGS.G.sp.p[0][0],MGS.G.sp.p[0][1],tk,1)[0],m=mgFreeNear(MGS.G,MGS.G.sp.m[0][0],MGS.G.sp.m[0][1],tk,1)[0];S.walls.forEach(w=>{{if(w.type==='door')w.open=true}});const p=sp&&m?pfPath(sp[0],sp[1],m[0],m[1]):null;
          return [S.walls.length,S.lights.length,S.terrain.length,S.tokens.length,p?p.cost:'-',Math.round(S.map.length/1024)]}})()""")
        print(t,r)
    print('errs',errs);c.close()
