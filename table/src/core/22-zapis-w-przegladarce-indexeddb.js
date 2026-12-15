/* ---------- Zapis w przeglądarce (IndexedDB) ---------- */
/* Jedno współdzielone połączenie. Gdy inna karta trzyma starszą wersję bazy, otwarcie jest blokowane,
   więc: (1) ta karta oddaje bazę innym przy zmianie wersji, (2) start apki nigdy nie czeka na bazę w nieskończoność. */
let dbP=null,persistOk=true;
function db(){
  if(dbP)return dbP;
  return dbP=new Promise((ok,no)=>{
    const r=indexedDB.open('stol-rpg',3);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('maps'))d.createObjectStore('maps',{keyPath:'id'});if(!d.objectStoreNames.contains('packs'))d.createObjectStore('packs',{keyPath:'id'})};
    r.onblocked=()=>{try{say(tr('dbBlocked'),'sys')}catch(e){}};
    r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbP=null};ok(d)};
    r.onerror=()=>{dbP=null;no(r.error)};
  });
}
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),ms))]);
let st;function save(){if(!persistOk)return;clearTimeout(st);st=setTimeout(async()=>{try{const d=await db();d.transaction('kv','readwrite').objectStore('kv').put(S,'campaign')}catch(e){}},500)}
async function load(){try{const d=await db();return await new Promise(ok=>{const r=d.transaction('kv').objectStore('kv').get('campaign');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}catch(e){return null}}

