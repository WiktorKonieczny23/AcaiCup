-- =====================================================================
-- Burger Builder – dane startowe. Uruchom po schema.sql.
--
-- UWAGA: wartości odżywcze są PRZYBLIŻONE (typowe wartości z tabel
-- żywieniowych). Przed oddaniem projektu zastąpcie je danymi z etykiet
-- produktów, których naprawdę używacie.
-- Ceny rozmiarów i dodatków to wartości przykładowe – ustala je kierownik.
-- =====================================================================

SET NAMES utf8mb4;

-- Rozmiary (liczba kotletów) ---------------------------------------------
INSERT INTO sizes (id, code, name, patties_count, price) VALUES
    (1, 'S', 'Single', 1, 24.00),
    (2, 'D', 'Double', 2, 31.00),
    (3, 'T', 'Triple', 3, 37.00);

-- Kategorie (stałe) – kolejność kroków i warstw od dołu ------------------
INSERT INTO categories (id, code, name, position, min_count, max_count, count_from_size) VALUES
    (1, 'bun',    'Bułka',    1, 1, 1, FALSE),
    (2, 'patty',  'Mięso',    2, 1, 3, TRUE),   -- dokładnie tyle, ile kotletów ma rozmiar
    (3, 'cheese', 'Ser',      3, 0, 1, FALSE),
    (4, 'veggie', 'Warzywa',  4, 0, 3, FALSE),
    (5, 'sauce',  'Sosy',     5, 0, 2, FALSE);

-- 14 alergenów wymaganych w UE -----------------------------------------
INSERT INTO allergens (id, name) VALUES
    (1,  'Zboża zawierające gluten'),
    (2,  'Skorupiaki'),
    (3,  'Jaja'),
    (4,  'Ryby'),
    (5,  'Orzeszki ziemne'),
    (6,  'Soja'),
    (7,  'Mleko'),
    (8,  'Orzechy'),
    (9,  'Seler'),
    (10, 'Gorczyca'),
    (11, 'Sezam'),
    (12, 'Dwutlenek siarki i siarczyny'),
    (13, 'Łubin'),
    (14, 'Mięczaki');

-- Produkty ---------------------------------------------------------------
-- kolumny: id, kategoria, nazwa, kolor warstwy, porcja [g], kcal, B, W, T
INSERT INTO products (id, category_id, name, color_hex, portion_g, kcal, protein_g, carbs_g, fat_g, is_available) VALUES
    -- 1. Bułka (dokładnie jedna)
    (1,  1, 'Bułka maślana brioche',    '#D9A15B',  80, 260.0,  8.0, 44.0,  6.0, TRUE),
    (2,  1, 'Bułka z sezamem',          '#E0B26E',  75, 210.0,  7.0, 38.0,  3.5, TRUE),
    (3,  1, 'Bułka pełnoziarnista',     '#A7764A',  80, 200.0,  8.0, 34.0,  3.0, TRUE),
    -- 2. Mięso (tyle kotletów, ile ma rozmiar; mogą się powtarzać)
    (4,  2, 'Wołowina 100%',            '#6B3A2A', 120, 290.0, 24.0,  0.0, 21.0, TRUE),
    (5,  2, 'Kurczak w panierce',       '#C98B3C', 110, 260.0, 20.0, 14.0, 13.0, TRUE),
    (6,  2, 'Burger roślinny z ciecierzycy', '#7A6A35', 110, 230.0,  9.0, 24.0, 11.0, TRUE),
    (7,  2, 'Szarpana wieprzowina',     '#8A4B2E', 110, 270.0, 22.0,  8.0, 16.0, TRUE),
    -- 3. Ser (0 albo 1)
    (8,  3, 'Cheddar',                  '#F2A93B',  20,  80.0,  5.0,  0.0,  6.6, TRUE),
    (9,  3, 'Gouda',                    '#E8C25A',  20,  72.0,  5.0,  0.0,  5.5, TRUE),
    (10, 3, 'Ser pleśniowy',            '#DCD8C8',  20,  70.0,  4.2,  0.5,  5.7, TRUE),
    -- 4. Warzywa (0–3, różne)
    (11, 4, 'Sałata',                   '#6BAA3A',  15,   2.0,  0.2,  0.4,  0.0, TRUE),
    (12, 4, 'Pomidor',                  '#E0412F',  30,   5.0,  0.3,  1.2,  0.1, TRUE),
    (13, 4, 'Ogórek kiszony',           '#8FA14A',  25,   3.0,  0.1,  0.5,  0.0, TRUE),
    (14, 4, 'Czerwona cebula',          '#9C3D6A',  15,   6.0,  0.2,  1.4,  0.0, TRUE),
    (15, 4, 'Jalapeño',                 '#4E8F2E',  10,   3.0,  0.1,  0.6,  0.0, TRUE),
    (16, 4, 'Rukola',                   '#4F7F2A',  10,   3.0,  0.3,  0.4,  0.1, FALSE), -- niedostępna: test wyszarzania
    -- 5. Sosy (0–2, różne)
    (17, 5, 'Ketchup',                  '#C8281E',  15,  17.0,  0.2,  3.8,  0.0, TRUE),
    (18, 5, 'Majonez',                  '#F3E9C6',  15, 100.0,  0.2,  0.4, 11.0, TRUE),
    (19, 5, 'Sos BBQ',                  '#6E2B16',  15,  25.0,  0.1,  6.0,  0.0, TRUE),
    (20, 5, 'Sos musztardowo-miodowy',  '#D9A626',  15,  40.0,  0.4,  6.0,  1.5, TRUE),
    (21, 5, 'Sos ostry sriracha',       '#D8371F',  10,   9.0,  0.2,  2.0,  0.1, TRUE);

-- Alergeny produktów -----------------------------------------------------
INSERT INTO product_allergens (product_id, allergen_id) VALUES
    (1, 1), (1, 3), (1, 7),       -- brioche: gluten, jaja, mleko
    (2, 1), (2, 11),              -- bułka z sezamem: gluten, sezam
    (3, 1),                       -- pełnoziarnista: gluten
    (5, 1), (5, 3),               -- kurczak w panierce: gluten, jaja
    (8, 7), (9, 7), (10, 7),      -- sery: mleko
    (18, 3), (18, 10),            -- majonez: jaja, gorczyca
    (20, 10);                     -- sos musztardowo-miodowy: gorczyca

-- Dodatki płatne -----------------------------------------------------------
INSERT INTO extras (id, code, name, color_hex, price, portion_g, kcal, protein_g, carbs_g, fat_g) VALUES
    (1, 'bacon',       'Bekon',            '#B5533C', 5.00, 30, 160.0, 11.0,  0.4, 12.5),
    (2, 'egg',         'Jajko sadzone',    '#F7D046', 4.00, 50,  90.0,  6.5,  0.4,  7.0),
    (3, 'avocado',     'Awokado',          '#7FA83A', 5.00, 40,  64.0,  0.8,  3.4,  5.9),
    (4, 'onion_rings', 'Krążki cebulowe',  '#D49A3A', 4.00, 40, 165.0,  2.0, 18.0,  9.0);

INSERT INTO extra_allergens (extra_id, allergen_id) VALUES
    (2, 3),                       -- jajko: jaja
    (4, 1);                       -- krążki cebulowe: gluten

-- Konta personelu (jedno na rolę) ----------------------------------------
-- Hasła testowe: pracownik / pracownik123, kierownik / kierownik123.
-- NA SERWERZE PRODUKCYJNYM ZMIEŃCIE JE od razu po wdrożeniu.
INSERT INTO users (id, login, password_hash, role) VALUES
    (1, 'pracownik', '$2y$10$uZ6oMIiTvwWpoESozzGgt.ydXoxmsCtMG2EpxSMxpsUgzJ87ybBPS', 'employee'),
    (2, 'kierownik', '$2y$10$2ca0z4VnBZjrKmEFbW/rF.7vJGGm/VuszFF4eihrziyMAmOlmh626', 'manager');

-- Zdjęcia składników (Pexels, darmowa licencja Pexels). Autor = nazwa konta na Pexels.
-- Sosy BBQ, musztardowo-miodowy i sriracha nie mają zdjęcia – na rysunku to cienka
-- strużka, więc wystarcza kolor. Własne zdjęcie: wrzuć plik do public/assets/img/products/
-- i wpisz ścieżkę, np. 'assets/img/products/wolowina.jpg'.
UPDATE products SET image_url = 'https://images.pexels.com/photos/14133026/pexels-photo-14133026.jpeg', image_author = 'Marcia Salido', image_source = 'https://www.pexels.com/photo/14133026/' WHERE id = 1;
UPDATE products SET image_url = 'https://images.pexels.com/photos/20200307/pexels-photo-20200307.jpeg', image_author = 'Dilara', image_source = 'https://www.pexels.com/photo/20200307/' WHERE id = 2;
UPDATE products SET image_url = 'https://images.pexels.com/photos/12284683/pexels-photo-12284683.jpeg', image_author = 'Towfiqu Barbhuiya', image_source = 'https://www.pexels.com/photo/12284683/' WHERE id = 3;
UPDATE products SET image_url = 'https://images.pexels.com/photos/31587899/pexels-photo-31587899.jpeg', image_author = 'Furkan Alakoc', image_source = 'https://www.pexels.com/photo/31587899/' WHERE id = 4;
UPDATE products SET image_url = 'https://images.pexels.com/photos/33254639/pexels-photo-33254639.jpeg', image_author = 'Alankrit Saini', image_source = 'https://www.pexels.com/photo/33254639/' WHERE id = 5;
UPDATE products SET image_url = 'https://images.pexels.com/photos/6275180/pexels-photo-6275180.jpeg', image_author = 'N. Voitkevich', image_source = 'https://www.pexels.com/photo/6275180/' WHERE id = 6;
UPDATE products SET image_url = 'https://images.pexels.com/photos/36850055/pexels-photo-36850055.jpeg', image_author = 'Mohamed', image_source = 'https://www.pexels.com/photo/36850055/' WHERE id = 7;
UPDATE products SET image_url = 'https://images.pexels.com/photos/41209922/pexels-photo-41209922.jpeg', image_author = 'Jonathan David', image_source = 'https://www.pexels.com/photo/41209922/' WHERE id = 8;
UPDATE products SET image_url = 'https://images.pexels.com/photos/24871698/pexels-photo-24871698.jpeg', image_author = 'Arda Anıl', image_source = 'https://www.pexels.com/photo/24871698/' WHERE id = 9;
UPDATE products SET image_url = 'https://images.pexels.com/photos/6660061/pexels-photo-6660061.jpeg', image_author = 'Karola G', image_source = 'https://www.pexels.com/photo/6660061/' WHERE id = 10;
UPDATE products SET image_url = 'https://images.pexels.com/photos/28524414/pexels-photo-28524414.jpeg', image_author = 'Edson Colibri Cardoso', image_source = 'https://www.pexels.com/photo/28524414/' WHERE id = 11;
UPDATE products SET image_url = 'https://images.pexels.com/photos/7223301/pexels-photo-7223301.jpeg', image_author = 'A. Darmel', image_source = 'https://www.pexels.com/photo/7223301/' WHERE id = 12;
UPDATE products SET image_url = 'https://images.pexels.com/photos/9045144/pexels-photo-9045144.jpeg', image_author = 'Makafood', image_source = 'https://www.pexels.com/photo/9045144/' WHERE id = 13;
UPDATE products SET image_url = 'https://images.pexels.com/photos/7333168/pexels-photo-7333168.jpeg', image_author = 'Shliftik', image_source = 'https://www.pexels.com/photo/7333168/' WHERE id = 14;
UPDATE products SET image_url = 'https://images.pexels.com/photos/15357925/pexels-photo-15357925.jpeg', image_author = 'Helloaesthe', image_source = 'https://www.pexels.com/photo/15357925/' WHERE id = 15;
UPDATE products SET image_url = 'https://images.pexels.com/photos/4519012/pexels-photo-4519012.jpeg', image_author = 'Polina Tankilevitch', image_source = 'https://www.pexels.com/photo/4519012/' WHERE id = 16;
UPDATE products SET image_url = 'https://images.pexels.com/photos/10519486/pexels-photo-10519486.jpeg', image_author = 'Djavvadi', image_source = 'https://www.pexels.com/photo/10519486/' WHERE id = 17;
UPDATE products SET image_url = 'https://images.pexels.com/photos/33775646/pexels-photo-33775646.jpeg', image_author = 'Nano Erdozain', image_source = 'https://www.pexels.com/photo/33775646/' WHERE id = 18;
UPDATE extras SET image_url = 'https://images.pexels.com/photos/4110372/pexels-photo-4110372.jpeg', image_author = 'Polina Tankilevitch', image_source = 'https://www.pexels.com/photo/4110372/' WHERE code = 'bacon';
UPDATE extras SET image_url = 'https://images.pexels.com/photos/5092563/pexels-photo-5092563.jpeg', image_author = 'Mithul Varshan', image_source = 'https://www.pexels.com/photo/5092563/' WHERE code = 'egg';
UPDATE extras SET image_url = 'https://images.pexels.com/photos/3988089/pexels-photo-3988089.jpeg', image_author = 'Ellie Burgin', image_source = 'https://www.pexels.com/photo/3988089/' WHERE code = 'avocado';
UPDATE extras SET image_url = 'https://images.pexels.com/photos/8880734/pexels-photo-8880734.jpeg', image_author = 'Ron Lach', image_source = 'https://www.pexels.com/photo/8880734/' WHERE code = 'onion_rings';

-- Wycięte zdjęcia warstw do podglądu burgera (widok „rozbity”).
-- Pliki: public/assets/img/layers/. Źródła i autorzy: docs/zdjecia-warstw.md.
-- Bułki mają dwa pliki: dolna połówka (layer_url) i górna (layer_top_url).
UPDATE products SET layer_url = 'assets/img/layers/p01.webp', layer_top_url = 'assets/img/layers/p01-top.webp' WHERE id = 1;
UPDATE products SET layer_url = 'assets/img/layers/p02.webp', layer_top_url = 'assets/img/layers/p02-top.webp' WHERE id = 2;
UPDATE products SET layer_url = 'assets/img/layers/p03.webp', layer_top_url = 'assets/img/layers/p03-top.webp' WHERE id = 3;
UPDATE products SET layer_url = 'assets/img/layers/p04.webp' WHERE id = 4;
UPDATE products SET layer_url = 'assets/img/layers/p05.webp' WHERE id = 5;
UPDATE products SET layer_url = 'assets/img/layers/p06.webp' WHERE id = 6;
UPDATE products SET layer_url = 'assets/img/layers/p07.webp' WHERE id = 7;
UPDATE products SET layer_url = 'assets/img/layers/p08.webp' WHERE id = 8;
UPDATE products SET layer_url = 'assets/img/layers/p09.webp' WHERE id = 9;
UPDATE products SET layer_url = 'assets/img/layers/p10.webp' WHERE id = 10;
UPDATE products SET layer_url = 'assets/img/layers/p11.webp' WHERE id = 11;
UPDATE products SET layer_url = 'assets/img/layers/p12.webp' WHERE id = 12;
UPDATE products SET layer_url = 'assets/img/layers/p13.webp' WHERE id = 13;
UPDATE products SET layer_url = 'assets/img/layers/p14.webp' WHERE id = 14;
UPDATE products SET layer_url = 'assets/img/layers/p15.webp' WHERE id = 15;
UPDATE products SET layer_url = 'assets/img/layers/p16.webp' WHERE id = 16;
UPDATE products SET layer_url = 'assets/img/layers/p17.webp' WHERE id = 17;
UPDATE products SET layer_url = 'assets/img/layers/p18.webp' WHERE id = 18;
UPDATE products SET layer_url = 'assets/img/layers/p19.webp' WHERE id = 19;
UPDATE products SET layer_url = 'assets/img/layers/p20.webp' WHERE id = 20;
UPDATE products SET layer_url = 'assets/img/layers/p21.webp' WHERE id = 21;
UPDATE extras SET layer_url = 'assets/img/layers/e1.webp' WHERE id = 1;
UPDATE extras SET layer_url = 'assets/img/layers/e2.webp' WHERE id = 2;
UPDATE extras SET layer_url = 'assets/img/layers/e3.webp' WHERE id = 3;
UPDATE extras SET layer_url = 'assets/img/layers/e4.webp' WHERE id = 4;
