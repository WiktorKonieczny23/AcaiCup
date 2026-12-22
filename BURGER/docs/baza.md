# Baza danych – diagram ERD

GitHub sam rysuje poniższy diagram. Pełna definicja: `database/schema.sql` (13 tabel).

```mermaid
erDiagram
    sizes ||--o{ orders : "rozmiar"
    categories ||--o{ products : "zawiera"
    products ||--o{ product_allergens : ""
    allergens ||--o{ product_allergens : ""
    extras ||--o{ extra_allergens : ""
    allergens ||--o{ extra_allergens : ""
    orders ||--|{ order_items : "składa się z"
    products ||--o{ order_items : "wybrany jako"
    orders ||--o{ order_extras : "dodatki"
    extras ||--o{ order_extras : "wybrany jako"
    orders ||--o{ order_status_log : "historia"
    users |o--o{ order_status_log : "zmienił"

    sizes {
        tinyint id PK
        char code UK "S, D, T"
        varchar name "Single, Double, Triple"
        tinyint patties_count "1, 2, 3"
        decimal price
    }
    categories {
        tinyint id PK
        enum code UK "bun / patty / cheese / veggie / sauce"
        tinyint position "kolejność kroków"
        tinyint min_count "ile najmniej"
        tinyint max_count "ile najwięcej"
        bool count_from_size "mięso: tyle, ile kotletów"
    }
    products {
        smallint id PK
        tinyint category_id FK
        varchar name
        char color_hex "kolor na rysunku"
        decimal kcal
        decimal protein_g
        decimal carbs_g
        decimal fat_g
        bool is_available "przełącza pracownik"
        bool is_active "ukrycie zamiast DELETE"
        varchar image_url "zdjęcie, NULL = kolor"
        varchar image_author
        varchar image_source
        varchar layer_url "wycięte zdjęcie warstwy"
        varchar layer_top_url "górna połówka bułki"
    }
    allergens {
        tinyint id PK
        varchar name UK
    }
    product_allergens {
        smallint product_id PK,FK
        tinyint allergen_id PK,FK
    }
    extras {
        tinyint id PK
        varchar code UK "bacon, egg, avocado, onion_rings"
        varchar name
        decimal price "dopłata"
        smallint portion_g
        bool is_available
        varchar image_url
        varchar layer_url "wycięte zdjęcie warstwy"
    }
    extra_allergens {
        tinyint extra_id PK,FK
        tinyint allergen_id PK,FK
    }
    users {
        tinyint id PK
        varchar login UK
        varchar password_hash
        enum role "employee / manager"
    }
    orders {
        int id PK
        varchar order_code UK "numer do odbioru"
        tinyint size_id FK
        decimal size_price "kopia ceny rozmiaru"
        decimal extras_price "suma dodatków"
        decimal total_price
        enum payment_method "cash / online"
        enum status "new … collected / cancelled"
    }
    order_items {
        int id PK
        int order_id FK
        smallint product_id FK
        varchar product_name "kopia nazwy"
        varchar slot "bun_1, patty_1..3, cheese_1, veggie_1..3, sauce_1..2"
    }
    order_extras {
        int id PK
        int order_id FK
        tinyint extra_id FK
        varchar extra_name "kopia nazwy"
        decimal extra_price "kopia ceny"
    }
    order_status_log {
        int id PK
        int order_id FK
        tinyint user_id FK "NULL = klient"
        enum old_status "NULL przy złożeniu"
        enum new_status
    }
    login_attempts {
        int id PK
        varchar login
        varchar ip
        datetime attempted_at
    }
    order_attempts {
        int id PK
        varchar ip
        datetime created_at
    }
```

## Najważniejsze decyzje

- **Zasady wyboru w tabeli `categories`** (`min_count`, `max_count`, `count_from_size`) – bułka 1–1,
  mięso tyle, ile kotletów ma rozmiar, ser 0–1, warzywa 0–3, sosy 0–2. Frontend dostaje je w `api/menu.php`,
  a `src/pricing.php` sprawdza je przy każdym zamówieniu. Zmiana zasad = zmiana jednego wiersza w bazie.
- **Kopie cen i nazw w zamówieniu** (`size_price`, `extras_price`, `product_name`, `extra_name`, `extra_price`) –
  zmiana cennika lub nazwy nie zmienia historii ani podsumowania sprzedaży.
- **`slot` zamiast numeru warstwy** – każdy składnik ma miejsce w burgerze (`patty_2` = drugi kotlet od dołu).
  `CHECK` z wyrażeniem regularnym pozwala tylko na poprawne nazwy, a `UNIQUE(order_id, slot)` – na jedno
  miejsce raz.
- **Brak `UNIQUE(order_id, product_id)`** – w odróżnieniu od wersji acai ten sam produkt może wystąpić
  kilka razy (podwójna wołowina w Double). Powtórzeń sosów i warzyw pilnuje `src/pricing.php`
  (`DUPLICATE_PRODUCT`).
- **Osobna tabela `order_extras`** z `UNIQUE(order_id, extra_id)` – każdy dodatek płatny najwyżej raz,
  a dodatków może być kilka (bekon + jajko).
- **Brak fizycznego usuwania produktów** – `is_available` (pracownik, chwilowy brak)
  i `is_active` (kierownik, wycofanie na stałe). `ON DELETE RESTRICT` na produktach
  użytych w zamówieniach dodatkowo blokuje przypadkowe `DELETE`.
- **Zdjęcia składników** – `image_url`, `image_author`, `image_source` (zwykłe zdjęcie na karcie wyboru)
  oraz `layer_url` (wycięte zdjęcie warstwy do podglądu, a dla bułek dolna połówka) i `layer_top_url`
  (górna połówka bułki). Gdy `layer_url` jest puste albo plik się nie wczyta, podgląd rysuje kształt
  warstwy z `image_url` albo `color_hex`. Źródła wycinków: [zdjecia-warstw.md](zdjecia-warstw.md).
- **`extra_allergens`** – dodatki też mają alergeny (jajko, krążki cebulowe z glutenem),
  które trafiają do podsumowania.
- **Historia statusów od początku** (`order_status_log`) – pierwszy wpis powstaje,
  gdy klient składa zamówienie: `old_status` i `user_id` są wtedy `NULL` (klient jest anonimowy).
  Każda zmiana w panelu dopisuje wiersz z id pracownika, więc widać, kto i kiedy co zrobił.
- **`login_attempts`** – nieudane logowania. Blokada po 5 próbach na login
  albo 20 z jednego IP w ciągu 15 minut. Tabela nie ma klucza obcego do `users`, bo zapisujemy
  też próby na nieistniejące loginy.
- **`order_attempts`** (migracja 001) – adres IP i czas zamówień z ostatniej godziny, do limitu 10 zamówień
  na godzinę. Starsze wiersze kasuje aplikacja przy kolejnym zamówieniu, a tabela nie jest powiązana z `orders`,
  więc nie wiadomo, z jakiego adresu przyszło konkretne zamówienie.
