import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def pc(id,name,cls,lv,ab,extra='',spells='[]',items='[]',feats='[]',sub=''):
    return "{id:'%s',name:'%s',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:%s,saveProf:[],prof:3,level:%d,speed:30,skills:{},items:%s,feats:%s,spellAb:'wis',spellDc:14,spellAtk:6,slots:{max:[4,3,3,1,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}%s}}}"%(id,name,spells,cls,lv,sub,ab,lv,items,feats,extra)
AB="{str:16,dex:16,con:14,int:16,wis:16,cha:14}"
LS="[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1}]"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl')}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.on('dialog',lambda d:d.accept())
    print('castable',pg.evaluate("[CAT.spells.length,CAT.spells.filter(castable).length,CAT.spells.filter(s=>s.__g69).map(s=>s.name).slice(0,30)]"))
    print('orb',pg.evaluate("(()=>{const s=getSpell('chromatic-orb');return [castable(s),s.dice,s.type,s.attack,JSON.stringify(s.typeOpts),!!s.scaling]})()"),'chain',pg.evaluate("(()=>{const s=getSpell('chain-lightning');return [castable(s),JSON.stringify(s.rays),s.save,rayMax(s,8)]})()"),'burst',pg.evaluate("castable(getSpell('sorcerous-burst'))"),'dbf',pg.evaluate("(()=>{const s=getSpell('delayed-blast-fireball');return [castable(s),s.shape,s.size,s.half,JSON.stringify(s.scaling)]})()"))
    pg.evaluate("send({k:'add',t:"+pc('pa','Ser Bran','paladin',5,AB,items=LS)+"})")
    pg.evaluate("send({k:'add',defs:defsFor(['chromatic-orb']),t:"+pc('wz','Ozz','wizard',5,AB,spells="['chromatic-orb']")+"})")
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Ogre'))");pg.wait_for_timeout(300);og=pg.evaluate("S.tokens.find(t=>t.name==='Ogre').id")
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('pa',5,5);P('{og}',6,5);P('wz',2,8);render()")
    pg.evaluate("const i=tokById('pa').sheet.info;i.slots={max:[4,2,0,0,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]};send({k:'sp',id:'pa',p:{info:i}})")
    hp0=pg.evaluate(f"tokById('{og}').sheet.hp")
    pg.evaluate(f"const o=pcStrikeOpts(tokById('pa'))[0];startStrike(tokById('pa'),o);strikePick(tokById('{og}'));K.opt.hit=40;stRender()");pg.wait_for_timeout(200)
    print('przed rzutem select smite ukryty',pg.evaluate("[...document.querySelectorAll('#stPanel .stOpts label')].filter(l=>l.style.display!=='none').map(l=>l.textContent.slice(0,30))"))
    pg.evaluate("strikeRoll()");pg.wait_for_timeout(3500)
    print('pytanie',pg.evaluate("$('#smitePick')&&[...$('#smitePick').querySelectorAll('button')].map(b=>b.textContent)"))
    pg.evaluate("[...$('#smitePick').querySelectorAll('button')].find(b=>/Paladin/.test(b.textContent)).click()");pg.wait_for_timeout(4500);pg.evaluate("try{strikeClose()}catch(e){}")
    print('po smite',hp0,'→',pg.evaluate(f"tokById('{og}').sheet.hp"),pg.evaluate("JSON.stringify(tokById('pa').sheet.info.resUsed)"),pg.evaluate("tokById('pa').sheet.info.slots.used.slice(0,2)"),pg.evaluate(L%3))
    # typ obrażeń
    pg.evaluate("selectToken(tokById('wz'));activateSpell(getSpell('chromatic-orb'))");pg.wait_for_timeout(200)
    print('typePick',pg.evaluate("$('#typePick')&&[...$('#typePick').querySelectorAll('.cbDice button')].map(b=>b.textContent)"))
    pg.evaluate("[...$('#typePick').querySelectorAll('.cbDice button')][1].click()");pg.wait_for_timeout(200);print('po wyborze',pg.evaluate("[castSpell&&castSpell.id,castSpell&&castSpell.type]"))
    pg.evaluate("activateSpell(castSpell)")
    # tryb narracyjny
    pg.evaluate("send({k:'setting',key:'rules',val:{calc:'narr'}})");pg.wait_for_timeout(200)
    h1=pg.evaluate("tokById('pa').sheet.hp")
    pg.evaluate(f"send({{k:'atk',aid:'{og}',an:'Ogre',wn:'Club',res:[{{id:'pa',t:'a',r:15,m:5,ac:15,mode:'n',out:'hit',parts:[[12,'bludgeoning']]}}],dice:[],total:12,who:me}})");pg.wait_for_timeout(400)
    print('narracyjny',h1,'→',pg.evaluate("tokById('pa').sheet.hp"),pg.evaluate(L%2))
    pg.evaluate("send({k:'setting',key:'rules',val:{calc:'anim'}})");pg.wait_for_timeout(200)
    pg.evaluate(f"send({{k:'atk',aid:'{og}',an:'Ogre',wn:'Club',res:[{{id:'pa',t:'a',r:15,m:5,ac:15,mode:'n',out:'hit',parts:[[12,'bludgeoning']]}}],dice:[],total:12,who:me}})");pg.wait_for_timeout(400)
    print('animowany',pg.evaluate("tokById('pa').sheet.hp"))
    # usuwanie
    pg.dblclick('#tpa');pg.wait_for_timeout(500)
    print('dblclick nie usuwa',pg.evaluate("!!tokById('pa')"));pg.keyboard.press('Escape')
    pg.evaluate("document.querySelectorAll('#sheetModal').forEach(e=>e.hidden=true);selectToken(tokById('wz'))");pg.wait_for_timeout(200)
    print('hudDel',pg.evaluate("!!$('#hudDel')"))
    print('errs',errs);c.close()
