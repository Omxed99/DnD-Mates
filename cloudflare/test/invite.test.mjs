/* Prywatny stół: zaproszenia i panel administratora.  node test/invite.test.mjs */
import assert from 'node:assert/strict';
import { route } from '../src/router.js';
import { makeLocal } from './devserver.mjs';
import { pbkdfKey } from '../../site/assets/kdf.js';

let now = 1_800_000_000_000;
const deps = makeLocal({ now: () => now, fetch: async (u) => fakeOauth(u) });
const env = { ASSETS: { fetch: async () => new Response('asset') }, DISCORD_CLIENT_ID: 'did', DISCORD_CLIENT_SECRET: 'dsec' };
const O = 'https://goblinvtt.com', jar = {};
async function call(method, p, body, who = 'a') {
  const h = { 'content-type': 'application/json', Origin: O }; if (jar[who]) h.Cookie = jar[who];
  const r = await route(new Request(O + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env, deps);
  for (const c of r.headers.getSetCookie()) { const m = /^(gv_s|gv_os)=([^;]*)/.exec(c); if (!m) continue;
    const kv = Object.fromEntries((jar[who] || '').split('; ').filter(Boolean).map((x) => x.split(/=(.*)/s).slice(0, 2)));
    if (m[2]) kv[m[1]] = m[2]; else delete kv[m[1]]; jar[who] = Object.keys(kv).sort().map((k) => `${k}=${kv[k]}`).join('; '); }
  let j = null; try { j = await r.clone().json(); } catch (e) {}
  return { s: r.status, j, r };
}
let oauthUser = { id: 'D9', username: 'obcy', global_name: 'Obcy', email: 'obcy@example.com', verified: true };
async function fakeOauth(u) {
  if (String(u).includes('/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT' }));
  if (String(u).includes('/users/@me')) return new Response(JSON.stringify(oauthUser));
  throw new Error('unexpected ' + u);
}
const reg = (email, who, invite) => pbkdfKey(email, 'tajne haslo 123', 1000).then((key) => call('POST', '/api/register', { email, name: who, key, invite }, who));
async function discord(who, invite) {
  const st = await call('GET', '/api/oauth/discord/start?next=/campaigns' + (invite ? '&invite=' + invite : ''), undefined, who);
  const state = new URL(st.r.headers.get('Location')).searchParams.get('state');
  return call('GET', `/api/oauth/discord/callback?state=${state}&code=C`, undefined, who);
}

/* domyślnie rejestracja zamknięta */
let r = await call('GET', '/api/auth/providers'); assert.equal(r.j.signup, 'invite');
// pierwsze konto zakłada właściciel (konto sprzed zmiany) — w testach przez tryb otwarty
env.SIGNUP = 'open'; r = await reg('mg@example.com', 'mg'); assert.equal(r.s, 200); const mgId = r.j.user.id; env.SIGNUP = undefined;
r = await reg('obcy@example.com', 'x'); assert.equal(r.s, 403, 'bez zaproszenia nie ma rejestracji'); assert.equal(r.j.error, 'invite');
r = await reg('obcy@example.com', 'x', 'zlykod12345'); assert.equal(r.s, 403, 'zły kod');
r = await discord('x'); assert.equal(r.s, 302); assert.match(r.r.headers.get('Location'), /\/\?login=1&err=invite$/, 'nowe konto z Discorda bez zaproszenia odrzucone');

/* administrator: bez ADMIN_IDS najstarsze konto */
r = await call('GET', '/api/me', undefined, 'mg'); assert.equal(r.j.admin, true);
r = await call('POST', '/api/admin/invites', { note: 'Kasia', days: 3 }, 'mg'); assert.equal(r.s, 200); const code = r.j.invite.code; assert.match(code, /^[A-Za-z0-9_-]{22}$/);
r = await call('GET', '/api/invite?c=' + code); assert.equal(r.s, 200); assert.equal(r.j.by, 'mg');
// rejestracja z zaproszeniem; kod jednorazowy
r = await reg('kasia@example.com', 'kasia', code); assert.equal(r.s, 200); const kasiaId = r.j.user.id;
r = await reg('ktos@example.com', 'ktos', code); assert.equal(r.s, 403, 'kod już użyty');
r = await call('GET', '/api/invite?c=' + code); assert.equal(r.j.error, 'used');
r = await call('GET', '/api/me', undefined, 'kasia'); assert.equal(r.j.admin, false);
assert.equal((await call('GET', '/api/admin/users', undefined, 'kasia')).s, 403, 'gracz nie widzi panelu');
assert.equal((await call('POST', '/api/admin/invites', {}, 'kasia')).s, 403, 'gracz nie tworzy zaproszeń');
// Discord z zaproszeniem zakłada konto
r = await call('POST', '/api/admin/invites', { note: 'Discord' }, 'mg'); const c2 = r.j.invite.code;
r = await discord('d', c2); assert.match(r.r.headers.get('Location'), /\/campaigns$/); r = await call('GET', '/api/me', undefined, 'd'); assert.equal(r.j.user.name, 'Obcy');
// istniejące konto loguje się Discordem bez zaproszenia
jar.d = ''; r = await discord('d'); assert.match(r.r.headers.get('Location'), /\/campaigns$/);
// zaproszenie wygasa
r = await call('POST', '/api/admin/invites', { days: 1 }, 'mg'); const c3 = r.j.invite.code;
now += 2 * 86400e3; r = await call('GET', '/api/invite?c=' + c3); assert.equal(r.j.error, 'expired');
r = await reg('pozno@example.com', 'pozno', c3); assert.equal(r.s, 403);
// odwołanie
r = await call('POST', '/api/admin/invites', {}, 'mg'); const c4 = r.j.invite.code;
assert.equal((await call('DELETE', '/api/admin/invites/' + c4, undefined, 'mg')).s, 200);
assert.equal((await call('GET', '/api/invite?c=' + c4)).s, 404);
// lista zaproszeń i kont
r = await call('GET', '/api/admin/invites', undefined, 'mg'); assert.equal(r.j.invites.find((i) => i.code === code).used_name, 'kasia');
r = await call('GET', '/api/admin/users', undefined, 'mg'); const U = r.j.users;
assert.deepEqual(U.map((u) => u.name), ['mg', 'kasia', 'Obcy']); assert.equal(U[1].invited_by, 'mg'); assert.deepEqual(U[2].providers, ['discord']);
// usunięcie konta (z jego kampanią); nie można usunąć siebie
await call('POST', '/api/campaigns', { name: 'K' }, 'kasia');
assert.equal((await call('DELETE', '/api/admin/users/' + mgId, undefined, 'mg')).s, 400);
r = await call('DELETE', '/api/admin/users/' + kasiaId, undefined, 'mg'); assert.equal(r.j.campaigns, 1);
assert.equal((await call('GET', '/api/me', undefined, 'kasia')).s, 401, 'sesja usuniętego konta wygasła');
// ADMIN_IDS nadpisuje regułę najstarszego konta
env.ADMIN_IDS = 'u000000000000000000'; assert.equal((await call('GET', '/api/admin/users', undefined, 'mg')).s, 403);
env.ADMIN_IDS = mgId; assert.equal((await call('GET', '/api/admin/users', undefined, 'mg')).s, 200);
// SIGNUP=open: rejestracja bez kodu
env.SIGNUP = 'open'; r = await reg('wolny@example.com', 'wolny'); assert.equal(r.s, 200);
console.log('INVITE OK');
