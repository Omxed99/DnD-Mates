import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
def pc(id,name,cls,lv,ab,extra='',spells='[]',items='[]',feats='[]',sub=''):
    return "{id:'%s',name:'%s',color:'#7aa7ff',x:100,y:100,owner:'MG',sheet:{hp:40,maxHp:40,ac:15,resist:[],vulnerable:[],immune:[],spells:%s,info:{classes:[{name:'%s',level:%d}],subclass:'%s',abilities:%s,saveProf:[],prof:3,level:%d,speed:30,skills:{},items:%s,feats:%s,spellAb:'wis',spellDc:14,spellAtk:6,slots:{max:[4,3,3,1,0,0,0,0,0],used:[0,0,0,0,0,0,0,0,0]}%s}}}"%(id,name,spells,cls,lv,sub,ab,lv,items,feats,extra)
AB="{str:16,dex:16,con:14,int:16,wis:16,cha:14}"
LS="[{uid:'ls',kind:'weapon',ref:'Longsword',name:'Longsword',equipped:true,cat:'martial',dice:'1d8',vers:'1d10',dtype:'slashing',props:['versatile'],qty:1}]"
L="[...document.querySelectorAll('#log .m')].slice(-%d).map(m=>m.innerText)"
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());c.add_init_script("try{localStorage.setItem('lang','pl')}catch(e){}");pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.evaluate("isHost=true;window.__pp=peer;peer={open:false,id:'stol-abc'}")
    pg.evaluate("$('#bLink').click()");pg.wait_for_timeout(200)
    st=pg.evaluate("$('#status').textContent");print('wait status:',st);assert 'uruchamia' in st
    assert pg.evaluate("!$('#linkBox')")
    pg.evaluate("peer.open=true")
    pg.set_viewport_size({'width':1400,'height':900});pg.click('#hTitle');pg.wait_for_timeout(300);pg.click('#bLink');pg.wait_for_timeout(300)
    v=pg.evaluate("$('#linkBox input').value");print('link:',v);assert v.endswith('#room=stol-abc') or '#room=stol-abc' in v
    print('msg:',pg.evaluate("$('#linkBox .smd:last-child').textContent"))
    pg.click('#linkBox button:not(.x)');pg.wait_for_timeout(200)
    print('msg2:',pg.evaluate("$('#linkBox .smd:last-child').textContent"))
    pg.click('#linkBox .x');assert pg.evaluate("!$('#linkBox')")
    pg.evaluate("navigator.clipboard.writeText=()=>Promise.reject(new Error('x'));document.execCommand=()=>false")
    pg.click('#bLink');pg.wait_for_timeout(300)
    m3=pg.evaluate("$('#linkBox .smd:last-child').textContent");print('blocked:',m3);assert 'zablokowała' in m3
    assert pg.evaluate("$('#linkBox input').value").endswith('stol-abc')
    print('errs',errs);assert not errs
    print('OK')
