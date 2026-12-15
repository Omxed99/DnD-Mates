import tempfile,json
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
SP="['fireball','cure-wounds','scorching-ray']"
PC="{id:'w',name:'Wiz',color:'#7aa7ff',x:50,y:200,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:"+SP+",info:{classes:[{name:'wizard',level:9}],abilities:{str:12,dex:14,con:14,int:18,wis:18,cha:10},saveProf:['int','wis'],prof:4,level:9,speed:30,skills:{},items:[{kind:'weapon',name:'Longbow',equipped:true,cat:'martial',dice:'1d8',dtype:'piercing',props:['heavy','two-handed'],ranged:true,range:'150/600',qty:1}],feats:[],spellAb:'int',spellDc:16,spellAtk:8,slots:{max:[4,3,3,3,1,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}}}}"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.evaluate(f"send({{k:'add',defs:defsFor({SP}),t:{PC}}})")
    pg.evaluate("['Ogre','Goblin Warrior','Goblin Warrior'].forEach(n=>addMonster(CAT.monsters.find(m=>m.name===n)))");pg.wait_for_timeout(300)
    ids=pg.evaluate("S.tokens.filter(t=>t.sheet.mon).map(t=>t.id)")
    pg.evaluate(f"tokById('{ids[0]}').x=100;tokById('{ids[0]}').y=200;tokById('{ids[1]}').x=450;tokById('{ids[1]}').y=150;tokById('{ids[2]}').x=500;tokById('{ids[2]}').y=200;render()")
    pg.evaluate("selectToken(tokById('w'));activateSpell(getSpell('fireball'))");pg.wait_for_timeout(200)
    pg.evaluate(f"const c=tokenCenter(tokById('{ids[1]}'));drawAim(c.x+25,c.y+10);openCastBar()");pg.wait_for_timeout(200)
    pg.evaluate("rollSaves()");pg.wait_for_timeout(3500);pg.evaluate("startRoll(false)");pg.wait_for_timeout(3500);pg.evaluate("$('#cbApply').click()")
    
    for k in range(6):
        pg.wait_for_timeout(110);print(k,pg.evaluate("[...document.querySelectorAll('#fxLayer .fxp')].map(e=>e.className+' '+getComputedStyle(e).opacity+' '+e.getBoundingClientRect().width.toFixed(0)+'@'+e.getBoundingClientRect().left.toFixed(0)).join(' | ')"),pg.evaluate("!!$('#fxLayer')&&$('#fxLayer').isConnected"))
        if k==4:
            pg.evaluate("document.getAnimations().forEach(a=>a.pause())")
            print(pg.evaluate("[...document.querySelectorAll('#fxLayer .fxp')].map(e=>{const r=e.getBoundingClientRect();const el=document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2).slice(0,4).map(x=>x.id||x.className);return [r.left,r.top,r.width,r.height,getComputedStyle(e).backgroundImage.slice(0,50),getComputedStyle(e).visibility,el]})"))
            pg.screenshot(path="/tmp/a1.png",clip={'x':300,'y':150,'width':450,'height':350})
    c.close()
