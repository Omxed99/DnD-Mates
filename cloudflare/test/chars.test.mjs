/* Postacie graczy przy koncie.  node test/chars.test.mjs */
import assert from 'node:assert/strict';
import { route } from '../src/router.js';
import { makeLocal } from './devserver.mjs';
import { pbkdfKey } from '../../site/assets/kdf.js';

const deps = makeLocal({ now: () => Date.now() });
const env = { ASSETS: { fetch: async () => new Response('asset') }, SIGNUP: 'open' };
const O = 'https://goblinvtt.com', jar = {};
async function call(method, p, body, who = 'a') {
  const h = { 'content-type': 'application/json', Origin: O }; if (jar[who]) h.Cookie = jar[who];
  const r = await route(new Request(O + p, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), env, deps);
  for (const c of r.headers.getSetCookie()) { const m = /^gv_s=([^;]*)/.exec(c); if (m) jar[who] = 'gv_s=' + m[1]; }
  let j = null; try { j = await r.clone().json(); } catch (e) {}
  return { s: r.status, j };
}
const reg = async (email, who) => call('POST', '/api/register', { email, name: who, key: await pbkdfKey(email, 'tajne haslo 123', 1000) }, who);
await reg('ola@example.com', 'ola'); await reg('jan@example.com', 'jan');

assert.equal((await call('GET', '/api/characters', undefined, 'nikt')).s, 401);
let r = await call('POST', '/api/characters', { name: 'Aria', tok: 'tok1', summary: { cls: 'Fighter 3', lvl: 3, species: 'Elf<b>', hp: 28, maxHp: 28, ac: 16 } }, 'ola');
assert.equal(r.s, 200); const id = r.j.character.id; assert.match(id, /^h[0-9a-f]{18}$/); assert.equal(r.j.character.summary.species, 'Elfb', 'bez znaczników');
assert.equal((await call('POST', '/api/characters', { name: 'Aria 2', tok: 'tok1' }, 'ola')).s, 409, 'ten sam żeton drugi raz');
const data = { tokens: [{ id: 'tok1', name: 'Aria', sheet: { hp: 20, maxHp: 28, info: { classes: [{ name: 'fighter', level: 4 }] } } }], defs: {}, __defRefs: ['fireball'] };
r = await call('PUT', '/api/characters/' + id, { name: 'Aria Mroczna', tok: 'tok1', summary: { cls: 'Fighter 4', lvl: 4, hp: 20, maxHp: 28, ac: 16 }, data }, 'ola');
assert.equal(r.s, 200); assert.equal(r.j.character.name, 'Aria Mroczna'); assert.equal(r.j.character.summary.lvl, 4); assert.ok(r.j.character.size > 50);
r = await call('GET', '/api/characters/' + id, undefined, 'ola'); assert.deepEqual(r.j.data, data); assert.equal(r.j.character.tok, 'tok1');
r = await call('GET', '/api/characters', undefined, 'ola'); assert.equal(r.j.characters.length, 1); assert.equal(r.j.characters[0].summary.cls, 'Fighter 4');
// cudza postać niewidoczna
assert.equal((await call('GET', '/api/characters/' + id, undefined, 'jan')).s, 404);
assert.equal((await call('PUT', '/api/characters/' + id, { data }, 'jan')).s, 404);
assert.equal((await call('DELETE', '/api/characters/' + id, undefined, 'jan')).s, 404);
assert.equal((await call('GET', '/api/characters', undefined, 'jan')).j.characters.length, 0);
// złe dane
assert.equal((await call('PUT', '/api/characters/' + id, '{"data":5}', 'ola')).s, 400);
assert.equal((await call('PUT', '/api/characters/' + id, 'nie json', 'ola')).s, 400);
// usuwanie
assert.equal((await call('DELETE', '/api/characters/' + id, undefined, 'ola')).s, 200);
assert.equal((await call('GET', '/api/characters/' + id, undefined, 'ola')).s, 404);
// limit 30
for (let i = 0; i < 30; i++) assert.equal((await call('POST', '/api/characters', { name: 'P' + i }, 'jan')).s, 200);
assert.equal((await call('POST', '/api/characters', { name: 'za dużo' }, 'jan')).s, 400);
// usunięcie konta usuwa postacie
assert.equal((await call('DELETE', '/api/account', undefined, 'jan')).s, 200);
assert.equal(deps.acc.chars((await deps.acc.sessionUser('x')) || 'nobody').length, 0);
console.log('CHARS OK');
