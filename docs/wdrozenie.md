# Wdrożenie na serwer – SEOHOST (DirectAdmin)

Instrukcja dla **produkcji**: hosting współdzielony SEOHOST, na którym działają trzy części serwisu
mikawi: landing page, Acai Cup i Burger Builder. Stan na **22.12.2026**.

Instrukcja dla własnego serwera VPS (Ubuntu, Apache, SSH) jest w [wdrozenie-vps.md](wdrozenie-vps.md).
Nie dotyczy naszego hostingu, zostaje jako alternatywa.

**Zasady, których się trzymamy:**

1. Przed każdą zmianą na serwerze: **kopia** (sekcja 9) i kopia zmienianych plików.
2. Na działającej bazie uruchamiamy tylko nowe migracje, po kolei. **Nigdy `schema.sql`** – kasuje tabele.
3. Haseł, `config.php` ani danych dostępowych nie wpisujemy do repozytorium ani do czatów z AI.
4. Po wdrożeniu: zamówienie testowe i anulowanie go w panelu, sprawdzenie HTTPS i nagłówków (sekcja 12).

## 1. Środowisko

| | |
| --- | --- |
| Hosting | SEOHOST, pakiet `hosting_2024_sh2`, konto `srv131426` |
| Panel | DirectAdmin (skórka Evolution): `https://h109.seohost.pl:2222` |
| Serwer WWW | LiteSpeed (czyta `.htaccess` jak Apache) |
| PHP | 8.3 (CloudLinux), CLI do crona: `/usr/local/php83/bin/php` |
| Baza | MySQL/MariaDB SEOHOST, połączenie przez gniazdo `localhost`; zarządzanie: DirectAdmin → Bazy danych, phpMyAdmin |
| SSH, Git na serwerze | **wyłączone** – pliki wgrywamy przez Menedżer plików DirectAdmin |
| Cron | włączony (DirectAdmin → Zadania Cron) |
| DNS | strefa `mikawi.pl` na `ns1/ns2.seohost.pl`, edycja w DirectAdmin → Zarządzanie DNS |
| Poczta | skrzynka `kontakt@mikawi.pl` (DirectAdmin → Konta E-mail) |

## 2. Adresy i katalogi

| Adres | Aplikacja | Katalog domeny na serwerze | Z repozytorium |
| --- | --- | --- | --- |
| <https://mikawi.pl> | landing page | `~/domains/mikawi.pl/` | `LANDING/` |
| <https://acai.mikawi.pl> (panel: `/panel/`) | Acai Cup | `~/domains/acai.mikawi.pl/` | katalog główny repo |
| <https://burger.mikawi.pl> (panel: `/panel/`) | Burger Builder | `~/domains/burger.mikawi.pl/` | `BURGER/` |

`~` = `/home/srv131426`. Każda aplikacja PHP ma ten sam układ – z internetu widać tylko `public_html`:

```
domains/acai.mikawi.pl/
├── public_html/      ← zawartość public/ z repo (document root)
├── src/              ← src/
├── config/           ← config.example.php + config.php (tylko na serwerze, chmod 600)
├── database/         ← schema.sql, seed.sql, migrations/
├── scripts/          ← backup.php (cron)
├── acai-logs/        ← log aplikacji (w burgerze: burger-logs/)
└── backups/          ← kopie bazy z crona (chmod 700)
```

Kod sięga do `src/` i `config/` przez `__DIR__ . '/../../src'`, więc działa bez zmian, o ile te katalogi leżą
**obok** `public_html`. Nie kopiujemy `src/` ani `config/` do `public_html`.

Adres techniczny `srv131426.seohost.com.pl` nie jest używany (zwraca 404).

## 3. Domeny, DNS i SSL

Subdomeny `acai` i `burger` są dodane w DirectAdmin jako **osobne domeny** (Domeny → Dodaj domenę),
a nie jako „subdomeny” – zwykła subdomena DirectAdmin ma document root wewnątrz `public_html` strony głównej,
przez co `src/` i `config/` byłyby dostępne z przeglądarki.

1. **Domeny → Dodaj domenę:** `acai.mikawi.pl` (PHP włączone, SSL włączone, CGI wyłączone).
2. DirectAdmin zakłada dla nowej domeny osobną strefę DNS, ale serwery nazw jej nie udostępniają.
   Dlatego w strefie **`mikawi.pl`** (Zarządzanie DNS) dodajemy rekord **A**: `acai` → `213.239.134.19`
   (tak samo `burger`). Sprawdzenie: `nslookup acai.mikawi.pl 8.8.8.8`.
3. **SSL:** Let's Encrypt wystawia się sam po rozwiązaniu DNS. W ustawieniach ACME domeny wyłączamy
   „preferuj certyfikat wildcard” – wildcard wymaga weryfikacji DNS-01 w strefie, której nikt nie udostępnia,
   a zwykły certyfikat jest weryfikowany przez HTTP-01. Certyfikaty odnawiają się automatycznie.
   `mikawi.pl` ma certyfikat `mikawi.pl` + `*.mikawi.pl`.
4. Przekierowanie `http` → `https` robi `.htaccess` każdej aplikacji (sekcja 7).

## 4. Bazy danych i użytkownicy

| Baza | Użytkownik aplikacji | Uprawnienia |
| --- | --- | --- |
| `srv131426_acai` | `srv131426_acai` | `SELECT, INSERT, UPDATE, DELETE` |
| `srv131426_burger` | `srv131426_burger` | `SELECT, INSERT, UPDATE, DELETE` |

Użytkownik aplikacji **nie** może zmieniać struktury (`CREATE`, `ALTER`, `DROP`), więc nawet po włamaniu do
aplikacji nie skasuje tabel. Uprawnienia ustawia się w DirectAdmin → Bazy danych → użytkownik → **Zmień uprawnienia**.
Kopia z crona (sekcja 9) działa z tymi uprawnieniami.

**Nowa baza:** DirectAdmin → Bazy danych → Utwórz (kodowanie `utf8mb4`, `utf8mb4_unicode_ci`), od razu z
uprawnieniami jak wyżej i wygenerowanym hasłem. Import `schema.sql`, potem `seed.sql`: DirectAdmin → Bazy danych →
baza → **Import** (import robi DirectAdmin, nie użytkownik aplikacji, więc ograniczone uprawnienia nie przeszkadzają).

**Migracje na działającej bazie:** najpierw kopia (sekcja 9), potem tylko brakujące pliki z `database/migrations/`
po kolei, tą samą drogą (Import) albo w phpMyAdmin → zakładka SQL. Stan 22.12.2026: na Acai Cup wgrane są migracje **001–005**, na Burger Builder **001** (`BURGER/database/migrations/`).
Migrację uruchamiamy zawsze przed nowymi plikami PHP. Przy imporcie w DirectAdmin nie zaznaczamy czyszczenia bazy.

## 5. Konfiguracja `config/config.php`

Plik istnieje tylko na serwerze (jest w `.gitignore`). Szablon: `config/config.example.php`.

```php
return [
    'db' => [
        'host' => 'localhost',
        'port' => '3306',
        'name' => 'srv131426_burger',
        'user' => 'srv131426_burger',
        'pass' => '…hasło z DirectAdmin…',
    ],
    'debug' => false,                                  // na serwerze ZAWSZE false
    'log_file' => __DIR__ . '/../burger-logs/app.log', // w Acai Cup: ../acai-logs/app.log
];
```

- Uprawnienia pliku **600** (Menedżer plików → Uprawnienia). PHP na tym hostingu działa jako właściciel konta,
  więc 600 wystarcza; 644 pozwalałoby czytać plik innym kontom na serwerze (`open_basedir` jest wyłączone).
- Hasło do bazy generujemy w DirectAdmin (losowe) i wpisujemy tylko tutaj.
- Ścieżka logu jest względna, więc po przeniesieniu katalogu domeny `config.php` nie wymaga zmian.

## 6. Hasła kont personelu

Hasła `pracownik123` i `kierownik123` z `seed.sql` są w repozytorium – **na serwerze zmieniamy je od razu po imporcie**.
SSH nie ma, więc:

1. Na swoim komputerze: `php -r "echo password_hash(readline('Nowe hasło: '), PASSWORD_DEFAULT), PHP_EOL;"`
2. phpMyAdmin → baza → tabela `users` → wiersz `kierownik` → wklej wynik w `password_hash` → Wykonaj.
   To samo dla `pracownik` z innym hasłem.
3. Sprawdzenie: logowanie do `/panel/` nowym hasłem; starym ma zwrócić „Nieprawidłowy login lub hasło”.

Hasła przechowujemy w menedżerze haseł zespołu, nie w repozytorium ani w wiadomościach.

## 7. Pliki `.htaccess`

**Aplikacje (Acai Cup, Burger)** – `public/.htaccess` z repo zawiera: zakaz listowania katalogów, blokadę plików
ukrytych, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, CSP, `no-cache` dla HTML/JS/CSS oraz:

```apache
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteCond %{HTTPS} !=on
    RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
</IfModule>
<IfModule mod_headers.c>
    Header always set Strict-Transport-Security "max-age=31536000" "expr=%{HTTPS} == 'on'"
    Header always unset X-Powered-By
    Header unset X-Powered-By
</IfModule>
```

**Landing (`LANDING/.htaccess`)** – te same nagłówki (CSP bez CDN Bootstrapa), `www` → bez `www` oraz
przekierowania starych adresów Acai Cup, który do 17.12.2026 działał pod `mikawi.pl`:

| Stary adres | Nowy | Kod |
| --- | --- | --- |
| `/panel`, `/panel/*` | `https://acai.mikawi.pl/panel…` | 301 |
| `/api/*` | `https://acai.mikawi.pl/api/*` | **308** – zachowuje POST (301 zamieniłby zamówienie z kiosku na GET) |
| `/platnosc-wkrotce.html` | `https://acai.mikawi.pl/platnosc-wkrotce.html` | 301 |
| `/?powrot=platnosc` | `https://acai.mikawi.pl/?powrot=platnosc` | 301 |

Przekierowań nie usuwamy, dopóki jakiekolwiek urządzenie (kiosk, zakładki personelu) ma stary adres.

## 8. Wgrywanie plików (bez SSH)

1. Lokalnie spakuj pliki do `.zip` z zachowaniem katalogów (`public_html/…`, `src/…`).
   W Windows PowerShell 5.1 `Compress-Archive` zapisuje ścieżki z `\` – na serwerze powstaną pliki z ukośnikiem
   w nazwie; użyj 7-Zip albo PowerShell 7.
2. DirectAdmin → Menedżer plików → katalog roboczy poza `public_html` (np. `~/wdrozenie-RRRRMMDD`) → **Prześlij** → **Rozpakuj**.
3. Skopiuj potrzebne pliki do katalogu domeny (Kopiuj → do katalogu, „scal i nadpisz”).
   Nadpisujemy tylko zmienione pliki; `config/config.php` zostaje nietknięty.
4. Po wdrożeniu usuń katalog roboczy.

Strona statyczna (landing) to tylko `index.html`, `.htaccess` i `assets/` w `domains/mikawi.pl/public_html`.
Film `assets/video/short.mp4` wystarczy wgrać – sekcja filmu pokaże odtwarzacz sama.

## 9. Kopie zapasowe

**Codziennie (cron)** – `scripts/backup.php` w każdej aplikacji:

- czyta dane logowania z `../config/config.php` (żadne hasło nie trafia do crona),
- zapisuje `backups/<baza>-RRRRMMDD-GGMMSS.sql.gz` (chmod 600), usuwa kopie starsze niż 14 dni,
- dopisuje wynik do `backups/backup.log` (`… OK … (12 tabel)`),
- nie używa `exec()`/`mysqldump`, tylko PDO, więc działa na hostingu współdzielonym.

Zadania w DirectAdmin → Zadania Cron:

```
15 3 * * *  /usr/local/php83/bin/php /home/srv131426/domains/acai.mikawi.pl/scripts/backup.php >> /home/srv131426/domains/acai.mikawi.pl/backups/backup.log 2>&1
20 3 * * *  /usr/local/php83/bin/php /home/srv131426/domains/burger.mikawi.pl/scripts/backup.php >> /home/srv131426/domains/burger.mikawi.pl/backups/backup.log 2>&1
```

Nowe zadanie najpierw ustawiamy na najbliższą minutę, sprawdzamy plik w `backups/` i wpis w `backup.log`,
dopiero potem zmieniamy godzinę na 3:15 / 3:20.

**Przed każdą zmianą na serwerze** – pełna kopia konta: DirectAdmin → Kopia zapasowa i przywracanie →
wszystkie domeny i opcje → Kopia zapasowa. Plik `backup-…tar.zst` pojawia się w `~/backups`;
pobierz go na swój komputer (zawiera `config.php` z hasłami – przechowuj bezpiecznie).

**Przywracanie bazy z kopii:** DirectAdmin → Bazy danych → baza → Import → plik `.sql.gz` z `backups/`
(plik zaczyna się od `DROP TABLE IF EXISTS`, więc zastępuje obecne tabele). Test przywracania robimy na osobnej
bazie testowej, nie na produkcji.

Kopia na tym samym serwerze nie chroni przed awarią hostingu – co jakiś czas pobieramy najnowsze pliki na swój komputer.

## 10. Logi

| Log | Co w nim jest | Gdzie |
| --- | --- | --- |
| aplikacji | błędy API, błędy połączenia z bazą (`src/errors.php`) | `domains/<domena>/acai-logs/app.log`, `burger-logs/app.log` |
| kopii | wynik każdego uruchomienia `backup.php` | `domains/<domena>/backups/backup.log` |
| serwera WWW | żądania i błędy | DirectAdmin → Podsumowanie witryny i Logi (`domains/<domena>/logs/`) |

Żaden z nich nie leży w `public_html`. Logi aplikacji nie mają automatycznej rotacji – sprawdzamy ich rozmiar
przy każdym wdrożeniu.

## 11. Kolejne wdrożenia – kolejność

1. Pełna kopia konta (sekcja 9) i pobranie jej na komputer.
2. Wgranie plików (sekcja 8) do katalogu roboczego.
3. Migracje bazy, jeśli są (sekcja 4).
4. Skopiowanie plików do katalogu domeny.
5. Testy (sekcja 12).
6. Wpis w historii (sekcja 13) i w README.

## 12. Lista kontrolna po wdrożeniu

- [ ] `https://mikawi.pl`, `https://acai.mikawi.pl`, `https://burger.mikawi.pl` – kłódka, strona się wczytuje
- [ ] `http://…` i `https://www.mikawi.pl` przekierowują (301) na `https://…`
- [ ] Landing: oba „Wypróbuj demo” i linki w stopce prowadzą do właściwych aplikacji i paneli; `mailto:kontakt@mikawi.pl`, `tel:+48508342614`
- [ ] Stare adresy: `mikawi.pl/panel/` → 301, `mikawi.pl/api/menu.php` → 308 na `acai.mikawi.pl`
- [ ] W aplikacjach **nie** widać znacznika „dane testowe” (menu idzie z bazy)
- [ ] Zamówienie testowe (płatność przy kasie) dostaje numer → widoczne w panelu → anulowane
- [ ] Logowanie do obu `/panel/` działa; hasła z `seed.sql` **nie** działają
- [ ] Nagłówki (DevTools → Network albo `curl -I`): `Strict-Transport-Security`, `Content-Security-Policy`,
      `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`; **brak** `X-Powered-By`
- [ ] Z przeglądarki niedostępne (404/403): `/config/config.php`, `/src/db.php`, `/scripts/backup.php`,
      `/acai-logs/app.log`, `/backups/`, `/.htaccess`
- [ ] `config.php` – uprawnienia 600, `debug` = false
- [ ] W `backups/backup.log` jest dzisiejszy (albo wczorajszy) wpis `OK`

Testów automatycznych (`tests/api_test.php`) **nie** uruchamiamy na produkcji – składają zamówienia i zmieniają ceny.
Przy szybkiej serii zapytań LiteSpeed odpowiada chwilowo `429 Too Many Requests` – to ochrona serwera, nie błąd aplikacji.

## 13. Historia wdrożeń

| Data | Co | Uwagi |
| --- | --- | --- |
| 24–25.11.2026 | Acai Cup pod `srv131426.seohost.com.pl`, potem `mikawi.pl`; migracje 001–004 | jedna aplikacja w `domains/mikawi.pl` |
| 17.12.2026 | Podział na trzy adresy: landing `mikawi.pl`, Acai Cup `acai.mikawi.pl`, Burger `burger.mikawi.pl`; baza `srv131426_burger`; przekierowania; HSTS i ukrycie `X-Powered-By`; uprawnienia baz ograniczone do `SELECT/INSERT/UPDATE/DELETE`; codzienne kopie z crona; `config.php` 600 | stare pliki Acai Cup w `domains/mikawi.pl/stary-acai-20261217/` (do usunięcia po okresie obserwacji) |
| 22.12.2026 | Poprawki logowania i sesji: nowy `src/auth.php` w Acai Cup i Burger Builder (U1, U2, U5) | bez zmian w bazie; pełna kopia `backup-Dec-22-2026-1.tar.zst`; stare pliki w `~/kopia-auth-20261222/` |
| 22.12.2026 | Limit 10 zamówień na godzinę z adresu IP i numery z dwóch liter (U3) w Acai Cup i Burger Builder: tabela `order_attempts`, `src/orders.php`, `api/orders.php`, `api/order-status.php` | pełna kopia `backup-Dec-22-2026-2.tar.zst`; stare pliki w `~/kopia-u3-20261222/` |

### Otwarte sprawy (stan 22.12.2026)

| # | Sprawa | Waga |
| --- | --- | --- |
| – | test przywracania kopii z crona na osobnej bazie | średnia |
| – | weryfikacja dwuetapowa w DirectAdmin – wyłączona | średnia |
| – | adres startowy kiosku → `https://acai.mikawi.pl/` | niska |
| – | usunięcie nieużywanych katalogów z `domains/mikawi.pl` (`src`, `config`, `database`, `acai-logs`, `backups`, `stary-acai-20261217`) | niska |
