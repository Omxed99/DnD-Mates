import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
PC="{id:'r1',name:'Vex',color:'#7aa7ff',x:200,y:200,owner:'MG',sheet:{hp:20,maxHp:20,ac:14,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'rogue',level:3}],abilities:{str:10,dex:16,con:12,int:10,wis:10,cha:10},saveProf:['dex','int'],prof:2,level:3,speed:30,skills:{},items:[],feats:[]}}}"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(800);pg.set_viewport_size({'width':1366,'height':820});pg.click('#hTitle')
    pg.evaluate("send({k:'add',defs:{},t:"+PC+"})");pg.wait_for_timeout(200)
    pg.evaluate("selectToken(tokById('r1'))");pg.wait_for_timeout(200)
    pg.evaluate("cbSend({r:0,t:0,l:[{id:'r1',i:15}]});cbBegin()");pg.wait_for_timeout(1200);pg.evaluate("selectToken(tokById('r1'))");pg.wait_for_timeout(500)
    print('fight',pg.evaluate("typeof fightOn==='function'&&fightOn()"),pg.evaluate("curTurnTok()&&curTurnTok().name"))
    pg.evaluate("selectToken(tokById('r1'))");pg.wait_for_timeout(400)
    print('buttons',pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].map(b=>b.textContent.trim()).filter(t=>/Dash|Disen|Hide/.test(t))"))
    E="JSON.stringify(econOf(tokById('r1')))"
    print('start',pg.evaluate(E))
    pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].find(b=>/^🏃 Dash$/.test(b.textContent.trim())).click()");pg.wait_for_timeout(400);print('after Dash',pg.evaluate(E))
    pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].find(b=>/Dash \\(BA\\)/.test(b.textContent)).click()");pg.wait_for_timeout(400);print('after BA Dash',pg.evaluate(E))
    pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].find(b=>/Dash \\(BA\\)/.test(b.textContent)).click()");pg.wait_for_timeout(400);print('2nd BA Dash',pg.evaluate(E))
    print('log',pg.evaluate("[...document.querySelectorAll('#log > *')].slice(-4).map(d=>d.textContent.slice(0,120))"))
    print('errs',errs);c.close()

# kolejność odwrotna: najpierw BA, potem akcja
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(800);pg.click('#hTitle')
    pg.evaluate("send({k:'add',defs:{},t:"+PC+"})");pg.wait_for_timeout(200)
    pg.evaluate("cbSend({r:0,t:0,l:[{id:'r1',i:15}]});cbBegin()");pg.wait_for_timeout(1200);pg.evaluate("selectToken(tokById('r1'))");pg.wait_for_timeout(400)
    E="JSON.stringify(econOf(tokById('r1')))"
    pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].find(b=>/Dash \\(BA\\)/.test(b.textContent)).click()");pg.wait_for_timeout(400);print('BA first',pg.evaluate(E))
    pg.evaluate("[...document.querySelectorAll('#actBar .abBtn')].find(b=>/^🏃 Dash$/.test(b.textContent.trim())).click()");pg.wait_for_timeout(400);print('then action',pg.evaluate(E))
    print('log',pg.evaluate("[...document.querySelectorAll('#log > *')].slice(-2).map(d=>d.textContent.slice(0,120))"),errs);c.close()
