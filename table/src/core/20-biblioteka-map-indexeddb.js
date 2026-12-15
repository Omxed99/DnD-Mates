/* ---------- Biblioteka map (IndexedDB) ---------- */
const idb=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function mapsOp(mode,fn){const d=await db();return idb(fn(d.transaction('maps',mode).objectStore('maps')))}
function shrink(f,max){return new Promise(ok=>{const img=new Image();img.onload=()=>{
  const k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),c=document.createElement('canvas');
  c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);ok({data:c.toDataURL('image/webp',.85),w,h})};img.src=URL.createObjectURL(f)})}
async function libRender(){
  const g=$('#libg');let list=[];
  try{list=await mapsOp('readonly',s=>s.getAll())}catch(e){}
  g.innerHTML=list.length?'':'<div class="empty">'+esc(tr('libEmpty'))+'</div>';
  list.forEach(m=>{
    const d=document.createElement('div');d.className='mp';
    d.innerHTML=`<img src="${m.thumb}" alt=""><span>${esc(m.name)}</span><button title="${esc(tr('delete'))}">×</button>`;
    d.onclick=()=>{send({k:'map',map:m.data,w:m.w,h:m.h});$('#lib').hidden=true};
    d.querySelector('button').onclick=async ev=>{ev.stopPropagation();
      if(confirm(tr('delMap',m.name))){await mapsOp('readwrite',s=>s.delete(m.id));libRender()}};
    g.append(d);
  });
}
$('#bLib').onclick=()=>{$('#lib').hidden=false;libRender()};
$('#libX').onclick=()=>$('#lib').hidden=true;
$('#fMap').onchange=async e=>{
  for(const f of e.target.files){
    const m=await shrink(f,2000),t=await shrink(f,240);
    try{await mapsOp('readwrite',s=>s.put({id:uid(),name:f.name.replace(/\.[^.]+$/,''),data:m.data,w:m.w,h:m.h,thumb:t.data}))}
    catch(x){say(tr('mapFail'),'sys')}
  }
  e.target.value='';libRender();
};
$('#bExp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='kampania.json';a.click()};
$('#fImp').onchange=async e=>{
  try{S=JSON.parse(await e.target.files[0].text());ensureSettings();selected=null;render();bc({t:'state',s:redactState()});save()}catch(x){say(tr('loadFail'),'sys')}
  e.target.value='';
};

const ABIL_KEYS=['str','dex','con','int','wis','cha'];
const slug=n=>String(n).toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const abMod=v=>Math.floor((v-10)/2);

