# Użytkownicy i scenariusze użycia

Kto korzysta z Burger Builder, czego potrzebuje i jak przechodzi przez aplikację.
Scenariusze są podstawą makiet ([makiety.md](makiety.md)) i testów ([testy.md](testy.md)).

## 1. Użytkownicy

### Klient

| | |
| --- | --- |
| Kto to | osoba, która podchodzi do budki albo zamawia z telefonu w kolejce; najczęściej student w przerwie albo ktoś wracający z miasta |
| Urządzenie | głównie telefon, czasem komputer |
| Konto | brak – zamawia anonimowo, dostaje tylko numer zamówienia |
| Czego chce | szybko złożyć własnego burgera, od razu znać cenę (z dodatkami), kalorie, makro i alergeny, wiedzieć, kiedy odebrać |
| Co go frustruje | wybór czegoś, czego akurat nie ma; niejasne dopłaty za dodatki; czekanie bez informacji |
| Co mu dajemy | 6 kroków z „rozbitym” podglądem burgera na żywo (wycięte zdjęcia składników), cena i wartości odżywcze aktualizowane przy każdym kliknięciu, wyszarzone niedostępne produkty, numer do odbioru i status odświeżany sam |

### Pracownik

| | |
| --- | --- |
| Kto to | osoba przy grillu i za ladą, która składa burgery |
| Urządzenie | tablet lub komputer przy stanowisku |
| Konto | `pracownik` (rola `employee`) |
| Czego chce | widzieć kolejkę zamówień, jednym kliknięciem zmieniać status, szybko oznaczyć brak składnika lub dodatku |
| Co go frustruje | zamówienia ze składnikiem, którego zabrakło; za dużo kliknięć w godzinach szczytu |
| Co mu dajemy | lista „W toku” z filtrami statusów, duże przyciski następnego kroku, przełącznik „Dostępny” przy produkcie i dodatku; na karcie zamówienia skład kotlet po kotlecie i lista dodatków |
| Czego nie może | zmieniać cen, dodawać i edytować produktów, oglądać podsumowania sprzedaży |

### Kierownik

| | |
| --- | --- |
| Kto to | właściciel albo kierownik budki |
| Urządzenie | komputer |
| Konto | `kierownik` (rola `manager`) |
| Czego chce | wszystko, co pracownik, a do tego ustalać ceny, zmieniać ofertę i sprawdzać sprzedaż |
| Co mu dajemy | zakładki „Ceny” (rozmiary Single/Double/Triple i dodatki płatne), „Produkty” (dodawanie i edycja w istniejących kategoriach), „Podsumowanie” (przychód, liczba zamówień, najczęściej wybierane składniki i dodatki w wybranym okresie) |
| Ograniczenie | produktów nie usuwa – ukrywa je, żeby stare zamówienia zachowały składniki |

## 2. Scenariusze użycia

Każdy scenariusz: kto, co robi krok po kroku, czego się spodziewa i gdzie to jest w kodzie.

### S1. Klient składa zamówienie z płatnością przy kasie

1. Klient otwiera stronę i wybiera rozmiar, np. **Double** (2 kotlety).
2. W kroku „Bułka i mięso” wybiera bułkę z sezamem i dwa razy wołowinę. Podgląd burgera po lewej rośnie warstwa po warstwie,
   cena i kcal zmieniają się od razu.
3. W kroku „Ser i warzywa” wybiera cheddar, sałatę i pomidor, potem ketchup w kroku „Sosy”.
4. W kroku „Dodatki” dokłada bekon (+5 zł).
5. Na podsumowaniu wybiera „Przy kasie” i klika „Złóż zamówienie”.
6. Widzi duży numer, np. **BA-042**, i status „Przyjęte”.

**Oczekiwany wynik:** zamówienie zapisane w bazie z ceną policzoną przez serwer (31 + 5 = 36 zł), klient zna numer.
**Kod:** `app.js` → `api/orders.php` → `src/pricing.php` → `src/orders.php`.

### S2. Klient wybiera płatność online

1. Na podsumowaniu wybiera „Online” i klika „Złóż zamówienie”.
2. Widzi stronę „Płatność online wkrótce”.
3. Klika powrót – burger jest odtworzony, wybiera „Przy kasie” i kończy jak w S1.

**Oczekiwany wynik:** przy płatności online nic nie trafia do bazy; klient nie traci swojego burgera.
**Kod:** `OnlinePayment::isAvailable()` zwraca `false` → błąd 409 `PAYMENT_UNAVAILABLE`; `saveDraft()` / `restoreDraft()` w `app.js`.

### S3. Składnika zabrakło w trakcie wybierania

1. Klient ma wybraną sałatę, ale w tym czasie pracownik oznacza sałatę jako niedostępną.
2. Klient klika „Złóż zamówienie”.
3. Widzi komunikat, że „Sałata” jest chwilowo niedostępna; wybór jest usunięty, a menu odświeżone.

**Oczekiwany wynik:** nie powstaje zamówienie, którego nie da się zrobić.
**Kod:** sprawdzenie `is_available` w `src/pricing.php` (409 `PRODUCT_UNAVAILABLE` / `EXTRA_UNAVAILABLE`), `dropUnavailableChoices()` w `app.js`.

### S4. Klient czeka na burgera

1. Klient zostaje na ekranie potwierdzenia.
2. Status odświeża się sam co 15 sekund: „Przyjęte” → „W przygotowaniu” → „Gotowe do odbioru”.
3. Podchodzi do lady i podaje numer.

**Kod:** `startStatusRefresh()` w `app.js`, `api/order-status.php`.

### S4a. Klient wybiera więcej, niż pozwala rozmiar

1. Klient ma rozmiar Single i próbuje wybrać czwarte warzywo albo trzeci sos.
2. Widzi komunikat, ile może wybrać, a jego wybór się nie zmienia.
3. Jeśli zmieni rozmiar z Triple na Single, zostaje tylko pierwszy kotlet.

**Oczekiwany wynik:** nie da się złożyć burgera niezgodnego z zasadami; serwer i tak sprawdza to drugi raz (400 `INVALID_COUNT`).
**Kod:** `toggleMany()` i zmiana rozmiaru w `app.js`, `categories.min_count / max_count` w bazie, `src/pricing.php`.

### S5. Pracownik obsługuje kolejkę

1. Pracownik loguje się w panelu (`/panel/`).
2. W zakładce „Zamówienia” widzi filtr „W toku” z kartami zamówień: numer, godzina, rozmiar, skład od dołu (bułka, kotlety, ser, warzywa, sosy) i dodatki płatne.
3. Klika „Zacznij przygotowanie”, potem „Gotowe do odbioru”, a przy wydaniu „Odebrane”. W razie problemu może kliknąć „Anuluj”.

**Oczekiwany wynik:** każda zmiana zapisana w `order_status_log` (kto, z czego, na co, kiedy); odebrane zamówienie płatne przy kasie zostaje oznaczone jako zapłacone.
**Kod:** `panel.js` → `api/admin/order-status.php` → `change_order_status()` w `src/orders.php`.

### S6. Pracownik oznacza brak składnika

1. W zakładce „Produkty” odznacza „Dostępny” przy produkcie albo dodatku (np. „Jalapeño”).
2. Produkt od razu jest wyszarzony u klientów, którzy otworzą menu.

**Kod:** `api/admin/product-availability.php`, pole `available` w `api/menu.php`.

### S7. Kierownik zmienia ceny

1. Kierownik loguje się i otwiera zakładkę „Ceny”.
2. Zmienia cenę rozmiaru Triple albo bekonu i klika „Zapisz ceny”.
3. Nowe zamówienia mają nową cenę; stare zachowują cenę z chwili zakupu.

**Kod:** `api/admin/prices.php` (`require_role('manager')` + token CSRF); kopie cen w tabeli `orders`.

### S8. Kierownik dodaje produkt

1. W zakładce „Produkty” klika „Nowy produkt”.
2. Wybiera kategorię (np. Warzywa), wpisuje nazwę, porcję, kcal, makro, alergeny i opcjonalnie zdjęcie.
3. Zapisuje – produkt pojawia się w konfiguratorze.

**Oczekiwany wynik:** błędne dane (np. ujemne kcal, zdjęcie z obcej domeny) są odrzucone z czytelnym komunikatem.
**Kod:** `api/admin/products.php`, walidacja w `src/products.php`.

### S9. Kierownik sprawdza sprzedaż

1. Otwiera zakładkę „Podsumowanie” i wybiera okres „Od – Do”.
2. Widzi przychód, liczbę zamówień, średnią wartość, podział na rozmiary, liczbę zamówień z dodatkami, najczęściej wybierane składniki i dodatki.

**Kod:** `api/admin/summary.php`.

### S10. Ktoś próbuje zgadnąć hasło

1. Wpisuje złe hasło do konta `kierownik` pięć razy.
2. Szósta próba kończy się komunikatem „Za dużo nieudanych prób. Spróbuj ponownie za 15 minut.”

**Kod:** `attempt_login()` w `src/auth.php`, tabela `login_attempts`.

### S11. Pracownik próbuje zrobić coś, do czego nie ma prawa

1. Pracownik nie widzi zakładek „Ceny” i „Podsumowanie”.
2. Nawet jeśli wyśle żądanie do `api/admin/prices.php` ręcznie, dostaje błąd 403.

**Kod:** ukrycie w `panel.js` (`data-role="manager"`) to tylko wygoda; ochrona to `require_role('manager')` na serwerze.

## 3. Scenariusze a testy

Numery testów z `tests/api_test.php` (opis w [testy.md](testy.md)).

| Scenariusz | Testy |
| --- | --- |
| S1 zamówienie przy kasie | K2, K3 (serwer ignoruje cenę z przeglądarki), K15 (Triple) |
| S4a za dużo składników | K5–K8, K9, K14 (błędne wybory, rozmiar i dodatki) |
| S2 płatność online | K10 |
| S3 brak składnika | P5 |
| S4 status zamówienia | K4, K13, P4 |
| S5 obsługa kolejki | P1, P2, P3, C1, C2 |
| S6 brak składnika w panelu | P5 |
| S7 zmiana cen | M2, M3 |
| S8 nowy produkt | X1, X2, M4, M5 |
| S9 podsumowanie | M6, M7 |
| S10 zgadywanie hasła | A3, H1 |
| S11 brak uprawnień | A1, A2, A6, A7, A8 |
| wszystkie na telefonie | test ręczny |

Pełna lista scenariuszy testowych z wynikami: [testy.md](testy.md), [testy-wyniki.md](testy-wyniki.md).
