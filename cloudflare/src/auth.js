/* Sprawdzanie logowania MG (Cloudflare Access).
   Access stoi przed ścieżkami /dm i /host/* i dokleja do żądania podpisany token (JWT).
   Tu sprawdzamy podpis, odbiorcę (AUD), wystawcę i ważność — jeśli zmiennych ACCESS_* nie ma,
   wystarcza sama obecność nagłówka (Access dodaje go tylko po zalogowaniu). Brak tokenu = brak dostępu. */
let certs = { at: 0, keys: [] };

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));

async function keysFor(team) {
  if (Date.now() - certs.at < 3600e3 && certs.keys.length) return certs.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs ' + r.status);
  const j = await r.json();
  certs = { at: Date.now(), keys: j.keys || [] };
  return certs.keys;
}

function tokenOf(req) {
  const h = req.headers.get('Cf-Access-Jwt-Assertion');
  if (h) return h;
  const c = req.headers.get('Cookie') || '';
  const m = /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(c);
  return m ? m[1] : null;
}

/* zwraca {email, sub} albo null */
export async function dmUser(req, env) {
  const tok = tokenOf(req);
  if (!tok) return null;
  const parts = tok.split('.');
  if (parts.length !== 3) return null;
  let head, body;
  try { head = json(parts[0]); body = json(parts[1]); } catch (e) { return null; }
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  if (!team || !aud) return req.headers.get('Cf-Access-Jwt-Assertion') ? { email: body.email || '', sub: body.sub || '' } : null;
  const now = Math.floor(Date.now() / 1000);
  if (!body.exp || body.exp < now - 30) return null;
  if (body.iss !== `https://${team}`) return null;
  if (!(Array.isArray(body.aud) ? body.aud : [body.aud]).includes(aud)) return null;
  let keys;
  try { keys = await keysFor(team); } catch (e) { return null; }
  const jwk = keys.find((k) => k.kid === head.kid);
  if (!jwk || head.alg !== 'RS256') return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  return ok ? { email: body.email || '', sub: body.sub || '' } : null;
}
