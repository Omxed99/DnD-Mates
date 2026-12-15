/* ================= m67: ikony liniowe zamiast emoji (Lucide, ISC) ================= */
/*NOTHEME*/
const IC_MAP=/*IC_MAP*/{};const IC_SVG=/*IC_SVG*/{};
const IC_MODES=['line','text','emoji'];
function icMode(){try{const v=localStorage.getItem('gvIcons');if(IC_MODES.includes(v))return v}catch(e){}return'line'}
/* wiodące emoji (z wariantem i łącznikami) */
const IC_RE=/^(\s*)((?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}][\u{FE0F}\u{200D}]*)+)(\s*)/u;
const IC_SEL='[data-i],button,summary,label,h2,h3,h4,b,strong,a.btn,.btn,span.hdr,.hmItem,.tab,.pgTabs button,.dmTab,.fpHead b,.rxBox>b,legend,th,.badge,.chip';
function icSvg(doc,name){const s=doc.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','lic');s.setAttribute('aria-hidden','true');
  s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.innerHTML=IC_SVG[name]||'';return s}
function icEl(el){const mode=icMode();if(mode==='emoji')return;const doc=el.ownerDocument;
  for(const n of [...el.childNodes]){if(n.nodeType!==3)continue;const m=IC_RE.exec(n.nodeValue);if(!m)continue;
    const em=m[2],key=[...em.replace(/[\u{FE0F}\u{200D}]/gu,'')][0],name=IC_MAP[key];
    const rest=n.nodeValue.slice(m[0].length),iconOnly=!rest.trim()&&![...el.childNodes].some(x=>x!==n&&(x.nodeType===3?x.nodeValue.trim():x.nodeType===1&&!x.classList.contains('emo')&&x.tagName!=='svg'));
    /* emoji zostaje w DOM (ukryte), żeby kod szukający przycisków po emoji dalej działał */
    const hid=doc.createElement('span');hid.className='emo';hid.textContent=m[1]+em+m[3];
    const frag=doc.createDocumentFragment();
    if(iconOnly)el.classList.add('icOnly');if(name&&(mode==='line'||iconOnly))frag.append(icSvg(doc,name));else if(!name&&iconOnly){hid.className='emo keep'}
    frag.append(hid);n.nodeValue=rest;el.insertBefore(frag,n);break}}
function icScan(root){try{if(icMode()==='emoji')return;(root.querySelectorAll?root:document).querySelectorAll(IC_SEL).forEach(el=>{if(el.closest('#log,.cbody,.ent,#catList .ci p'))return;icEl(el)});
  if(root.querySelectorAll)root.querySelectorAll('option').forEach(o=>{const m=IC_RE.exec(o.text);if(m&&!o.dataset.ico){o.dataset.ico=1;o.text=o.text.slice(m[0].length)}})}catch(e){}}
const icDocs=new Set();
function icWatch(doc){if(!doc||icDocs.has(doc))return;icDocs.add(doc);
  if(!doc.getElementById('icCss')){const st=doc.createElement('style');st.id='icCss';st.textContent=`.lic{width:1.05em;height:1.05em;vertical-align:-.17em;margin-right:.38em;flex:none;stroke-width:2}
    .icOnly>.lic{margin-right:0}.emo{display:none}.emo.keep{display:inline}
    #tools button .lic{width:20px;height:20px;margin:0}#bTray .lic{margin:0}`;doc.head.append(st)}
  let q=false;const run=()=>{q=false;icScan(doc.body)};
  new MutationObserver(()=>{if(!q){q=true;(doc.defaultView||window).requestAnimationFrame(run)}}).observe(doc.body,{childList:true,subtree:true,characterData:true});run()}
icWatch(document);
/* okno karty postaci w osobnym oknie */
setInterval(()=>{try{if(typeof sdoc!=='undefined'&&sdoc&&sdoc!==document&&sdoc.body)icWatch(sdoc)}catch(e){}},1500);
/* wybór: ikony / sam tekst / emoji */
function icUi(){if($('#iconSel'))return;const a=$('#themeSel')||$('#animSel');if(!a)return;const s=document.createElement('select');s.id='iconSel';s.title=tr('icT');
  IC_MODES.forEach(v=>s.append(new Option(tr('ic_'+v),v)));s.value=icMode();s.onchange=()=>{try{localStorage.setItem('gvIcons',s.value)}catch(e){}location.reload()};a.after(s)}
addI18n({icT:'Icons',ic_line:'Line icons',ic_text:'Text only',ic_emoji:'Emoji'},{icT:'Ikony',ic_line:'Ikony liniowe',ic_text:'Sam tekst',ic_emoji:'Emoji'});

/*/NOTHEME*/
