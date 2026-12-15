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
    pg.evaluate("send({k:'add',t:"+pc('wl','Wl','warlock',5,AB)+"})")
    ids=[]
    for nm in ['Ogre','Zombie','Goblin Warrior']:
        pg.evaluate(f"addMonster(CAT.monsters.find(m=>m.name==='{nm}'))");pg.wait_for_timeout(200)
    ids=pg.evaluate("S.tokens.filter(t=>t.sheet.mon).map(t=>t.id)");print(ids)
    pg.evaluate(f"const G=S.grid;const P=(id,x,y)=>{{const t=tokById(id);t.x=x*G;t.y=y*G}};P('wl',3,5);P('{ids[0]}',9,3);P('{ids[1]}',10,6);P('{ids[2]}',8,8);render()")
    def shot(js,name,times):
        pg.evaluate("VX.fx.length=0");pg.evaluate(js)
        last=0;mx=0
        for t in times:
            pg.wait_for_timeout(t-last);last=t;n=pg.evaluate("VX.fx.length");mx=max(mx,n);pg.screenshot(path=f'/tmp/shots/{name}_{t}.png',clip={'x':0,'y':60,'width':900,'height':640})
        return mx
    a,b,cc=ids
    eb=f"animCast({{k:'cast',cid:'wl',sid:'eldritch-blast',type:'force',ids:['{a}','{b}'],atk:[['{a}',15,5,11,'hit',7,'n'],['{a}',18,5,11,'crit',14,'n'],['{b}',3,5,8,'miss',0,'n']]}})"
    print('EB fx max',shot(eb,'eb',[120,420,720,1100]))
    sr=f"animCast({{k:'cast',cid:'wl',sid:'scorching-ray',type:'fire',ids:['{a}'],atk:[['{a}',15,5,11,'hit',6,'n'],['{a}',12,5,11,'hit',8,'n'],['{a}',2,5,11,'miss',0,'n']]}})"
    print('SR fx max',shot(sr,'sr',[150,380,610,900]))
    mm=f"animCast({{k:'cast',cid:'wl',sid:'magic-missile',type:'force',ids:['{a}','{b}'],atk:[['{a}',0,0,0,'auto',3,'n'],['{a}',0,0,0,'auto',4,'n'],['{b}',0,0,0,'auto',2,'n']]}})"
    print('MM fx max',shot(mm,'mm',[200,500,900]))
    cl=f"animCast({{k:'cast',cid:'wl',sid:'chain-lightning',type:'lightning',ids:['{a}','{b}','{cc}'],per:[{{id:'{a}',dmg:40}},{{id:'{b}',dmg:40}},{{id:'{cc}',dmg:40}}],sv:[['{a}',5,0,false],['{b}',18,0,true],['{cc}',3,0,false]]}})"
    print('CL fx max',shot(cl,'cl',[150,450,720,1000]))
    fbx=f"(()=>{{const t=tokById('{b}'),p=tokenCenter(t);animCast({{k:'cast',cid:'wl',sid:'fireball',type:'fire',ids:['{b}','{cc}'],geo:{{sh:'circle',x:p.x,y:p.y,r:S.grid*4}}}})}})()"
    print('FB fx max',shot(fbx,'fbx',[400,760,850,980,1250,1800]))
    bh=f"animCast({{k:'cast',cid:'wl',sid:'burning-hands',type:'fire',ids:['{a}']}})"
    print('BH',shot(bh,'bh',[200,450]))
    print('fps test',pg.evaluate("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<1000)requestAnimationFrame(f);else r(n)};requestAnimationFrame(f)})"))
    # pojedynczy promień nadal starą ścieżką
    print('single',shot(f"animCast({{k:'cast',cid:'wl',sid:'fire-bolt',type:'fire',ids:['{a}'],atk:[['{a}',15,5,11,'hit',6,'n']]}})",'fb',[200]))
    pg.wait_for_timeout(1500);print('errs',errs);assert not errs
    print('OK')
