/* Konta, sesje i lista kampanii (bez zależności od Cloudflare — testowalne w Node).
   Hasło: przeglądarka liczy PBKDF2-SHA256 (600 000 iteracji, sól z e-maila) i wysyła tylko wynik (klucz, 64 znaki hex).
   Serwer trzyma SHA-256(sól + klucz) — więc nigdy nie widzi hasła, a wyciek bazy nadal wymaga łamania PBKDF2.
   sql: { exec(query, ...params) -> { toArray(), one() } } — jak ctx.storage.sql w Durable Objects. */
const enc = new TextEncoder();
export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const tokenRnd = () => { const b = crypto.getRandomValues(new Uint8Array(32)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

export const SESSION_DAYS = 30;
const DAY = 86400e3, FAIL_MAX = 8, FAIL_WIN = 15 * 60e3;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
export const cleanEmail = (e) => String(e || '').trim().toLowerCase();
export const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);

/* ustawienia: płaski obiekt tekstów, do 24 kluczy, razem do 8 kB */
export function cleanPrefs(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const o = {}; let n = 0;
  for (const [k, v] of Object.entries(p)) {
    if (!/^[\w-]{1,24}$/.test(k) || ++n > 24) continue;
    if (typeof v === 'string' && v.length <= 2000) o[k] = v; else if (typeof v === 'number' && Number.isFinite(v)) o[k] = v;
  }
  return JSON.stringify(o).length <= 8192 ? o : null;
}
const parsePrefs = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };

export class AccountsCore {
  constructor(sql, now = () => Date.now()) {
    this.sql = sql; this.now = now;
    sql.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, pw TEXT, salt TEXT, created INTEGER, lang TEXT)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS idents(provider TEXT, pid TEXT, user_id TEXT, PRIMARY KEY(provider, pid))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS sessions(h TEXT PRIMARY KEY, user_id TEXT, created INTEGER, expires INTEGER)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY, owner TEXT, name TEXT, created INTEGER, updated INTEGER, size INTEGER)`);
    sql.exec(`CREATE INDEX IF NOT EXISTS camp_owner ON campaigns(owner)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS fails(k TEXT PRIMARY KEY, n INTEGER, since INTEGER)`);
    /* v2: ustawienia gracza przy koncie (motyw, głośność, ikony…) */
    try { sql.exec(`ALTER TABLE users ADD COLUMN prefs TEXT`); } catch (e) { /* kolumna już jest */ }
  }
  row(q, ...p) { const a = this.sql.exec(q, ...p).toArray(); return a[0] || null; }
  rows(q, ...p) { return this.sql.exec(q, ...p).toArray(); }
  pub(u) { return u ? { id: u.id, email: u.email, name: u.name, lang: u.lang || null, prefs: parsePrefs(u.prefs) } : null; }

  /* --- limit prób logowania --- */
  locked(k) { const r = this.row(`SELECT n, since FROM fails WHERE k=?`, k); return !!(r && r.n >= FAIL_MAX && this.now() - r.since < FAIL_WIN); }
  fail(k) { const r = this.row(`SELECT n, since FROM fails WHERE k=?`, k); const t = this.now();
    if (!r || t - r.since >= FAIL_WIN) this.sql.exec(`INSERT OR REPLACE INTO fails(k, n, since) VALUES(?, 1, ?)`, k, t);
    else this.sql.exec(`UPDATE fails SET n=n+1 WHERE k=?`, k); }

  /* --- sesje --- */
  async newSession(userId) { const tok = tokenRnd(), t = this.now();
    this.sql.exec(`INSERT INTO sessions(h, user_id, created, expires) VALUES(?, ?, ?, ?)`, await sha256(tok), userId, t, t + SESSION_DAYS * DAY);
    if (Math.random() < 0.05) this.sql.exec(`DELETE FROM sessions WHERE expires < ?`, t);
    return tok; }
  async sessionUser(tok) { if (!tok || tok.length > 100) return null;
    const s = this.row(`SELECT user_id, expires FROM sessions WHERE h=?`, await sha256(tok));
    if (!s || s.expires < this.now()) return null;
    return this.pub(this.row(`SELECT * FROM users WHERE id=?`, s.user_id)); }
  async logout(tok) { if (tok) this.sql.exec(`DELETE FROM sessions WHERE h=?`, await sha256(tok)); return { ok: true }; }

  /* --- e-mail + hasło --- */
  async register({ email, name, key, lang }) {
    email = cleanEmail(email); name = cleanName(name) || email.split('@')[0];
    if (!EMAIL_RE.test(email)) return { error: 'email' };
    if (!/^[0-9a-f]{64}$/.test(String(key || ''))) return { error: 'key' };
    if (this.row(`SELECT id FROM users WHERE email=?`, email)) return { error: 'exists' };
    const id = 'u' + rnd(9), salt = rnd(16);
    this.sql.exec(`INSERT INTO users(id, email, name, pw, salt, created, lang) VALUES(?, ?, ?, ?, ?, ?, ?)`, id, email, name, await sha256(salt + key), salt, this.now(), lang === 'en' ? 'en' : 'pl');
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, id)), token: await this.newSession(id) };
  }
  async login({ email, key, ip }) {
    email = cleanEmail(email); const ke = 'e:' + email, ki = 'i:' + (ip || '?');
    if (this.locked(ke) || this.locked(ki)) return { error: 'locked' };
    const u = this.row(`SELECT * FROM users WHERE email=?`, email);
    if (!u || !u.pw || !/^[0-9a-f]{64}$/.test(String(key || '')) || (await sha256(u.salt + key)) !== u.pw) { this.fail(ke); this.fail(ki); return { error: u && !u.pw ? 'oauth-only' : 'bad' }; }
    this.sql.exec(`DELETE FROM fails WHERE k=?`, ke);
    return { user: this.pub(u), token: await this.newSession(u.id) };
  }
  async changePassword(userId, { oldKey, newKey }) {
    const u = this.row(`SELECT * FROM users WHERE id=?`, userId); if (!u) return { error: 'bad' };
    if (!/^[0-9a-f]{64}$/.test(String(newKey || ''))) return { error: 'key' };
    if (u.pw && (await sha256(u.salt + oldKey)) !== u.pw) return { error: 'bad' };
    const salt = rnd(16); this.sql.exec(`UPDATE users SET pw=?, salt=? WHERE id=?`, await sha256(salt + newKey), salt, userId);
    return { ok: true };
  }
  setProfile(userId, { name, lang, prefs }) {
    if (prefs !== undefined) { const p = cleanPrefs(prefs); if (p) this.sql.exec(`UPDATE users SET prefs=? WHERE id=?`, JSON.stringify(p), userId); }
    if (name != null) { const n = cleanName(name); if (n) this.sql.exec(`UPDATE users SET name=? WHERE id=?`, n, userId); }
    if (lang === 'pl' || lang === 'en') this.sql.exec(`UPDATE users SET lang=? WHERE id=?`, lang, userId);
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, userId)) };
  }

  /* --- Discord / Google --- */
  async oauthLogin({ provider, pid, email, emailVerified, name }) {
    provider = String(provider); pid = String(pid || ''); if (!pid) return { error: 'bad' };
    let id = (this.row(`SELECT user_id FROM idents WHERE provider=? AND pid=?`, provider, pid) || {}).user_id;
    if (!id) {
      email = cleanEmail(email);
      const ex = email && emailVerified ? this.row(`SELECT id FROM users WHERE email=?`, email) : null;
      if (ex) id = ex.id;
      else {
        id = 'u' + rnd(9);
        const em = email && emailVerified && EMAIL_RE.test(email) ? email : `${provider}-${pid}@oauth.invalid`;
        this.sql.exec(`INSERT INTO users(id, email, name, pw, salt, created, lang) VALUES(?, ?, ?, NULL, NULL, ?, 'pl')`, id, em, cleanName(name) || provider + ' ' + pid.slice(-4), this.now());
      }
      this.sql.exec(`INSERT OR REPLACE INTO idents(provider, pid, user_id) VALUES(?, ?, ?)`, provider, pid, id);
    }
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, id)), token: await this.newSession(id) };
  }

  /* usunięcie konta: zwraca listę kampanii, których dane trzeba jeszcze wyczyścić */
  deleteUser(userId) {
    const ids = this.rows(`SELECT id FROM campaigns WHERE owner=?`, userId).map((r) => r.id);
    for (const q of [`DELETE FROM campaigns WHERE owner=?`, `DELETE FROM sessions WHERE user_id=?`, `DELETE FROM idents WHERE user_id=?`, `DELETE FROM users WHERE id=?`]) this.sql.exec(q, userId);
    return { ok: true, campaigns: ids };
  }

  /* --- kampanie (lista; same dane trzyma osobny obiekt na kampanię) --- */
  campaigns(owner) { return this.rows(`SELECT id, name, created, updated, size FROM campaigns WHERE owner=? ORDER BY updated DESC`, owner); }
  campaign(id) { return this.row(`SELECT * FROM campaigns WHERE id=?`, id); }
  createCampaign(owner, name) {
    name = cleanName(name) || 'Kampania';
    if (this.rows(`SELECT id FROM campaigns WHERE owner=?`, owner).length >= 50) return { error: 'limit' };
    const id = 'c' + rnd(9), t = this.now();
    this.sql.exec(`INSERT INTO campaigns(id, owner, name, created, updated, size) VALUES(?, ?, ?, ?, ?, 0)`, id, owner, name, t, t);
    return { campaign: this.campaign(id) };
  }
  renameCampaign(owner, id, name) { const c = this.campaign(id); if (!c || c.owner !== owner) return { error: 'notfound' };
    const n = cleanName(name); if (!n) return { error: 'name' }; this.sql.exec(`UPDATE campaigns SET name=? WHERE id=?`, n, id); return { campaign: this.campaign(id) }; }
  deleteCampaign(owner, id) { const c = this.campaign(id); if (!c || c.owner !== owner) return { error: 'notfound' }; this.sql.exec(`DELETE FROM campaigns WHERE id=?`, id); return { ok: true }; }
  touchCampaign(id, size) { this.sql.exec(`UPDATE campaigns SET updated=?, size=? WHERE id=?`, this.now(), size | 0, id); return { ok: true }; }
}

/* Dane jednej kampanii: tekst JSON w kawałkach (wiersz SQLite ma limit ok. 2 MB). */
export const CHUNK = 400000, MAX_CAMPAIGN = 32 * 1024 * 1024;
export class CampaignCore {
  constructor(sql) { this.sql = sql; sql.exec(`CREATE TABLE IF NOT EXISTS chunks(seq INTEGER PRIMARY KEY, data TEXT)`); }
  put(text) { text = String(text || ''); if (text.length > MAX_CAMPAIGN) return { error: 'too-big' };
    this.sql.exec(`DELETE FROM chunks`);
    for (let i = 0, s = 0; i < text.length; i += CHUNK, s++) this.sql.exec(`INSERT INTO chunks(seq, data) VALUES(?, ?)`, s, text.slice(i, i + CHUNK));
    return { ok: true, size: text.length }; }
  get() { return this.sql.exec(`SELECT data FROM chunks ORDER BY seq`).toArray().map((r) => r.data).join(''); }
  clear() { this.sql.exec(`DELETE FROM chunks`); return { ok: true }; }
}
