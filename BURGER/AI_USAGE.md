# Wykorzystanie narzędzi AI

Każde użycie ChatGPT, Codexa lub innego asystenta AI dopisujemy tutaj na bieżąco:
kto, kiedy, do czego i co zmieniliśmy w odpowiedzi. Nie przepisujemy rozmów –
wystarczy krótki opis.

| Data | Osoba / rola | Narzędzie | Do czego | Co zmieniliśmy / zweryfikowaliśmy |
| --- | --- | --- | --- | --- |
| 2026-10-27 – 2026-12-08 | cały zespół | Claude (Anthropic) | wariant bazowy **Acai Cup** (osobne repozytorium / folder `ACAI`): plan, kontrakt API, baza, konfigurator, panel, bezpieczeństwo, testy, wdrożenie, dokumentacja – szczegóły w `AI_USAGE.md` tamtego projektu | Burger Builder dziedziczy z niego architekturę, `src/auth.php`, `src/errors.php`, `src/payments/`, panel i skrypty; code review bezpieczeństwa z 24.11.2026 (3 poprawki) obejmuje ten wspólny kod |
| 2026-12-11 | cały zespół | Claude (Anthropic) | **wariant Burger Builder** na bazie Acai Cup: nowy schemat i dane (`sizes` z liczbą kotletów, `categories` z zasadami min/max, `order_extras`), `src/pricing.php` (walidacja burgera, dodatki płatne), `api/menu.php`, `api/orders.php`, endpointy panelu (ceny dodatków, podsumowanie z dodatkami), rysunek burgera `burger.js`, `app.js` (6 kroków), `panel.js`, ciepła paleta w `style.css`, favicon, testy (45 scenariuszy), cała dokumentacja w `docs/` i 5 makiet | Claude uruchomił 45 testów API na Apache w układzie XAMPP (45/45 OK) i testy w przeglądarce (konfigurator, telefon, panel pracownika i kierownika). _Do uzupełnienia: kto przejrzał który plik_ |
| 2026-12-11 | cały zespół | Claude (Anthropic) | dobór zdjęć składników z Pexels (18 produktów, 4 dodatki, zdjęcie główne); sosy BBQ, musztardowo-miodowy i sriracha bez zdjęcia (tylko kolor) | zdjęcia wybrane po opisach w wynikach wyszukiwania Pexels, **nie obejrzane jedno po drugim** – _do uzupełnienia: kto sprawdził każde zdjęcie w przeglądarce i które wymieniliście_; autorzy w stopce strony |
| 2026-12-11 | cały zespół | Claude (Anthropic) | **podgląd „rozbity”** jak na zdjęciu wzorcowym: nowy `burger.js` (warstwy z odstępami, czarne tło, cień, „pływanie”), kolumny `layer_url` / `layer_top_url`, 28 wyciętych warstw w `assets/img/layers/` ze zdjęć z Pexels (wycięcie tła modelem SAM z biblioteki rembg, kadrowanie, korekta koloru; część warstw złożona lub przebarwiona – opis w `docs/zdjecia-warstw.md`) | Claude obejrzał każdą warstwę i podgląd na zrzutach (komputer, telefon, Triple ze wszystkim), 45/45 testów API, testy w przeglądarce bez błędów CSP. _Do uzupełnienia: kto zaakceptował wygląd warstw_ |
| 2026-12-22 | Wiktor / Security-QA-DevOps | Claude (Anthropic) | przegląd bezpieczeństwa kodu i serwera; poprawki w `src/auth.php` (limit prób, unieważnianie sesji, stały czas logowania), test H2 | testy przed/po na SQLite i przez HTTP; _do uzupełnienia: kto przejrzał zmianę_ |
| 2026-12-22 | Wiktor / Security-QA-DevOps | Claude (Anthropic) | limit zamówień z adresu IP (tabela `order_attempts`, migracja 001) i numery z dwóch liter w `src/orders.php`, `api/orders.php`, `api/order-status.php` | `api_test.php` i osobny test limitu na SQLite; _do uzupełnienia: kto przejrzał zmianę_ |

## Zasady

1. Kod od AI traktujemy jak kod od kolegi: przechodzi review w Pull Requeście.
2. Każdy musi umieć wytłumaczyć kod ze swojego obszaru, także ten wygenerowany.
3. Nie wklejamy do AI haseł, kluczy ani pliku `config.php`.
4. Code review z pomocą AI (zakres roli 3) – wynik i wprowadzone poprawki zapisujemy w tabeli.
