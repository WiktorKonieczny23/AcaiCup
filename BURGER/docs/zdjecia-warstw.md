# Zdjęcia warstw podglądu – źródła i obróbka

Podgląd burgera w konfiguratorze to widok „rozbity”: każdy składnik osobno, jeden nad drugim, na czarnym tle.
Każda warstwa to plik WebP z przezroczystym tłem w `public/assets/img/layers/`. Ścieżki są w bazie
(`products.layer_url`, `products.layer_top_url` dla górnej połówki bułki, `extras.layer_url`).

Wszystkie wycinki powstały ze zdjęć z [Pexels](https://www.pexels.com/license/) – licencja pozwala
używać ich za darmo i je przerabiać, podpis autora nie jest wymagany, ale go dajemy (stopka strony, „Autorzy zdjęć”).

## Jak powstały

1. Wybór zdjęcia, na którym składnik jest dobrze widoczny – najlepiej z boku, na ciemnym albo jednolitym tle
   (np. składniki gotowego burgera na czarnym tle).
2. Wycięcie tła: model SAM (biblioteka `rembg`) z zaznaczeniem punktów „to jest składnik / to nie”,
   albo prosty próg koloru, gdy tło jest jednolite (bekon na białym, jalapeño na czerwonym).
3. Kadrowanie i dopasowanie do proporcji ramki warstwy (tabela niżej), zapis jako WebP z przezroczystością.
4. Plastry fotografowane z góry (ogórek, jalapeño, jajko, awokado) są spłaszczone w pionie, żeby wyglądały
   jak widziane pod kątem – tak jak na zdjęciu wzorcowym.

Proporcje plików (szerokość × wysokość w pikselach), zgodne z ramkami w `burger.js`:

| Rodzaj warstwy | Plik | Ramka w `burger.js` |
| --- | --- | --- |
| górna bułka | 600 × 275 | 236 × 108 |
| dolna bułka | 600 × 148 | 236 × 58 |
| mięso | 580 × 152 | 228 × 60 |
| ser | 600 × 102 | 236 × 40 |
| warzywa | 610 × 112 | 240 × 44 |
| sos | 534 × 66 | 210 × 26 |
| dodatek płatny | 580 × 112 | 228 × 44 |

## Skąd jest każda warstwa

| Plik | Składnik | Zdjęcie źródłowe (Pexels) | Autor | Obróbka |
| --- | --- | --- | --- | --- |
| `p01.webp`, `p01-top.webp` | Bułka maślana brioche | [19247575](https://www.pexels.com/photo/19247575/) | Jonathan Borba | wycięte z gotowego burgera |
| `p02-top.webp` | Bułka z sezamem (góra) | [8879362](https://www.pexels.com/photo/8879362/) | Ron Lach | wycięta; dół ucięty kadrem zdjęcia |
| `p02.webp` | Bułka z sezamem (dół) | [19247581](https://www.pexels.com/photo/19247581/) | Jonathan Borba | wycięta, lekko przyciemniona |
| `p03.webp`, `p03-top.webp` | Bułka pełnoziarnista | [18713429](https://www.pexels.com/photo/18713429/) | Jonathan Borba | wycięte; górna przycięta poniżej kopuły |
| `p04.webp` | Wołowina 100% | [29689736](https://www.pexels.com/photo/29689736/) | Ivan Georgiev | wycięty kotlet, ciemniejszy i cieplejszy kolor |
| `p05.webp` | Kurczak w panierce | [34407503](https://www.pexels.com/photo/34407503/) | ramon rangel | wycięty z burgera z kurczakiem |
| `p06.webp` | Burger roślinny | [29689736](https://www.pexels.com/photo/29689736/) | Ivan Georgiev | **kotlet wołowy przebarwiony na złoty** – do podmiany na prawdziwe zdjęcie |
| `p07.webp` | Szarpana wieprzowina | [18580155](https://www.pexels.com/photo/18580155/) | Valeria Boltneva | wycięta, dwa wycinki obok siebie |
| `p08.webp` | Cheddar | [19247575](https://www.pexels.com/photo/19247575/) | Jonathan Borba | wycięty roztopiony plaster |
| `p09.webp` | Gouda | [19247581](https://www.pexels.com/photo/19247581/) | Jonathan Borba | wycięty jasny ser, podbarwiony na żółto |
| `p10.webp` | Ser pleśniowy | [8860297](https://www.pexels.com/photo/8860297/) | Towfiqu barbhuiya | tekstura sera w kształcie roztopionego plastra z `p09` |
| `p11.webp` | Sałata | [12034622](https://www.pexels.com/photo/12034622/), [34407503](https://www.pexels.com/photo/34407503/) | Israel Albornoz, ramon rangel | złożona z trzech wycinków liści |
| `p12.webp` | Pomidor | [19247581](https://www.pexels.com/photo/19247581/) | Jonathan Borba | wycięte dwa plastry |
| `p13.webp` | Ogórek kiszony | [10432461](https://www.pexels.com/photo/10432461/) | RDNE Stock project | plaster świeżego ogórka podbarwiony na kiszony, 3 kopie |
| `p14.webp` | Czerwona cebula | [19247581](https://www.pexels.com/photo/19247581/) | Jonathan Borba | wycięte krążki |
| `p15.webp` | Jalapeño | [15357925](https://www.pexels.com/photo/15357925/) | Helloaesthe | 5 krążków, spłaszczone |
| `p16.webp` | Rukola | [4519012](https://www.pexels.com/photo/4519012/) | Polina Tankilevitch | wycięte liście, dwa wycinki |
| `p18.webp` | Majonez | [19247581](https://www.pexels.com/photo/19247581/) | Jonathan Borba | wycięty sos z burgera |
| `p17`, `p19`–`p21.webp` | Ketchup, BBQ, musztardowo-miodowy, sriracha | jak `p18` | Jonathan Borba | **kształt i połysk majonezu, przebarwione** na kolor sosu |
| `e1.webp` | Bekon | [4110377](https://www.pexels.com/photo/4110377/) | Polina Tankilevitch | dwa paski z białego tła |
| `e2.webp` | Jajko sadzone | [5092563](https://www.pexels.com/photo/5092563/) | Mithul Varshan | wycięte z patelni, spłaszczone |
| `e3.webp` | Awokado | [3988089](https://www.pexels.com/photo/3988089/) | Ellie Burgin | wycięte z tła, spłaszczone |
| `e4.webp` | Krążki cebulowe | [8880734](https://www.pexels.com/photo/8880734/) | Ron Lach | wycięte z papieru |

## Do poprawy przed oddaniem (opcjonalnie)

- `p06` (burger roślinny) i sosy poza majonezem są przebarwione z innych zdjęć – najlepiej zrobić własne zdjęcia
  albo znaleźć zdjęcia tych składników z boku.
- Najlepiej wyglądają zdjęcia składnika z boku, na czarnym tle. Własne zdjęcie: wytnij tło (np. remove.bg albo GIMP),
  zapisz jako WebP/PNG w proporcjach z tabeli i podmień plik o tej samej nazwie – baza nie wymaga zmian.
