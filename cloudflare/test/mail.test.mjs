/* Testy maili systemowych: potwierdzenie adresu, reset hasła, przejęcie niepotwierdzonego konta przez Discorda.
   node test/mail.test.mjs */
import assert from 'node:assert/strict';
import { route } from '../src/router.js';
import { makeLocal } from './devserver.mjs';
import { mailBody, sendMail } from '../src/mail.js';
import { pbkdfKey } from '../../site/assets/kdf.js';

let now = 1_800_000_000_000;
const mails = [];
let oauthUser = { id: 'D9', username: 'ala', global_name: 'Ala', email: 'ala@example.com', verified: true };
const deps = makeLocal({ now: () => now, fetch: async (u) => {
  if (String(u).includes('/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT' }));
  if (String(u).includes('/users/@me')) return new Response(JSON.stringify(oauthUser));
  throw new Error('unexpected ' + u);
} });
deps.mail = async (m) => { mails.push(m); };
const env = { ASSETS: { fetch: async () => new Response('asset') }, DISCORD_CLIENT_ID: 'did', DISCORD_CLIENT_SECRET: 'dsec', SIGNUP: 'open' };
const O = 'https://goblinvtt.com', jar = {}, cj = {};
async function call(method, p, body, who = 'a') {
  const h = { 'content-type': 'application/json', Origin: O }; const c0 = cj[who] || {}; if (Object.keys(c0).length) h.Cookie = Object.entries(c0).map(([k, v]) => k + '=' + v).join('; ');
  const r = await route(new Request(O + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env, deps);
  for (const c of r.headers.getSetCookie()) { const m = /^(gv_s|gv_os)=([^;]*)/.exec(c); if (m) { cj[who] = cj[who] || {}; if (m[2]) cj[who][m[1]] = m[2]; else delete cj[who][m[1]]; } }
  let j = null; try { j = await r.clone().json(); } catch (e) {} return { s: r.status, j, r };
}
const tokOf = (link) => decodeURIComponent(/[?&](?:t|reset)=([^&]+)/.exec(link)[1]);
const k1 = await pbkdfKey('ola@example.com', 'pierwsze-haslo', 1000), k2 = await pbkdfKey('ola@example.com', 'drugie-haslo-2', 1000);

// dostawcy: poczta włączona
assert.equal((await call('GET', '/api/auth/providers')).j.mail, true);
// rejestracja → mail z linkiem potwierdzającym
let r = await call('POST', '/api/register', { email: 'Ola@Example.com', name: 'Ola', key: k1, lang: 'pl' });
assert.equal(r.s, 200); assert.equal(r.j.verifySent, true); assert.equal(r.j.user.verified, false);
assert.equal(mails.length, 1); assert.equal(mails[0].kind, 'verify'); assert.equal(mails[0].to, 'ola@example.com');
assert.match(mails[0].subject, /Potwierdź/); assert.match(mails[0].html, /api\/verify\?t=/); assert.ok(!/<script/i.test(mails[0].html));
// zły link → przekierowanie z błędem
assert.equal((await call('GET', '/api/verify?t=zly')).r.headers.get('Location'), '/?verified=0');
// dobry link → potwierdzone, link jednorazowy
const vt = tokOf(mails[0].link);
assert.equal((await call('GET', '/api/verify?t=' + encodeURIComponent(vt))).r.headers.get('Location'), '/campaigns?verified=1');
assert.equal((await call('GET', '/api/me')).j.user.verified, true);
assert.equal((await call('GET', '/api/verify?t=' + encodeURIComponent(vt))).r.headers.get('Location'), '/?verified=0', 'link działa raz');
// ponowna wysyłka u potwierdzonego: nic nie wysyła
r = await call('POST', '/api/verify/send'); assert.equal(r.j.already, true); assert.equal(mails.length, 1);

// drugie konto: ponowna wysyłka potwierdzenia z limitem 5 na godzinę (1 przy rejestracji + 4)
const kb = await pbkdfKey('bob@example.com', 'haslo-boba-1', 1000);
await call('POST', '/api/register', { email: 'bob@example.com', name: 'Bob', key: kb }, 'b');
for (let i = 0; i < 4; i++) assert.equal((await call('POST', '/api/verify/send', {}, 'b')).s, 200);
assert.equal((await call('POST', '/api/verify/send', {}, 'b')).s, 429, 'limit maili potwierdzających');
now += 3601e3; assert.equal((await call('POST', '/api/verify/send', {}, 'b')).s, 200, 'po godzinie znów można');
// wygasły link potwierdzający (48 h)
const oldV = tokOf(mails.at(-1).link); now += 49 * 3600e3;
assert.equal((await call('GET', '/api/verify?t=' + encodeURIComponent(oldV), undefined, 'b')).r.headers.get('Location'), '/?verified=0', 'link wygasa');

// reset hasła
const before = mails.length;
r = await call('POST', '/api/password/forgot', { email: 'nikt@example.com' }, 'x'); assert.equal(r.j.ok, true);
assert.equal(mails.length, before, 'nieznany adres: ta sama odpowiedź, brak maila');
r = await call('POST', '/api/password/forgot', { email: 'OLA@example.com', lang: 'en' }, 'x'); assert.equal(r.j.ok, true);
const rm = mails.at(-1); assert.equal(rm.kind, 'reset'); assert.match(rm.subject, /new GoblinVTT password/); assert.match(rm.link, /^https:\/\/goblinvtt\.com\/\?reset=/);
const rt = tokOf(rm.link);
assert.equal((await call('GET', '/api/password/reset?t=zly', undefined, 'x')).s, 400);
r = await call('GET', '/api/password/reset?t=' + encodeURIComponent(rt), undefined, 'x'); assert.equal(r.j.email, 'ola@example.com');
assert.equal((await call('POST', '/api/password/reset', { t: rt, key: 'zly' }, 'x')).s, 400, 'zły klucz');
r = await call('POST', '/api/password/reset', { t: rt, key: k2 }, 'x'); assert.equal(r.s, 200); assert.equal(r.j.user.email, 'ola@example.com');
assert.equal((await call('GET', '/api/me', undefined, 'x')).s, 200, 'po resecie zalogowany');
assert.equal((await call('GET', '/api/me', undefined, 'a')).s, 401, 'stare sesje wylogowane');
assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: k1 }, 'a')).s, 401, 'stare hasło nie działa');
assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: k2 }, 'a')).s, 200, 'nowe hasło działa');
assert.equal((await call('POST', '/api/password/reset', { t: rt, key: k1 }, 'x')).s, 400, 'link resetu działa raz');
// limit próśb o reset: 3 na godzinę na adres
for (let i = 0; i < 3; i++) await call('POST', '/api/password/forgot', { email: 'ola@example.com' }, 'y');
assert.equal((await call('POST', '/api/password/forgot', { email: 'ola@example.com' }, 'y')).s, 429);
// link resetu wygasa po godzinie
now += 3601e3; r = await call('POST', '/api/password/forgot', { email: 'bob@example.com' }, 'z'); const bt = tokOf(mails.at(-1).link);
now += 3601e3; assert.equal((await call('GET', '/api/password/reset?t=' + encodeURIComponent(bt), undefined, 'z')).s, 400, 'link resetu wygasa');

// przejęcie: ktoś założył konto na cudzy adres (niepotwierdzony), właściciel loguje się Discordem z potwierdzonym adresem
const ke = await pbkdfKey('ala@example.com', 'haslo-intruza', 1000);
await call('POST', '/api/register', { email: 'ala@example.com', name: 'Intruz', key: ke }, 'evil');
assert.equal((await call('GET', '/api/me', undefined, 'evil')).s, 200);
r = await call('GET', '/api/oauth/discord/start', undefined, 'ala'); const st = new URL(r.r.headers.get('Location')).searchParams.get('state');
await call('GET', `/api/oauth/discord/callback?code=C&state=${st}`, undefined, 'ala');
r = await call('GET', '/api/me', undefined, 'ala'); assert.equal(r.j.user.email, 'ala@example.com'); assert.equal(r.j.user.verified, true); assert.equal(r.j.user.hasPw, false);
assert.equal((await call('GET', '/api/me', undefined, 'evil')).s, 401, 'intruz wylogowany');
assert.equal((await call('POST', '/api/login', { email: 'ala@example.com', key: ke }, 'evil')).s, 401, 'hasło intruza nie działa');
// potwierdzone konto z hasłem: Discord tylko się dołącza, hasło zostaje
oauthUser = { id: 'D10', username: 'ola', email: 'ola@example.com', verified: true };
r = await call('GET', '/api/oauth/discord/start', undefined, 'o2'); const st2 = new URL(r.r.headers.get('Location')).searchParams.get('state');
await call('GET', `/api/oauth/discord/callback?code=C&state=${st2}`, undefined, 'o2');
assert.equal((await call('GET', '/api/me', undefined, 'o2')).j.user.hasPw, true);
assert.equal((await call('POST', '/api/login', { email: 'ola@example.com', key: k2 }, 'o3')).s, 200, 'hasło potwierdzonego konta działa dalej');

// bez skonfigurowanej poczty: opcje wyłączone
const deps2 = makeLocal({ now: () => now }); const env2 = { ASSETS: env.ASSETS, SIGNUP: 'open' };
const r2 = await route(new Request(O + '/api/auth/providers'), env2, deps2); assert.equal((await r2.json()).mail, false);
const r3 = await route(new Request(O + '/api/password/forgot', { method: 'POST', headers: { Origin: O, 'content-type': 'application/json' }, body: '{"email":"a@b.cd"}' }), env2, deps2); assert.equal(r3.status, 503);
// Resend: właściwe zapytanie, nadawca, klucz w nagłówku
let sent = null; const ok = await sendMail({ RESEND_API_KEY: 're_test' }, { fetch: async (u, o) => { sent = { u, o }; return new Response('{"id":"1"}'); } }, 'x@y.pl', 'verify', { lang: 'pl', name: 'X', link: 'https://goblinvtt.com/api/verify?t=1' });
assert.equal(ok, true); assert.equal(sent.u, 'https://api.resend.com/emails'); assert.equal(sent.o.headers.Authorization, 'Bearer re_test');
const pb = JSON.parse(sent.o.body); assert.equal(pb.from, 'GoblinVTT <noreply@goblinvtt.com>'); assert.deepEqual(pb.to, ['x@y.pl']); assert.ok(pb.html && pb.text);
// imię z HTML jest bezpieczne w mailu
assert.ok(!mailBody('verify', { lang: 'pl', name: '<b>x</b>', link: 'https://a' }).html.includes('<b>x</b>'));
console.log('MAIL OK');
