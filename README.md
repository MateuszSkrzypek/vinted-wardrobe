# Panel ogłoszeń Vinted — GitHub Pages

Statyczna witryna GitHub Pages pokazująca najnowsze ogłoszenia z garderoby Vinted jako kafelki. Wyszukiwanie odbywa się po nazwie i działa bezpośrednio w przeglądarce.

Odświeżanie danych nie jest dostępne na stronie. Zalecany sposób to lokalne uruchomienie pliku `refresh-vinted-local.cmd`: cURL pozostaje wtedy wyłącznie na Twoim komputerze, a skrypt wysyła na GitHub tylko gotowy publiczny JSON.

## Lokalne odświeżanie — zalecane

1. Pobierz lub sklonuj repozytorium na komputer, na którym korzystasz z Vinted.
2. W głównym katalogu projektu utwórz folder `private`, a w nim plik `vinted-curl.txt`.
3. Wklej do tego pliku pełną, aktualną komendę cURL z żądania garderoby Vinted i zapisz plik.
4. Dwukrotnie kliknij `refresh-vinted-local.cmd`.
5. Skrypt pobierze kolejne strony, zapisze JSON, utworzy commit wyłącznie z plikami w `public/data` i wyśle go na gałąź `main`.
6. Workflow `Deploy GitHub Pages` uruchomi się po tym automatycznie i zaktualizuje stronę.

Folder `private` jest ignorowany przez Git. cURL, tokeny ani ciasteczka nie są wysyłane na GitHub.

Gdy zobaczysz HTTP 401, zastąp zawartość `private/vinted-curl.txt` świeżą komendą cURL i ponownie kliknij plik `.cmd`.

## Opcjonalne odświeżanie w GitHub Actions

Możesz nadal korzystać z workflow `Refresh Vinted data`, jeśli ustawisz sekret `VINTED_CURL` w **Settings → Secrets and variables → Actions**. Ten wariant wymaga jednak okresowej podmiany sekretu, gdy sesja Vinted wygaśnie.

## Jak to działa

- „scripts/refresh-vinted.mjs” czyta lokalny plik cURL albo sekret „VINTED_CURL”, pobiera kolejne strony po 96 elementów i czeka losowo 1–10 sekund między zapytaniami.
- „scripts/refresh-vinted-local.ps1” uruchamia pobieranie, commit i push danych. `refresh-vinted-local.cmd` umożliwia uruchomienie go dwuklikiem.
- Skrypt zapisuje wyłącznie aktywne oferty: odrzuca wpisy oznaczone przez API jako zamknięte, ukryte, szkice, przetwarzane, zarezerwowane lub niedostępne do transakcji. W publicznym JSON-ie zapisuje „item_name”, „price”, „url”, „image_url” głównego zdjęcia oraz „is_active”.
- Po pustej stronie wyników kończy pracę, commituję zmienione dane i uruchamia wdrożenie GitHub Pages.
- Kafelki są filtrowane po „item_name”; przycisk na kafelku prowadzi do właściwego ogłoszenia Vinted.

## Bezpieczeństwo i prywatność

- Nie dodawaj cURL ani ciasteczek do plików repozytorium.
- Lokalny plik `private/vinted-curl.txt` jest ignorowany przez Git i nie trafia do JavaScriptu strony ani do publicznego JSON-a.
- Każda osoba z prawem zapisu do repozytorium może uruchomić workflow; zwykli odwiedzający GitHub Pages nie mogą.
- Dane ogłoszeń opublikowane przez GitHub Pages są publiczne. Jeśli cała lista ma być prywatna, GitHub Pages nie jest właściwym hostingiem — potrzebne będzie logowanie albo inny prywatny hosting.
- Ciasteczka Vinted wygasają. Gdy skrypt zwróci „401”, skopiuj świeży cURL i zastąp lokalny plik `private/vinted-curl.txt` (lub sekret „VINTED_CURL” w wariancie GitHub Actions).

## Analityka strony

Strona używa Google Analytics 4 (Measurement ID: `G-6XQWS7BPEF`) dopiero po zgodzie odwiedzającego. Po zgodzie zbierane są odsłony oraz zdarzenia `search` z frazą wyszukiwania i liczbą wyników. Fraza jest wysyłana po 800 ms przerwy w pisaniu i ma maksymalnie 80 znaków.

W Google Analytics:

- liczbę odwiedzin znajdziesz w raportach dotyczących odsłon i użytkowników;
- liczbę wyszukań sprawdzisz w **Raporty → Zaangażowanie → Zdarzenia → search**;
- najczęstsze frazy zobaczysz w **Eksploruj → Dowolna forma**, dodając wymiar **Search term** i wartość **Event count**.

Odwiedzający mogą odmówić analityki lub zmienić decyzję przez przycisk **Ustawienia analityki** w stopce.

## Lokalne sprawdzenie interfejsu

Do obejrzenia gotowego widoku otwórz „public/index.html” przez lokalny serwer statyczny. Przed pierwszym odświeżeniem strona pokaże stan pusty; po workflow pobierze JSON automatycznie.
