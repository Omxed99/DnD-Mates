import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
PC="{id:'pc',name:'Aria',color:'#7aa7ff',x:0,y:0,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:3}],abilities:{str:16,dex:14,con:14,int:10,wis:12,cha:10},saveProf:['str','con'],prof:2,level:3,speed:30,skills:{perception:1},items:[{uid:'lb',kind:'weapon',ref:'Longbow',name:'Longbow',equipped:true,cat:'martial',dice:'1d8',dtype:'piercing',props:['ammunition'],range:'150/600',ranged:true,qty:1}],feats:[]}}}"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1500,'height':950})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.evaluate(f"send({{k:'add',defs:{{}},t:{PC}}})");pg.wait_for_timeout(200)
    print('btn',pg.evaluate("!!$('#bMapGen')"))
    pg.evaluate("$('#bMapGen').click()");pg.wait_for_timeout(1500);pg.screenshot(path='/tmp/v20_ui.png')
    print('monsters',pg.evaluate("MGS.list.map(e=>CAT.monsters.find(m=>m.id===e.id).name+' x'+e.n)"))
    # type select -> cave then back to dungeon
    pg.evaluate("const s=$('#mgBox select');s.value='cave';s.dispatchEvent(new Event('change'))");pg.wait_for_timeout(1200);pg.screenshot(path='/tmp/v20_cave.png')
    pg.evaluate("const s=$('#mgBox select');s.value='dungeon';s.dispatchEvent(new Event('change'))");pg.wait_for_timeout(1000)
    pg.evaluate("[...document.querySelectorAll('#mgBox .mgBtns .primary')].find(b=>/stół|table/i.test(b.textContent)).click()");pg.wait_for_timeout(2500)
    print('placed',pg.evaluate("[S.w,S.h,S.walls.length,S.walls.filter(w=>w.type==='door').length,S.lights.length,S.terrain.length,(S.hazards||[]).length,S.tokens.length,S.map.slice(0,15),Math.round(S.map.length/1024)+'KB',S.fog.on,S.vis.light]"))
    pc=pg.evaluate("[tokById('pc').x/S.grid,tokById('pc').y/S.grid]");print('pc at',pc)
    pg.evaluate("send({k:'fog',on:false})");pg.wait_for_timeout(300);pg.screenshot(path='/tmp/v20_table.png')
    # pathfinding: move pc to a far monster spot
    tgt=pg.evaluate("MGS.G.sp.m[0]");print('target',tgt)
    pg.evaluate("S.walls.forEach(w=>{if(w.type==='door')w.open=true});render()")
    r=pg.evaluate(f"(()=>{{const g=S.grid,t=tokById('pc');const p=pfPath(Math.round(t.x/g),Math.round(t.y/g),{tgt[0]},{tgt[1]});return p?[p.pts.length,p.cost]:null}})()");print('path',r)
    pg.evaluate(f"(()=>{{const free=mgFreeNear(MGS.G,{tgt[0]},{tgt[1]},new Set(S.tokens.map(t=>Math.round(t.x/S.grid)+','+Math.round(t.y/S.grid))),1)[0];window.__dest=free;send({{k:'move',id:'pc',x:free[0]*S.grid,y:free[1]*S.grid}})}})()");pg.wait_for_timeout(400)
    print('moved',pg.evaluate("[tokById('pc').x/S.grid,tokById('pc').y/S.grid,window.__dest]"),pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.innerText)"))
    # straight line through wall check: direct send from far cell that crosses walls should still path (not blocked)
    # trap: put a trap right next to pc and walk over it
    pg.evaluate("(()=>{const g=S.grid,t=tokById('pc'),x=Math.round(t.x/g),y=Math.round(t.y/g);const n=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,y+b]).find(([a,b])=>!pfBlocked(x,y,a,b)&&mgFree(MGS.G,a,b));window.__tc=n;S.hazards.push({id:'tt',k:'trap',cells:[n[0]+','+n[1]],n:'trapFire',sv:'dex',dc:30,d:'3d6',t:'fire',hid:1});})()")
    hp0=pg.evaluate("tokById('pc').sheet.hp");pg.evaluate("send({k:'move',id:'pc',x:__tc[0]*S.grid,y:__tc[1]*S.grid})");pg.wait_for_timeout(800)
    print('trap',hp0,'->',pg.evaluate("tokById('pc').sheet.hp"),pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.innerText.slice(0,90))"))
    # locked door as player is blocked (simulate non-host check)
    print('doors locked/secret',pg.evaluate("[S.walls.filter(w=>w.locked).length,S.walls.filter(w=>w.secret).length]"))
    # auto cover: monster + barrel object adjacent
    pg.evaluate("(()=>{const g=S.grid;const t=tokById('pc'),m=S.tokens.find(x=>x.sheet&&x.sheet.mon);m.x=t.x+4*g;m.y=t.y;S.mobj.push({x:Math.round(t.x/g)+3,y:Math.round(t.y/g),cov:'half',t:'barrel'});S.walls=S.walls.filter(w=>!(Math.min(w.x1,w.x2)>=t.x&&Math.max(w.x1,w.x2)<=t.x+5*g&&Math.min(w.y1,w.y2)>=t.y-g&&Math.max(w.y1,w.y2)<=t.y+2*g));render();window.__m=m.id})()")
    pg.evaluate("const o=pcStrikeOpts(tokById('pc')).find(o=>o.name==='Longbow');startStrike(tokById('pc'),o);strikePick(tokById(__m))");pg.wait_for_timeout(400)
    print('cover',pg.evaluate("coverOf(tokById(__m))"),pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-1).map(m=>m.innerText)"))
    pg.evaluate("try{strikeClose()}catch(e){}")
    # library save + png
    pg.evaluate("window.prompt=()=>'Testowy loch'");pg.evaluate("mgOpen()");pg.wait_for_timeout(1200);pg.evaluate("mgLibSave()");pg.wait_for_timeout(1500);print('lib',pg.evaluate("kvGet('maplib').then(l=>l.length)"))
    pg.evaluate("$('#mgBox').remove()")
    print('errs',errs);c.close()
