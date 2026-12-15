# Prywatny stół: zaproszenia na stronie (rejestracja zamknięta, link-zaproszenie, panel administratora).
# Wymaga lokalnego serwera Workera z zamkniętą rejestracją, np.:
#   PUB=<katalog strony> SIGNUP=invite DISCORD_CLIENT_ID=x DISCORD_CLIENT_SECRET=y node cloudflare/test/devserver.mjs 8788
import os, urllib.request
from playwright.sync_api import sync_playwright
B = os.environ.get('GV_SITE', 'http://localhost:8788')
fails = []
def chk(n, c, info=''):
    print(('  OK  ' if c else '  FAIL') + ' ' + n + ('' if c else '  ' + str(info)[:300]))
    if not c: fails.append(n)
def get(p): return urllib.request.urlopen(B + p).read().decode()

with sync_playwright() as p:
    br = p.chromium.launch()
    # 1) właściciel (pierwsze konto — rejestracja na chwilę otwarta, jak konto sprzed zmiany)
    get('/__signup/open')
    mg = br.new_context(); a = mg.new_page(); a.on('dialog', lambda d: d.accept())
    a.goto(B + '/'); a.evaluate("localStorage.setItem('lang','pl')"); a.reload()
    a.click('#bReg'); a.fill('#aForm input[name=name]', 'MG Jan'); a.fill('#aForm input[name=email]', 'mg@example.com')
    a.fill('#aForm input[name=password]', 'tajnehaslo1'); a.fill('#aForm input[name=password2]', 'tajnehaslo1'); a.click('#aGo')
    a.wait_for_url('**/campaigns', timeout=20000); a.wait_for_timeout(800)
    get('/__signup/invite')
    chk('właściciel widzi panel zaproszeń', a.is_visible('#adminS'))
    chk('lista kont: właściciel oznaczony „Ty”', 'MG Jan' in a.inner_text('#usersT') and '(Ty)' in a.inner_text('#usersT'))
    a.fill('#invF input[name=note]', 'Kasia'); a.click('#invF button.primary'); a.wait_for_timeout(500)
    link = a.input_value('#invLink')
    chk('nowe zaproszenie daje link', '/?invite=' in link, link)
    chk('zaproszenie na liście aktywnych', 'Kasia' in a.inner_text('#invList'))
    a.screenshot(path='/tmp/inv1.png', full_page=True)

    # 2) obcy bez zaproszenia
    ob = br.new_context(); b = ob.new_page()
    b.goto(B + '/'); b.evaluate("localStorage.setItem('lang','pl')"); b.reload(); b.click('#bReg'); b.wait_for_timeout(400)
    hint = b.inner_text('#aHint') if b.is_visible('#aHint') else ''
    chk('bez zaproszenia: komunikat o prywatnym stole', 'prywatny' in hint, hint)
    chk('bez zaproszenia: brak formularza i przycisku Discord', not b.is_visible('input[name=email]') and not b.is_visible('#aOauth') and not b.is_visible('#aGo'))
    b.click('#authDlg .tabs button[data-m=login]'); b.wait_for_timeout(200)
    chk('logowanie dalej dostępne', b.is_visible('input[name=email]') and b.is_visible('#aGo') and b.is_visible('#aOauth'))
    b.screenshot(path='/tmp/inv2.png')

    # 3) gość z linku zakłada konto
    ka = br.new_context(); c = ka.new_page()
    c.goto(B + '/'); c.evaluate("localStorage.setItem('lang','pl')"); c.goto(link); c.wait_for_timeout(800)
    chk('link otwiera zakładanie konta z nazwą zapraszającego', c.is_visible('#authDlg') and 'MG Jan' in c.inner_text('#aHint'), c.inner_text('#aHint') if c.is_visible('#aHint') else '')
    chk('przycisk Discord przenosi zaproszenie', c.evaluate("!!document.querySelector('#aOauth button')"))
    c.fill('#aForm input[name=name]', 'Kasia'); c.fill('#aForm input[name=email]', 'kasia@example.com')
    c.fill('#aForm input[name=password]', 'haslo12345'); c.fill('#aForm input[name=password2]', 'haslo12345'); c.click('#aGo')
    c.wait_for_url('**/campaigns', timeout=20000); c.wait_for_timeout(600)
    chk('gość ma konto i swoje kampanie', c.is_visible('#newF'))
    chk('gość nie widzi panelu administratora', not c.is_visible('#adminS'))
    c.screenshot(path='/tmp/inv3.png')

    # 4) ten sam link drugi raz nie działa
    d = br.new_context().new_page(); d.goto(link); d.wait_for_timeout(800)
    chk('zużyty link: komunikat o nieważnym zaproszeniu', 'invitation' in (d.inner_text('#aErr') or '').lower(), d.inner_text('#aErr') if d.is_visible('#aErr') else '')

    # 5) panel: wykorzystane zaproszenie i nowe konto na liście; usunięcie konta
    a.reload(); a.wait_for_timeout(800)
    chk('Kasia na liście kont, zaproszona przez MG', any('Kasia' in r and 'MG Jan' in r for r in a.eval_on_selector_all('#usersT tbody tr', 'rs=>rs.map(r=>r.innerText)')))
    chk('brak aktywnych zaproszeń', 'Brak aktywnych' in a.inner_text('#invList'))
    a.evaluate("document.querySelector('#invUsedD').open=true")
    chk('wykorzystane: Kasia → Kasia', 'Kasia' in a.inner_text('#invUsed'))
    a.screenshot(path='/tmp/inv4.png', full_page=True)
    row = a.locator('#usersT tbody tr', has_text='kasia@example.com'); row.locator('button.danger').click(); a.wait_for_timeout(700)
    chk('usunięcie konta z panelu', 'kasia@example.com' not in a.inner_text('#usersT'))
    c.reload(); c.wait_for_timeout(700)
    chk('usunięty gość jest wylogowany', c.is_visible('#need'))
    # 6) odwołanie zaproszenia
    a.fill('#invF input[name=note]', 'Do odwołania'); a.click('#invF button.primary'); a.wait_for_timeout(500); l2 = a.input_value('#invLink')
    a.locator('#invList .invItem', has_text='Do odwołania').locator('button.danger').click(); a.wait_for_timeout(500)
    e = br.new_context().new_page(); e.goto(l2); e.wait_for_timeout(1200)
    chk('odwołany link nie działa', 'invitation' in (e.inner_text('#aErr') or '').lower(), e.inner_text('#aErr'))
    br.close()
print('FAILS', fails)
