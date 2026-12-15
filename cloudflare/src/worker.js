/* Worker goblinvtt.com:
   /            strona tytułowa (pliki statyczne z public/)
   /campaigns   lista kampanii (po zalogowaniu)
   /table       stół (VTT); MG musi być zalogowany, gracze wchodzą z linka bez konta
   /api/*       konta, logowanie (e-mail + hasło, Discord, Google), kampanie
   /ws/host/<pokój>  połączenie MG (wymaga sesji), /room/<pokój>  połączenie gracza */
import { DurableObject } from 'cloudflare:workers';
import { RoomCore } from './room.js';
import { AccountsCore, CampaignCore } from './accounts.js';
import { route, campaignFetch } from './router.js';

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.core = new RoomCore({
      accept: (ws, tags) => this.ctx.acceptWebSocket(ws, tags),
      sockets: (tag) => (tag ? this.ctx.getWebSockets(tag) : this.ctx.getWebSockets()),
      tagsOf: (ws) => this.ctx.getTags(ws),
      plan: () => 'free',
    });
    /* Pingi podtrzymujące połączenie obsługuje sam Cloudflare, bez budzenia pokoju. */
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }
  async fetch(req) {
    const url = new URL(req.url);
    const host = req.headers.get('X-Dm-Host') === '1', uid = req.headers.get('X-Dm-User') || '';
    /* pokój założony na koncie, które potem zostało scalone z obecnym, dalej należy do tego MG */
    const alias = (req.headers.get('X-Dm-Alias') || '').split(',').filter(Boolean);
    const ownerOf = async () => { let o = await this.ctx.storage.get('owner'); if (host && o && o !== uid && alias.includes(o)) { await this.ctx.storage.put('owner', uid); o = uid; } return o; };
    /* MG pyta, czy może otworzyć ten pokój (gdy połączenie zostało odrzucone): {owned, mine} — bez ujawniania, kto jest właścicielem */
    if (host && url.searchParams.get('check') === '1' && req.headers.get('Upgrade') !== 'websocket') {
      const owner = await ownerOf();
      return new Response(JSON.stringify({ owned: !!owner, mine: !owner || owner === uid }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    if (host) {
      /* pokój należy do MG, który otworzył go pierwszy — inny zalogowany użytkownik nie przejmie stołu */
      const owner = await ownerOf();
      if (owner && owner !== uid) return new Response('Room owned by another DM', { status: 403 });
      if (!owner) await this.ctx.storage.put('owner', uid);
    }
    const pair = new WebSocketPair();
    this.core.open(pair[1], host ? 'host' : 'peer', url.searchParams.get('pid'));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  async webSocketMessage(ws, msg) { this.core.message(ws, msg); }
  async webSocketClose(ws) { this.core.close(ws); }
  async webSocketError(ws) { this.core.close(ws); }
}

/* Jedna instancja: użytkownicy, sesje, lista kampanii. Metody wywoływane przez RPC. */
export class Accounts extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.core = new AccountsCore(ctx.storage.sql); }
  register(a) { return this.core.register(a); }
  login(a) { return this.core.login(a); }
  logout(t) { return this.core.logout(t); }
  sessionUser(t) { return this.core.sessionUser(t); }
  oauthLogin(a) { return this.core.oauthLogin(a); }
  linkOAuth(u, a) { return this.core.linkOAuth(u, a); }
  logins(u) { return this.core.logins(u); }
  aliasesOf(u) { return this.core.aliasesOf(u); }
  changePassword(u, a, k) { return this.core.changePassword(u, a, k); }
  setProfile(u, a) { return this.core.setProfile(u, a); }
  campaigns(o) { return this.core.campaigns(o); }
  campaign(id) { return this.core.campaign(id); }
  createCampaign(o, n) { return this.core.createCampaign(o, n); }
  renameCampaign(o, id, n) { return this.core.renameCampaign(o, id, n); }
  deleteCampaign(o, id) { return this.core.deleteCampaign(o, id); }
  touchCampaign(id, s) { return this.core.touchCampaign(id, s); }
  deleteUser(u) { return this.core.deleteUser(u); }
  startVerify(u) { return this.core.startVerify(u); }
  verifyEmail(t) { return this.core.verifyEmail(t); }
  forgot(a) { return this.core.forgot(a); }
  resetInfo(t) { return this.core.resetInfo(t); }
  resetPassword(t, k) { return this.core.resetPassword(t, k); }
  inviteInfo(c) { return this.core.inviteInfo(c); }
  createInvite(u, a) { return this.core.createInvite(u, a); }
  invites() { return this.core.invites(); }
  revokeInvite(c) { return this.core.revokeInvite(c); }
  users() { return this.core.users(); }
  firstUserId() { return this.core.firstUserId(); }
  chars(o) { return this.core.chars(o); }
  char(id) { return this.core.char(id); }
  createChar(o, a) { return this.core.createChar(o, a); }
  touchChar(id, a) { return this.core.touchChar(id, a); }
  deleteChar(o, id) { return this.core.deleteChar(o, id); }
}

/* Dane jednej kampanii (stan gry bez treści paczek). */
export class CampaignStore extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.core = new CampaignCore(ctx.storage.sql, () => Date.now()); }
  async fetch(req) { return campaignFetch(this.core, req); }
}
export function makeDeps(env) {
  return {
    acc: env.ACCOUNTS.get(env.ACCOUNTS.idFromName('global')),
    camp: (id) => env.CAMPAIGNS.get(env.CAMPAIGNS.idFromName(id)),
    room: (id) => env.ROOMS.get(env.ROOMS.idFromName(id)),
    now: () => Date.now(),
  };
}

export default {
  async fetch(req, env) {
    return route(req, env, makeDeps(env));
  },
};
