/* Wysyłka maili przez Resend (https://resend.com) — tylko maile systemowe: potwierdzenie adresu i reset hasła.
   Klucz: sekret Workera RESEND_API_KEY. Nadawca: MAIL_FROM (domyślnie „GoblinVTT <noreply@goblinvtt.com>”).
   Bez klucza wysyłka jest wyłączona, a strona nie pokazuje opcji, które jej wymagają. */
export const mailOn = (env) => !!(env && env.RESEND_API_KEY);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TXT = {
  pl: {
    verifyS: 'Potwierdź adres e-mail w GoblinVTT', resetS: 'Ustaw nowe hasło w GoblinVTT',
    hi: 'Cześć {0}!',
    verify: 'Kliknij przycisk, żeby potwierdzić, że ten adres należy do Ciebie. Dzięki temu odzyskasz konto, gdy zapomnisz hasła.',
    verifyB: 'Potwierdź adres', verifyT: 'Link działa przez 48 godzin.',
    reset: 'Ktoś (mamy nadzieję, że Ty) poprosił o zmianę hasła do konta GoblinVTT. Kliknij przycisk, żeby ustawić nowe hasło.',
    resetB: 'Ustaw nowe hasło', resetT: 'Link działa przez godzinę i tylko raz. Po zmianie hasła wylogujemy Cię na wszystkich urządzeniach.',
    ignore: 'Jeśli to nie Ty, zignoruj tę wiadomość — nic się nie zmieni.', link: 'Jeśli przycisk nie działa, skopiuj ten adres do przeglądarki:',
  },
  en: {
    verifyS: 'Confirm your e-mail for GoblinVTT', resetS: 'Set a new GoblinVTT password',
    hi: 'Hi {0}!',
    verify: 'Click the button to confirm this address belongs to you. This lets you recover your account if you forget your password.',
    verifyB: 'Confirm address', verifyT: 'The link works for 48 hours.',
    reset: 'Someone (hopefully you) asked to change the password of your GoblinVTT account. Click the button to set a new password.',
    resetB: 'Set a new password', resetT: 'The link works for one hour and only once. After the change you will be signed out on all devices.',
    ignore: 'If this was not you, ignore this message — nothing will change.', link: 'If the button does not work, copy this address into your browser:',
  },
};
const tx = (lang, k, ...a) => String((TXT[lang] || TXT.pl)[k]).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');

export function mailBody(kind, { lang, name, link }) {
  const L = lang === 'en' ? 'en' : 'pl', main = tx(L, kind), btn = tx(L, kind + 'B'), note = tx(L, kind + 'T');
  const subject = tx(L, kind + 'S');
  const text = [tx(L, 'hi', name), '', main, '', link, '', note, tx(L, 'ignore'), '', '— GoblinVTT'].join('\n');
  const html = `<!DOCTYPE html><html lang="${L}"><body style="margin:0;background:#16110c;padding:24px 12px;font-family:Segoe UI,Arial,sans-serif;color:#efe6d6">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="520" cellspacing="0" cellpadding="0" style="max-width:520px;background:#241a12;border:1px solid #4a3826;border-radius:14px">
<tr><td style="padding:26px 28px 8px;font:700 22px Georgia,serif;color:#f2c14e">GoblinVTT</td></tr>
<tr><td style="padding:8px 28px;font-size:15px;line-height:1.55">
<p style="margin:0 0 12px">${esc(tx(L, 'hi', name))}</p><p style="margin:0 0 20px">${esc(main)}</p>
<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#f2c14e;color:#1b130c;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:9px">${esc(btn)}</a></p>
<p style="margin:0 0 8px;color:#bfae93;font-size:13px">${esc(note)} ${esc(tx(L, 'ignore'))}</p>
<p style="margin:16px 0 0;color:#8f7f68;font-size:12px">${esc(tx(L, 'link'))}<br><a href="${esc(link)}" style="color:#d9b25c;word-break:break-all">${esc(link)}</a></p>
</td></tr><tr><td style="padding:18px 28px 24px;color:#7d6d57;font-size:12px">goblinvtt.com</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/* zwraca true, gdy Resend przyjął wiadomość; deps.mail (testy) zastępuje prawdziwą wysyłkę */
export async function sendMail(env, deps, to, kind, opts) {
  const m = mailBody(kind, opts);
  if (deps && deps.mail) { await deps.mail({ to, kind, ...m, link: opts.link }); return true; }
  if (!mailOn(env)) return false;
  try {
    const r = await (deps && deps.fetch || fetch)('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM || 'GoblinVTT <noreply@goblinvtt.com>', to: [to], subject: m.subject, html: m.html, text: m.text }),
    });
    return r.ok;
  } catch (e) { return false; }
}
