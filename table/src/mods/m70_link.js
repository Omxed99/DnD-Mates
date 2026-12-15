
/* ================= m70: kopiowanie linku do pokoju — działa też tam, gdzie przeglądarka blokuje schowek ================= */
function roomLink(){try{if(!isHost||!peer||!peer.open||!peer.id)return'';return location.href.split('#')[0]+'#room='+peer.id+(typeof iceHash==='function'?iceHash():'')}catch(e){return''}}
function copyOld(t){try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.append(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}
async function copyText(t){try{if(navigator.clipboard&&isSecureContext){await navigator.clipboard.writeText(t);return true}}catch(e){}return copyOld(t)}
function linkBoxOpen(link,copied){let m=$('#linkBox');if(m)m.remove();
  m=hE('div',{id:'linkBox'});const head=hE('div',{className:'fpHead'},hE('b',{textContent:'🔗 '+tr('lnkH')}),hE('button',{className:'x',textContent:'×'}));head.querySelector('.x').onclick=()=>m.remove();
  const inp=hE('input',{type:'text',readOnly:true,value:link});inp.style.cssText='width:100%;font:12px monospace';inp.onfocus=()=>inp.select();
  const msg=hE('div',{className:'smd',textContent:tr(copied?'linkCopied':'lnkManual')});
  const b=hE('button',{textContent:'📋 '+tr('lnkCopy')});b.onclick=async()=>{inp.focus();inp.select();const ok=await copyText(link)||(()=>{try{return document.execCommand('copy')}catch(e){return false}})();msg.textContent=tr(ok?'linkCopied':'lnkManual');if(ok)status('linkCopied')};
  const row=hE('div',{},b);row.style.cssText='display:flex;gap:8px;justify-content:flex-end';
  m.append(head,hE('div',{className:'smd',textContent:tr('lnkHint')}),inp,row,msg);document.body.append(m);setTimeout(()=>{inp.focus();inp.select()},0)}
document.addEventListener('click',ev=>{const b=ev.target&&ev.target.closest&&ev.target.closest('#bLink');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();
  const link=roomLink();if(!link){status('lnkWait');return}
  copyText(link).then(ok=>{if(ok)status('linkCopied');linkBoxOpen(link,ok)})},true);
addI18n({lnkH:'Room link',lnkHint:'Send this link to your players. Anyone opening it must also pass the site login (if enabled).',lnkCopy:'Copy',lnkManual:'Your browser blocked the clipboard — select the link and press Ctrl+C (Cmd+C).',lnkWait:'Room is still starting — try again in a moment.'},
  {lnkH:'Link do pokoju',lnkHint:'Wyślij ten link graczom. Jeśli strona ma logowanie, gracze też muszą przez nie przejść.',lnkCopy:'Kopiuj',lnkManual:'Przeglądarka zablokowała schowek — zaznacz link i wciśnij Ctrl+C (Cmd+C).',lnkWait:'Pokój jeszcze się uruchamia — spróbuj za chwilę.'});
(()=>{const s=document.createElement('style');s.textContent='#linkBox{position:fixed;right:16px;top:64px;z-index:9500;width:min(520px,94vw);background:var(--panel,#1b2030);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 14px;box-shadow:0 14px 40px #0009;display:flex;flex-direction:column;gap:8px}';document.head.append(s)})();
