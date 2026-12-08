/* Worker: strona gry (pliki statyczne) + pokoje gry przez WebSocket (Durable Object na pokój).
   MG loguje się przez Cloudflare Access (ścieżki /dm i /host/*); gracze wchodzą bez logowania. */
import { DurableObject } from 'cloudflare:workers';
import { RoomCore } from './room.js';
import { dmUser } from './auth.js';

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.core = new RoomCore({
      accept: (ws, tags) => this.ctx.acceptWebSocket(ws, tags),
      sockets: (tag) => (tag ? this.ctx.getWebSockets(tag) : this.ctx.getWebSockets()),
      tagsOf: (ws) => this.ctx.getTags(ws),
      plan: () => 'free',
    });
    /* Pingi podtrzymujące połączenie (co 25 s od każdego klienta) obsługuje sam Cloudflare,
       bez budzenia pokoju — uśpiony pokój nie nalicza czasu działania. */
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const url = new URL(req.url);
    const pair = new WebSocketPair();
    /* rolę MG nadaje tylko Worker (po sprawdzeniu logowania) — parametr z adresu gracza się nie liczy */
    this.core.open(pair[1], req.headers.get('X-Dm-Host') === '1' ? 'host' : 'peer', url.searchParams.get('pid'));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  async webSocketMessage(ws, msg) { this.core.message(ws, msg); }
  async webSocketClose(ws) { this.core.close(ws); }
  async webSocketError(ws) { this.core.close(ws); }
}

const ROOM_RE = /^\/(room|host)\/([\w-]{3,64})$/;
const noStore = { 'cache-control': 'no-store' };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = ROOM_RE.exec(url.pathname);
    if (m) {
      const host = m[1] === 'host';
      const fwd = new Request(req);
      fwd.headers.delete('X-Dm-Host');
      if (host) {
        if (!(await dmUser(req, env))) return new Response('Login required', { status: 401, headers: noStore });
        fwd.headers.set('X-Dm-Host', '1');
      }
      return env.ROOMS.get(env.ROOMS.idFromName(m[2])).fetch(fwd);
    }
    if (url.pathname === '/health') return new Response('ok', { headers: { ...noStore, 'x-dm-auth': 'access' } });
    if (url.pathname === '/dm/me') {
      const u = await dmUser(req, env);
      return new Response(JSON.stringify(u ? { ok: true, email: u.email } : { ok: false }), { status: u ? 200 : 401, headers: { ...noStore, 'content-type': 'application/json' } });
    }
    if (url.pathname === '/dm/') return Response.redirect(new URL('/dm' + url.search, url), 302);
    if (url.pathname === '/dm') return env.ASSETS.fetch(new Request(new URL('/', url), req));
    return env.ASSETS.fetch(req);
  },
};
