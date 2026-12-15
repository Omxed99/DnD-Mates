import tempfile,json
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def PC(i,n,x,y,cls,feats='[]',items='[]',sub='',ab="{str:16,dex:16,con:14,int:14,wis:14,cha:16}",extra=''):
  return "{id:'%s',name:'%s',color:'#7aa7ff',x:%d,y:%d,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:[],info:{classes:%s,subclass:'%s',abilities:%s,saveProf:['wis','cha'],prof:3,level:%d,speed:30,skills:{stealth:1},items:%s,feats:%s,mastery:['Shortsword','Scimitar'],spellAb:'int',spellDc:15,spellAtk:7%s}}}"%(i,n,x,y,cls,sub,ab,sum(int(z) for z in __import__('re').findall(r"level:(\d+)",cls)),items,feats,extra)
SS="{kind:'weapon',ref:'Shortsword',name:'Shortsword',equipped:true,cat:'martial',dice:'1d6',dtype:'piercing',props:['finesse','light'],mastery:'vex',qty:1}"
SC="{kind:'weapon',ref:'Scimitar',name:'Scimitar',equipped:true,cat:'martial',dice:'1d6',dtype:'slashing',props:['finesse','light'],mastery:'nick',qty:1}"
GS="{kind:'weapon',ref:'Greatsword',name:'Greatsword',equipped:true,cat:'martial',dice:'2d6',dtype:'slashing',props:['heavy','two-handed'],mastery:'graze',qty:1}"
LB="{kind:'weapon',ref:'Longbow',name:'Longbow',equipped:true,cat:'martial',dice:'1d8',dtype:'piercing',props:['heavy','two-handed'],ranged:true,range:'150/600',mastery:'slow',qty:1}"
GL="{kind:'weapon',ref:'Glaive',name:'Glaive',equipped:true,cat:'martial',dice:'1d10',dtype:'slashing',props:['heavy','reach','two-handed'],mastery:'graze',qty:1}"
L="[...document.querySelectorAll('#log .m')].slice(-3).map(m=>m.textContent)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200);pg.set_viewport_size({'width':1400,'height':900})
    pg.on('dialog',lambda d:d.accept())
    pg.click('#hTitle');pg.wait_for_timeout(300);pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(3500);pg.click('#pkX');pg.wait_for_timeout(300)
    toks=[PC('pal','Pal',50,50,"[{name:'paladin',level:10}]"),PC('ally','Ally',100,50,"[{name:'fighter',level:5}]"),PC('far','Far',500,500,"[{name:'fighter',level:5}]"),
      PC('mk','Monk',50,150,"[{name:'monk',level:5}]"),PC('rg','Rogue',100,150,"[{name:'rogue',level:5}]",items='['+SS+','+SC+']'),PC('bb','Barb',150,150,"[{name:'barbarian',level:5}]",feats="['great-weapon-master','savage-attacker','great-weapon-fighting']",items='['+GS+']'),
      PC('bm','BM',200,150,"[{name:'fighter',level:7}]",sub='Battle Master',feats="['sharpshooter','lucky','polearm-master','sentinel']",items='['+LB+','+GL+']'),
      PC('mc','Multi',250,150,"[{name:'wizard',level:3},{name:'cleric',level:2}]",feats="['magic-initiate']",extra=",book:{wizard:{c:['fire-bolt'],p:['magic-missile']},cleric:{c:[],p:['cure-wounds']}},slots:{max:[4,2,0,0,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}")]
    for t in toks: pg.evaluate(f"send({{k:'add',t:{t}}})")
    pg.evaluate("addMonster(CAT.monsters.find(m=>m.name==='Ogre'))");pg.wait_for_timeout(300);og=pg.evaluate("S.tokens.find(t=>t.sheet.mon).id")
    print('aura ally/far/pal',pg.evaluate("[saveMod(tokById('ally'),'wis')-_sm17(tokById('ally'),'wis'),auraBonus(tokById('far')),auraBonus(tokById('pal'))]"))
    pg.evaluate("addFx('ally',{c:'frightened'})");pg.wait_for_timeout(200);print('courage',pg.evaluate("fxOf(tokById('ally')).map(f=>f.n)"),pg.evaluate(L)[-1])
    print('feats extra',pg.evaluate("CAT.feats.filter(f=>f.extra).map(f=>f.id)"))
    print('res',pg.evaluate("[resDefs(tokById('bm').sheet.info).map(d=>d.id+':'+d.max),resDefs(tokById('mk').sheet.info).map(d=>d.id)]"))
    # combat for action bar
    pg.evaluate("cbCreate()");pg.wait_for_timeout(200)
    pg.evaluate("cbSend(Object.assign({},S.combat,{l:S.combat.l.map((x,i)=>Object.assign({},x,{i:30-i}))}))");pg.wait_for_timeout(100);pg.evaluate("cbBegin()");pg.wait_for_timeout(1000)
    for tid in ['mk','rg','bb']:
        pg.evaluate(f"cbSend(Object.assign({{}},S.combat,{{t:S.combat.l.findIndex(x=>x.id==='{tid}')}}));selectToken(tokById('{tid}'));turnStart('{tid}')");pg.wait_for_timeout(400);print(tid,'buttons',pg.evaluate("[...document.querySelectorAll('#actBar .abBtn.cls')].map(b=>b.textContent)"))
    pg.evaluate("cbSend(Object.assign({},S.combat,{t:S.combat.l.findIndex(x=>x.id==='mk')}));selectToken(tokById('mk'))");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#actBar .abBtn.cls')].find(b=>/Flurry/.test(b.textContent)).click()");pg.wait_for_timeout(300)
    print('flurry',pg.evaluate("[K&&K.flurry,K&&K.uses,tokById('mk').sheet.info.resUsed&&tokById('mk').sheet.info.resUsed.focus,econOf(tokById('mk')).b]"));pg.evaluate("strikeClose()")
    pg.evaluate("cbSend(Object.assign({},S.combat,{t:S.combat.l.findIndex(x=>x.id==='bb')}));selectToken(tokById('bb'))");pg.wait_for_timeout(300);pg.evaluate("[...document.querySelectorAll('#actBar .abBtn.cls')].find(b=>/Reckless/.test(b.textContent)).click()");pg.wait_for_timeout(200)
    print('reckless mode',pg.evaluate(f"[atkModeOf(tokById('bb'),tokById('{og}'),{{melee:true,dist:5}}),atkModeOf(tokById('{og}'),tokById('bb'),{{melee:true,dist:5}})]"))
    # TWF
    print('twf opts',pg.evaluate("strikeOpts(tokById('rg')).filter(o=>o.off).map(o=>o.name+' '+JSON.stringify(o.parts[0])+' '+o.offUses)"))
    # GWM/GWF/savage
    print('bb opts',pg.evaluate("strikeOpts(tokById('bb')).filter(o=>o.w).map(o=>o.name+' gwf:'+!!o.gwf+' '+o.parts.map(p=>p.n+'d'+p.s+'+'+p.f).join('|'))"))
    pg.evaluate(f"tokById('{og}').x=200;tokById('{og}').y=200;tokById('bb').x=150;tokById('bb').y=200;render()")
    pg.evaluate(f"const o=strikeOpts(tokById('bb')).find(o=>o.name==='Greatsword');o.hit=40;startStrike(tokById('bb'),o);K.uses='free';strikePick(tokById('{og}'));strikeRoll()");pg.wait_for_timeout(5000)
    print('gs hit',pg.evaluate(L)[-1][:140],'sav',pg.evaluate("econOf(tokById('bb')).sav"));pg.evaluate("strikeClose()")
    # BM maneuvers trip + sharpshooter + lucky
    pg.evaluate(f"setCover(tokById('{og}'),'tq')");pg.wait_for_timeout(200)
    pg.evaluate(f"tokById('bm').x=200;tokById('bm').y=500;render();const o=strikeOpts(tokById('bm')).find(o=>o.name==='Longbow');startStrike(tokById('bm'),o);K.uses='free';strikePick(tokById('{og}'))");pg.wait_for_timeout(200)
    print('bm panel',pg.evaluate("$('#stPanel').textContent.slice(0,260)"))
    print('sharp ac',pg.evaluate(f"acOf(tokById('{og}'))-sharpCover(tokById('bm'),K.opt,tokById('{og}'))"),'long?',pg.evaluate(f"stRange(tokById('{og}')).long"))
    pg.evaluate("K.man='trip';K.opt.hit=40;strikeRoll()");pg.wait_for_timeout(5000)
    print('trip',pg.evaluate(L)[-2:],'sup used',pg.evaluate("tokById('bm').sheet.info.resUsed.sup"))
    pg.evaluate("strikeClose()")
    print('polearm opt',pg.evaluate("strikeOpts(tokById('bm')).filter(o=>/butt|drugi/.test(o.name)).map(o=>o.name+' '+o.offUses)"))
    # multiclass
    pg.evaluate("selectToken(tokById('mc'));activateSpell(getSpell('cure-wounds'))");pg.wait_for_timeout(300)
    print('cure DC/atk',pg.evaluate("[$('#cbDc').value,$('#cbAtk').value,castAbFor(castSpell)]"),'parts',pg.evaluate("castParts(castSpell,1)"))
    pg.evaluate("$('#cbCancel')&&$('#cbCancel').click();activateSpell(getSpell('cure-wounds'))")
    pg.evaluate("activateSpell(getSpell('fire-bolt'))");pg.wait_for_timeout(300);print('firebolt ab',pg.evaluate("[$('#cbAtk').value,castAbFor(castSpell)]"));pg.evaluate("activateSpell(getSpell('fire-bolt'))")
    # magic initiate card
    pg.evaluate("window.open=()=>null;openSheets(tokById('mc'))");pg.wait_for_timeout(800);pg.evaluate("pgTab('features')")
    print('mi card',pg.evaluate("!!document.querySelector('#pgMi')"),pg.evaluate("[...document.querySelectorAll('#pgMi select')].map(s=>s.options.length)"))
    pg.evaluate("smInfo.mi={list:'cleric',ab:'wis',c:['sacred-flame','guidance'],l1:'bless'};smTouch();smView()");pg.wait_for_timeout(1500)
    print('mi spells on token',pg.evaluate("tokById('mc').sheet.spells"),'castab line',pg.evaluate("$('#pgCastAb')&&$('#pgCastAb').textContent"))
    print('errs',errs);c.close()
