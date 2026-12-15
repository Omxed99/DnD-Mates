import tempfile
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/e2e2.py').read().split("with sync_playwright")[0])
with sync_playwright() as p:
    c=newctx(p,tempfile.mkdtemp());pg,errs=start(c);pg.wait_for_timeout(1200)
    pg.set_viewport_size({'width':1400,'height':800})
    pg.click('#hTitle');pg.wait_for_timeout(300)
    pg.evaluate("$('#bPacks').click()");pg.set_input_files('#fPack',__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../../srd-5.2-pack.json');pg.wait_for_timeout(2500);pg.click('#pkX')
    pg.evaluate("""()=>{const g=S.grid;const base={resist:[],vulnerable:[],immune:[]};
      send({k:'add',defs:defsFor(['fire-bolt']),t:{id:'pc',name:'Mage',color:'#8ab4f8',x:0,y:0,sheet:{...base,hp:50,maxHp:50,ac:12,spells:['fire-bolt'],info:{level:13}}}});
      send({k:'add',t:{id:'c',name:'Gamma',color:'#f88',x:4*g,y:0,sheet:{...base,hp:100,maxHp:100,ac:10,spells:[]}}});render()}""")
    pg.wait_for_timeout(300)
    pg.evaluate("selectToken(S.tokens.find(t=>t.id==='pc'));activateSpell(getSpell('fire-bolt'))")
    m=pg.evaluate("(()=>{const r=$('#map').getBoundingClientRect();return [r.left,r.top,V.z,S.grid]})()")
    x=m[0]+(4*m[3]+m[3]/2)*m[2];y=m[1]+(m[3]/2)*m[2]
    print('pt',x,y,'element',pg.evaluate(f"(()=>{{const e=document.elementFromPoint({x},{y});return e?e.tagName+'#'+e.id+'.'+e.className:null}})()"),'tool',pg.evaluate("tool"),pg.evaluate("castSpell&&castSpell.shape"))
    print('tok rect',pg.evaluate("JSON.stringify($('#tc').getBoundingClientRect())"))
    c.close()
