/* Testy API kont i kampanii:  node test/api.test.mjs */
import assert from 'node:assert/strict';
import { route } from '../src/router.js';
import { makeLocal } from './devserver.mjs';
import { pbkdfKey } from '../../site/assets/kdf.js';

let now = 1_800_000_000_000;
const deps = makeLocal({ now: () => now, fetch: async (u, o) => fakeOauth(u, o) });
const env = { ASSETS: { fetch: async () => new Response('asset') }, DISCORD_CLIENT_ID: 'did', DISCORD_CLIENT_SECRET: 'dsec', SIGNUP: 'open' };
const O = 'https://goblinvtt.com';
const jar = {};
async function call(method, p, body, who = 'a', extra = {}) {
  const h = { 'content-type': 'application/json', Origin: O, ...extra };
  if (jar[who]) h.Cookie = jar[who];
  const r = await route(new Request(O + p, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), env, deps);
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  for (const c of sc) { const m = /^(gv_s|gv_os)=([^;]*)/.exec(c); if (!m) continue; const kv = Object.fromEntries((jar[who] || '').split('; ').filter(Boolean).map((x) => x.split(/=(.*)/s).slice(0, 2)));
    if (m[2]) kv[m[1]] = m[2]; else delete kv[m[1]]; jar[who] = Object.keys(kv).sort().map((k) => `${k}=${kv[k]}`).join('; '); }
  let j = null; try { j = await r.clone().json(); } catch (e) {}
  return { s: r.status, j, r };
}
let oauthUser = { id: 'D1', username: 'jan', global_name: 'Jan D', email: 'jan@example.com', verified: true };
async function fakeOauth(u) {
  if (String(u).includes('/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT' }));
  if (String(u).includes('/users/@me')) return new Response(JSON.stringify(oauthUser));
  throw new Error('unexpected ' + u);
}

const key = await pbkdfKey('jan@example.com', 'tajne haslo 123', 1000);
assert.match(key, /^[0-9a-f]{64}$/);
// rejestracja
let r = await call('POST', '/api/register', { email: ' Jan@Example.com ', name: 'Jan', key });
assert.equal(r.s, 200); assert.equal(r.j.user.email, 'jan@example.com'); assert.ok(jar.a.startsWith('gv_s='));
assert.equal((await call('POST', '/api/register', { email: 'jan@example.com', key }, 'x')).s, 409, 'duplikat');
assert.equal((await call('POST', '/api/register', { email: 'zly', key }, 'x')).s, 400, 'zly email');
assert.equal((await call('POST', '/api/register', { email: 'k@x.pl', key: 'haslo' }, 'x')).s, 400, 'surowe haslo odrzucone');
// /api/me
r = await call('GET', '/api/me'); assert.equal(r.s, 200); assert.equal(r.j.user.name, 'Jan');
assert.equal((await call('GET', '/api/me', undefined, 'nobody')).s, 401);
r = await call('PATCH', '/api/me', { name: '  Jan MG  ', lang: 'en' }); assert.equal(r.s, 200); assert.equal(r.j.user.name, 'Jan MG'); assert.equal(r.j.user.lang, 'en');
r = await call('GET', '/api/me'); assert.equal(r.j.user.name, 'Jan MG', 'PATCH /api/me zapisuje nazwę');
assert.equal((await call('PATCH', '/api/me', { name: 'X' }, 'nobody')).s, 401);
await call('PATCH', '/api/me', { name: 'Jan' });
r = await call('PATCH', '/api/me', { prefs: { _t: 5, gvLook: '{"theme":"light"}', lang: 'pl', 'bad key!': 'x', big: 'y'.repeat(3000), arr: [1] } }); assert.equal(r.s, 200);
r = await call('GET', '/api/me'); assert.deepEqual(r.j.user.prefs, { _t: 5, gvLook: '{"theme":"light"}', lang: 'pl' }, 'ustawienia zapisane i oczyszczone');
r = await call('PATCH', '/api/me', { prefs: 'nie-obiekt' }); r = await call('GET', '/api/me'); assert.equal(r.j.user.prefs._t, 5, 'zły format nie kasuje ustawień');
r = await call('PATCH', '/api/me', { prefs: Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['k' + i, 'z'.repeat(1900)])) }); r = await call('GET', '/api/me'); assert.equal(r.j.user.prefs._t, 5, 'za duże ustawienia odrzucone');
// wylogowanie i logowanie
await call('POST', '/api/logout'); assert.equal((await call('GET', '/api/me')).s, 401, 'po wylogowaniu');
assert.equal((await call('POST', '/api/login', { email: 'jan@example.com', key: 'f'.repeat(64) })).s, 401, 'zle haslo');
r = await call('POST', '/api/login', { email: 'JAN@example.com', key }); assert.equal(r.s, 200); assert.equal((await call('GET', '/api/me')).s, 200);
// CSRF: inne Origin
assert.equal((await call('POST', '/api/campaigns', { name: 'X' }, 'a', { Origin: 'https://evil.example' })).s, 403);
// kampanie
r = await call('POST', '/api/campaigns', { name: 'Klątwa <Strahda>' }); assert.equal(r.s, 200); const cid = r.j.campaign.id; assert.equal(r.j.campaign.name, 'Klątwa Strahda');
r = await call('GET', '/api/campaigns'); assert.equal(r.j.campaigns.length, 1);
assert.equal((await call('GET', `/api/campaigns/${cid}/data`)).j, null, 'pusta kampania');
const big = JSON.stringify({ map: 'data:image/png;base64,' + 'A'.repeat(1_000_000), tokens: [{ id: 't1', name: 'Gob' }], settings: { campName: 'Ł' } });
now += 5000; r = await call('PUT', `/api/campaigns/${cid}/data`, big); assert.equal(r.s, 200); assert.equal(r.j.size, big.length);
r = await call('GET', `/api/campaigns/${cid}/data`); assert.equal(JSON.stringify(r.j), big, 'dane wracają w całości (kilka kawałków)');
assert.equal((await call('PUT', `/api/campaigns/${cid}/data`, '{zly json')).s, 400);
r = await call('PATCH', `/api/campaigns/${cid}`, { name: 'Nowa nazwa' }); assert.equal(r.j.campaign.name, 'Nowa nazwa');
// drugi użytkownik nie widzi cudzej kampanii
const key2 = await pbkdfKey('ola@example.com', 'inne haslo', 1000);
await call('POST', '/api/register', { email: 'ola@example.com', name: 'Ola', key: key2 }, 'b');
assert.equal((await call('GET', `/api/campaigns/${cid}/data`, undefined, 'b')).s, 404);
assert.equal((await call('DELETE', `/api/campaigns/${cid}`, undefined, 'b')).s, 404);
assert.equal((await call('GET', '/api/campaigns', undefined, 'b')).j.campaigns.length, 0);
// blokada po wielu nieudanych próbach
for (let i = 0; i < 8; i++) await call('POST', '/api/login', { email: 'ola@example.com', key: '0'.repeat(64) }, 'z');
assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: key2 }, 'z')).s, 429, 'blokada');
now += 16 * 60e3; assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: key2 }, 'z')).s, 200, 'po 15 min odblokowane');
// sesja wygasa po 30 dniach
now += 31 * 86400e3; assert.equal((await call('GET', '/api/me', undefined, 'z')).s, 401, 'sesja wygasła');
// połączenie MG z pokojem wymaga sesji
assert.equal((await route(new Request(O + '/ws/host/ABC-123', { headers: { Upgrade: 'websocket' } }), env, deps)).status, 401);
await call('POST', '/api/login', { email: 'ola@example.com', key: key2 }, 'b');
assert.equal((await call('GET', '/ws/host/ABC-123', undefined, 'b')).s, 501, 'zalogowany przechodzi dalej (lokalnie brak WebSocket)');
// usunięcie kampanii
assert.equal((await call('DELETE', `/api/campaigns/${cid}`)).s, 401, 'sesja a wygasła'); await call('POST', '/api/login', { email: 'jan@example.com', key });
assert.equal((await call('DELETE', `/api/campaigns/${cid}`)).s, 200); assert.equal((await call('GET', '/api/campaigns')).j.campaigns.length, 0);
// providers + Discord
r = await call('GET', '/api/auth/providers'); assert.deepEqual(r.j.providers, ['discord']);
r = await call('GET', '/api/oauth/discord/start?next=/table', undefined, 'd'); assert.equal(r.s, 302); const loc = new URL(r.r.headers.get('Location'));
assert.equal(loc.host, 'discord.com'); const state = loc.searchParams.get('state');
assert.equal((await call('GET', '/api/oauth/discord/callback?code=C&state=zly', undefined, 'd')).r.headers.get('Location').startsWith('/?login=1&err=state'), true, 'zly state');
r = await call('GET', '/api/oauth/discord/start?next=/table', undefined, 'd'); const st2 = new URL(r.r.headers.get('Location')).searchParams.get('state');
r = await call('GET', `/api/oauth/discord/callback?code=C&state=${st2}`, undefined, 'd'); assert.equal(r.s, 302); assert.equal(r.r.headers.get('Location'), '/table');
r = await call('GET', '/api/me', undefined, 'd'); assert.equal(r.j.user.email, 'jan@example.com', 'Discord z potwierdzonym e-mailem łączy się z istniejącym kontem');
oauthUser = { id: 'D2', username: 'nowy', email: 'nowy@x.pl', verified: false };
r = await call('GET', '/api/oauth/discord/start', undefined, 'e'); const st3 = new URL(r.r.headers.get('Location')).searchParams.get('state');
await call('GET', `/api/oauth/discord/callback?code=C&state=${st3}`, undefined, 'e'); r = await call('GET', '/api/me', undefined, 'e');
assert.equal(r.j.user.email, 'discord-D2@oauth.invalid', 'niepotwierdzony e-mail = osobne konto'); assert.equal(r.j.user.name, 'nowy');
assert.equal((await call('GET', '/api/oauth/google/start', undefined, 'e')).s, 404, 'google wyłączony bez kluczy');
// open redirect
r = await call('GET', '/api/oauth/discord/start?next=//evil.com', undefined, 'f'); const st4 = new URL(r.r.headers.get('Location')).searchParams.get('state');
r = await call('GET', `/api/oauth/discord/callback?code=C&state=${st4}`, undefined, 'f'); assert.equal(r.r.headers.get('Location'), '/campaigns', 'brak przekierowania na obcą stronę');
// zmiana hasła z poziomu konta
{
  const k1 = await pbkdfKey('pw@x.pl', 'stare haslo 1', 1000), k2 = await pbkdfKey('pw@x.pl', 'nowe haslo 2', 1000), k3 = await pbkdfKey('pw@x.pl', 'trzecie 333', 1000);
  assert.equal((await call('POST', '/api/register', { email: 'pw@x.pl', key: k1 }, 'p1')).s, 200);
  assert.equal((await call('POST', '/api/login', { email: 'pw@x.pl', key: k1 }, 'p2')).s, 200, 'drugie urządzenie');
  assert.equal((await call('POST', '/api/password', { oldKey: k1, newKey: k2 }, 'nobody')).s, 401, 'bez logowania');
  let q = await call('POST', '/api/password', { oldKey: k3, newKey: k2 }, 'p1'); assert.equal(q.s, 400); assert.equal(q.j.error, 'bad', 'złe obecne hasło');
  assert.equal((await call('POST', '/api/password', { oldKey: k1, newKey: 'krotkie' }, 'p1')).j.error, 'key', 'surowe hasło odrzucone');
  q = await call('POST', '/api/password', { oldKey: k1, newKey: k2 }, 'p1'); assert.equal(q.s, 200); assert.equal(q.j.ok, true); assert.equal(q.j.user.hasPw, true);
  assert.equal((await call('GET', '/api/me', undefined, 'p1')).s, 200, 'bieżąca sesja zostaje');
  assert.equal((await call('GET', '/api/me', undefined, 'p2')).s, 401, 'inne urządzenia wylogowane');
  assert.equal((await call('POST', '/api/login', { email: 'pw@x.pl', key: k1 }, 'p3')).s, 401, 'stare hasło nie działa');
  assert.equal((await call('POST', '/api/login', { email: 'pw@x.pl', key: k2 }, 'p3')).s, 200, 'nowe hasło działa');
  for (let i = 0; i < 8; i++) await call('POST', '/api/password', { oldKey: k3, newKey: k1 }, 'p1');
  q = await call('POST', '/api/password', { oldKey: k2, newKey: k1 }, 'p1'); assert.equal(q.s, 429, 'po 8 błędach blokada, nawet z dobrym hasłem');
  now += 16 * 60e3; assert.equal((await call('POST', '/api/password', { oldKey: k2, newKey: k3 }, 'p1')).s, 200, 'po 15 min znów można');
  q = await call('POST', '/api/password', { oldKey: '', newKey: k1 }, 'e'); assert.equal(q.s, 400); assert.equal(q.j.error, 'oauth-only', 'konto tylko z Discorda nie ustawia hasła bez e-maila');
}
// łączenie Discorda z kontem e-mail (scalenie konta, które powstało z samego Discorda)
{
  const kl = await pbkdfKey('mail@x.pl', 'konto mailowe 1', 1000);
  oauthUser = { id: 'D9', username: 'disc', email: 'inny@x.pl', verified: false };
  let q = await call('GET', '/api/oauth/discord/start', undefined, 'L1'); let s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L1');
  const oldId = (await call('GET', '/api/me', undefined, 'L1')).j.user.id;
  assert.equal((await call('POST', '/api/campaigns', { name: 'Z Discorda' }, 'L1')).s, 200);
  assert.equal((await call('POST', '/api/register', { email: 'mail@x.pl', name: 'Mail', key: kl }, 'L2')).s, 200);
  q = await call('GET', '/api/me', undefined, 'L2'); const newId = q.j.user.id; assert.notEqual(newId, oldId, 'dwa osobne konta');
  assert.deepEqual(q.j.logins, { password: true, providers: [] });
  assert.equal((await call('GET', '/api/oauth/discord/start?link=1', undefined, 'nobody2')).r.headers.get('Location'), '/?login=1', 'łączenie wymaga zalogowania');
  q = await call('GET', '/api/oauth/discord/start?link=1&next=/campaigns', undefined, 'L2'); s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  q = await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L2');
  assert.equal(q.r.headers.get('Location'), '/campaigns?linked=discord&merged=1', 'scalono konto z Discorda');
  q = await call('GET', '/api/me', undefined, 'L2'); assert.equal(q.j.user.id, newId, 'zostaje obecne konto'); assert.deepEqual(q.j.logins.providers, ['discord']);
  assert.deepEqual((await call('GET', '/api/campaigns', undefined, 'L2')).j.campaigns.map((c) => c.name), ['Z Discorda'], 'kampanie przeszły');
  assert.equal((await call('GET', '/api/me', undefined, 'L1')).s, 401, 'stare konto z Discorda nie istnieje');
  assert.deepEqual(deps.acc.aliasesOf(newId), [oldId], 'stary identyfikator wskazuje na obecne konto');
  q = await call('GET', '/api/oauth/discord/start', undefined, 'L3'); s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L3');
  assert.equal((await call('GET', '/api/me', undefined, 'L3')).j.user.id, newId, 'logowanie Discordem wchodzi na scalone konto');
  q = await call('GET', '/api/oauth/discord/start?link=1', undefined, 'L2'); s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  assert.equal((await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L2')).r.headers.get('Location'), '/campaigns?linked=discord', 'ponowne połączenie: bez zmian');
  // Discord przypięty do konta z własnym hasłem: bez scalania
  oauthUser = { id: 'D7', username: 'p7', email: 'p7@x.pl', verified: false };
  const k5 = await pbkdfKey('piaty@x.pl', 'piate konto 5', 1000); await call('POST', '/api/register', { email: 'piaty@x.pl', key: k5 }, 'L5');
  q = await call('GET', '/api/oauth/discord/start?link=1', undefined, 'L5'); s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  assert.equal((await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L5')).r.headers.get('Location'), '/campaigns?linked=discord', 'nowe połączenie bez scalania');
  const k4 = await pbkdfKey('trzeci@x.pl', 'trzecie konto 4', 1000); await call('POST', '/api/register', { email: 'trzeci@x.pl', key: k4 }, 'L4');
  q = await call('GET', '/api/oauth/discord/start?link=1', undefined, 'L4'); s9 = new URL(q.r.headers.get('Location')).searchParams.get('state');
  assert.equal((await call('GET', `/api/oauth/discord/callback?code=C&state=${s9}`, undefined, 'L4')).r.headers.get('Location'), '/campaigns?link_err=has-password', 'konto z hasłem nie jest scalane');
  // pokój: MG dostaje swoje stare identyfikatory, a nagłówki od klienta są usuwane
  const seen = []; const room0 = deps.room; deps.room = () => ({ fetch: async (rq) => { seen.push([rq.headers.get('X-Dm-User'), rq.headers.get('X-Dm-Alias')]); return new Response('ok'); } });
  await call('GET', '/ws/host/ABCD-EFGH', undefined, 'L2', { 'X-Dm-Alias': 'zlo' });
  await call('GET', '/room/ABCD-EFGH', undefined, 'nobody', { 'X-Dm-Alias': 'zlo', 'X-Dm-User': 'zlo' });
  deps.room = room0;
  assert.deepEqual(seen, [[newId, oldId], [null, null]], 'aliasy tylko od serwera');
}
// usunięcie konta
r = await call('POST', '/api/campaigns', { name: 'Do usunięcia' }, 'b'); const c2 = r.j.campaign.id; await call('PUT', `/api/campaigns/${c2}/data`, '{"a":1}', 'b');
assert.equal((await call('DELETE', '/api/account', undefined, 'b')).s, 200);
assert.equal((await call('GET', '/api/me', undefined, 'b')).s, 401);
assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: key2 }, 'b')).s, 401, 'konto usunięte');
console.log('API OK');
