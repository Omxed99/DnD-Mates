/* GoblinVTT — wspólny kod strony: język, konto, okno logowania */
import { pbkdfKey } from './kdf.js';

const T = {
  pl: {
    news: 'Aktualności', streams: 'Streamy', play: 'Zagraj', login: 'Zaloguj się', register: 'Załóż konto', logout: 'Wyloguj', campaigns: 'Moje kampanie',
    heroTitle: 'Wirtualny stół, który <span>liczy za Ciebie</span>', heroLead: 'GoblinVTT to animowany stół do gier fantasy 5E (zasady 2024, SRD 5.2). Ataki, czary, obrażenia i efekty liczą się same, a Ty możesz skupić się na opowieści.',
    openTable: 'Otwórz stół', joinCode: 'Kod pokoju od MG', join: 'Dołącz', joinHint: 'Gracze dołączają bez konta — wystarczy kod albo link od Mistrza Gry.',
    f1: 'Animowana walka', f1d: 'Pociski, promienie, wybuchy i liczby obrażeń prosto na mapie.', f2: 'Zasady w tle', f2d: 'Trafienia, rzuty obronne, czary na wyższych poziomach i cechy klas liczą się same.',
    f3: 'Karty postaci', f3d: 'Kreator postaci, rzuty z karty, zasoby i odpoczynki.', f4: 'Twoje paczki', f4d: 'SRD 5.2 w zestawie. Własne paczki wczytujesz z komputera — nie trzymamy ich na serwerze.',
    newsEmpty: 'Na razie cisza — pierwsze wpisy już wkrótce.', streamsLead: 'Wkrótce pokażemy tu streamy sesji prowadzonych w GoblinVTT.', streamSoon: 'Miejsce na stream', streamYou: 'Streamujesz sesje? Daj znać!',
    footer: 'GoblinVTT to niezależny projekt kompatybilny z 5E, niezwiązany z Wizards of the Coast. Zawiera materiał z System Reference Document 5.2.1 („SRD 5.2.1”) Wizards of the Coast LLC, dostępny na licencji CC BY 4.0.',
    privacy: 'Prywatność', licenses: 'Licencje',
    tabLogin: 'Logowanie', tabReg: 'Nowe konto', email: 'E-mail', password: 'Hasło', name: 'Nazwa (widoczna dla graczy)', pass2: 'Powtórz hasło', or: 'albo',
    withDiscord: 'Zaloguj przez Discord', withGoogle: 'Zaloguj przez Google', submitLogin: 'Zaloguj się', submitReg: 'Załóż konto', working: 'Zabezpieczam hasło…',
    logins: 'Sposoby logowania', loginMail: 'E-mail i hasło', linked: 'połączony', linkWith: 'Połącz z {0}', linkHint: 'Połącz Discorda z tym kontem, żeby logować się dowolnym sposobem. Jeśli ten Discord ma już osobne konto bez hasła, kampanie i pokoje z niego przejdą tutaj.', linkOk: 'Połączono {0} z tym kontem.', linkMerged: 'Połączono {0}. Scalono osobne konto z {0}: przeniesiono kampanie ({1}) i jego pokoje.', link_has_password: 'Ten {0} jest już przypisany do innego konta GoblinVTT, które ma własne hasło. Takich kont nie scalamy automatycznie — napisz do nas: contact@goblinvtt.com.', link_other: 'Do tego konta jest już podłączone inne konto {0}.', link_limit: 'Po scaleniu byłoby ponad 50 kampanii — usuń część i spróbuj ponownie.', link_state: 'Łączenie przerwane — spróbuj jeszcze raz.', 
    eBad: 'Nieprawidłowy e-mail albo hasło.', eLocked: 'Za dużo prób. Spróbuj ponownie za 15 minut.', eOldPass: 'Obecne hasło jest nieprawidłowe.', passChanged: 'Hasło zmienione. Pozostałe urządzenia zostały wylogowane.', eExists: 'Konto z tym e-mailem już istnieje — zaloguj się.', eEmail: 'Sprawdź adres e-mail.',
    ePass: 'Hasło musi mieć co najmniej 8 znaków.', ePass2: 'Hasła się różnią.', eOauthOnly: 'To konto loguje się przez Discord albo Google.', eNet: 'Brak połączenia z serwerem.', eOauth: 'Logowanie przez zewnętrzny serwis nie powiodło się.',
    passNote: 'Hasło zabezpieczamy już w Twojej przeglądarce — serwer nigdy go nie widzi.',
    forgot: 'Nie pamiętasz hasła?', forgotH: 'Wpisz e-mail konta — wyślemy link do ustawienia nowego hasła.', sendLink: 'Wyślij link', forgotSent: 'Jeśli konto z tym adresem istnieje, wysłaliśmy na nie link. Sprawdź też folder spam.', noMail: 'Wysyłka maili jest chwilowo niedostępna.',
    resetH: 'Ustaw nowe hasło dla konta {0}.', setPass: 'Ustaw hasło i zaloguj', eResetLink: 'Link do zmiany hasła wygasł albo został już użyty. Poproś o nowy.', backLogin: 'Wróć do logowania',
    verifiedOk: 'Adres e-mail potwierdzony. Dzięki!', verifiedBad: 'Link potwierdzający wygasł albo został już użyty.', verifyBanner: 'Potwierdź adres e-mail — wysłaliśmy link na {0}. Bez tego nie odzyskasz konta, gdy zapomnisz hasła.', resend: 'Wyślij ponownie', resent: 'Wysłano. Sprawdź skrzynkę (i spam).',
    myCamps: 'Moje kampanie', campsLead: 'Kampania zapisuje się w chmurze: mapy, żetony, punkty życia, inicjatywa, notatki i postacie. Potwory i czary z paczek zapisujemy tylko jako odnośniki — ich treść wczytuje się z paczek na Twoim komputerze.',
    newCamp: 'Nazwa nowej kampanii', create: 'Utwórz', quick: 'Szybka gra bez kampanii', open: 'Otwórz stół', rename: 'Zmień nazwę', del: 'Usuń', noCamps: 'Nie masz jeszcze kampanii. Utwórz pierwszą powyżej.',
    updated: 'Zapisano', never: 'jeszcze pusta', size: 'rozmiar', renameQ: 'Nowa nazwa kampanii:', delQ: 'Usunąć kampanię „{0}” razem z zapisem w chmurze? Tego nie da się cofnąć.',
    account: 'Konto', saveName: 'Zapisz nazwę', changePass: 'Zmień hasło', oldPass: 'Obecne hasło', newPass: 'Nowe hasło', saved: 'Zapisano.', delAcct: 'Usuń konto', delAcctQ: 'Usunąć konto i wszystkie kampanie? Tego nie da się cofnąć.',
    myChars: 'Moje postacie', charsLead: 'Postacie zapisane na Twoim koncie. Kartę otworzysz i poprawisz między sesjami (także awans), a przy stole weźmiesz postać do gry przyciskiem „Moje postacie”.', newChar: 'Nowa postać', openSheet: 'Otwórz kartę', noChars: 'Nie masz jeszcze postaci. Utwórz pierwszą albo zagraj u MG — postać zapisze się sama.', delCharQ: 'Usunąć postać „{0}” z konta? Tego nie da się cofnąć.', charsLimit: 'Osiągnięto limit 30 postaci.',
    versions: 'Kopie', versionsH: 'Poprzednie wersje: {0}', versionsLead: 'Raz na dobę, przy zapisie, odkładamy poprzedni stan. Trzymamy 7 ostatnich kopii. Przywrócenie też odkłada obecny stan, więc da się je cofnąć.', noVersions: 'Nie ma jeszcze kopii — pierwsza powstanie przy zapisie następnego dnia.', restore: 'Przywróć', restoreQ: 'Przywrócić „{0}” do wersji z {1}? Obecny stan zostanie odłożony jako kopia.', restored: 'Przywrócono.', close: 'Zamknij',
    backupH: 'Kopia zapasowa', backupLead: 'Plik z wszystkimi Twoimi kampaniami i postaciami (bez treści paczek — tylko odnośniki, jak w chmurze). Trzymaj go u siebie; z niego odtworzysz dane na dowolnym koncie.', backupGet: 'Pobierz kopię wszystkiego', backupLoad: 'Wczytaj kopię z pliku', backupBad: 'To nie jest plik kopii GoblinVTT.', backupDone: 'Wczytano: kampanie {0}, postacie {1}.', backupSkip: 'Pominięto {0} (już są na koncie albo przekroczono limit).', copySuffix: ' (kopia)',
    needLogin: 'Zaloguj się, aby zobaczyć swoje kampanie.', limit: 'Osiągnięto limit 50 kampanii.',
    inviteOnly: 'Ten stół jest prywatny — konto założysz tylko z zaproszenia. Poproś Mistrza Gry o link.', inviteFrom: 'Zaproszenie od {0}. Załóż konto e-mailem albo przez Discord.', eInvite: 'Potrzebne jest ważne zaproszenie. Ten link wygasł, został już użyty albo jest błędny — poproś o nowy.',
    admin: 'Prywatny stół: zaproszenia i konta', adminLead: 'Nowe konta można założyć tylko z linku-zaproszenia. Każdy link działa raz.', newInvite: 'Nowe zaproszenie', inviteNote: 'Dla kogo (opcjonalnie)', inviteDays: 'Ważne (dni)',
    inviteLink: 'Link do wysłania', copy: 'Kopiuj', copied: 'Skopiowano.', activeInv: 'Aktywne zaproszenia', usedInv: 'Wykorzystane', noInv: 'Brak aktywnych zaproszeń.', revoke: 'Odwołaj', expires: 'wygasa', usedBy: 'użył(a)', usersH: 'Konta',
    colName: 'Nazwa', colEmail: 'E-mail', colLogin: 'Logowanie', colSince: 'Od', colSeen: 'Ostatnio', colCamps: 'Kampanie', colBy: 'Zaproszenie od', you: 'Ty', delUserQ: 'Usunąć konto „{0}” razem z jego kampaniami ({1})? Tego nie da się cofnąć.', userDeleted: 'Konto usunięte.', invLimit: 'Za dużo aktywnych zaproszeń (50) — odwołaj nieużywane.',
  },
  en: {
    news: 'News', streams: 'Streams', play: 'Play', login: 'Sign in', register: 'Create account', logout: 'Sign out', campaigns: 'My campaigns',
    heroTitle: 'A virtual tabletop that <span>does the math</span>', heroLead: 'GoblinVTT is an animated tabletop for 5E fantasy games (2024 rules, SRD 5.2). Attacks, spells, damage and effects resolve themselves, so you can focus on the story.',
    openTable: 'Open a table', joinCode: 'Room code from your DM', join: 'Join', joinHint: 'Players join without an account — all they need is the code or link from the DM.',
    f1: 'Animated combat', f1d: 'Projectiles, beams, explosions and damage numbers right on the map.', f2: 'Rules in the background', f2d: 'Hits, saves, upcasting and class features are calculated for you.',
    f3: 'Character sheets', f3d: 'Character wizard, rolls from the sheet, resources and rests.', f4: 'Your packs', f4d: 'SRD 5.2 included. Load your own packs from your computer — we do not store them.',
    newsEmpty: 'Nothing here yet — first posts coming soon.', streamsLead: 'Soon you will find streams of sessions run in GoblinVTT here.', streamSoon: 'Stream slot', streamYou: 'Do you stream your sessions? Let us know!',
    footer: 'GoblinVTT is an independent 5E-compatible project, not affiliated with Wizards of the Coast. This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, licensed under CC BY 4.0.',
    privacy: 'Privacy', licenses: 'Licenses',
    tabLogin: 'Sign in', tabReg: 'New account', email: 'E-mail', password: 'Password', name: 'Name (shown to players)', pass2: 'Repeat password', or: 'or',
    withDiscord: 'Sign in with Discord', withGoogle: 'Sign in with Google', submitLogin: 'Sign in', submitReg: 'Create account', working: 'Securing your password…',
    logins: 'Sign-in methods', loginMail: 'E-mail and password', linked: 'connected', linkWith: 'Connect {0}', linkHint: 'Connect Discord to this account to sign in either way. If that Discord already has a separate account without a password, its campaigns and rooms move here.', linkOk: '{0} is now connected to this account.', linkMerged: '{0} connected. The separate {0} account was merged: its campaigns ({1}) and rooms moved here.', link_has_password: 'This {0} is already used by another GoblinVTT account that has its own password. Such accounts are not merged automatically — write to us: contact@goblinvtt.com.', link_other: 'Another {0} account is already connected to this account.', link_limit: 'After merging there would be more than 50 campaigns — delete some and try again.', link_state: 'Connecting was interrupted — please try again.', 
    eBad: 'Wrong e-mail or password.', eLocked: 'Too many attempts. Try again in 15 minutes.', eOldPass: 'The current password is wrong.', passChanged: 'Password changed. Your other devices have been signed out.', eExists: 'An account with this e-mail already exists — sign in.', eEmail: 'Check the e-mail address.',
    ePass: 'The password needs at least 8 characters.', ePass2: 'Passwords do not match.', eOauthOnly: 'This account signs in with Discord or Google.', eNet: 'Cannot reach the server.', eOauth: 'Signing in with the external service failed.',
    passNote: 'Your password is secured in your browser — the server never sees it.',
    forgot: 'Forgot your password?', forgotH: 'Enter your account e-mail — we will send a link to set a new password.', sendLink: 'Send link', forgotSent: 'If an account with this address exists, we have sent a link to it. Check your spam folder too.', noMail: 'Sending e-mails is unavailable right now.',
    resetH: 'Set a new password for {0}.', setPass: 'Set password and sign in', eResetLink: 'The password link has expired or was already used. Ask for a new one.', backLogin: 'Back to sign in',
    verifiedOk: 'E-mail address confirmed. Thanks!', verifiedBad: 'The confirmation link has expired or was already used.', verifyBanner: 'Confirm your e-mail — we sent a link to {0}. Without it you cannot recover your account if you forget your password.', resend: 'Send again', resent: 'Sent. Check your inbox (and spam).',
    myCamps: 'My campaigns', campsLead: 'Campaigns are saved in the cloud: maps, tokens, hit points, initiative, notes and characters. Monsters and spells from packs are saved only as references — their content loads from the packs on your computer.',
    newCamp: 'New campaign name', create: 'Create', quick: 'Quick game without a campaign', open: 'Open table', rename: 'Rename', del: 'Delete', noCamps: 'You have no campaigns yet. Create your first one above.',
    updated: 'Saved', never: 'still empty', size: 'size', renameQ: 'New campaign name:', delQ: 'Delete the campaign "{0}" with its cloud save? This cannot be undone.',
    account: 'Account', saveName: 'Save name', changePass: 'Change password', oldPass: 'Current password', newPass: 'New password', saved: 'Saved.', delAcct: 'Delete account', delAcctQ: 'Delete your account and all campaigns? This cannot be undone.',
    myChars: 'My characters', charsLead: 'Characters saved on your account. Open and edit the sheet between sessions (including levelling up); at the table, bring a character into play with the “My characters” button.', newChar: 'New character', openSheet: 'Open sheet', noChars: 'You have no characters yet. Create one, or play at a DM\'s table — your character is saved automatically.', delCharQ: 'Delete the character "{0}" from your account? This cannot be undone.', charsLimit: 'You have reached the limit of 30 characters.',
    versions: 'Backups', versionsH: 'Previous versions: {0}', versionsLead: 'Once a day, when saving, we keep the previous state. The last 7 copies are kept. Restoring also keeps the current state, so it can be undone.', noVersions: 'No copies yet — the first one is made when you save on another day.', restore: 'Restore', restoreQ: 'Restore "{0}" to the version from {1}? The current state will be kept as a copy.', restored: 'Restored.', close: 'Close',
    backupH: 'Backup', backupLead: 'A file with all your campaigns and characters (no pack content — only references, as in the cloud). Keep it safe; it restores your data on any account.', backupGet: 'Download a backup of everything', backupLoad: 'Load a backup file', backupBad: 'This is not a GoblinVTT backup file.', backupDone: 'Loaded: {0} campaigns, {1} characters.', backupSkip: 'Skipped {0} (already on the account or over the limit).', copySuffix: ' (copy)',
    needLogin: 'Sign in to see your campaigns.', limit: 'You have reached the limit of 50 campaigns.',
    inviteOnly: 'This table is private — you can only create an account with an invitation. Ask your Game Master for a link.', inviteFrom: 'Invitation from {0}. Create your account with e-mail or Discord.', eInvite: 'A valid invitation is required. This link has expired, was already used or is wrong — ask for a new one.',
    admin: 'Private table: invitations and accounts', adminLead: 'New accounts can only be created from an invitation link. Each link works once.', newInvite: 'New invitation', inviteNote: 'For whom (optional)', inviteDays: 'Valid (days)',
    inviteLink: 'Link to send', copy: 'Copy', copied: 'Copied.', activeInv: 'Active invitations', usedInv: 'Used', noInv: 'No active invitations.', revoke: 'Revoke', expires: 'expires', usedBy: 'used by', usersH: 'Accounts',
    colName: 'Name', colEmail: 'E-mail', colLogin: 'Sign-in', colSince: 'Since', colSeen: 'Last seen', colCamps: 'Campaigns', colBy: 'Invited by', you: 'You', delUserQ: 'Delete the account "{0}" with its campaigns ({1})? This cannot be undone.', userDeleted: 'Account deleted.', invLimit: 'Too many active invitations (50) — revoke unused ones.',
  },
};
export let lang = (() => { try { return localStorage.getItem('lang') || (navigator.language || 'pl').slice(0, 2); } catch (e) { return 'pl'; } })();
if (!T[lang]) lang = 'en';
export const t = (k, ...a) => String((T[lang] || T.pl)[k] ?? T.pl[k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function setLang(l) { try { localStorage.setItem('lang', l); } catch (e) {} lang = l; applyI18n(); document.dispatchEvent(new CustomEvent('langchange')); if (ME) api('/api/me', { method: 'PATCH', body: { lang: l } }).catch(() => {}); }
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  root.querySelectorAll('[data-th]').forEach((e) => { e.innerHTML = t(e.dataset.th); });
  root.querySelectorAll('[data-tp]').forEach((e) => { e.placeholder = t(e.dataset.tp); });
  document.querySelectorAll('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
}
export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(path, { method, credentials: 'same-origin', headers: body !== undefined ? { 'content-type': 'application/json' } : {}, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, ...(j || {}) };
}
export let ME = null;
export async function loadMe() { try { const r = await api('/api/me'); ME = r.ok ? r.user : null; } catch (e) { ME = null; } renderWho(); return ME; }
export function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2600); }

/* --- nagłówek --- */
export function renderWho() {
  const w = $('#who'); if (!w) return;
  if (ME) w.innerHTML = `<span class="name">${esc(ME.name)}</span><a class="btn" href="/campaigns">${esc(t('campaigns'))}</a><button id="bOut" class="ghost">${esc(t('logout'))}</button>`;
  else w.innerHTML = `<button id="bIn">${esc(t('login'))}</button><button id="bReg" class="primary">${esc(t('register'))}</button>`;
  w.querySelector('#bOut')?.addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }); ME = null; location.href = '/'; });
  w.querySelector('#bIn')?.addEventListener('click', () => openAuth('login'));
  w.querySelector('#bReg')?.addEventListener('click', () => openAuth('register'));
}
export function initHeader() {
  document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.l)));
  document.addEventListener('langchange', renderWho);
  applyI18n();
  /* powrót z linku potwierdzającego e-mail */
  const q = new URLSearchParams(location.search), v = q.get('verified');
  if (v) { setTimeout(() => toast(t(v === '1' ? 'verifiedOk' : 'verifiedBad')), 300); q.delete('verified'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
}
/* dostępne sposoby logowania i czy działa wysyłka maili */
let providersP = null;
export const providers = () => (providersP = providersP || api('/api/auth/providers').then((r) => ({ list: r.providers || [], mail: !!r.mail, invite: r.signup !== 'open' })).catch(() => ({ list: [], mail: false, invite: false })));

/* --- okno logowania / rejestracji / nowego hasła --- */
export async function openAuth(mode = 'login', next, extra = {}) {
  let d = $('#authDlg');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'authDlg';
    d.innerHTML = `<div class="dlg" style="position:relative"><button class="x" aria-label="×" id="aX">×</button>
      <h2>GoblinVTT</h2><div class="tabs"><button type="button" data-m="login" data-t="tabLogin"></button><button type="button" data-m="register" data-t="tabReg"></button></div>
      <div class="oauth" id="aOauth"></div><div class="or" id="aOr" hidden><span data-t="or"></span></div>
      <form class="stack" id="aForm" novalidate>
        <label id="lName"><span data-t="name"></span><input name="name" autocomplete="nickname" maxlength="40"></label>
        <p class="small" id="aHint" hidden></p>
        <label id="lEmail"><span data-t="email"></span><input name="email" type="email" autocomplete="email" required></label>
        <label id="lPass"><span data-t="password"></span><input name="password" type="password" autocomplete="current-password" required minlength="8"></label>
        <label id="lPass2"><span data-t="pass2"></span><input name="password2" type="password" autocomplete="new-password"></label>
        <a href="#" class="small" id="aForgot" data-t="forgot" hidden></a>
        <div class="err" id="aErr"></div><button class="primary" id="aGo" type="submit"></button><div class="small" id="aNote" data-t="passNote"></div>
      </form></div>`;
    document.body.append(d); applyI18n(d);
    d.querySelector('#aX').onclick = () => d.close();
    d.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => { delete d.dataset.err; d.setMode(b.dataset.m); }));
    d.querySelector('#aForm').onsubmit = (e) => { e.preventDefault(); delete d.dataset.err; submitAuth(); };
    d.querySelector('#aForgot').onclick = (e) => { e.preventDefault(); d.setMode('forgot'); };
    providers().then(({ list: ps, mail, invite }) => {
      d.dataset.mail = mail ? '1' : ''; d.dataset.closed = invite ? '1' : ''; d.setMode(d.dataset.mode);
      const o = d.querySelector('#aOauth'); o.innerHTML = '';
      const lab = { discord: ['withDiscord', '#5865F2'], google: ['withGoogle', '#ffffff'] };
      ps.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${lab[p][1]}"></span> ${esc(t(lab[p][0]))}`;
        b.onclick = () => { location.href = `/api/oauth/${p}/start?next=${encodeURIComponent(d.dataset.next || '/campaigns')}` + (d.dataset.invite && d.dataset.mode === 'register' ? '&invite=' + encodeURIComponent(d.dataset.invite) : ''); }; o.append(b); });
      d.querySelector('#aOr').hidden = !ps.length || d.dataset.mode === 'reset';
    });
    d.setMode = (m) => {
      d.dataset.mode = m; const Q = (s) => d.querySelector(s), auth = m === 'login' || m === 'register';
      d.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
      Q('.tabs').hidden = m === 'reset'; Q('#aOauth').hidden = !auth; Q('#aOr').hidden = !auth || !Q('#aOauth').children.length;
      Q('#lName').hidden = m !== 'register'; Q('#lPass2').hidden = m !== 'register' && m !== 'reset'; Q('#lPass').hidden = m === 'forgot';
      Q('#lEmail').hidden = m === 'reset'; Q('#aForgot').hidden = m !== 'login' || !d.dataset.mail;
      Q('#aHint').hidden = m !== 'forgot' && m !== 'reset'; Q('#aHint').textContent = m === 'forgot' ? t('forgotH') : m === 'reset' ? t('resetH', d.dataset.email || '') : '';
      Q('#aNote').hidden = m === 'forgot';
      /* prywatny stół: nowe konto tylko z zaproszenia */
      Q('#aGo').hidden = false;
      const shut = m === 'register' && d.dataset.closed && !d.dataset.invite;
      if (m === 'register' && d.dataset.closed) { Q('#aHint').hidden = false; Q('#aHint').textContent = shut ? t('inviteOnly') : t('inviteFrom', d.dataset.by || '—'); }
      ['#lName', '#lEmail', '#lPass', '#lPass2', '#aGo', '#aNote', '#aOauth'].forEach((x) => { if (shut) Q(x).hidden = true; });
      if (shut) Q('#aOr').hidden = true;
      Q('input[name=password]').autocomplete = m === 'login' ? 'current-password' : 'new-password';
      Q('#aGo').textContent = t({ register: 'submitReg', forgot: 'sendLink', reset: 'setPass' }[m] || 'submitLogin');
      const e = Q('#aErr'); e.textContent = d.dataset.err ? t(d.dataset.err) : ''; e.className = 'err';
    };
  }
  d.dataset.next = next || new URLSearchParams(location.search).get('next') || '/campaigns';
  if (extra.token) { d.dataset.token = extra.token; d.dataset.email = extra.email || ''; }
  if (extra.invite) { d.dataset.invite = extra.invite; d.dataset.by = extra.by || ''; }
  if (extra.err) d.dataset.err = extra.err; else delete d.dataset.err;
  d.setMode(mode);
  if (!d.open) d.showModal();
  setTimeout(() => d.querySelector(mode === 'register' ? 'input[name=name]' : mode === 'reset' ? 'input[name=password]' : 'input[name=email]').focus(), 30);
}
async function submitAuth() {
  const d = $('#authDlg'), f = d.querySelector('#aForm'), err = d.querySelector('#aErr'), go = d.querySelector('#aGo'), m = d.dataset.mode;
  const email = m === 'reset' ? d.dataset.email : f.email.value.trim(), pw = f.password.value;
  err.textContent = ''; err.className = 'err';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return (err.textContent = t('eEmail'));
  if (m === 'forgot') {
    go.disabled = true;
    try { const r = await api('/api/password/forgot', { method: 'POST', body: { email, lang } });
      if (r.ok) { err.className = 'ok'; err.textContent = t('forgotSent'); } else err.textContent = t(r.status === 429 ? 'eLocked' : r.status === 503 ? 'noMail' : 'eEmail');
    } catch (e) { err.textContent = t('eNet'); } finally { go.disabled = false; } return;
  }
  if (pw.length < 8) return (err.textContent = t('ePass'));
  if ((m === 'register' || m === 'reset') && pw !== f.password2.value) return (err.textContent = t('ePass2'));
  go.disabled = true; const lbl = go.textContent; go.textContent = t('working');
  try {
    if (m === 'reset') {
      const key = await pbkdfKey(email, pw), r = await api('/api/password/reset', { method: 'POST', body: { t: d.dataset.token, key } });
      if (!r.ok) { err.textContent = t('eResetLink'); return; }
      ME = r.user; d.close(); location.href = '/campaigns'; return;
    }
    const key = await pbkdfKey(email, pw);
    const r = await api(m === 'register' ? '/api/register' : '/api/login', { method: 'POST', body: { email, key, name: f.name.value.trim(), lang, invite: m === 'register' ? d.dataset.invite || undefined : undefined } });
    if (!r.ok) { err.textContent = t({ exists: 'eExists', locked: 'eLocked', email: 'eEmail', 'oauth-only': 'eOauthOnly', invite: 'eInvite' }[r.error] || 'eBad'); return; }
    ME = r.user; d.close(); location.href = d.dataset.next || '/campaigns';
  } catch (e) { err.textContent = t('eNet'); } finally { go.disabled = false; go.textContent = lbl; }
}
export { pbkdfKey };
