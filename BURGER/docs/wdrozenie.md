# Wdrożenie Burger Builder – SEOHOST (DirectAdmin)

Burger Builder działa na tym samym hostingu co Acai Cup i landing page. Wspólna instrukcja
(środowisko, DNS, SSL, wgrywanie plików, kopie, lista kontrolna, historia) jest w
[docs/wdrozenie.md](../../docs/wdrozenie.md). Tutaj tylko to, co dotyczy burgera.
Instrukcja dla własnego serwera VPS: [wdrozenie-vps.md](wdrozenie-vps.md).

## Adres i katalogi

| | |
| --- | --- |
| Adres | <https://burger.mikawi.pl>, panel <https://burger.mikawi.pl/panel/> |
| Katalog domeny | `/home/srv131426/domains/burger.mikawi.pl/` |
| `public_html/` | zawartość `BURGER/public/` |
| obok `public_html/` | `src/`, `config/`, `database/`, `scripts/`, `burger-logs/` (750), `backups/` (700) |
| Certyfikat | Let's Encrypt `burger.mikawi.pl` (HTTP-01, odnawiany automatycznie) |
| DNS | rekord A `burger` → `213.239.134.19` w strefie `mikawi.pl` |

`tests/`, `docs/`, `docker/` nie są wgrywane na serwer.

## Baza

| | |
| --- | --- |
| Baza | `srv131426_burger` (`utf8mb4_unicode_ci`) |
| Użytkownik aplikacji | `srv131426_burger`, uprawnienia **tylko** `SELECT, INSERT, UPDATE, DELETE`, host `localhost` |
| Schemat | `database/schema.sql` + `database/seed.sql`, import przez DirectAdmin → Bazy danych → Import |

**Burger musi mieć osobną bazę.** `schema.sql` używa tych samych nazw tabel co Acai Cup
(`sizes`, `products`, `orders`, `users`…) i zaczyna się od `DROP TABLE IF EXISTS` – import do bazy
Acai Cup skasowałby jej dane.

Burger nie ma jeszcze migracji. Gdy zmieni się struktura bazy działającej na serwerze, dopisujemy plik
`database/migrations/001_….sql` i uruchamiamy go raz (po kopii) – nigdy ponownie `schema.sql`.

## `config/config.php`

```php
return [
    'db' => [
        'host' => 'localhost',
        'port' => '3306',
        'name' => 'srv131426_burger',
        'user' => 'srv131426_burger',
        'pass' => '…',                      // tylko na serwerze
    ],
    'debug' => false,
    'log_file' => __DIR__ . '/../burger-logs/app.log',
];
```

Uprawnienia **600**. Hasło do bazy zostało wygenerowane losowo przy zakładaniu bazy (17.12.2026) i jest tylko w tym pliku;
w razie potrzeby zmienia się je w DirectAdmin (Bazy danych → użytkownik → Zmień hasło) i od razu w `config.php`.

## Konta personelu

Po imporcie `seed.sql` w bazie są konta `pracownik` / `pracownik123` i `kierownik` / `kierownik123`.
**Hasła trzeba zmienić od razu** – procedura bez SSH: [docs/wdrozenie.md](../../docs/wdrozenie.md), sekcja 6.
Stan 17.12.2026: **jeszcze niezmienione**.

## Kopia zapasowa

Cron codziennie o **3:20**:

```
/usr/local/php83/bin/php /home/srv131426/domains/burger.mikawi.pl/scripts/backup.php >> /home/srv131426/domains/burger.mikawi.pl/backups/backup.log 2>&1
```

Pierwsze uruchomienie 17.12.2026 12:07 – `OK … (13 tabel)`.

## Sprawdzenie po wdrożeniu

- [ ] <https://burger.mikawi.pl> – menu z bazy (brak znacznika „dane testowe”), `http` → 301 `https`
- [ ] zamówienie testowe przy kasie → numer → widoczne w panelu → anulowane
- [ ] logowanie do `/panel/` nowymi hasłami; hasła z seeda nie działają
- [ ] `/config/config.php`, `/src/db.php`, `/scripts/backup.php` → 404, `/.htaccess` → 403
- [ ] nagłówki: HSTS, CSP, `X-Frame-Options: DENY`, `nosniff`, brak `X-Powered-By`
