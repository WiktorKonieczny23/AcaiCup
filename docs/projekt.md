# Projekt aplikacji Acai Cup (obszar wspólny)

Decyzje projektowe całego zespołu: problem i cel, użytkownicy, zakres MVP, wymagania,
model procesu, architektura i kontrakt API, repozytorium i integracja modułów.

## 1. Problem biznesowy i cel aplikacji

**Problem.** W budce z acai klient zamawia ustnie przy ladzie. Przy własnym kubku
(rozmiar, kilka warstw, toppingi, dodatki) łatwo o pomyłkę, kolejka rośnie,
a pytania o cenę, kalorie i alergeny zajmują czas obsłudze. Personel liczy cenę ręcznie
i nie ma jednej listy zamówień ani wiedzy, co sprzedaje się najlepiej.

**Cel.** Aplikacja WWW, w której:

- klient sam komponuje kubek na telefonie lub komputerze, od razu widzi cenę,
  kalorie, makro i alergeny, i zamawia bez zakładania konta;
- pracownik dostaje czytelną kolejkę zamówień i zmienia ich status;
- kierownik ustala ceny, zmienia ofertę i sprawdza sprzedaż.

**Miara sukcesu MVP:** klient składa na serwerze zamówienie z płatnością przy kasie
i dostaje numer, a pracownik widzi je w panelu i doprowadza do odbioru.

## 2. Użytkownicy i scenariusze użycia

Opis użytkowników (klient, pracownik, kierownik) i 11 scenariuszy krok po kroku:
[uzytkownicy.md](uzytkownicy.md).

## 3. Zakres MVP

| W MVP (zrobione) | Poza MVP (później) |
| --- | --- |
| konfigurator: rozmiar S/M/L, warstwy od dołu, toppingi, białko | płatność online Przelewy24 (jest przygotowany interfejs `src/payments/`) |
| podgląd kubka, cena, kcal, makro, alergeny na żywo | konta klientów i historia zamówień |
| anonimowe zamówienie z numerem i statusem | powiadomienia (SMS, e-mail) o gotowym zamówieniu |
| płatność przy kasie; „online wkrótce” bez zapisu zamówienia | wiele lokali / punktów odbioru |
| panel pracownika: kolejka, statusy, dostępność produktów | drukowanie paragonów, integracja z kasą fiskalną |
| panel kierownika: ceny, produkty, podsumowanie sprzedaży | wersje językowe |

## 4. Wymagania funkcjonalne

| Nr | Wymaganie | Gdzie w kodzie |
| --- | --- | --- |
| F1 | Rozmiary: S = 2 warstwy + 1 topping, M = 3 + 1, L = 4 + 2 (dwa różne toppingi) | `sizes`, `src/pricing.php` |
| F2 | Warstwy od dołu: 1 baza acai, 2 zboża/granola, 3 owoce, 4 krem | `categories.position`, `src/pricing.php` |
| F3 | Składnik nie może się powtórzyć w kubku | `src/pricing.php`, `UNIQUE (order_id, product_id)` |
| F4 | Cena zależy tylko od rozmiaru; białko 20 g za 4 zł | `src/pricing.php` |
| F5 | Na żywo: cena, kcal, białko, węglowodany, tłuszcz, alergeny | `app.js`, `cup.js` |
| F6 | Produkty niedostępne są wyszarzone i nie da się ich zamówić | `api/menu.php`, `src/pricing.php` |
| F7 | Zamówienie anonimowe z numerem do odbioru (np. EK-886) | `api/orders.php`, `src/orders.php` |
| F8 | Płatność „przy kasie” zapisuje zamówienie; „online” pokazuje stronę „wkrótce” i nic nie zapisuje | `src/payments/`, `platnosc-wkrotce.html` |
| F9 | Klient sprawdza status po numerze | `api/order-status.php` |
| F10 | Statusy: new → preparing → ready → collected, anulowanie przed odbiorem; każda zmiana w historii | `STATUS_FLOW`, `order_status_log` |
| F11 | Dwa konta: pracownik (zamówienia, statusy, dostępność) i kierownik (wszystko + ceny, produkty, raport) | `src/auth.php`, `api/admin/` |
| F12 | Kierownik dodaje i edytuje produkty w istniejących kategoriach | `api/admin/products.php` |
| F13 | Produktów się nie usuwa – tylko oznacza jako niedostępne lub ukryte | `is_available`, `is_active` |
| F14 | Zamówienie przechowuje kopie cen i nazw z chwili zakupu | `orders.size_price`, `order_items.product_name` |
| F15 | Podsumowanie sprzedaży za wybrany okres | `api/admin/summary.php` |

## 5. Wymagania niefunkcjonalne

| Nr | Wymaganie | Jak spełnione |
| --- | --- | --- |
| N1 | Bezpieczeństwo danych | PDO + prepared statements, `textContent` zamiast `innerHTML`, CSP, CSRF, `password_hash` – [raport-bezpieczenstwa.md](raport-bezpieczenstwa.md) |
| N2 | Kontrola dostępu | `require_role()` w każdym endpoincie panelu, sesja 30 min, blokada po 5 złych hasłach |
| N3 | Responsywność | Bootstrap 5.3, wersja na telefon z paskiem ceny – [makiety.md](makiety.md) |
| N4 | Czytelne komunikaty | każdy błąd ma kod i polski komunikat dla użytkownika (sekcja 7.3) |
| N5 | Spójny wygląd | styl „Wise” – [styl.md](styl.md) |
| N6 | Dostępność | etykiety pól, obsługa klawiaturą, `aria-live` przy cenie i statusie, kontrast |
| N7 | Prywatność | klient nie podaje danych osobowych; numer zamówienia jest losowy, nie kolejny |
| N8 | Niezawodność danych | transakcje, klucze obce, ograniczenia CHECK / UNIQUE / ENUM |
| N9 | Utrzymanie | log błędów poza `public/`, kopia bazy codziennie z testem przywracania |
| N10 | Wdrożenie | HTTPS (Let's Encrypt), osobny użytkownik bazy z minimalnymi prawami – [wdrozenie.md](wdrozenie.md) |
| N11 | Prostota | czysty PHP 8 bez frameworka, vanilla JS, kod z komentarzami po polsku |

## 6. Model procesu i główne ekrany

```mermaid
flowchart LR
    A[Klient: rozmiar] --> B[Warstwy] --> C[Toppingi] --> D[Białko] --> E[Podsumowanie]
    E -->|przy kasie| F[Numer zamówienia + status]
    E -->|online| G[Płatność online wkrótce]
    G -->|wróć| E
    F --> H[Panel: Przyjęte]
    H --> I[W przygotowaniu] --> J[Gotowe do odbioru] --> K[Odebrane]
    H & I & J --> L[Anulowane]
```

Makiety wszystkich ekranów: [makiety.md](makiety.md).

## 7. Architektura i kontrakt API

### 7.1 Architektura

```mermaid
flowchart LR
    subgraph Przeglądarka
        UI[index.html, panel/index.html] --> JS[app.js, panel.js, cup.js]
        JS --> APIJS[api.js: fetch + JSON]
    end
    subgraph Serwer Apache + PHP 8
        APIJS -->|HTTPS, JSON| EP[public/api/*.php]
        EP --> SRC[src/: bootstrap, auth, pricing, orders, products, payments]
        SRC --> PDO[src/db.php: PDO]
    end
    PDO --> DB[(MySQL / MariaDB: acai_cup)]
    SRC --> LOG[logs/app.log]
```

- **Warstwa klienta** (`public/`): HTML + Bootstrap + moduły JS. Nie liczy ceny „naprawdę” – tylko podgląd.
- **API** (`public/api/`): jeden plik = jeden adres. Każdy zaczyna od `src/bootstrap.php`.
- **Logika** (`src/`): zasady biznesowe, sesje, płatności. Niewidoczna z przeglądarki.
- **Dane**: MySQL, 12 tabel – [baza.md](baza.md).
- Z internetu widać tylko `public/` (document root na serwerze; w XAMPP pilnuje tego `.htaccess`).

### 7.2 Format odpowiedzi

Każdy endpoint odpowiada JSON-em w jednym z dwóch kształtów:

```json
{"ok": true, "data": { ... }}
{"ok": false, "error": {"code": "PRODUCT_UNAVAILABLE", "message": "„Kiwi” jest chwilowo niedostępne."}}
```

Dane do POST wysyłamy jako JSON. Zmiany w panelu wymagają nagłówka `X-CSRF-Token`
z tokenem zwróconym przez `login.php` albo `me.php`. Lista endpointów: [README.md](../README.md#api).

### 7.3 Kody błędów

| HTTP | Kody | Kiedy |
| --- | --- | --- |
| 400 | `INVALID_JSON`, `INVALID_SIZE`, `INVALID_LAYERS`, `INVALID_TOPPINGS`, `DUPLICATE_PRODUCT`, `PRODUCT_WRONG_CATEGORY`, `INVALID_PAYMENT`, `INVALID_CODE`, `INVALID_INPUT`, `INVALID_PRICE`, `INVALID_DATE`, `INVALID_STATUS` | błędne dane od klienta |
| 401 | `NOT_LOGGED_IN`, `INVALID_CREDENTIALS` | brak logowania, złe hasło |
| 403 | `FORBIDDEN`, `CSRF_INVALID` | zła rola, brak tokenu CSRF |
| 404 | `ORDER_NOT_FOUND`, `PRODUCT_NOT_FOUND` | nie ma takiego rekordu |
| 409 | `PAYMENT_UNAVAILABLE`, `PRODUCT_UNAVAILABLE`, `EXTRA_UNAVAILABLE`, `STATUS_NOT_ALLOWED`, `PRODUCT_EXISTS` | operacja niemożliwa w obecnym stanie |
| 413 | `BODY_TOO_LARGE` | za duże żądanie |
| 429 | `TOO_MANY_ATTEMPTS` | blokada logowania na 15 min |
| 429 | `TOO_MANY_ORDERS` | ponad 10 zamówień na godzinę z jednego adresu IP |
| 500 / 503 | `SERVER_ERROR`, `DB_UNAVAILABLE` | błąd serwera; szczegóły tylko w logu |

### 7.4 Najważniejsze endpointy – żądanie i odpowiedź

**`POST /api/orders.php`** – złożenie zamówienia

```json
{"size": "M", "layers": {"1": 3, "2": 5, "3": 11}, "toppings": [24], "extra_protein": true, "payment_method": "cash"}
```

Odpowiedź `201`:

```json
{"ok": true, "data": {
  "order_code": "EK-886", "status": "new", "status_label": "Przyjęte",
  "total_price": 28.0, "payment_method": "cash", "payment_status": "pending", "redirect_url": null,
  "size": "M", "items": [{"slot": "layer_1", "name": "Acai bez cukru"}, "..."],
  "extra_protein": true, "nutrition": {"kcal": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0}, "allergens": ["..."]
}}
```

Klucze w `layers` to numery warstw od dołu. Cena z przeglądarki, nawet jeśli przyjdzie, jest ignorowana.
Wartości w `nutrition` w przykładzie są zastąpione zerami – serwer liczy je z bazy.

**`GET /api/order-status.php?code=EK-886`** – status dla klienta

```json
{"ok": true, "data": {"order_code": "EK-886", "status": "preparing", "status_label": "W przygotowaniu",
  "payment_method": "cash", "payment_status": "pending", "total_price": 28.0,
  "created_at": "2026-11-24 15:10:02", "updated_at": "2026-11-24 15:12:40"}}
```

**`POST /api/admin/login.php`** – logowanie personelu

```json
{"login": "pracownik", "password": "…"}
```

```json
{"ok": true, "data": {"user": {"login": "pracownik", "role": "employee"}, "csrf_token": "…"}}
```

**`POST /api/admin/order-status.php`** – zmiana statusu (nagłówek `X-CSRF-Token`)

```json
{"order_id": 15, "status": "ready"}
```

Niedozwolone przejście (np. z `collected` na `new`) → `409 STATUS_NOT_ALLOWED`.

## 8. Repozytorium i integracja modułów

**Punkty styku ról:**

| Między | Umowa | Gdzie |
| --- | --- | --- |
| Frontend ↔ Backend | kontrakt API: format JSON, nazwy pól, kody błędów | sekcja 7, `api.js` ↔ `public/api/` |
| Backend ↔ Baza | schemat i migracje | `database/schema.sql`, `database/migrations/` |
| wszyscy ↔ Security / QA / DevOps | code review, testy przed wdrożeniem, wdrożenie | `tests/api_test.php`, [testy.md](testy.md), [wdrozenie.md](wdrozenie.md) |

**Zasady pracy w repozytorium:**

1. Każda osoba commituje swoją część pod własnym kontem GitHub – historia commitów pokazuje podział pracy.
2. Zmiana kontraktu API (nowe pole, nowy kod błędu) jest od razu opisywana w tym pliku i w README.
3. Zmiana bazy = zmiana `schema.sql` + nowa migracja w `database/migrations/`.
4. Przed wdrożeniem: `php tests/api_test.php <adres>` musi przejść w całości.
5. Hasła i konfiguracja (`config/config.php`, `logs/`) nigdy nie trafiają do repozytorium (`.gitignore`).

**Repozytorium:** _link do uzupełnienia_ · **Serwer:** _adres do uzupełnienia_
