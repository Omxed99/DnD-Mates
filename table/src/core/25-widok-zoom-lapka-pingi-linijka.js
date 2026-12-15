/* ---------- Widok: zoom, łapka, pingi, linijka ---------- */
const V={z:1,x:0,y:0},stage=$('#stage');let tool=null;
function view(){$('#map').style.transform=`translate(${V.x}px,${V.y}px) scale(${V.z})`}
function setZoom(v){
  const nz=2*Math.pow(0.125,v/100),cx=stage.clientWidth/2,cy=stage.clientHeight/2;
  const mx=(cx-V.x)/V.z,my=(cy-V.y)/V.z;
  V.z=nz;V.x=cx-mx*nz;V.y=cy-my*nz;view();$('#zv').textContent=Math.round(nz*100)+'%';
}
$('#zoom').oninput=e=>setZoom(+e.target.value);
$('#bZoom').onclick=()=>{$('#zoomFly').hidden=!$('#zoomFly').hidden;$('#bZoom').classList.toggle('on',!$('#zoomFly').hidden)};
function setTool(t){
  tool=tool===t?null:t;
  castSpell=null;aim=null;aimLocked=false;castSlotFor=null;cast=null;$('#castBar').hidden=true;clearAoe();document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));
  $('#bHand').classList.toggle('on',tool==='hand');$('#bPing').classList.toggle('on',tool==='ping');$('#bRuler').classList.toggle('on',tool==='ruler');
  stage.dataset.tool=tool||'';stage.dataset.pick=castSpell&&castSpell.shape==='single'?'1':'';renderHud();
}
function activateSpell(def){
  if(castSpell===def){castSpell=null;tool=null}else{castSpell=def;tool='spell'}
  aim=null;aimLocked=false;castSlotFor=null;cast=null;clearAoe();document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));
  $('#bHand').classList.remove('on');$('#bPing').classList.remove('on');$('#bRuler').classList.remove('on');
  stage.dataset.tool=tool||'';stage.dataset.pick=castSpell&&castSpell.shape==='single'?'1':'';renderHud();$('#castBar').hidden=true;
  if(castSpell&&castSpell.shape==='single'&&selected)startPick();
}
$('#bHand').onclick=()=>setTool('hand');$('#bPing').onclick=()=>setTool('ping');$('#bRuler').onclick=()=>setTool('ruler');

