# Panel ogłoszeń Vinted — GitHub Pages

Statyczna witryna GitHub Pages pokazująca najnowsze ogłoszenia z garderoby Vinted jako kafelki. Wyszukiwanie odbywa się po nazwie i działa bezpośrednio w przeglądarce.

Odświeżanie danych nie jest dostępne na stronie. Jest uruchamiane ręcznie w GitHub Actions przez osobę z uprawnieniem **Write** do repozytorium. Pełny cURL z tokenami i ciasteczkami jest przechowywany wyłącznie jako GitHub Secret „VINTED_CURL”.

## Uruchomienie

1. Utwórz nowe repozytorium GitHub i skopiuj do jego katalogu zawartość tego folderu.
2. W repozytorium otwórz **Settings → Actions → General** i w sekcji *Workflow permissions* wybierz **Read and write permissions**.
3. Otwórz **Settings → Secrets and variables → Actions → New repository secret**.
   - nazwa: „VINTED_CURL”
   - wartość: pełna komenda cURL skopiowana z żądania garderoby Vinted
4. Otwórz **Settings → Pages** i jako *Source* wybierz **GitHub Actions**.
5. Wejdź w **Actions → Refresh Vinted data → Run workflow**. To jedyny ręczny krok potrzebny do pobrania aktualnej listy.
6. Po zakończeniu akcji GitHub automatycznie opublikuje stronę pod adresem widocznym w **Settings → Pages**.

Pierwsze uruchomienie zapisze dane w pliku „public/data/vinted-items.json”, a następnie wdroży stronę.

## Jak to działa

- „scripts/refresh-vinted.mjs” czyta sekret „VINTED_CURL”, pobiera kolejne strony po 96 elementów i czeka losowo 1–10 sekund między zapytaniami.
- Skrypt zapisuje „item_name”, „price”, „url” oraz „image_url” głównego zdjęcia w publicznym pliku JSON, a także metadane odświeżenia.
- Po pustej stronie wyników kończy pracę, commituję zmienione dane i uruchamia wdrożenie GitHub Pages.
- Kafelki są filtrowane po „item_name”; przycisk na kafelku prowadzi do właściwego ogłoszenia Vinted.

## Bezpieczeństwo i prywatność

- Nie dodawaj cURL ani ciasteczek do plików repozytorium.
- „VINTED_CURL” jest używany tylko podczas ręcznie uruchomionego workflow; nie trafia do JavaScriptu strony ani do publicznego JSON-a.
- Każda osoba z prawem zapisu do repozytorium może uruchomić workflow; zwykli odwiedzający GitHub Pages nie mogą.
- Dane ogłoszeń opublikowane przez GitHub Pages są publiczne. Jeśli cała lista ma być prywatna, GitHub Pages nie jest właściwym hostingiem — potrzebne będzie logowanie albo inny prywatny hosting.
- Ciasteczka Vinted wygasają. Gdy workflow zwróci „401”, skopiuj świeży cURL i zastąp sekret „VINTED_CURL”.

## Lokalne sprawdzenie interfejsu

Do obejrzenia gotowego widoku otwórz „public/index.html” przez lokalny serwer statyczny. Przed pierwszym odświeżeniem strona pokaże stan pusty; po workflow pobierze JSON automatycznie.
