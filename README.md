# GoblinVTT — animowany wirtualny stół do gier fabularnych piątej edycji

Animowany stół do gry ze znajomymi. Cała aplikacja to jeden plik `index.html`. DM tworzy pokój, a gracze dołączają przez link. Połączenie idzie bezpośrednio między przeglądarkami (PeerJS / WebRTC), bez własnego serwera.

## Źródła i budowanie

`index.html` jest składany ze źródeł w katalogu [`table/`](table/README.md): `node table/build.mjs`. Nie edytuj go ręcznie.
Strona https://goblinvtt.com (konta, kampanie w chmurze, pokoje) to Worker Cloudflare z katalogu [`cloudflare/`](cloudflare/README.md); wdraża się sam po każdym merge do `main`.

## Publikacja na GitHub Pages (jednorazowo, ok. 5 minut)

1. Załóż darmowe konto na github.com i zaloguj się.
2. Kliknij **+** (prawy górny róg) → **New repository**.
   - Nazwa: `dnd-mates`
   - Widoczność: **Public** (darmowe Pages wymaga publicznego repozytorium; w pliku nie ma żadnych haseł)
   - Kliknij **Create repository**.
3. Na stronie nowego repozytorium kliknij link **uploading an existing file**. Przeciągnij pliki `index.html`, `README.md` i `srd-5.2-pack.json`, a potem kliknij **Commit changes**.
4. Wejdź w **Settings → Pages**. W sekcji *Build and deployment* ustaw:
   - Source: **Deploy from a branch**
   - Branch: **main**, folder **/ (root)**
   - Kliknij **Save**.
5. Po 1–2 minutach strona będzie pod adresem:
   `https://TWOJ-NICK.github.io/dnd-mates/`

## Aktualizacja

Gdy chcesz wgrać nowy `index.html` ręcznie (bez Cloudflare), wejdź w repozytorium → **Add file → Upload files**, przeciągnij nowy plik i kliknij **Commit changes**. Po minucie wszyscy mają nową wersję (czasem trzeba odświeżyć stronę z Ctrl+F5).

## Przenosiny kampanii z pliku lokalnego (ważne!)

Przeglądarka trzyma kampanię, paczki danych i homebrew osobno dla każdego adresu. Pod nowym adresem z GitHuba zaczniesz więc od pustego stołu. Przed przeniesieniem w **starej** kopii (otwieranej z pliku):

1. **Eksportuj** w nagłówku zapisuje kampanię do pliku `.json`.
2. **🛠 Homebrew → 💾 Eksportuj paczkę** zapisuje Twoje potwory, czary i przedmioty.

Potem w **nowej** kopii (na GitHubie):

1. **Importuj** wczytuje kampanię.
2. **Paczki danych → Importuj paczkę** wczytuje `srd-5.2-pack.json` oraz `homebrew-pack.json`.

## Przekaźnik TURN (żeby każdy mógł się połączyć)

Gracze z internetu komórkowego albo sieci firmowej często nie połączą się bezpośrednio. Pomaga przekaźnik TURN:

1. Załóż darmowe konto na **expressturn.com** albo **metered.ca** (Open Relay).
2. W aplikacji (jako DM) kliknij **🌐 Połączenie**. Wklej adresy TURN, nazwę użytkownika i hasło, kliknij **Testuj**, potem **Zapisz**.
3. Odśwież stronę i **skopiuj link do pokoju jeszcze raz**. Nowy link sam przekazuje graczom ustawienia przekaźnika.

Hasło do przekaźnika nie trafia do repozytorium. Zostaje w przeglądarce DM-a i w linku, który wysyłasz znajomym.

## Dobrze wiedzieć

- DM musi mieć otwartą kartę z grą przez całą sesję. To jego przeglądarka jest „serwerem”.
- Do pierwszego połączenia (wymiana adresów) aplikacja korzysta z darmowego, publicznego serwera PeerJS. Działa to bez konfiguracji, ale jest to usługa społecznościowa bez gwarancji. Gdyby kiedyś szwankowała, da się podpiąć własny.
- Muzyka z YouTube działa dopiero ze strony www, czyli właśnie z GitHub Pages, a nie z pliku lokalnego.

Dane SRD 5.2: © Wizards of the Coast, licencja CC-BY-4.0.

## Licencja i uznanie autorstwa

GoblinVTT to niezależny projekt kompatybilny z piątą edycją i SRD 5.2 (5E compatible), niezwiązany z Wizards of the Coast.

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Ikony żetonów (folder `icons/`): game-icons.net, autorzy Lorc, Delapouite i inni, licencja CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/).

Ikony interfejsu: Lucide (https://lucide.dev), licencja ISC, © Lucide Contributors. Logo goblina (`icons/goblin/`) i tekstury drewna (generowane skryptem `tools/drewno.py`) są częścią projektu.

Portrety potworów (folder `art/goblin/`) i grafiki kreatora map (folder `art/map/`): własne grafiki GoblinVTT, © GoblinVTT, wszelkie prawa zastrzeżone. Nie obejmują ich licencje pozostałych plików repozytorium; szczegóły w `art/goblin/LICENSE.txt`.

Portrety potworów i postaci (folder `art/wesnoth/`): Battle for Wesnoth (https://www.wesnoth.org), autorzy z zespołu Wesnoth, licencja GNU GPL v2+ (nowsze prace także CC BY-SA 4.0). Obrazy zostały przycięte i zmniejszone; szczegóły w `art/wesnoth/LICENSE.txt`.

Portrety potworów (folder `art/nichol/`): „The Free Monsters”, autor Justin Nichol (https://opengameart.org/content/the-free-monsters), licencja CC BY-SA 4.0. Usunięto tło, obrazy przycięto i zmniejszono; szczegóły w `art/nichol/LICENSE.txt`.
