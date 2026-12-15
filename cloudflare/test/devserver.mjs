/* Lokalny serwer testowy: ten sam kod tras co na Cloudflare, ale z SQLite z Node zamiast Durable Objects.
   Uruchomienie:  node test/devserver.mjs [port]   (najpierw: npm run prepare-site)
   Połączenia WebSocket pokojów nie są tu obsługiwane — stół działa wtedy przez PeerJS.
   Maile (potwierdzenie adresu, reset hasła) nie wychodzą — podgląd: http://localhost:8787/__mail */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { route } from '../src/router.js';
import { AccountsCore, CampaignCore } from '../src/accounts.js';

export function sqlOf(db) {
  return { exec(q, ...p) { const st = db.prepare(q); if (/^\s*(select|pragma)/i.test(q)) { const r = st.all(...p); return { toArray: () => r, one: () => r[0] }; } st.run(...p); return { toArray: () => [], one: () => undefined }; } };
}
export function makeLocal(opts = {}) {
  const acc = new AccountsCore(sqlOf(new DatabaseSync(':memory:')), opts.now);
  const camps = new Map();
  const campCore = (id) => { if (!camps.has(id)) camps.set(id, new CampaignCore(sqlOf(new DatabaseSync(':memory:')), opts.now)); return camps.get(id); };
  return { acc, camp: (id) => ({ fetch: async (req) => (await import('../src/router.js')).campaignFetch(campCore(id), req) }),
    room: () => ({ fetch: async () => new Response('WebSocket rooms are not available in the local server', { status: 501 }) }), now: () => Date.now(), fetch: opts.fetch };
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
export function assetsFrom(dir) {
  return { async fetch(req) {
    let p = decodeURIComponent(new URL(req.url).pathname);
    const tries = p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
    for (const t of tries) { const f = path.join(dir, path.normalize(t)); if (!f.startsWith(dir)) break;
      try { if ((await stat(f)).isFile()) return new Response(await readFile(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); } catch (e) {} }
    return new Response('Not found', { status: 404 });
  } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +process.argv[2] || 8787, pub = process.env.PUB ? path.resolve(process.env.PUB) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
  const env = { ASSETS: assetsFrom(pub), DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET,
    /* lokalnie rejestracja otwarta, chyba że SIGNUP=invite */ SIGNUP: process.env.SIGNUP || 'open', ADMIN_IDS: process.env.ADMIN_IDS || '' };
  const deps = makeLocal(), mails = [];
  /* maile nie wychodzą: trafiają do skrzynki testowej pod /__mail (tylko lokalnie) */
  deps.mail = async (m) => { mails.push(m); console.log('[mail]', m.kind, '→', m.to, m.link); };
  http.createServer(async (rq, rs) => {
    /* tylko lokalnie: przełączenie rejestracji (testy prywatnego stołu) */
    if (rq.url === '/__signup/open' || rq.url === '/__signup/invite') { env.SIGNUP = rq.url.slice(10); rs.writeHead(200); rs.end(env.SIGNUP); return; }
    if (rq.url === '/__mail') { rs.writeHead(200, { 'content-type': 'application/json' }); rs.end(JSON.stringify(mails)); return; }
    const chunks = []; for await (const c of rq) chunks.push(c);
    const req = new Request(`http://localhost:${port}${rq.url}`, { method: rq.method, headers: rq.headers, body: ['GET', 'HEAD'].includes(rq.method) ? undefined : Buffer.concat(chunks) });
    try { const r = await route(req, env, deps); const h = {}; r.headers.forEach((v, k) => { if (k !== 'set-cookie') h[k] = v; });
      const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; if (sc.length) h['set-cookie'] = sc;
      rs.writeHead(r.status, h); rs.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) { console.error(e); rs.writeHead(500); rs.end('error'); }
  }).listen(port, () => console.log('GoblinVTT local: http://localhost:' + port));
}
