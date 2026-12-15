/* Trasy Workera (bez zależności od Cloudflare — testowalne w Node). */
import { handleApi, currentUser, json } from './api.js';

export async function campaignFetch(core, req) {
  const u = new URL(req.url);
  if (u.pathname === '/versions') return json({ versions: core.versions() });
  if (u.pathname === '/version') { const v = +u.searchParams.get('v') | 0;
    if (req.method === 'POST') return json(core.restore(v));
    const t = core.snap(v); return t ? new Response(t, { headers: { 'content-type': 'application/json' } }) : json({ error: 'notfound' }, 404); }
  if (req.method === 'GET') return new Response(core.get() || 'null', { headers: { 'content-type': 'application/json' } });
  if (req.method === 'PUT') return json(core.put(await req.text()));
  if (req.method === 'DELETE') return json(core.clear());
  return json({ error: 'method' }, 405);
}

const ROOM_RE = /^\/(?:room|ws\/host)\/([\w-]{3,64})$/;
const noStore = { 'cache-control': 'no-store' };

export async function route(req, env, deps) {
  const url = new URL(req.url), p = url.pathname;
  if (p.startsWith('/api/')) return handleApi(req, env, deps);
  const m = ROOM_RE.exec(p);
  if (m) {
    const host = p.startsWith('/ws/host/');
    const fwd = new Request(req);
    fwd.headers.delete('X-Dm-Host'); fwd.headers.delete('X-Dm-User'); fwd.headers.delete('X-Dm-Alias');
    if (host) {
      const u = await currentUser(req, deps);
      if (!u) return new Response('Login required', { status: 401, headers: noStore });
      fwd.headers.set('X-Dm-Host', '1'); fwd.headers.set('X-Dm-User', u.id);
      try { const al = await deps.acc.aliasesOf(u.id); if (al && al.length) fwd.headers.set('X-Dm-Alias', al.slice(0, 20).join(',')); } catch (e) { /* starsze konto bez tabeli */ }
    }
    return deps.room(m[1]).fetch(fwd);
  }
  if (p === '/health') return new Response('ok', { headers: { ...noStore, 'x-dm-auth': 'account' } });
  /* stare adresy */
  if (p === '/dm' || p === '/dm/' || p === '/dm/me') return Response.redirect(new URL('/table', url), 302);
  if (p.startsWith('/host/')) return new Response('Gone — reload the page', { status: 410, headers: noStore });
  return env.ASSETS.fetch(req);
}

