# Stół GoblinVTT — źródła

Stół to jeden plik HTML (`index.html` w katalogu głównym repo). Ten katalog zawiera jego źródła
i skrypt, który go z nich składa. **Nie edytuj `index.html` ręcznie** — zmieniaj pliki w `table/src`
i zbuduj stół od nowa.

```sh
node table/build.mjs            # składa index.html
node table/build.mjs --check    # sprawdza, czy index.html odpowiada źródłom
table/test/run.sh               # testy e2e (wszystkie albo wybrane: run.sh e2e188)
```

Wystarczy Node 18+. Budowanie nie ma żadnych zależności z npm.
Cloudflare przy wdrożeniu też buduje stół ze źródeł (`npm run prepare-site`).

## Układ

| Ścieżka | Co tam jest |
|---|---|
| `src/page.html` | Szkielet strony: znaczniki HTML, okna, paski. `@@CSS@@` i `@@JS@@` to miejsca na style i skrypt. |
| `src/core/*.js` | Rdzeń stołu podzielony na działy (stan i akcje, render, kości, karta postaci, kreatory, paczki, połączenie…). Łączone w kolejności z `manifest.json`. |
| `src/core/base.css` | Podstawowe style. |
| `src/mods/mNN_*.js` | Moduły dokładane po rdzeniu, w kolejności z `manifest.json` (walka, czary, mapy, chmura, karta, narzędzia…). Każdy zaczyna się komentarzem, co robi. |
| `src/css/*.css` | Dodatkowe style (okno paczek, pasek narzędzi). |
| `src/icons/map.json` | Emoji w interfejsie → ikona Lucide. |
| `src/icons/lucide/*.svg` | Używane ikony Lucide (licencja ISC, `src/icons/LICENSE`). |
| `src/assets/` | Logo goblina i tekstury drewna (wklejane do HTML jako data URI). |
| `test/e2e/*.py` | Testy w przeglądarce (Playwright). `e2e2.py` to wspólny start stołu, `e2e166.py` — dwóch klientów. |
| `test/fixtures/` | Dane do testów (tylko SRD). |

Wszystkie pliki są skryptami w jednej przestrzeni nazw — kolejne moduły nadpisują
i opakowują funkcje rdzenia (`const _x=fn;fn=function(){…}`). Kolejność w `manifest.json` ma znaczenie.

## Jak dodać…

- **Moduł:** nowy plik `src/mods/mNN_nazwa.js` i jego nazwa na końcu listy `mods` w `manifest.json`.
  Teksty interfejsu przez `addI18n({...en}, {...pl})` na początku modułu.
- **Ikonę:** plik SVG z zestawu Lucide do `src/icons/lucide/` i para `["emoji", "nazwa"]` w `src/icons/map.json`.
- **Kolory:** twarde kolory tła i tekstu są przy budowaniu zamieniane na zmienne motywów
  (jasny / ciemny / drewno). Fragment, którego to nie dotyczy, otocz `/*NOTHEME*/ … /*/NOTHEME*/`.

## Zasady treści

W repo trafia tylko treść z SRD 5.2 (CC BY 4.0). Żadnych cudzych znaków towarowych w kodzie, opisach i testach.
Paczki danych spoza SRD wczytuje się lokalnie w przeglądarce MG — nie trafiają do repo ani na serwer.
