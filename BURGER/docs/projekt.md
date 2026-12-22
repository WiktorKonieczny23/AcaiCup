# Projekt aplikacji Burger Builder (obszar wspólny)

Decyzje projektowe całego zespołu: problem i cel, użytkownicy, zakres MVP, wymagania,
model procesu, architektura i kontrakt API, repozytorium i integracja modułów.

## 1. Problem biznesowy i cel aplikacji

**Problem.** W budce z burgerami klient zamawia ustnie przy ladzie. Przy własnym burgerze
(liczba kotletów, rodzaj mięsa, ser, warzywa, sosy, płatne dodatki) łatwo o pomyłkę,
kolejka rośnie, a pytania o cenę, kalorie i alergeny zajmują czas obsłudze. Personel liczy
cenę ręcznie (rozmiar + dodatki) i nie ma jednej listy zamówień ani wiedzy, co sprzedaje się najlepiej.

**Cel.** Aplikacja WWW, w której:

- klient sam komponuje burgera na telefonie lub komputerze, od razu widzi cenę,
  kalorie, makro i alergeny, i zamawia bez zakładania konta;
- pracownik dostaje czytelną kolejkę zamówień i zmienia ich status;
- kierownik ustala ceny rozmiarów i dodatków, zmienia ofertę i sprawdza sprzedaż.

**Miara sukcesu MVP:** klient składa na serwerze zamówienie z płatnością przy kasie
i dostaje numer, a pracownik widzi je w panelu i doprowadza do odbioru.

## 2. Użytkownicy i scenariusze użycia

Opis użytkowników (klient, pracownik, kierownik) i scenariuszy krok po kroku:
[uzytkownicy.md](uzytkownicy.md).

## 3. Zakres MVP

| W MVP (zrobione) | Poza MVP (później) |
| --- | --- |
| konfigurator: rozmiar Single/Double/Triple, bułka, mięso na każdy kotlet, ser, warzywa, sosy | płatność online Przelewy24 (jest przygotowany interfejs `src/payments/`) |
| płatne dodatki (bekon, jajko, awokado, krążki cebulowe) | zestawy z frytkami i napojem |
| „rozbity” podgląd z wyciętych zdjęć, cena, kcal, makro, alergeny na żywo | konta klientów i ulubione burgery |
| anonimowe zamówienie z numerem i statusem | powiadomienia (SMS, e-mail) o gotowym zamówieniu |
| płatność przy kasie; „online wkrótce” bez zapisu zamówienia | stopień wysmażenia mięsa, uwagi do zamówienia |
| panel pracownika: kolejka, statusy, dostępność produktów i dodatków | wiele lokali / punktów odbioru |
| panel kierownika: ceny, produkty, podsumowanie sprzedaży | drukowanie paragonów, integracja z kasą fiskalną |

## 4. Wymagania funkcjonalne

| Nr | Wymaganie | Gdzie w kodzie |
| --- | --- | --- |
| F1 | Rozmiary: Single = 1 kotlet, Double = 2, Triple = 3 | `sizes.patties_count`, `src/pricing.php` |
| F2 | Bułka: dokładnie 1; mięso: tyle kotletów, ile ma rozmiar (mogą się powtarzać) | `categories.min_count / max_count / count_from_size`, `src/pricing.php` |
| F3 | Ser: 0–1, warzywa: 0–3 różne, sosy: 0–2 różne | `categories`, `src/pricing.php` |
| F4 | Składnik musi pasować do kategorii (np. warzywo nie może być bułką) | `src/pricing.php` |
| F5 | Dodatki płatne: każdy najwyżej raz | `extras`, `load_extras()`, `UNIQUE (order_id, extra_id)` |
| F6 | Cena = cena rozmiaru + suma dodatków | `src/pricing.php` |
| F7 | Na żywo: „rozbity” podgląd burgera z wyciętych zdjęć, cena, kcal, białko, węglowodany, tłuszcz, alergeny | `app.js`, `burger.js`, `assets/img/layers/` |
| F8 | Produkty i dodatki niedostępne są wyszarzone i nie da się ich zamówić | `api/menu.php`, `src/pricing.php` |
| F9 | Zamówienie anonimowe z numerem do odbioru (np. BA-042) | `api/orders.php`, `src/orders.php` |
| F10 | Płatność „przy kasie” zapisuje zamówienie; „online” pokazuje stronę „wkrótce” i nic nie zapisuje | `src/payments/`, `platnosc-wkrotce.html` |
| F11 | Klient sprawdza status po numerze | `api/order-status.php` |
| F12 | Statusy: new → preparing → ready → collected, anulowanie przed odbiorem; każda zmiana w historii | `STATUS_FLOW`, `order_status_log` |
| F13 | Dwa konta: pracownik (zamówienia, statusy, dostępność) i kierownik (wszystko + ceny, produkty, raport) | `src/auth.php`, `api/admin/` |
| F14 | Kierownik dodaje i edytuje produkty w istniejących kategoriach | `api/admin/products.php` |
| F15 | Produktów się nie usuwa – tylko oznacza jako niedostępne lub ukryte | `is_available`, `is_active` |
| F16 | Zamówienie przechowuje kopie cen i nazw z chwili zakupu | `orders.size_price`, `order_extras.extra_price`, `order_items.product_name` |
| F17 | Podsumowanie sprzedaży za wybrany okres (także popularność dodatków) | `api/admin/summary.php` |

## 5. Wymagania niefunkcjonalne

| Nr | Wymaganie | Jak spełnione |
| --- | --- | --- |
| N1 | Bezpieczeństwo danych | PDO + prepared statements, `textContent` zamiast `innerHTML`, CSP, CSRF, `password_hash` – [raport-bezpieczenstwa.md](raport-bezpieczenstwa.md) |
| N2 | Kontrola dostępu | `require_role()` w każdym endpoincie panelu, sesja 30 min, blokada po 5 złych hasłach |
| N3 | Responsywność | Bootstrap 5.3, wersja na telefon z paskiem ceny – [makiety.md](makiety.md) |
| N4 | Czytelne komunikaty | każdy błąd ma kod i polski komunikat dla użytkownika (sekcja 7.3) |
| N5 | Spójny wygląd | układ „Wise” w ciepłej palecie – [styl.md](styl.md) |
| N6 | Dostępność | etykiety pól, `fieldset` + `legend` w grupach, obsługa klawiaturą, `aria-live` przy cenie i statusie, kontrast |
| N7 | Prywatność | klient nie podaje danych osobowych; numer zamówienia jest losowy, nie kolejny |
| N8 | Niezawodność danych | transakcje, klucze obce, ograniczenia CHECK / UNIQUE / ENUM |
| N9 | Utrzymanie | log błędów poza `public/`, kopia bazy codziennie z testem przywracania |
| N10 | Wdrożenie | HTTPS (Let's Encrypt), osobny użytkownik bazy z minimalnymi prawami – [wdrozenie.md](wdrozenie.md) |
| N11 | Prostota | czysty PHP 8 bez frameworka, vanilla JS, kod z komentarzami po polsku |
| N12 | Odporność na brak zdjęć | gdy wycinek się nie wczyta albo produkt go nie ma, podgląd rysuje kształt warstwy w kolorze składnika |

## 6. Model procesu i główne ekrany

```mermaid
flowchart LR
    A[Klient: rozmiar] --> B[Bułka i mięso] --> C[Ser i warzywa] --> D[Sosy] --> E[Dodatki] --> F[Podsumowanie]
    F -->|przy kasie| G[Numer zamówienia + status]
    F -->|online| H[Płatność online wkrótce]
    H -->|wróć| F
    G --> I[Panel: Przyjęte]
    I --> J[W przygotowaniu] --> K[Gotowe do odbioru] --> L[Odebrane]
    I & J & K --> M[Anulowane]
```

Makiety wszystkich ekranów: [makiety.md](makiety.md).

## 7. Architektura i kontrakt API

### 7.1 Architektura

```mermaid
flowchart LR
    subgraph Przeglądarka
        UI[index.html, panel/index.html] --> JS[app.js, panel.js, burger.js]
        JS --> APIJS[api.js: fetch + JSON]
    end
    subgraph Serwer Apache + PHP 8
        APIJS -->|HTTPS, JSON| EP[public/api/*.php]
        EP --> SRC[src/: bootstrap, auth, pricing, orders, products, payments]
        SRC --> PDO[src/db.php: PDO]
    end
    PDO --> DB[(MySQL / MariaDB: burger_builder)]
    SRC --> LOG[logs/app.log]
```

- **Warstwa klienta** (`public/`): HTML + Bootstrap + moduły JS. Nie liczy ceny „naprawdę” – tylko podgląd.
- **API** (`public/api/`): jeden plik = jeden adres. Każdy zaczyna od `src/bootstrap.php`.
- **Logika** (`src/`): zasady biznesowe, sesje, płatności. Niewidoczna z przeglądarki.
- **Dane**: MySQL, 13 tabel – [baza.md](baza.md).
- Z internetu widać tylko `public/` (document root na serwerze; w XAMPP pilnuje tego `.htaccess`).
- Zasady wyboru (ile składników z kategorii) są w bazie (`categories`), więc frontend i backend
  czytają je z jednego miejsca – frontend dostaje je w `api/menu.php` jako `min`, `max`, `count_from_size`.

### 7.2 Format odpowiedzi

Każdy endpoint odpowiada JSON-em w jednym z dwóch kształtów:

```json
{"ok": true, "data": { ... }}
{"ok": false, "error": {"code": "PRODUCT_UNAVAILABLE", "message": "„Rukola” jest chwilowo niedostępne."}}
```

Dane do POST wysyłamy jako JSON. Zmiany w panelu wymagają nagłówka `X-CSRF-Token`
z tokenem zwróconym przez `login.php` albo `me.php`. Lista endpointów: [README.md](../README.md#api).

### 7.3 Kody błędów

| HTTP | Kody | Kiedy |
| --- | --- | --- |
| 400 | `INVALID_JSON`, `INVALID_SIZE`, `INVALID_CHOICES`, `INVALID_COUNT`, `DUPLICATE_PRODUCT`, `PRODUCT_WRONG_CATEGORY`, `INVALID_EXTRA`, `DUPLICATE_EXTRA`, `INVALID_PAYMENT`, `INVALID_CODE`, `INVALID_INPUT`, `INVALID_PRICE`, `INVALID_DATE`, `INVALID_STATUS`, `INVALID_PRODUCT` | błędne dane od klienta |
| 401 | `NOT_LOGGED_IN`, `INVALID_CREDENTIALS` | brak logowania, złe hasło |
| 403 | `FORBIDDEN`, `CSRF_INVALID` | zła rola, brak tokenu CSRF |
| 404 | `ORDER_NOT_FOUND`, `PRODUCT_NOT_FOUND` | nie ma takiego rekordu |
| 409 | `PAYMENT_UNAVAILABLE`, `PRODUCT_UNAVAILABLE`, `EXTRA_UNAVAILABLE`, `STATUS_NOT_ALLOWED`, `PRODUCT_EXISTS` | operacja niemożliwa w obecnym stanie |
| 413 | `BODY_TOO_LARGE` | za duże żądanie |
| 429 | `TOO_MANY_ATTEMPTS` | blokada logowania na 15 min |
| 429 | `TOO_MANY_ORDERS` | ponad 10 zamówień na godzinę z jednego adresu IP |
| 500 / 503 | `SERVER_ERROR`, `DB_UNAVAILABLE` | błąd serwera; szczegóły tylko w logu |

### 7.4 Najważniejsze endpointy – żądanie i odpowiedź

**`GET /api/menu.php`** – fragment odpowiedzi

```json
{"ok": true, "data": {
  "currency": "PLN",
  "sizes": [{"code": "S", "name": "Single", "patties": 1, "price": 24.0}, "..."],
  "categories": [
    {"code": "bun", "name": "Bułka", "position": 1, "min": 1, "max": 1, "count_from_size": false, "products": ["..."]},
    {"code": "patty", "name": "Mięso", "position": 2, "min": 1, "max": 3, "count_from_size": true, "products": ["..."]},
    "..."
  ],
  "extras": [{"code": "bacon", "name": "Bekon", "price": 5.0, "available": true, "...": "..."}, "..."]
}}
```

**`POST /api/orders.php`** – złożenie zamówienia

```json
{"size": "D",
 "choices": {"bun": [2], "patty": [4, 4], "cheese": [8], "veggie": [11, 12], "sauce": [17]},
 "extras": ["bacon"], "payment_method": "cash"}
```

Odpowiedź `201`:

```json
{"ok": true, "data": {
  "order_code": "BA-042", "status": "new", "status_label": "Przyjęte",
  "total_price": 36.0, "payment_method": "cash", "payment_status": "pending", "redirect_url": null,
  "size": "D", "items": [{"slot": "bun_1", "name": "Bułka z sezamem"}, {"slot": "patty_1", "name": "Wołowina 100%"}, "..."],
  "extras": ["Bekon"], "nutrition": {"kcal": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0}, "allergens": ["..."]
}}
```

`choices` to id produktów w każdej kategorii; kolejność kotletów = kolejność od dołu.
Cena z przeglądarki, nawet jeśli przyjdzie, jest ignorowana. Wartości w `nutrition` w przykładzie
są zastąpione zerami – serwer liczy je z bazy.

**`GET /api/order-status.php?code=BA-042`** – status dla klienta

```json
{"ok": true, "data": {"order_code": "BA-042", "status": "preparing", "status_label": "W przygotowaniu",
  "payment_method": "cash", "payment_status": "pending", "total_price": 36.0,
  "created_at": "2026-12-11 12:10:02", "updated_at": "2026-12-11 12:12:40"}}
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

**`POST /api/admin/prices.php`** – ceny (kierownik, nagłówek `X-CSRF-Token`)

```json
{"sizes": {"S": 24.0, "D": 31.0, "T": 37.0}, "extras": {"bacon": 5.0, "egg": 4.0}}
```

## 8. Repozytorium i integracja modułów

**Punkty styku ról:**

| Między | Umowa | Gdzie |
| --- | --- | --- |
| Frontend ↔ Backend | kontrakt API: format JSON, nazwy pól, kody błędów | sekcja 7, `api.js` ↔ `public/api/` |
| Backend ↔ Baza | schemat (i w przyszłości migracje) | `database/schema.sql`, `database/seed.sql` |
| wszyscy ↔ Security / QA / DevOps | code review, testy przed wdrożeniem, wdrożenie | `tests/api_test.php`, [testy.md](testy.md), [wdrozenie.md](wdrozenie.md) |

**Zasady pracy w repozytorium:**

1. Każda osoba commituje swoją część pod własnym kontem GitHub – historia commitów pokazuje podział pracy.
2. Zmiana kontraktu API (nowe pole, nowy kod błędu) jest od razu opisywana w tym pliku i w README.
3. Zmiana bazy działającej na serwerze = zmiana `schema.sql` + nowa migracja w `database/migrations/`.
4. Przed wdrożeniem: `php tests/api_test.php <adres>` musi przejść w całości.
5. Hasła i konfiguracja (`config/config.php`, `logs/`) nigdy nie trafiają do repozytorium (`.gitignore`).

**Repozytorium:** _link do uzupełnienia_ · **Serwer:** _adres do uzupełnienia_
