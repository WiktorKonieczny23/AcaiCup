# Scenariusze testowe i wyniki

Stan na 11.12.2026. Wszystkie scenariusze przeszły. Testy są dwa rodzaje:

1. **Automatyczne testy API** – `tests/api_test.php`, 45 scenariuszy: klient, pracownik,
   kierownik i ataki. Pełna tabela z ostatniego uruchomienia: [testy-wyniki.md](testy-wyniki.md).
2. **Testy w przeglądarce** – kliknięcie całej ścieżki w Chrome (konfigurator i panel),
   tabela poniżej.

## Jak uruchomić testy API

```bash
# XAMPP: Apache i MySQL włączone, baza zaimportowana
php tests/api_test.php http://localhost/BURGER/public

# z zapisem tabeli wyników
php tests/api_test.php http://localhost/BURGER/public --markdown=docs/testy-wyniki.md
```

Skrypt wypisuje `OK` / `BŁĄD` / `SKIP` dla każdego scenariusza i kończy się kodem 1, gdy coś nie przeszło.
Po sobie sprząta: przywraca ceny i dostępność, ukrywa dodany produkt testowy, anuluje zamówienia testowe.
**Nie uruchamiajcie go na serwerze produkcyjnym** – tylko lokalnie albo na kopii bazy.

Scenariusz S4 (nagłówki CSP z `.htaccess`) wymaga Apache. Na `php -S` dostaje `SKIP`, bo wbudowany serwer PHP nie czyta `.htaccess`.

## Gdzie to sprawdziliśmy

| Środowisko | Adres | Wynik |
| --- | --- | --- |
| Apache 2.4 + PHP 8.3 + MariaDB, układ jak w XAMPP | `http://localhost/BURGER/public` | 45 OK |

W układzie XAMPP dodatkowo sprawdziliśmy, że pliki poza `public/` są zablokowane (403):
`logs/app.log`, `database/seed.sql`, `config/config.php`, `src/db.php`, `README.md`, a także `public/.htaccess`.

## Co obejmują testy API (skrót)

| Grupa | Scenariusze | Co sprawdzają |
| --- | --- | --- |
| Klient | K1–K15 | menu, zamówienie Double z bekonem i Triple z trzema kotletami, status, walidacja składu (liczba kotletów, brak bułki, za dużo warzyw, zła kategoria, powtórzony sos, powtórzony i nieznany dodatek, rozmiar), płatność online, zły JSON, zła metoda HTTP |
| Bezpieczeństwo | K3, S1–S4, X1–X2 | manipulacja ceną, SQL injection, nagłówki, XSS w nazwie produktu, złośliwy adres zdjęcia |
| Kontrola dostępu | A1–A2, A6–A8 | gość i pracownik nie wykonają operacji kierownika |
| Sesje i hasła | A3–A5, A9, H1, H2 | ten sam komunikat dla złego loginu i hasła, nowa sesja po zalogowaniu, ciasteczko HttpOnly + SameSite, wylogowanie, blokada po 5 próbach, której nie zdejmuje logowanie na inne konto (H2 – dopisany 22.12.2026, jeszcze nieuruchomiony na MySQL) |
| CSRF | C1–C2 | brak tokenu i fałszywy token → 403 |
| Pracownik | P1–P5 | lista zamówień, zmiana statusu, niedozwolone przejście, klient widzi status, wyłączenie produktu (Sałata) |
| Kierownik | M1–M7 | zmiana ceny rozmiaru i dodatku (stare zamówienia zachowują cenę), błędne ceny, produkt z duplikatem nazwy, ukrycie produktu, podsumowanie, błędna data |

## Testy w przeglądarce (konfigurator i panel)

Wykonane skryptem w Chrome (tryb bez okna) 11.12.2026 na Apache w układzie XAMPP.

| # | Scenariusz | Oczekiwany wynik | Wynik | Stan |
| --- | --- | --- | --- | --- |
| B1 | Wejście na konfigurator, baza działa | menu z API, brak znacznika „dane testowe” | znacznik ukryty | OK |
| B2 | „Dalej” bez bułki i bez mięsa | komunikat, nie przechodzi dalej | „Wybierz bułkę…”, „Wybierz mięso…” | OK |
| B3 | Rozmiar Double: bułka + 2 kotlety | rysunek z dwoma kotletami, cena 31 zł | 2 kotlety na rysunku | OK |
| B4 | Czwarte warzywo | komunikat, wybór nie zmieniony | „Możesz wybrać 3 warzywa…” | OK |
| B5 | Rukola (niedostępna) | karta wyszarzona | `disabled` | OK |
| B6 | Dodatek bekon | cena 31 + 5 zł, bekon na rysunku i w podsumowaniu | 36,00 zł | OK |
| B7 | Płatność online → „Złóż zamówienie” | strona „płatność online wkrótce”, nic nie zapisane | przejście na `platnosc-wkrotce.html` | OK |
| B8 | „Wróć i zapłać przy kasie” | podsumowanie z tym samym burgerem, płatność przy kasie | burger odtworzony | OK |
| B9 | „Złóż zamówienie” (kasa) | ekran z numerem, statusem, kwotą i dodatkami | numer, „Przyjęte” | OK |
| B10 | „Złóż kolejne zamówienie” | konfigurator od kroku 1 | „Wybierz rozmiar” | OK |
| B11 | Telefon (390 px), Triple | rysunek z 3 kotletami mieści się, pasek ceny na dole | OK | OK |
| B12 | Panel: złe hasło | komunikat pod formularzem | „Nieprawidłowy login lub hasło.” | OK |
| B13 | Panel jako pracownik | zakładki Zamówienia i Produkty | Ceny i Podsumowanie ukryte | OK |
| B14 | Pracownik: „Zacznij przygotowanie”, wyłączenie Jalapeño | komunikat, nowy status, przełącznik zapisany | zapisano | OK |
| B15 | Kierownik: cena Single 25,50 zł i bekon 6,00 zł | komunikat, nowe ceny w formularzu | zapisano | OK |
| B16 | Kierownik: produkt o nazwie z kodem `<img …>` | nazwa widoczna jako tekst, brak obrazka | tekst, `<img>` nie powstał | OK |
| B17 | Kierownik: podsumowanie | kafelki (także „Z dodatkami”) i tabela dodatków | wyświetlone | OK |
| B18 | Wylogowanie | formularz logowania | widoczny | OK |
| B19 | Konsola przeglądarki | brak błędów JavaScript (poza oczekiwanym 409 przy płatności online) | brak `pageerror`, brak błędów CSP | OK |
| B20 | Podgląd „rozbity”: Triple ze wszystkimi składnikami, Single z bułką maślaną, telefon | każda warstwa z wyciętego zdjęcia, całość mieści się w ramce | zrzuty sprawdzone | OK |

## Do sprawdzenia ręcznie przez zespół

- [ ] Konfigurator i panel na telefonie, tablecie i komputerze (DevTools → tryb urządzenia oraz prawdziwy telefon).
- [ ] Obsługa klawiaturą: Tab przechodzi po kartach, przyciskach i zakładkach, fokus jest widoczny.
- [ ] Czytnik ekranu (np. NVDA): nazwy przycisków i komunikaty statusu są czytane.
- [ ] Panel otwarty u pracownika na telefonie: nowe zamówienia pojawiają się same co 20 s.
