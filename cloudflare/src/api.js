/* API konta i kampanii: /api/*  (bez zależności od Cloudflare — testowalne w Node).
   deps: { acc: obiekt z metodami AccountsCore (RPC do Durable Object albo zwykła instancja),
           camp(id): { fetch(Request) } — magazyn danych jednej kampanii,
           now(): ms } */
import { mailOn, sendMail } from './mail.js';
export const COOKIE = 'gv_s';
const JSONH = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
export const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { ...JSONH, ...extra } });

export function cookieOf(req, name) {
  const m = new RegExp('(?:^|;\\s*)' + name + '=([^;]+)').exec(req.headers.get('Cookie') || '');
  return m ? decodeURIComponent(m[1]) : null;
}
export const setCookie = (name, val, maxAge, secure = true) =>
  `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
const isSecure = (url) => url.protocol === 'https:';

/* żądania zmieniające dane muszą przyjść z naszej strony (ochrona przed CSRF) */
function sameOrigin(req, url) {
  const o = req.headers.get('Origin');
  if (o) return o === url.origin;
  const s = req.headers.get('Sec-Fetch-Site');
  return !s || s === 'same-origin' || s === 'none';
}
async function body(req) { try { return await req.json(); } catch (e) { return {}; } }

export async function currentUser(req, deps) {
  const tok = cookieOf(req, COOKIE);
  return tok ? await deps.acc.sessionUser(tok) : null;
}

export const PROVIDERS = {
  discord: {
    auth: 'https://discord.com/oauth2/authorize', token: 'https://discord.com/api/oauth2/token', scope: 'identify email',
    id: (env) => env.DISCORD_CLIENT_ID, secret: (env) => env.DISCORD_CLIENT_SECRET,
    async user(tok, f) { const r = await f('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + tok } }); const u = await r.json();
      return { pid: u.id, email: u.email, emailVerified: !!u.verified, name: u.global_name || u.username }; },
  },
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', scope: 'openid email profile',
    id: (env) => env.GOOGLE_CLIENT_ID, secret: (env) => env.GOOGLE_CLIENT_SECRET,
    async user(tok, f) { const r = await f('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + tok } }); const u = await r.json();
      return { pid: u.sub, email: u.email, emailVerified: !!u.email_verified, name: u.name }; },
  },
};
/* prywatny stół: nowe konta tylko z zaproszenia (SIGNUP=open otwiera rejestrację).
   Administratorzy: ADMIN_IDS (identyfikatory kont po przecinku); bez tej zmiennej — najstarsze konto. */
export const needInvite = (env) => String(env.SIGNUP || 'invite') !== 'open';
export async function isAdmin(user, env, deps) {
  if (!user) return false;
  const ids = String(env.ADMIN_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (ids.length) return ids.includes(user.id);
  return (await deps.acc.firstUserId()) === user.id;
}
const cleanInv = (c) => (/^[A-Za-z0-9_-]{8,64}$/.test(String(c || '')) ? String(c) : '');
const safeNext = (n) => (typeof n === 'string' && /^\/[\w\-/?=&#.%]*$/.test(n) && !n.startsWith('//') ? n : '/campaigns');

export async function handleApi(req, env, deps) {
  const url = new URL(req.url), p = url.pathname, m = req.method, secure = isSecure(url), fetchFn = deps.fetch || fetch;
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (m !== 'GET' && m !== 'HEAD' && !p.includes('/callback') && !sameOrigin(req, url)) return json({ error: 'origin' }, 403);
  const sessionCookie = (tok) => setCookie(COOKIE, tok, 30 * 86400, secure);

  const mailing = mailOn(env) || !!deps.mail;
  if (p === '/api/auth/providers') return json({ providers: Object.keys(PROVIDERS).filter((k) => PROVIDERS[k].id(env) && PROVIDERS[k].secret(env)), mail: mailing, signup: needInvite(env) ? 'invite' : 'open' });
  if (p === '/api/invite' && m === 'GET') { const r = await deps.acc.inviteInfo(url.searchParams.get('c')); return json(r, r.error ? 404 : 200); }
  const mailVerify = async (userId) => { if (!mailing) return false; const r = await deps.acc.startVerify(userId); if (!r.token) return false;
    return sendMail(env, deps, r.user.email, 'verify', { lang: r.user.lang, name: r.user.name, link: url.origin + '/api/verify?t=' + encodeURIComponent(r.token) }); };

  /* --- potwierdzenie adresu i reset hasła (linki z maili) --- */
  if (p === '/api/verify' && m === 'GET') {
    const r = await deps.acc.verifyEmail(url.searchParams.get('t'));
    return new Response(null, { status: 302, headers: { Location: r.error ? '/?verified=0' : '/campaigns?verified=1', 'cache-control': 'no-store' } });
  }
  if (p === '/api/password/forgot' && m === 'POST') {
    if (!mailing) return json({ error: 'nomail' }, 503);
    const b = await body(req); const r = await deps.acc.forgot({ email: b.email, ip });
    if (r.error) return json({ error: r.error }, r.error === 'locked' ? 429 : 400);
    if (r.token) await sendMail(env, deps, r.user.email, 'reset', { lang: b.lang || r.user.lang, name: r.user.name, link: url.origin + '/?reset=' + encodeURIComponent(r.token) });
    return json({ ok: true });
  }
  if (p === '/api/password/reset') {
    if (m === 'GET') { const r = await deps.acc.resetInfo(url.searchParams.get('t')); return json(r, r.error ? 400 : 200); }
    if (m === 'POST') { const b = await body(req); const r = await deps.acc.resetPassword(b.t, b.key);
      if (r.error) return json({ error: r.error }, 400); return json({ user: r.user }, 200, { 'Set-Cookie': sessionCookie(r.token) }); }
  }

  if (p === '/api/register' && m === 'POST') {
    const b = await body(req); const r = await deps.acc.register({ email: b.email, name: b.name, key: b.key, lang: b.lang, invite: cleanInv(b.invite), needInvite: needInvite(env) });
    if (r.error) return json({ error: r.error }, r.error === 'exists' ? 409 : r.error === 'invite' ? 403 : 400);
    const sent = await mailVerify(r.user.id).catch(() => false);
    return json({ user: r.user, verifySent: sent }, 200, { 'Set-Cookie': sessionCookie(r.token) });
  }
  if (p === '/api/login' && m === 'POST') {
    const b = await body(req); const r = await deps.acc.login({ email: b.email, key: b.key, ip });
    if (r.error) return json({ error: r.error }, r.error === 'locked' ? 429 : 401);
    return json({ user: r.user }, 200, { 'Set-Cookie': sessionCookie(r.token) });
  }
  if (p === '/api/logout' && m === 'POST') {
    await deps.acc.logout(cookieOf(req, COOKIE));
    return json({ ok: true }, 200, { 'Set-Cookie': setCookie(COOKIE, '', 0, secure) });
  }

  /* --- Discord / Google --- */
  const om = /^\/api\/oauth\/(discord|google)\/(start|callback)$/.exec(p);
  if (om) {
    const prov = PROVIDERS[om[1]], cid = prov.id(env), sec = prov.secret(env);
    if (!cid || !sec) return json({ error: 'disabled' }, 404);
    const redirect = url.origin + `/api/oauth/${om[1]}/callback`;
    if (om[2] === 'start') {
      const state = crypto.randomUUID().replace(/-/g, '');
      const q = new URLSearchParams({ client_id: cid, redirect_uri: redirect, response_type: 'code', scope: prov.scope, state, prompt: om[1] === 'google' ? 'select_account' : 'consent' });
      /* link=1: połączenie z kontem zalogowanego użytkownika (zamiast logowania) */
      const link = url.searchParams.get('link') === '1';
      if (link && !(await currentUser(req, deps))) return new Response(null, { status: 302, headers: { Location: '/?login=1', 'cache-control': 'no-store' } });
      const os = [state, safeNext(url.searchParams.get('next')), link ? 'link' : '', cleanInv(url.searchParams.get('invite'))].join('|');
      return new Response(null, { status: 302, headers: { Location: prov.auth + '?' + q, 'Set-Cookie': setCookie('gv_os', os, 600, secure), 'cache-control': 'no-store' } });
    }
    const st = (cookieOf(req, 'gv_os') || '').split('|'), next = safeNext(st[1]), linkMode = st[2] === 'link', invite = cleanInv(st[3]);
    const fail = (why) => new Response(null, { status: 302, headers: { Location: (linkMode ? '/campaigns?link_err=' : '/?login=1&err=') + why + (invite && !linkMode ? '&invite=' + invite : ''), 'Set-Cookie': setCookie('gv_os', '', 0, secure) } });
    if (!st[0] || st[0] !== url.searchParams.get('state') || !url.searchParams.get('code')) return fail('state');
    try {
      const tr = await fetchFn(prov.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
        body: new URLSearchParams({ client_id: cid, client_secret: sec, grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: redirect }) });
      const tj = await tr.json(); if (!tj.access_token) return fail('token');
      const u = await prov.user(tj.access_token, fetchFn);
      if (linkMode) {
        const me = await currentUser(req, deps); if (!me) return fail('state');
        const lr = await deps.acc.linkOAuth(me.id, { provider: om[1], pid: u.pid });
        const q = lr.error ? 'link_err=' + lr.error : 'linked=' + om[1] + (lr.merged ? '&merged=' + (lr.campaigns || 0) : '');
        return new Response(null, { status: 302, headers: { Location: '/campaigns?' + q, 'Set-Cookie': setCookie('gv_os', '', 0, secure), 'cache-control': 'no-store' } });
      }
      const r = await deps.acc.oauthLogin({ provider: om[1], pid: u.pid, email: u.email, emailVerified: u.emailVerified, name: u.name, invite, needInvite: needInvite(env) });
      if (r.error) return fail(r.error === 'invite' ? 'invite' : 'account');
      const h = new Headers({ Location: next, 'cache-control': 'no-store' });
      h.append('Set-Cookie', sessionCookie(r.token)); h.append('Set-Cookie', setCookie('gv_os', '', 0, secure));
      return new Response(null, { status: 302, headers: h });
    } catch (e) { return fail('provider'); }
  }

  /* --- wymagają zalogowania --- */
  const user = await currentUser(req, deps);
  if (p === '/api/me' && m === 'GET') return user ? json({ user, logins: await deps.acc.logins(user.id), admin: await isAdmin(user, env, deps) }) : json({ user: null }, 401);
  if (!user) return json({ error: 'login' }, 401);

  /* --- administrator: zaproszenia i konta --- */
  if (p.startsWith('/api/admin/')) {
    if (!(await isAdmin(user, env, deps))) return json({ error: 'forbidden' }, 403);
    if (p === '/api/admin/invites') {
      if (m === 'GET') return json({ invites: await deps.acc.invites(), signup: needInvite(env) ? 'invite' : 'open' });
      if (m === 'POST') { const b = await body(req); const r = await deps.acc.createInvite(user.id, { note: b.note, days: b.days }); return json(r, r.error ? 400 : 200); }
    }
    const im = /^\/api\/admin\/invites\/([A-Za-z0-9_-]{8,64})$/.exec(p);
    if (im && m === 'DELETE') return json(await deps.acc.revokeInvite(im[1]));
    if (p === '/api/admin/users' && m === 'GET') return json({ users: await deps.acc.users(), me: user.id });
    const um = /^\/api\/admin\/users\/(u[0-9a-f]{18})$/.exec(p);
    if (um && m === 'DELETE') {
      if (um[1] === user.id) return json({ error: 'self' }, 400);
      const r = await deps.acc.deleteUser(um[1]);
      for (const id of r.campaigns || []) await deps.camp(id).fetch(new Request('https://camp/data', { method: 'DELETE' }));
      return json({ ok: true, campaigns: (r.campaigns || []).length });
    }
    return json({ error: 'notfound' }, 404);
  }

  if (p === '/api/me' && m === 'PATCH') { const b = await body(req); return json(await deps.acc.setProfile(user.id, b)); }
  if (p === '/api/verify/send' && m === 'POST') {
    if (!mailing) return json({ error: 'nomail' }, 503); if (user.verified) return json({ ok: true, already: true });
    const r = await deps.acc.startVerify(user.id); if (r.error) return json({ error: r.error }, r.error === 'locked' ? 429 : 400);
    const ok = await sendMail(env, deps, r.user.email, 'verify', { lang: r.user.lang, name: r.user.name, link: url.origin + '/api/verify?t=' + encodeURIComponent(r.token) });
    return json(ok ? { ok: true } : { error: 'send' }, ok ? 200 : 502);
  }
  if (p === '/api/password' && m === 'POST') { const b = await body(req); const r = await deps.acc.changePassword(user.id, b, cookieOf(req, COOKIE)); return json(r, r.error === 'locked' ? 429 : r.error ? 400 : 200); }

  if (p === '/api/account' && m === 'DELETE') {
    const r = await deps.acc.deleteUser(user.id);
    for (const id of r.campaigns || []) await deps.camp(id).fetch(new Request('https://camp/data', { method: 'DELETE' }));
    return json({ ok: true }, 200, { 'Set-Cookie': setCookie(COOKIE, '', 0, secure) });
  }
  /* --- kopia wszystkiego (kampanie i postacie tego konta) do pobrania --- */
  if (p === '/api/backup' && m === 'GET') {
    const out = { goblinvtt: 'backup', v: 1, exported: deps.now ? deps.now() : Date.now(), account: { name: user.name, email: user.email }, campaigns: [], characters: [] };
    const read = async (id) => { const r = await deps.camp(id).fetch(new Request('https://camp/data')); const t = await r.text(); try { return JSON.parse(t || 'null'); } catch (e) { return null; } };
    for (const c of await deps.acc.campaigns(user.id)) out.campaigns.push({ name: c.name, created: c.created, updated: c.updated, data: await read(c.id) });
    for (const c of await deps.acc.chars(user.id)) out.characters.push({ name: c.name, tok: c.tok, summary: c.summary, updated: c.updated, data: await read(c.id) });
    const day = new Date(out.exported).toISOString().slice(0, 10);
    return new Response(JSON.stringify(out), { headers: { ...JSONH, 'content-disposition': `attachment; filename="goblinvtt-kopia-${day}.json"` } });
  }
  /* --- poprzednie wersje zapisu (codzienne kopie): lista, podgląd, przywrócenie --- */
  const vm = /^\/api\/(campaigns|characters)\/([ch][0-9a-f]{18})\/versions(?:\/(\d{1,6})(\/restore)?)?$/.exec(p);
  if (vm) {
    const id = vm[2], c = vm[1] === 'campaigns' ? await deps.acc.campaign(id) : await deps.acc.char(id);
    if (!c || c.owner !== user.id || (vm[1] === 'campaigns') !== id.startsWith('c')) return json({ error: 'notfound' }, 404);
    if (!vm[3] && m === 'GET') { const r = await deps.camp(id).fetch(new Request('https://camp/versions')); return new Response(r.body, { status: r.status, headers: JSONH }); }
    if (vm[3] && vm[4] && m === 'POST') {
      const r = await deps.camp(id).fetch(new Request('https://camp/version?v=' + vm[3], { method: 'POST' })); const j = await r.json(); if (j.error) return json(j, 404);
      if (vm[1] === 'campaigns') await deps.acc.touchCampaign(id, j.size); else await deps.acc.touchChar(id, { size: j.size });
      return json({ ok: true, size: j.size });
    }
    if (vm[3] && !vm[4] && m === 'GET') { const r = await deps.camp(id).fetch(new Request('https://camp/version?v=' + vm[3])); return new Response(r.body, { status: r.status, headers: JSONH }); }
    return json({ error: 'notfound' }, 404);
  }
  /* --- postacie graczy: lista, dane (stan postaci bez treści paczek), usuwanie --- */
  if (p === '/api/characters') {
    if (m === 'GET') return json({ characters: await deps.acc.chars(user.id) });
    if (m === 'POST') { const b = await body(req); const r = await deps.acc.createChar(user.id, { name: b.name, tok: b.tok, summary: b.summary });
      return json(r, r.error === 'exists' ? 409 : r.error ? 400 : 200); }
  }
  const hm = /^\/api\/characters\/(h[0-9a-f]{18})$/.exec(p);
  if (hm) {
    const id = hm[1], c = await deps.acc.char(id);
    if (!c || c.owner !== user.id) return json({ error: 'notfound' }, 404);
    if (m === 'GET') { const r = await deps.camp(id).fetch(new Request('https://camp/data')); const data = await r.text();
      return new Response(`{"character":${JSON.stringify(c)},"data":${data || 'null'}}`, { headers: JSONH }); }
    if (m === 'PUT') {
      const len = +req.headers.get('content-length') || 0; if (len > 4 * 1024 * 1024) return json({ error: 'too-big' }, 413);
      const text = await req.text(); let b; try { b = JSON.parse(text); } catch (e) { return json({ error: 'json' }, 400); }
      if (!b || typeof b !== 'object' || !b.data || typeof b.data !== 'object') return json({ error: 'json' }, 400);
      const dtext = JSON.stringify(b.data); if (dtext.length > 4 * 1024 * 1024) return json({ error: 'too-big' }, 413);
      const r = await deps.camp(id).fetch(new Request('https://camp/data', { method: 'PUT', body: dtext })); const j = await r.json(); if (j.error) return json(j, 413);
      const t = await deps.acc.touchChar(id, { name: b.name, tok: b.tok, summary: b.summary, size: j.size });
      return json({ ok: true, character: t.character });
    }
    if (m === 'DELETE') { await deps.camp(id).fetch(new Request('https://camp/data', { method: 'DELETE' })); return json(await deps.acc.deleteChar(user.id, id)); }
  }
  if (p === '/api/campaigns') {
    if (m === 'GET') return json({ campaigns: await deps.acc.campaigns(user.id) });
    if (m === 'POST') { const b = await body(req); const r = await deps.acc.createCampaign(user.id, b.name); return json(r, r.error ? 400 : 200); }
  }
  const cm = /^\/api\/campaigns\/(c[0-9a-f]{18})(\/data)?$/.exec(p);
  if (cm) {
    const id = cm[1], c = await deps.acc.campaign(id);
    if (!c || c.owner !== user.id) return json({ error: 'notfound' }, 404);
    if (!cm[2]) {
      if (m === 'GET') return json({ campaign: c });
      if (m === 'PATCH') { const b = await body(req); const r = await deps.acc.renameCampaign(user.id, id, b.name); return json(r, r.error ? 400 : 200); }
      if (m === 'DELETE') { await deps.camp(id).fetch(new Request('https://camp/data', { method: 'DELETE' })); return json(await deps.acc.deleteCampaign(user.id, id)); }
    } else {
      if (m === 'GET') { const r = await deps.camp(id).fetch(new Request('https://camp/data')); return new Response(r.body, { status: r.status, headers: JSONH }); }
      if (m === 'PUT') {
        const len = +req.headers.get('content-length') || 0; if (len > 32 * 1024 * 1024) return json({ error: 'too-big' }, 413);
        const text = await req.text(); try { JSON.parse(text); } catch (e) { return json({ error: 'json' }, 400); }
        const r = await deps.camp(id).fetch(new Request('https://camp/data', { method: 'PUT', body: text }));
        const j = await r.json(); if (j.error) return json(j, 413);
        await deps.acc.touchCampaign(id, j.size); return json({ ok: true, size: j.size, updated: deps.now ? deps.now() : Date.now() });
      }
    }
  }
  return json({ error: 'notfound' }, 404);
}
