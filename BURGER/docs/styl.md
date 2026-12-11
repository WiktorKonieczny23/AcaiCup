# Przewodnik stylu

Styl bazowy: **Wise** z [styles.refero.design](https://styles.refero.design/) – ten sam układ co w wersji
Acai Cup (ciężkie nagłówki, przyciski w kształcie pigułek, jeden mocny akcent), ale w ciepłej palecie
pasującej do burgera: ciemny brąz grilla i pieczywa oraz musztardowy akcent.
Podgląd burgera ma czarne tło (jak zdjęcie studyjne), na którym unoszą się wycięte składniki.

Wszystkie wartości są zmiennymi CSS w `public/assets/css/style.css` (`:root`).
Zmieniamy je tylko tam, nigdy na sztywno w innych miejscach.

## Kolory

| Zmienna | Wartość | Użycie |
| --- | --- | --- |
| `--ink` | `#3b1d0e` | tekst marki, ciemna sekcja podglądu, obramowanie zaznaczonej karty, pasek na telefonie |
| `--grill` | `#24110a` | rezerwowy ciemny kolor (podgląd ma czarne tło `#000`) |
| `--board` | `#1a0c05` | deska pod burgerem |
| `--obsidian` | `#1c0f08` | nagłówki |
| `--accent` | `#ffb703` | **tylko** przycisk główny, aktywny krok, znaczek dodatku, cena w pasku telefonu |
| `--accent-hover` | `#f0a800` | przycisk główny po najechaniu |
| `--cream` | `#fff1d6` | tło zaznaczonej karty, plakietki alergenów |
| `--text` | `#4a403a` | tekst główny |
| `--muted` | `#77695f` | tekst pomocniczy |
| `--fog` | `#efe6dc` | ramki, nieaktywne kroki |
| `--paper` | `#ffffff` | tło strony i kart |
| `--on-dark-muted` | `#e6c9a8` | tekst pomocniczy na ciemnej sekcji |

Warstwy podglądu to wycięte zdjęcia (`assets/img/layers/`) z cieniem pod każdą warstwą i lekkim „pływaniem”
(wyłączonym, gdy system ma ograniczony ruch). Kolory z bazy (`color_hex`) są widoczne tylko w kształtach
zastępczych, gdy produkt nie ma wyciętego zdjęcia.

## Typografia

- **Inter 900** z ciasnym odstępem liter (`-0.04em`) – nagłówki kroków, nazwa marki, cena.
- **Inter 400–700** – cała reszta: 700 nazwy produktów, 600 przyciski i kroki, 400 tekst.
- Font z Google Fonts; gdy się nie załaduje, przeglądarka użyje kroju systemowego.

## Kształty

| Element | Zaokrąglenie |
| --- | --- |
| przyciski, kroki, plakietki | pigułka (`--radius-pill`) |
| karty wyboru, lista podsumowania, pola | 10 px (`--radius`) |
| ciemna karta podglądu | 28 px (`--radius-lg`), 20 px na telefonie |

Bez cieni i gradientów. Głębię daje tylko kontrast białej strony i ciemnobrązowej sekcji.

## Elementy

- **Karta wyboru** (`.option-card`) – jedyny sposób wybierania czegokolwiek
  w konfiguratorze. Stany: zwykła (ramka Fog), najechana (ramka Ink),
  zaznaczona (tło Cream + ramka Ink, `aria-pressed="true"`), niedostępna (wyszarzona, `disabled`).
- **Przycisk główny** (`.btn-main`) – musztardowa pigułka z ciemnobrązowym tekstem,
  jeden na ekran („Dalej”, „Złóż zamówienie”). Pomocniczy: obrysowana pigułka („Wstecz”).
- **Podgląd burgera** – ciemnobrązowa karta z czarnym polem, „rozbitym” burgerem, ceną, wartościami odżywczymi i alergenami.

## Zasady

- Musztarda maksymalnie w jednym, dwóch miejscach na ekranie. Nigdy jako kolor tekstu na białym tle.
- Na telefonie wszystko w jednej kolumnie, cena i kcal w przyklejonym dolnym pasku.
- Każdy element klikalny ma widoczny fokus z klawiatury (obwódka Ink).
- Tekst pomocniczy nie jaśniejszy niż `--muted` (kontrast min. 4.5:1).
