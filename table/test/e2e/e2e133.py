import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
PC="{id:'f1',name:'Brom',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:20,maxHp:20,ac:16,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:[{name:'fighter',level:2}],abilities:{str:16,dex:12,con:14,int:10,wis:10,cha:10},saveProf:['str','con'],prof:2,level:2,speed:30,skills:{},items:[],feats:[]}}}"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1000);pg.set_viewport_size({'width':1300,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    print('subs',pg.evaluate("CAT.subclasses.length"),pg.evaluate("CAT.subclasses.map(s=>s.name).join(', ')"))
    pg.evaluate("send({k:'add',defs:{},t:"+PC+"})");pg.wait_for_timeout(300)
    pg.evaluate("openLevelUp(tokById('f1'))");pg.wait_for_timeout(300)
    print('steps',pg.evaluate("$('#wzSteps').textContent"))
    pg.click('#wzNext');pg.wait_for_timeout(300)
    print('feat step',pg.evaluate("$('#wzBody').innerText.slice(0,300)"),'| next disabled',pg.evaluate("$('#wzNext').disabled"))
    pg.select_option('.luSub select','Champion');pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/lv1.png')
    print('after pick',pg.evaluate("$('#wzNext').disabled"),pg.evaluate("$('#wzBody').innerText.slice(300,600)"))
    for i in range(4):
        if pg.evaluate("$('#pcWiz').hidden"):break
        pg.click('#wzNext');pg.wait_for_timeout(300)
    i=pg.evaluate("tokById('f1').sheet.info");print('lvl',i['classes'],'sub',i.get('subclass'))
    print('log',pg.evaluate("[...document.querySelectorAll('#log div')].slice(-3).map(d=>d.textContent).join(' || ')"))
    # level 4 -> 5: Extra Attack
    pg.evaluate("tokById('f1').sheet.info.classes[0].level=4");pg.evaluate("openLevelUp(tokById('f1'))");pg.wait_for_timeout(300)
    print('steps5',pg.evaluate("$('#wzSteps').textContent"));pg.click('#wzNext');pg.wait_for_timeout(300);print('feat5',pg.evaluate("$('#wzBody').innerText.slice(0,200)"))
    pg.evaluate("$('#wzX')?$('#wzX').click():($('#pcWiz').hidden=true,lu=null)");pg.wait_for_timeout(200)
    pg.evaluate("window.open=()=>null;openSheets(tokById('f1'))");pg.wait_for_timeout(1000)
    print('sheet',pg.evaluate("(()=>{const d=sdoc;const s=d.querySelector('#pgClsF');return s?s.innerText.slice(0,400):'none'})()"))
    print('subsel',pg.evaluate("[...sdoc.querySelectorAll('.subSel select')].map(s=>s.value)"))
    pg.evaluate("pgTab('features')");pg.wait_for_timeout(300);pg.evaluate("sdoc.querySelector('#pgClsF').scrollIntoView()");pg.wait_for_timeout(200);pg.screenshot(path='/tmp/lv2.png')
    print('errs',errs);c.close()
