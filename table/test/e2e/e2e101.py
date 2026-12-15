import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
SP="['cure-wounds','bless','detect-magic','guiding-bolt']"
PC="{id:'cl',name:'Aria',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:16,resist:[],vulnerable:[],immune:[],spells:"+SP+",info:{classes:[{name:'cleric',level:5}],abilities:{str:14,dex:10,con:14,int:10,wis:18,cha:10},saveProf:['wis','cha'],prof:3,level:5,speed:30,skills:{},coins:{cp:25,sp:3,gp:12,pp:1},items:[{uid:'mc',kind:'weapon',ref:'Mace',name:'Mace',equipped:true,cat:'simple',dice:'1d6',dtype:'bludgeoning',props:[],qty:1}],feats:[],spellAb:'wis',spellDc:15,spellAtk:7,slots:{max:[4,3,2,0,0,0,0,0,0],used:[1,0,0,0,0,0,0,0,0]}}}}"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.on('dialog',lambda d:d.accept())
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    pg.evaluate(f"send({{k:'add',defs:defsFor({SP}),t:{PC}}})");pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Ogre'))");pg.wait_for_timeout(400)
    og=pg.evaluate("S.tokens.find(t=>t.sheet.mon).id");pg.evaluate(f"tokById('{og}').x=150;tokById('{og}').y=100;render()")
    print('header',pg.evaluate("[!!$('#bUndo'),!!$('#bHb'),!!$('#bStats'),!!$('#animSel')]"))
    # 54 move animation
    pg.evaluate("send({k:'move',id:'cl',x:300,y:250})");pg.wait_for_timeout(120)
    print('move anim',pg.evaluate("$('#tcl').getAnimations().length"),pg.evaluate("VX.ps.length>0"));pg.wait_for_timeout(1200)
    # 66 off
    pg.evaluate("const s=$('#animSel');s.value='off';s.dispatchEvent(new Event('change'))");pg.evaluate("send({k:'move',id:'cl',x:100,y:100})");pg.wait_for_timeout(100)
    print('off anim',pg.evaluate("$('#tcl').getAnimations().length"),pg.evaluate("VX.ps.length"));pg.evaluate("const s=$('#animSel');s.value='full';s.dispatchEvent(new Event('change'))")
    # combat + stats + end turn + timer
    pg.evaluate("cbCreate()");pg.wait_for_timeout(200);pg.click('#bCombat');pg.wait_for_timeout(300)
    pg.evaluate("$('#cbTimer').value='30';$('#cbTimer').dispatchEvent(new Event('change'))");pg.wait_for_timeout(100)
    pg.evaluate(f"cbBegin()");pg.wait_for_timeout(600)
    pg.evaluate("cbSend(Object.assign({},S.combat,{t:S.combat.l.findIndex(x=>x.id==='cl')}));selectToken(tokById('cl'));turnStart('cl')");pg.wait_for_timeout(1200)
    print('timer',pg.evaluate("$('#ttPill')&&!$('#ttPill').hidden&&$('#ttPill').innerText"))
    pg.evaluate(f"const o=pcStrikeOpts(tokById('cl')).find(o=>o.name==='Mace');startStrike(tokById('cl'),o);strikePick(tokById('{og}'))");pg.wait_for_timeout(200)
    hp0=pg.evaluate(f"tokById('{og}').sheet.hp");pg.evaluate("K.opt.hit=30;strikeRoll()");pg.wait_for_timeout(5000);pg.evaluate("try{strikeClose()}catch(e){}")
    hp1=pg.evaluate(f"tokById('{og}').sheet.hp");print('hp',hp0,hp1,'econ',pg.evaluate("JSON.stringify(econOf(tokById('cl')))"))
    print('stats combat',pg.evaluate("JSON.stringify(S.stats.combat)")[:200])
    pg.evaluate("selectToken(tokById('cl'));actBarRender()");end="[...document.querySelectorAll('#actBar .abBtn')].find(b=>/Koniec tury|End turn|Zostało|Still/.test(b.textContent))"
    pg.evaluate(end+".click()");pg.wait_for_timeout(200);print('confirm text',pg.evaluate(end+".textContent"))
    pg.evaluate(end+".click()");pg.wait_for_timeout(600);print('turn sum',pg.evaluate(L%3))
    # undo
    print('undo title',pg.evaluate("$('#bUndo').title"));n=pg.evaluate("UNDO.length")
    pg.evaluate(f"send({{k:'sp',id:'{og}',p:{{hp:1}}}})");pg.wait_for_timeout(300);pg.keyboard.press('Control+z');pg.wait_for_timeout(500)
    print('after undo hp',pg.evaluate(f"tokById('{og}').sheet.hp"),'expected',hp1,pg.evaluate(L%1))
    pg.evaluate("cbEnd()");pg.wait_for_timeout(600);print('summary',pg.evaluate("[...document.querySelectorAll('#log .stSum')].map(e=>e.innerText.slice(0,200))"))
    pg.evaluate("statsOpen()");pg.wait_for_timeout(300);print('stats box',pg.evaluate("$('#statsBox .stTbl')&&$('#statsBox .stTbl').innerText.slice(0,160)"));pg.screenshot(path='/tmp/v17_stats.png');pg.evaluate("$('#statsBox').remove()")
    # tooltips
    pg.evaluate("send({k:'sys',text:'Ogre is Grappled and Prone; Aria casts Bless'})");pg.wait_for_timeout(200)
    print('tips',pg.evaluate("[...document.querySelectorAll('#log .tip')].slice(-3).map(e=>e.dataset.tip)"))
    pg.hover("#log .tip >> nth=-1");pg.wait_for_timeout(200);print('tipbox',pg.evaluate("$('#tipBox').innerText.slice(0,80)"))
    # coins + prepare + print via sheet
    pg.evaluate("window.open=()=>null;openSheets(tokById('cl'))");pg.wait_for_timeout(800);pg.evaluate("pgTab('items')");pg.wait_for_timeout(200)
    print('coin total',pg.evaluate("[...document.querySelectorAll('#pgItems .smd')].map(e=>e.innerText).find(t=>/wartość|Total/.test(t))"))
    pg.evaluate("[...document.querySelectorAll('#pgItems button')].find(b=>/złoto|gold/.test(b.textContent)).click()");pg.wait_for_timeout(300)
    print('coins after',pg.evaluate("JSON.stringify(smInfo.coins)"))
    pg.evaluate("const r=document.querySelector('.coinX');const [a,f,_,t]=[r.children[0],r.children[1],0,r.children[3]];a.value=2;f.value='gp';t.value='sp';r.querySelector('button').click()");pg.wait_for_timeout(300);print('exchanged',pg.evaluate("JSON.stringify(smInfo.coins)"))
    pg.evaluate("pgTab('spells')");pg.wait_for_timeout(200);print('prep btn',pg.evaluate("!!$('#pgPrepBtn')"),'print btn',pg.evaluate("!!$('#pgPrint')"))
    pg.evaluate("$('#pgPrint').click()");pg.wait_for_timeout(800);print('print frame',pg.evaluate("$('#printFrame')&&$('#printFrame').contentDocument.body.innerText.slice(0,120)"))
    pg.evaluate("$('#pgPrepBtn').click()");pg.wait_for_timeout(500);print('prep box',pg.evaluate("$('#prepBox')&&$('#prepBox .prepCnt').textContent"),pg.evaluate("$('#prepBox .bk').children.length"))
    pg.evaluate("[...document.querySelectorAll('#prepBox .bk label')].filter(l=>/Shield of Faith|Spiritual Weapon/.test(l.textContent)).forEach(l=>{const c=l.querySelector('input');if(!c.checked){c.click()}})");pg.wait_for_timeout(100)
    pg.screenshot(path='/tmp/v17_prep.png');pg.evaluate("$('#prepBox .primary').click()");pg.wait_for_timeout(600)
    print('prepared',pg.evaluate("tokById('cl').sheet.info.book.cleric.p.map(id=>getSpell(id).name)"),pg.evaluate(L%1))
    # ritual
    pg.evaluate("selectToken(tokById('cl'));activateSpell(getSpell('detect-magic'))");pg.wait_for_timeout(300);print('ritual opt',pg.evaluate("$('#cbSlot')&&[...$('#cbSlot').options].map(o=>o.text)"),pg.evaluate("slotChoices().map(c=>c.v)"))
    pg.evaluate("try{$('#cbCancel').click()}catch(e){}")
    pg.evaluate("longRestTok(tokById('cl'))");pg.wait_for_timeout(500);print('prepAsk',pg.evaluate("[...document.querySelectorAll('#log .m')].slice(-2).map(m=>m.innerText)"))
    # homebrew
    pg.evaluate("hbOpen()");pg.wait_for_timeout(500);pg.evaluate("[...document.querySelectorAll('#hbBox .hbList .primary')][0].click()");pg.wait_for_timeout(400)
    pg.evaluate("const f=[...document.querySelectorAll('#hbBox .hbForm input')];f[0].value='Bagienny Troll';f[2].value='60';f[3].value='14';const ta=[...document.querySelectorAll('#hbBox textarea')];ta[1].value='Multiattack. The troll makes two Claw attacks.\\nClaw. Melee Attack Roll: +6, reach 5 ft. Hit: 9 (2d4 + 4) Slashing damage.';ta[1].dispatchEvent(new Event('input'))")
    pg.wait_for_timeout(200);print('hb preview',pg.evaluate("$('#hbBox .hbPrev').innerText"))
    pg.evaluate("[...document.querySelectorAll('#hbBox .hbBtns .primary')][0].click()");pg.wait_for_timeout(800)
    print('hb monster',pg.evaluate("JSON.stringify((CAT.monsters.find(m=>m.name==='Bagienny Troll')||{}).actions)"))
    pg.evaluate("[...document.querySelectorAll('#hbBox .hbTabs button')][2].click()");pg.wait_for_timeout(400);pg.evaluate("[...document.querySelectorAll('#hbBox .hbList .primary')][0].click()");pg.wait_for_timeout(400)
    pg.evaluate("const f=[...document.querySelectorAll('#hbBox .hbForm input')];f[0].value='Ostrze Burzy';$('#hbBox .hbForm select').value='weapon';f.find(i=>i.placeholder==='1d8').value='1d10';[...document.querySelectorAll('#hbBox .hbBtns .primary')][0].click()");pg.wait_for_timeout(800)
    print('hb item',pg.evaluate("JSON.stringify(itemCatalog().find(i=>i.name==='Ostrze Burzy'))")[:160])
    pg.screenshot(path='/tmp/v17_hb.png')
    print('errs',errs);c.close()
