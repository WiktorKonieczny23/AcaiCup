# Makiety ekranów i przepływ użytkownika

Makiety szkieletowe (wireframe) wszystkich ekranów Burger Builder. Są celowo szare:
pokazują układ, kolejność elementów i przepływ, a nie kolory. Kolory, fonty i zasady
stylu opisuje [styl.md](styl.md), a użytkowników i scenariusze – [uzytkownicy.md](uzytkownicy.md).

Makiety narysowaliśmy 11.12.2026 na podstawie działających ekranów, żeby dokumentacja
zgadzała się z aplikacją. Numery w czarnych kółkach są objaśnione pod każdą makietą.

## Przepływ ekranów

**Klient** (`public/`):

1. Rozmiar → 2. Bułka i mięso → 3. Ser i warzywa → 4. Sosy → 5. Dodatki → 6. Podsumowanie i płatność
2. „Przy kasie” → **Potwierdzenie** z numerem i statusem (odświeżanym co 15 s)
3. „Online” → **Płatność online już wkrótce** → „Wróć i zapłać przy kasie” → krok 6 z odtworzonym burgerem

**Personel** (`public/panel/`):

1. Logowanie → Zamówienia (pracownik i kierownik)
2. Zakładki: Zamówienia · Produkty · Ceny* · Podsumowanie* (* tylko kierownik)

## Makieta 1 – konfigurator na komputerze

![Konfigurator na komputerze](makiety/01-konfigurator-komputer.svg)

1. Podgląd na żywo: burger rośnie z każdym wyborem (kotlety, ser, warzywa, sosy, dodatki), cena, kcal, makro i alergeny zmieniają się przy każdym kliknięciu. Na komputerze karta zostaje przyklejona przy przewijaniu.
2. Kroki – można wrócić do już odwiedzonego kroku bez utraty wyborów.
3. Karty wyboru ze zdjęciem składnika; wybrana karta ma grubą ramkę. W Double i Triple każdy kotlet ma osobną grupę kart.
4. Produkt niedostępny jest wyszarzony i nie da się go kliknąć.
5. Jeden główny przycisk na ekranie; komunikat błędu kroku pojawia się pod przyciskami.

## Makieta 2 – konfigurator na telefonie

![Konfigurator na telefonie](makiety/02-konfigurator-telefon.svg)

1. Jedna kolumna: podgląd burgera nad krokami, kroki zawijają się do kilku linii.
2. Pasek z ceną i kcal przyklejony do dołu ekranu – widoczny przez cały czas wybierania.
3. Na podsumowaniu wybór płatności: „Przy kasie” albo „Online” (Przelewy24 – wkrótce).

## Makieta 3 – potwierdzenie i płatność online

![Potwierdzenie zamówienia i płatność online](makiety/03-potwierdzenie-i-platnosc-online.svg)

Objaśnienia są na makiecie.

## Makieta 4 – panel: logowanie i kolejka zamówień

![Panel personelu: logowanie i zamówienia](makiety/04-panel-logowanie-i-zamowienia.svg)

Objaśnienia są na makiecie.

## Makieta 5 – panel kierownika

![Panel kierownika: produkty, ceny, podsumowanie](makiety/05-panel-kierownika.svg)

1. „Nowy produkt” i „Edytuj” – tylko kierownik; pracownik widzi tę samą listę bez przycisków edycji.
2. Przełącznik „Dostępny” – pracownik i kierownik; zmiana od razu wyszarza produkt u klientów.
3. Ceny rozmiarów i dodatków płatnych; nowe zamówienia dostają nowe ceny, stare zachowują swoje.
4. Podsumowanie za wybrany okres: przychód, liczba zamówień, średnia wartość, zamówienia z dodatkami, podział na rozmiary, najczęściej wybierane składniki i dodatki.

## Ekrany a scenariusze

| Ekran | Scenariusze ([uzytkownicy.md](uzytkownicy.md)) |
| --- | --- |
| Makieta 1, 2 | S1, S3, S4a |
| Makieta 3 | S1, S2, S4 |
| Makieta 4 | S5, S10, S11 |
| Makieta 5 | S6, S7, S8, S9 |
