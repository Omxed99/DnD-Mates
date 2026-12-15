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
/* krótki opis postaci na liście: klasy z poziomami, gatunek, PW, KP */
export function cleanSummary(o) {
  if (!o || typeof o !== 'object') return '{}';
  const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
  const r = { cls: str(o.cls, 80), species: str(o.species, 40), lvl: Math.max(0, Math.min(30, o.lvl | 0)), hp: o.hp | 0, maxHp: o.maxHp | 0, ac: o.ac | 0 };
  return JSON.stringify(r);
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
    /* v3: potwierdzony e-mail + jednorazowe linki z maili (potwierdzenie adresu, reset hasła) */
    /* konta sprzed tej zmiany nie miały jak potwierdzić adresu — traktujemy je jako potwierdzone (jednorazowo, przy dodaniu kolumny) */
    try { sql.exec(`ALTER TABLE users ADD COLUMN verified INTEGER`); sql.exec(`UPDATE users SET verified=1 WHERE email NOT LIKE '%@oauth.invalid'`); } catch (e) { /* kolumna już jest */ }
    sql.exec(`CREATE TABLE IF NOT EXISTS tokens(h TEXT PRIMARY KEY, user_id TEXT, kind TEXT, expires INTEGER)`);
    /* v4: konta scalone przy łączeniu logowań — stary identyfikator wskazuje na nowy (pokoje zapisane na starym koncie dalej należą do MG) */
    sql.exec(`CREATE TABLE IF NOT EXISTS aliases(old_id TEXT PRIMARY KEY, new_id TEXT)`);
    /* v5: prywatny stół — nowe konta tylko z zaproszenia (jednorazowy kod) */
    sql.exec(`CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY, by_id TEXT, note TEXT, created INTEGER, expires INTEGER, used_by TEXT, used_at INTEGER)`);
    /* v6: postacie graczy przy koncie (dane postaci w osobnym magazynie, jak kampanie) */
    sql.exec(`CREATE TABLE IF NOT EXISTS characters(id TEXT PRIMARY KEY, owner TEXT, tok TEXT, name TEXT, summary TEXT, created INTEGER, updated INTEGER, size INTEGER)`);
    sql.exec(`CREATE INDEX IF NOT EXISTS char_owner ON characters(owner)`);
    /* konta z Discorda/Google (bez hasła, prawdziwy e-mail) mają adres potwierdzony przez dostawcę */
    sql.exec(`UPDATE users SET verified=1 WHERE verified IS NULL AND pw IS NULL AND email NOT LIKE '%@oauth.invalid'`);
  }
  row(q, ...p) { const a = this.sql.exec(q, ...p).toArray(); return a[0] || null; }
  rows(q, ...p) { return this.sql.exec(q, ...p).toArray(); }
  pub(u) { return u ? { id: u.id, email: u.email, name: u.name, lang: u.lang || null, prefs: parsePrefs(u.prefs), verified: !!u.verified, hasPw: !!u.pw } : null; }

  /* --- limit prób logowania --- */
  locked(k) { const r = this.row(`SELECT n, since FROM fails WHERE k=?`, k); return !!(r && r.n >= FAIL_MAX && this.now() - r.since < FAIL_WIN); }
  fail(k) { const r = this.row(`SELECT n, since FROM fails WHERE k=?`, k); const t = this.now();
    if (!r || t - r.since >= FAIL_WIN) this.sql.exec(`INSERT OR REPLACE INTO fails(k, n, since) VALUES(?, 1, ?)`, k, t);
    else this.sql.exec(`UPDATE fails SET n=n+1 WHERE k=?`, k); }
  /* ogólny licznik: true = przekroczono max zdarzeń w oknie win (ms); każde wywołanie liczy się jako zdarzenie */
  overLimit(k, max, win) { const r = this.row(`SELECT n, since FROM fails WHERE k=?`, k), t = this.now();
    if (!r || t - r.since >= win) { this.sql.exec(`INSERT OR REPLACE INTO fails(k, n, since) VALUES(?, 1, ?)`, k, t); return false; }
    if (r.n >= max) return true; this.sql.exec(`UPDATE fails SET n=n+1 WHERE k=?`, k); return false; }

  /* --- jednorazowe linki z maili --- */
  async mailToken(userId, kind, ttl) { const tok = tokenRnd(); this.sql.exec(`DELETE FROM tokens WHERE user_id=? AND kind=?`, userId, kind);
    this.sql.exec(`DELETE FROM tokens WHERE expires < ?`, this.now());
    this.sql.exec(`INSERT INTO tokens(h, user_id, kind, expires) VALUES(?, ?, ?, ?)`, await sha256(tok), userId, kind, this.now() + ttl); return tok; }
  async peekToken(tok, kind) { if (!tok || String(tok).length > 100) return null; const r = this.row(`SELECT * FROM tokens WHERE h=? AND kind=?`, await sha256(String(tok)), kind);
    return r && r.expires >= this.now() ? r : null; }
  /* link potwierdzający: tylko konto z hasłem i niepotwierdzonym adresem; najwyżej 5 maili na godzinę */
  async startVerify(userId) { const u = this.row(`SELECT * FROM users WHERE id=?`, userId);
    if (!u || u.verified || u.email.endsWith('@oauth.invalid')) return { error: 'nothing' };
    if (this.overLimit('mv:' + userId, 5, 3600e3)) return { error: 'locked' };
    return { user: this.pub(u), token: await this.mailToken(userId, 'verify', 2 * DAY) }; }
  async verifyEmail(tok) { const r = await this.peekToken(tok, 'verify'); if (!r) return { error: 'token' };
    this.sql.exec(`UPDATE users SET verified=1 WHERE id=?`, r.user_id); this.sql.exec(`DELETE FROM tokens WHERE h=?`, r.h);
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, r.user_id)) }; }
  /* „nie pamiętam hasła”: odpowiedź taka sama, czy konto istnieje, czy nie; limity na adres i na IP */
  async forgot({ email, ip }) { email = cleanEmail(email); if (!EMAIL_RE.test(email)) return { error: 'email' };
    if (this.overLimit('mf:' + email, 3, 3600e3) || this.overLimit('mfi:' + (ip || '?'), 10, 3600e3)) return { error: 'locked' };
    const u = this.row(`SELECT * FROM users WHERE email=?`, email); if (!u || u.email.endsWith('@oauth.invalid')) return { ok: true };
    return { ok: true, user: this.pub(u), token: await this.mailToken(u.id, 'reset', 3600e3) }; }
  async resetInfo(tok) { const r = await this.peekToken(tok, 'reset'); if (!r) return { error: 'token' };
    const u = this.row(`SELECT email FROM users WHERE id=?`, r.user_id); return u ? { email: u.email } : { error: 'token' }; }
  async resetPassword(tok, key) { const r = await this.peekToken(tok, 'reset'); if (!r) return { error: 'token' };
    if (!/^[0-9a-f]{64}$/.test(String(key || ''))) return { error: 'key' };
    const u = this.row(`SELECT * FROM users WHERE id=?`, r.user_id); if (!u) return { error: 'token' };
    const salt = rnd(16); this.sql.exec(`UPDATE users SET pw=?, salt=?, verified=1 WHERE id=?`, await sha256(salt + key), salt, u.id);
    this.sql.exec(`DELETE FROM sessions WHERE user_id=?`, u.id); this.sql.exec(`DELETE FROM tokens WHERE user_id=? AND kind='reset'`, u.id); this.sql.exec(`DELETE FROM fails WHERE k=?`, 'e:' + u.email);
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, u.id)), token: await this.newSession(u.id) }; }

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
  async register({ email, name, key, lang, invite, needInvite }) {
    email = cleanEmail(email); name = cleanName(name) || email.split('@')[0];
    if (!EMAIL_RE.test(email)) return { error: 'email' };
    if (!/^[0-9a-f]{64}$/.test(String(key || ''))) return { error: 'key' };
    if (this.row(`SELECT id FROM users WHERE email=?`, email)) return { error: 'exists' };
    if (needInvite && !this.inviteOk(invite)) return { error: 'invite' };
    const id = 'u' + rnd(9), salt = rnd(16);
    this.sql.exec(`INSERT INTO users(id, email, name, pw, salt, created, lang, verified) VALUES(?, ?, ?, ?, ?, ?, ?, 0)`, id, email, name, await sha256(salt + key), salt, this.now(), lang === 'en' ? 'en' : 'pl');
    if (needInvite) this.useInvite(invite, id);
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, id)), token: await this.newSession(id) };
  }

  /* --- zaproszenia (prywatny stół): jednorazowy kod, ważny kilka dni --- */
  inviteRow(code) { code = String(code || ''); if (!/^[A-Za-z0-9_-]{8,64}$/.test(code)) return null; return this.row(`SELECT * FROM invites WHERE code=?`, code); }
  inviteOk(code) { const r = this.inviteRow(code); return !!(r && !r.used_by && r.expires >= this.now()); }
  useInvite(code, userId) { this.sql.exec(`UPDATE invites SET used_by=?, used_at=? WHERE code=? AND used_by IS NULL`, userId, this.now(), String(code)); }
  inviteInfo(code) { const r = this.inviteRow(code); if (!r) return { error: 'invite' };
    if (r.used_by) return { error: 'used' }; if (r.expires < this.now()) return { error: 'expired' };
    const by = this.row(`SELECT name FROM users WHERE id=?`, r.by_id); return { ok: true, by: by ? by.name : '', expires: r.expires }; }
  createInvite(byId, { note, days } = {}) {
    days = Math.min(30, Math.max(1, Math.round(+days || 7)));
    if (this.rows(`SELECT code FROM invites WHERE used_by IS NULL AND expires >= ?`, this.now()).length >= 50) return { error: 'limit' };
    const code = tokenRnd().slice(0, 22), t = this.now();
    this.sql.exec(`INSERT INTO invites(code, by_id, note, created, expires) VALUES(?, ?, ?, ?, ?)`, code, byId, cleanName(note), t, t + days * DAY);
    return { invite: this.row(`SELECT * FROM invites WHERE code=?`, code) }; }
  invites() { return this.rows(`SELECT i.code, i.note, i.created, i.expires, i.used_at, u.name AS used_name, b.name AS by_name FROM invites i
      LEFT JOIN users u ON u.id=i.used_by LEFT JOIN users b ON b.id=i.by_id ORDER BY i.created DESC LIMIT 100`).map((r) => ({ ...r, active: !r.used_at && r.expires >= this.now() })); }
  revokeInvite(code) { this.sql.exec(`DELETE FROM invites WHERE code=? AND used_by IS NULL`, String(code || '')); return { ok: true }; }
  firstUserId() { const r = this.row(`SELECT id FROM users ORDER BY created LIMIT 1`); return r ? r.id : null; }
  /* lista kont dla administratora */
  users() { return this.rows(`SELECT u.id, u.name, u.email, u.created, u.pw IS NOT NULL AS hasPw,
      (SELECT MAX(created) FROM sessions s WHERE s.user_id=u.id) AS seen,
      (SELECT COUNT(*) FROM campaigns c WHERE c.owner=u.id) AS camps,
      (SELECT GROUP_CONCAT(provider) FROM idents d WHERE d.user_id=u.id) AS providers,
      (SELECT b.name FROM invites i JOIN users b ON b.id=i.by_id WHERE i.used_by=u.id) AS invited_by
      FROM users u ORDER BY u.created`).map((r) => ({ ...r, hasPw: !!r.hasPw, email: /@oauth\.invalid$/.test(r.email) ? '' : r.email, providers: r.providers ? String(r.providers).split(',') : [] })); }
  async login({ email, key, ip }) {
    email = cleanEmail(email); const ke = 'e:' + email, ki = 'i:' + (ip || '?');
    if (this.locked(ke) || this.locked(ki)) return { error: 'locked' };
    const u = this.row(`SELECT * FROM users WHERE email=?`, email);
    if (!u || !u.pw || !/^[0-9a-f]{64}$/.test(String(key || '')) || (await sha256(u.salt + key)) !== u.pw) { this.fail(ke); this.fail(ki); return { error: u && !u.pw ? 'oauth-only' : 'bad' }; }
    this.sql.exec(`DELETE FROM fails WHERE k=?`, ke);
    return { user: this.pub(u), token: await this.newSession(u.id) };
  }
  /* zmiana hasła z poziomu konta: limit prób jak przy logowaniu, po zmianie wylogowuje inne urządzenia (keepTok = bieżąca sesja) */
  async changePassword(userId, { oldKey, newKey }, keepTok) {
    const u = this.row(`SELECT * FROM users WHERE id=?`, userId); if (!u) return { error: 'bad' };
    if (/@oauth\.invalid$/.test(u.email)) return { error: 'oauth-only' };
    const k = 'pw:' + userId; if (this.locked(k)) return { error: 'locked' };
    if (!/^[0-9a-f]{64}$/.test(String(newKey || ''))) return { error: 'key' };
    if (u.pw && (await sha256(u.salt + oldKey)) !== u.pw) { this.fail(k); return { error: 'bad' }; }
    const salt = rnd(16); this.sql.exec(`UPDATE users SET pw=?, salt=? WHERE id=?`, await sha256(salt + newKey), salt, userId);
    this.sql.exec(`DELETE FROM sessions WHERE user_id=? AND h<>?`, userId, keepTok ? await sha256(keepTok) : '');
    this.sql.exec(`DELETE FROM tokens WHERE user_id=? AND kind='reset'`, userId); this.sql.exec(`DELETE FROM fails WHERE k=?`, k);
    return { ok: true, user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, userId)) };
  }
  setProfile(userId, { name, lang, prefs }) {
    if (prefs !== undefined) { const p = cleanPrefs(prefs); if (p) this.sql.exec(`UPDATE users SET prefs=? WHERE id=?`, JSON.stringify(p), userId); }
    if (name != null) { const n = cleanName(name); if (n) this.sql.exec(`UPDATE users SET name=? WHERE id=?`, n, userId); }
    if (lang === 'pl' || lang === 'en') this.sql.exec(`UPDATE users SET lang=? WHERE id=?`, lang, userId);
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, userId)) };
  }

  /* --- Discord / Google --- */
  async oauthLogin({ provider, pid, email, emailVerified, name, invite, needInvite }) {
    provider = String(provider); pid = String(pid || ''); if (!pid) return { error: 'bad' };
    let id = (this.row(`SELECT user_id FROM idents WHERE provider=? AND pid=?`, provider, pid) || {}).user_id;
    if (!id) {
      email = cleanEmail(email);
      const ex = email && emailVerified ? this.row(`SELECT id, verified FROM users WHERE email=?`, email) : null;
      /* nowe konto na prywatnym stole tylko z zaproszeniem; istniejące konto loguje się bez niego */
      if (!ex && needInvite && !this.inviteOk(invite)) return { error: 'invite' };
      if (ex) {
        id = ex.id;
        /* konto z tym adresem nie było potwierdzone: ktoś mógł je założyć na cudzy e-mail.
           Właściciel potwierdzonej skrzynki przejmuje je — hasło i sesje zakładającego przestają działać. */
        if (!ex.verified) { this.sql.exec(`UPDATE users SET pw=NULL, salt=NULL, verified=1 WHERE id=?`, id); this.sql.exec(`DELETE FROM sessions WHERE user_id=?`, id); this.sql.exec(`DELETE FROM tokens WHERE user_id=?`, id); }
      } else {
        id = 'u' + rnd(9);
        const ok = email && emailVerified && EMAIL_RE.test(email), em = ok ? email : `${provider}-${pid}@oauth.invalid`;
        this.sql.exec(`INSERT INTO users(id, email, name, pw, salt, created, lang, verified) VALUES(?, ?, ?, NULL, NULL, ?, 'pl', ?)`, id, em, cleanName(name) || provider + ' ' + pid.slice(-4), this.now(), ok ? 1 : 0);
        if (needInvite) this.useInvite(invite, id);
      }
      this.sql.exec(`INSERT OR REPLACE INTO idents(provider, pid, user_id) VALUES(?, ?, ?)`, provider, pid, id);
    }
    return { user: this.pub(this.row(`SELECT * FROM users WHERE id=?`, id)), token: await this.newSession(id) };
  }

  /* --- łączenie logowań z kontem zalogowanego użytkownika --- */
  logins(userId) {
    const u = this.row(`SELECT pw FROM users WHERE id=?`, userId);
    return { password: !!(u && u.pw), providers: this.rows(`SELECT DISTINCT provider FROM idents WHERE user_id=?`, userId).map((r) => r.provider) };
  }
  aliasesOf(userId) { return this.rows(`SELECT old_id FROM aliases WHERE new_id=?`, userId).map((r) => r.old_id); }
  /* Discord/Google tego użytkownika: nowe połączenie albo scalenie konta, które powstało z samego tego logowania (bez hasła).
     Konto z własnym hasłem nie jest scalane — to mogą być dwie różne osoby. */
  linkOAuth(userId, { provider, pid }) {
    provider = String(provider); pid = String(pid || ''); if (!pid) return { error: 'bad' };
    if (!this.row(`SELECT id FROM users WHERE id=?`, userId)) return { error: 'bad' };
    const ex = (this.row(`SELECT user_id FROM idents WHERE provider=? AND pid=?`, provider, pid) || {}).user_id;
    if (ex === userId) return { ok: true, already: true };
    const mine = this.row(`SELECT pid FROM idents WHERE provider=? AND user_id=?`, provider, userId);
    if (mine) return { error: 'other' };
    const other = ex ? this.row(`SELECT * FROM users WHERE id=?`, ex) : null;
    if (!other) { this.sql.exec(`INSERT OR REPLACE INTO idents(provider, pid, user_id) VALUES(?, ?, ?)`, provider, pid, userId); return { ok: true, merged: 0 }; }
    if (other.pw) return { error: 'has-password' };
    const camps = this.rows(`SELECT id FROM campaigns WHERE owner=?`, ex).length;
    if (this.rows(`SELECT id FROM campaigns WHERE owner=?`, userId).length + camps > 50) return { error: 'limit' };
    this.sql.exec(`UPDATE campaigns SET owner=? WHERE owner=?`, userId, ex);
    this.sql.exec(`UPDATE characters SET owner=? WHERE owner=?`, userId, ex);
    this.sql.exec(`UPDATE idents SET user_id=? WHERE user_id=?`, userId, ex);
    this.sql.exec(`UPDATE aliases SET new_id=? WHERE new_id=?`, userId, ex);
    this.sql.exec(`INSERT OR REPLACE INTO aliases(old_id, new_id) VALUES(?, ?)`, ex, userId);
    for (const q of [`DELETE FROM sessions WHERE user_id=?`, `DELETE FROM tokens WHERE user_id=?`, `DELETE FROM users WHERE id=?`]) this.sql.exec(q, ex);
    return { ok: true, merged: 1, campaigns: camps };
  }

  /* usunięcie konta: zwraca listę kampanii, których dane trzeba jeszcze wyczyścić */
  deleteUser(userId) {
    const ids = this.rows(`SELECT id FROM campaigns WHERE owner=?`, userId).map((r) => r.id).concat(this.rows(`SELECT id FROM characters WHERE owner=?`, userId).map((r) => r.id));
    this.sql.exec(`DELETE FROM characters WHERE owner=?`, userId);
    for (const q of [`DELETE FROM campaigns WHERE owner=?`, `DELETE FROM sessions WHERE user_id=?`, `DELETE FROM idents WHERE user_id=?`, `DELETE FROM tokens WHERE user_id=?`, `DELETE FROM users WHERE id=?`, `DELETE FROM aliases WHERE new_id=?`, `DELETE FROM invites WHERE by_id=? AND used_by IS NULL`]) this.sql.exec(q, userId);
    return { ok: true, campaigns: ids };
  }

  /* --- postacie graczy (lista; dane w osobnym obiekcie na postać) --- */
  chars(owner) { return this.rows(`SELECT id, tok, name, summary, created, updated, size FROM characters WHERE owner=? ORDER BY updated DESC`, owner).map((r) => ({ ...r, summary: parsePrefs(r.summary) || {} })); }
  char(id) { const r = this.row(`SELECT * FROM characters WHERE id=?`, id); return r ? { ...r, summary: parsePrefs(r.summary) || {} } : null; }
  createChar(owner, { name, tok, summary }) {
    if (this.rows(`SELECT id FROM characters WHERE owner=?`, owner).length >= 30) return { error: 'limit' };
    tok = String(tok || '').slice(0, 40);
    if (tok && this.row(`SELECT id FROM characters WHERE owner=? AND tok=?`, owner, tok)) return { error: 'exists', id: this.row(`SELECT id FROM characters WHERE owner=? AND tok=?`, owner, tok).id };
    const id = 'h' + rnd(9), t = this.now();
    this.sql.exec(`INSERT INTO characters(id, owner, tok, name, summary, created, updated, size) VALUES(?, ?, ?, ?, ?, ?, ?, 0)`, id, owner, tok, cleanName(name) || 'Postać', cleanSummary(summary), t, t);
    return { character: this.char(id) };
  }
  touchChar(id, { name, tok, summary, size }) {
    this.sql.exec(`UPDATE characters SET name=COALESCE(?, name), tok=COALESCE(?, tok), summary=COALESCE(?, summary), updated=?, size=? WHERE id=?`,
      cleanName(name) || null, tok ? String(tok).slice(0, 40) : null, summary ? cleanSummary(summary) : null, this.now(), size | 0, id);
    return { character: this.char(id) };
  }
  deleteChar(owner, id) { const c = this.char(id); if (!c || c.owner !== owner) return { error: 'notfound' }; this.sql.exec(`DELETE FROM characters WHERE id=?`, id); return { ok: true }; }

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

/* Dane jednej kampanii (albo postaci): tekst JSON w kawałkach (wiersz SQLite ma limit ok. 2 MB).
   Kopie: przed nadpisaniem zapisu, jeśli ostatnia kopia ma ponad dobę, odkładamy dotychczasowy stan.
   Trzymamy 7 ostatnich kopii; przywrócenie też najpierw odkłada obecny stan, więc da się je cofnąć. */
export const CHUNK = 400000, MAX_CAMPAIGN = 32 * 1024 * 1024, SNAP_KEEP = 7, SNAP_EVERY = 20 * 3600e3;
export class CampaignCore {
  constructor(sql, now = () => Date.now()) { this.sql = sql; this.now = now;
    sql.exec(`CREATE TABLE IF NOT EXISTS chunks(seq INTEGER PRIMARY KEY, data TEXT)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS snaps(v INTEGER, seq INTEGER, at INTEGER, size INTEGER, data TEXT, PRIMARY KEY(v, seq))`); }
  write(text) { this.sql.exec(`DELETE FROM chunks`);
    for (let i = 0, s = 0; i < text.length; i += CHUNK, s++) this.sql.exec(`INSERT INTO chunks(seq, data) VALUES(?, ?)`, s, text.slice(i, i + CHUNK)); }
  snapshot() { const cur = this.get(); if (!cur || cur === 'null') return false;
    const v = ((this.sql.exec(`SELECT MAX(v) AS m FROM snaps`).toArray()[0] || {}).m || 0) + 1, at = this.now();
    for (let i = 0, s = 0; i < cur.length; i += CHUNK, s++) this.sql.exec(`INSERT INTO snaps(v, seq, at, size, data) VALUES(?, ?, ?, ?, ?)`, v, s, at, cur.length, cur.slice(i, i + CHUNK));
    const keep = this.versions().slice(0, SNAP_KEEP).map((x) => x.v);
    if (keep.length) this.sql.exec(`DELETE FROM snaps WHERE v < ?`, Math.min(...keep));
    return true; }
  put(text) { text = String(text || ''); if (text.length > MAX_CAMPAIGN) return { error: 'too-big' };
    const last = this.versions()[0];
    if (!last || this.now() - last.at >= SNAP_EVERY) this.snapshot();
    this.write(text); return { ok: true, size: text.length }; }
  get() { return this.sql.exec(`SELECT data FROM chunks ORDER BY seq`).toArray().map((r) => r.data).join(''); }
  versions() { return this.sql.exec(`SELECT v, MIN(at) AS at, MIN(size) AS size FROM snaps GROUP BY v ORDER BY v DESC`).toArray(); }
  snap(v) { return this.sql.exec(`SELECT data FROM snaps WHERE v=? ORDER BY seq`, v).toArray().map((r) => r.data).join(''); }
  restore(v) { const t = this.snap(v); if (!t) return { error: 'notfound' }; this.snapshot(); this.write(t); return { ok: true, size: t.length }; }
  clear() { this.sql.exec(`DELETE FROM chunks`); this.sql.exec(`DELETE FROM snaps`); return { ok: true }; }
}
