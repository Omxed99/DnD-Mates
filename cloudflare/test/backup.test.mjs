/* Kopie: codzienne wersje zapisu kampanii i postaci, przywracanie, kopia wszystkiego do pobrania.  node test/backup.test.mjs */
import assert from 'node:assert/strict';
import { route } from '../src/router.js';
import { makeLocal } from './devserver.mjs';
import { pbkdfKey } from '../../site/assets/kdf.js';

let now = 1_800_000_000_000; const H = 3600e3;
const deps = makeLocal({ now: () => now }); deps.now = () => now;
const env = { ASSETS: { fetch: async () => new Response('asset') }, SIGNUP: 'open' };
const O = 'https://goblinvtt.com', jar = {};
async function call(method, p, body, who = 'a') {
  const h = { 'content-type': 'application/json', Origin: O }; if (jar[who]) h.Cookie = jar[who];
  const r = await route(new Request(O + p, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), env, deps);
  for (const c of r.headers.getSetCookie()) { const m = /^gv_s=([^;]*)/.exec(c); if (m) jar[who] = 'gv_s=' + m[1]; }
  let j = null; try { j = await r.clone().json(); } catch (e) {}
  return { s: r.status, j, r };
}
const reg = async (email, who) => call('POST', '/api/register', { email, name: who, key: await pbkdfKey(email, 'tajne haslo 123', 1000) }, who);
await reg('ola@example.com', 'ola'); await reg('jan@example.com', 'jan');
const cid = (await call('POST', '/api/campaigns', { name: 'Smoki' }, 'ola')).j.campaign.id;
const put = (n) => call('PUT', `/api/campaigns/${cid}/data`, { tokens: [], n }, 'ola');
const vers = async () => (await call('GET', `/api/campaigns/${cid}/versions`, undefined, 'ola')).j.versions;

await put(1); assert.equal((await vers()).length, 0, 'pierwszy zapis: nie ma czego odkładać');
await put(2); assert.equal((await vers()).length, 1, 'drugi zapis odkłada pierwszy');
now += 2 * H; await put(3); assert.equal((await vers()).length, 1, 'w ciągu doby — bez nowej kopii');
now += 24 * H; await put(4); let v = await vers(); assert.equal(v.length, 2, 'po dobie — nowa kopia'); assert.ok(v[0].at > v[1].at);
// podgląd i przywrócenie
let r = await call('GET', `/api/campaigns/${cid}/versions/${v[0].v}`, undefined, 'ola'); assert.equal(r.j.n, 3);
r = await call('POST', `/api/campaigns/${cid}/versions/${v[1].v}/restore`, undefined, 'ola'); assert.equal(r.s, 200);
assert.equal((await call('GET', `/api/campaigns/${cid}/data`, undefined, 'ola')).j.n, 1, 'przywrócono najstarszą');
v = await vers(); assert.equal(v.length, 3); r = await call('GET', `/api/campaigns/${cid}/versions/${v[0].v}`, undefined, 'ola'); assert.equal(r.j.n, 4, 'stan sprzed przywrócenia odłożony (da się cofnąć)');
// najwyżej 7 kopii
for (let i = 0; i < 10; i++) { now += 25 * H; await put(10 + i); }
assert.equal((await vers()).length, 7);
// cudze: brak dostępu
assert.equal((await call('GET', `/api/campaigns/${cid}/versions`, undefined, 'jan')).s, 404);
assert.equal((await call('POST', `/api/campaigns/${cid}/versions/1/restore`, undefined, 'jan')).s, 404);
assert.equal((await call('POST', `/api/campaigns/${cid}/versions/99999/restore`, undefined, 'ola')).s, 404);
// postacie też mają wersje
const hid = (await call('POST', '/api/characters', { name: 'Aria', tok: 't1' }, 'ola')).j.character.id;
await call('PUT', '/api/characters/' + hid, { name: 'Aria', data: { tokens: [{ id: 't1', hp: 10 }] } }, 'ola');
await call('PUT', '/api/characters/' + hid, { name: 'Aria', data: { tokens: [{ id: 't1', hp: 2 }] } }, 'ola');
v = (await call('GET', `/api/characters/${hid}/versions`, undefined, 'ola')).j.versions; assert.equal(v.length, 1);
await call('POST', `/api/characters/${hid}/versions/${v[0].v}/restore`, undefined, 'ola');
assert.equal((await call('GET', '/api/characters/' + hid, undefined, 'ola')).j.data.tokens[0].hp, 10);
assert.equal((await call('GET', `/api/campaigns/${hid}/versions`, undefined, 'ola')).s, 404, 'postać nie udaje kampanii');
// kopia wszystkiego
r = await call('GET', '/api/backup', undefined, 'ola');
assert.match(r.r.headers.get('content-disposition'), /attachment; filename="goblinvtt-kopia-\d{4}-\d\d-\d\d\.json"/);
assert.equal(r.j.goblinvtt, 'backup'); assert.equal(r.j.campaigns.length, 1); assert.equal(r.j.campaigns[0].name, 'Smoki'); assert.equal(r.j.campaigns[0].data.n, 19);
assert.equal(r.j.characters.length, 1); assert.equal(r.j.characters[0].data.tokens[0].hp, 10);
assert.equal((await call('GET', '/api/backup', undefined, 'jan')).j.campaigns.length, 0, 'tylko własne dane');
assert.equal((await call('GET', '/api/backup', undefined, 'nikt')).s, 401);
// usunięcie kampanii czyści też kopie
await call('DELETE', '/api/campaigns/' + cid, undefined, 'ola');
console.log('BACKUP OK');
