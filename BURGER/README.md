# Burger Builder – konfigurator burgerów

Aplikacja internetowa, w której klient w kilku krokach komponuje swojego burgera:
wybiera rozmiar (liczbę kotletów), bułkę, mięso na każdy kotlet, ser, warzywa, sosy
i płatne dodatki. Przez cały czas widzi „rozbitego” burgera z wyciętych zdjęć składników, cenę,
kalorie, makroskładniki i alergeny. Zamawia anonimowo i dostaje numer do odbioru.
Personel (pracownik i kierownik) obsługuje zamówienia, produkty i ceny w panelu.

To drugi wariant projektu – ta sama architektura i zabezpieczenia co **Acai Cup**,
inna dziedzina i zasady biznesowe. Projekt zaliczeniowy z przedmiotu
*Programowanie serwisów internetowych*, zespół 3-osobowy
(Frontend / Backend / Security-QA-DevOps). Oddanie: 20.01.2027.

**Adres na serwerze:** <https://burger.mikawi.pl> (panel: <https://burger.mikawi.pl/panel/>) ·
strona główna serwisu: <https://mikawi.pl> ·
**Repozytorium:** [WiktorKonieczny23/AcaiCup](https://github.com/WiktorKonieczny23/AcaiCup), katalog `BURGER/`

## Stan prac

| Obszar | Zakres | Stan |
| --- | --- | --- |
| Konfigurator | 6 kroków, „rozbity” podgląd burgera z wyciętych zdjęć, cena i makro na żywo, strona „płatność online wkrótce” | gotowe lokalnie |
| Zamówienia | `src/pricing.php`, `POST /api/orders.php`, `GET /api/order-status.php`, potwierdzenie z numerem | gotowe lokalnie |
| Panel personelu | logowanie, role, CSRF, zamówienia, produkty, ceny rozmiarów i dodatków, podsumowanie | gotowe lokalnie |
| Domknięcie | obsługa błędów w jednym miejscu, log poza `public/`, backup bazy | gotowe lokalnie |
| Testy | 45 testów API, testy w przeglądarce, raport bezpieczeństwa | gotowe; zostaje ręczny test na telefonie |
| Wdrożenie | SEOHOST: `burger.mikawi.pl`, osobna baza, HTTPS, nagłówki, kopie z crona | wdrożone 17.12.2026 ([docs/wdrozenie.md](docs/wdrozenie.md)) |

## Technologie

- **Frontend:** HTML, CSS, Bootstrap 5.3, czysty JavaScript (moduły ES), podgląd burgera w SVG z wyciętych zdjęć składników
- **Backend:** czysty PHP 8 (bez frameworka), PDO z prepared statements
- **Baza:** MySQL 8 (lokalnie działa też MariaDB 10.4+)
- **Serwer:** Apache + HTTPS (Let's Encrypt)

## Struktura

```
BURGER/
├── public/                     # jedyny katalog widoczny z internetu (document root)
│   ├── index.html              # konfigurator dla klienta
│   ├── platnosc-wkrotce.html   # „płatność online wkrótce”
│   ├── panel/index.html        # panel personelu (logowanie + zakładki)
│   ├── .htaccess               # nagłówki bezpieczeństwa, CSP
│   ├── api/                    # menu.php, orders.php, order-status.php
│   │   └── admin/              # endpointy panelu: login, logout, me, orders, order-status,
│   │                           #   product-availability, products, prices, summary
│   └── assets/
│       ├── css/style.css       # układ Wise, ciepła paleta (brąz + musztarda)
│       ├── img/favicon.svg     # ikona strony
│       ├── img/layers/         # wycięte zdjęcia warstw do podglądu burgera (WebP)
│       └── js/                 # app.js, burger.js, panel.js, api.js, dom.js, mock-menu.json
├── src/                        # wspólny kod PHP (niewidoczny z przeglądarki)
│   ├── bootstrap.php           # początek każdego endpointu
│   ├── db.php, response.php, request.php, errors.php
│   ├── pricing.php             # walidacja burgera i cena po stronie serwera
│   ├── orders.php              # zapis zamówienia z dodatkami, zmiana statusu
│   ├── auth.php                # logowanie, role, CSRF
│   ├── products.php            # walidacja produktu
│   └── payments/               # wspólny interfejs płatności (kasa, później Przelewy24)
├── config/                     # config.example.php (szablon), config.php (lokalny, poza Git)
├── database/                   # schema.sql, seed.sql
├── scripts/                    # backup.php (cron na SEOHOST); backup.sh, restore-test.sh, burger-backup.cron (VPS)
├── tests/api_test.php          # automatyczne testy całej ścieżki
├── logs/                       # log aplikacji (tworzy się sam, poza Git)
├── docs/                       # projekt, użytkownicy, makiety, baza, styl, wdrożenie, bezpieczeństwo, testy, raport
├── .htaccess                   # XAMPP: blokuje wszystko poza public/
├── docker/ + docker-compose.yml
├── README.md
└── AI_USAGE.md
```

## Uruchomienie lokalne

### XAMPP

1. Skopiuj folder projektu do `C:\xampp2\htdocs\BURGER` (obok `ACAI` – obie aplikacje działają niezależnie).
   W panelu XAMPP włącz **Apache** i **MySQL**.
2. W phpMyAdmin utwórz bazę `burger_builder` (kodowanie `utf8mb4_unicode_ci`)
   i zaimportuj kolejno `database/schema.sql` oraz `database/seed.sql`.
3. Skopiuj `config/config.example.php` jako `config/config.php` i wpisz użytkownika `root` z pustym hasłem
   oraz bazę `burger_builder`.
4. Otwórz:
   - konfigurator: <http://localhost/BURGER/public/>
   - panel personelu: <http://localhost/BURGER/public/panel/>

### Docker

```bash
docker compose up -d
```

Konfigurator: <http://localhost:8080>, phpMyAdmin: <http://localhost:8081> (login `burger_app`, hasło `burger_local`).
Baza importuje się sama przy pierwszym starcie. Reset: `docker compose down -v && docker compose up -d`.
Jeśli działa też Docker z Acai Cup, zmień porty w `docker-compose.yml`.

### Bez bazy

Jeśli API nie odpowiada, konfigurator sam przełącza się na `public/assets/js/mock-menu.json`
i pokazuje w nagłówku znacznik **„dane testowe”**. Zamówienia wtedy nie da się złożyć.

## Konta testowe

| Login | Hasło | Rola | Co może |
| --- | --- | --- | --- |
| `pracownik` | `pracownik123` | pracownik | zamówienia i zmiana statusów, dostępność produktów i dodatków |
| `kierownik` | `kierownik123` | kierownik | to co pracownik + ceny rozmiarów i dodatków, dodawanie i edycja produktów, podsumowanie sprzedaży |

**Na serwerze hasła trzeba zmienić od razu po wdrożeniu** ([docs/wdrozenie.md](docs/wdrozenie.md)).
Po 5 nieudanych próbach logowania konto jest blokowane na 15 minut.

## API

Wszystkie odpowiedzi mają format `{"ok": true, "data": …}` albo
`{"ok": false, "error": {"code": "KOD", "message": "komunikat dla użytkownika"}}`.
Dane do POST wysyłamy jako JSON. Endpointy panelu, które zmieniają dane, wymagają
nagłówka `X-CSRF-Token` z tokenem z `login.php` / `me.php`.

| Metoda | Endpoint | Dostęp | Co robi |
| --- | --- | --- | --- |
| GET | `/api/menu.php` | publiczny | rozmiary z cenami, 5 kategorii z zasadami wyboru i produktami, dodatki płatne; niedostępne z `"available": false` |
| POST | `/api/orders.php` | publiczny | waliduje burgera, liczy cenę na serwerze, zapisuje zamówienie; zwraca `order_code` (201). Online → 409 `PAYMENT_UNAVAILABLE`; ponad 10 na godzinę z jednego adresu IP → 429 `TOO_MANY_ORDERS` |
| GET | `/api/order-status.php?code=BA-042` | publiczny | status zamówienia i płatności |
| POST | `/api/admin/login.php` | – | logowanie; zwraca rolę i token CSRF |
| POST | `/api/admin/logout.php` | personel + CSRF | wylogowanie |
| GET | `/api/admin/me.php` | personel | kto jest zalogowany (401, gdy nikt) |
| GET | `/api/admin/orders.php?status=active` | pracownik, kierownik | lista zamówień ze składnikami i dodatkami, filtr (`active`, `new`, `preparing`, `ready`, `collected`, `cancelled`, `all`) |
| POST | `/api/admin/order-status.php` | pracownik, kierownik + CSRF | zmiana statusu `{"order_id", "status"}`, zapis w `order_status_log` |
| POST | `/api/admin/product-availability.php` | pracownik, kierownik + CSRF | `{"kind": "product"\|"extra", "id", "available"}` |
| GET | `/api/admin/products.php` | pracownik, kierownik | wszystkie produkty (także ukryte), kategorie, alergeny, dodatki |
| POST | `/api/admin/products.php` | kierownik + CSRF | dodanie (bez `id`) lub edycja (z `id`) produktu |
| GET/POST | `/api/admin/prices.php` | kierownik (+ CSRF przy POST) | ceny rozmiarów i dodatków płatnych |
| GET | `/api/admin/summary.php?from=…&to=…` | kierownik | liczba zamówień, przychód, rozmiary, top składniki, dodatki, dni |

Przykład zamówienia (`choices` = id produktów w każdej kategorii, `extras` = kody dodatków):

```json
{"size": "D",
 "choices": {"bun": [2], "patty": [4, 4], "cheese": [8], "veggie": [11, 12], "sauce": [17]},
 "extras": ["bacon"], "payment_method": "cash"}
```

Statusy zamówienia: `new` → `preparing` → `ready` → `collected`; z trzech pierwszych można przejść na `cancelled`.
Pełny kontrakt API z kodami błędów: [docs/projekt.md](docs/projekt.md#7-architektura-i-kontrakt-api).

## Testy

```bash
php tests/api_test.php http://localhost/BURGER/public
```

45 scenariuszy (klient, pracownik, kierownik, ataki). Wyniki i opis: [docs/testy.md](docs/testy.md).

## Kopie zapasowe

Na SEOHOST: `scripts/backup.php` (PDO + gzip, bez `exec`/SSH, 14 dni), uruchamiany codziennie o 3:20 przez cron
DirectAdmin; kopie w `domains/burger.mikawi.pl/backups/`, wynik w `backups/backup.log`
([docs/wdrozenie.md](docs/wdrozenie.md)).

Na własnym serwerze VPS: `scripts/backup.sh` (mysqldump) + `scripts/burger-backup.cron` oraz `scripts/restore-test.sh`
([docs/wdrozenie-vps.md](docs/wdrozenie-vps.md), sekcja 8).

## Zasady i dane w bazie

- Rozmiary: **Single** (1 kotlet), **Double** (2), **Triple** (3). Ceny 24 / 31 / 37 zł są **przykładowe** (zmienia je kierownik).
- Bułka: dokładnie 1. Mięso: tyle kotletów, ile ma rozmiar – mogą się powtarzać (np. podwójna wołowina).
- Ser: 0–1. Warzywa: 0–3 różne. Sosy: 0–2 różne. Ser, warzywa i sosy są w cenie rozmiaru.
- Dodatki płatne: bekon (5 zł), jajko sadzone (4 zł), awokado (5 zł), krążki cebulowe (4 zł) – każdy najwyżej raz.
- Cena = cena rozmiaru + suma dodatków. Zamówienie przechowuje kopie cen i nazw.
- Rukola jest celowo oznaczona jako niedostępna, żeby było widać wyszarzanie.
- Produktów nie usuwamy: `is_available` (chwilowy brak) i `is_active` (ukrycie na stałe).
- **Wartości odżywcze są przybliżone** – przed oddaniem zastąpcie je danymi z etykiet.

## Zdjęcia składników

**Podgląd burgera** to widok „rozbity”: każdy składnik osobno, z odstępami, na czarnym tle.
Każda warstwa to wycięte zdjęcie z przezroczystym tłem w `public/assets/img/layers/`
(np. `p04.webp` – kotlet wołowy, `p01-top.webp` – górna połówka bułki maślanej). Ścieżki są w kolumnach
`layer_url` i `layer_top_url` tabel `products` i `extras`. Wycinki powstały ze zdjęć z Pexels (darmowa licencja) –
skąd pochodzi każda warstwa i co z nią zrobiono: [docs/zdjecia-warstw.md](docs/zdjecia-warstw.md).

**Karty wyboru** pokazują zwykłe zdjęcia produktów (kolumna `image_url`). Autorzy wszystkich zdjęć są w stopce
strony („Autorzy zdjęć”).

Gdy produkt nie ma wyciętego zdjęcia (np. nowy produkt dodany przez kierownika) albo plik się nie wczyta,
podgląd rysuje kształt warstwy w kolorze produktu. Podmiana wycinka: nowy plik WebP/PNG z przezroczystym tłem
o proporcjach z tabeli w `docs/zdjecia-warstw.md` + ścieżka w `layer_url`.

## Dokumentacja

- [Projekt aplikacji: problem, MVP, wymagania, architektura, kontrakt API](docs/projekt.md)
- [Użytkownicy i scenariusze użycia](docs/uzytkownicy.md)
- [Makiety ekranów i przepływ](docs/makiety.md)
- [Baza danych – ERD](docs/baza.md)
- [Przewodnik stylu](docs/styl.md)
- [Zdjęcia warstw – źródła i obróbka](docs/zdjecia-warstw.md)
- [Wdrożenie na serwer – SEOHOST (produkcja)](docs/wdrozenie.md) · [wariant VPS](docs/wdrozenie-vps.md)
- [Bezpieczeństwo – zagrożenia i checklista](docs/bezpieczenstwo.md)
- [Raport bezpieczeństwa](docs/raport-bezpieczenstwa.md)
- [Scenariusze testowe](docs/testy.md) i [wyniki testów automatycznych](docs/testy-wyniki.md)
- [Użycie narzędzi AI](AI_USAGE.md)
