-- =====================================================================
-- Burger Builder – schemat bazy danych (MySQL 8 / MariaDB 10.4+)
-- Uruchom najpierw ten plik, potem seed.sql.
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS order_attempts;
DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS order_status_log;
DROP TABLE IF EXISTS order_extras;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS extra_allergens;
DROP TABLE IF EXISTS extras;
DROP TABLE IF EXISTS product_allergens;
DROP TABLE IF EXISTS allergens;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS sizes;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Rozmiary burgera: Single (1 kotlet), Double (2), Triple (3).
-- Cena bazowa zależy od rozmiaru; zmienia ją kierownik.
-- ---------------------------------------------------------------------
CREATE TABLE sizes (
    id             TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code           CHAR(1)          NOT NULL,
    name           VARCHAR(30)      NOT NULL,
    patties_count  TINYINT UNSIGNED NOT NULL,
    price          DECIMAL(6,2)     NOT NULL,
    is_active      BOOLEAN          NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_sizes_code UNIQUE (code),
    CONSTRAINT chk_sizes_price   CHECK (price >= 0),
    CONSTRAINT chk_sizes_patties CHECK (patties_count BETWEEN 1 AND 3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Kategorie są stałe (ustalenie zespołu). position = kolejność kroków
-- i kolejność na rysunku od dołu (bułka dolna, mięso, ser, warzywa, sos).
-- Ile składników z kategorii wybiera klient:
--   min_count / max_count, a dla mięsa: count_from_size = 1, czyli
--   dokładnie tyle kotletów, ile ma rozmiar (kotlety mogą się powtarzać).
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id               TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code             ENUM('bun', 'patty', 'cheese', 'veggie', 'sauce') NOT NULL,
    name             VARCHAR(50)      NOT NULL,
    position         TINYINT UNSIGNED NOT NULL,
    min_count        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    max_count        TINYINT UNSIGNED NOT NULL DEFAULT 1,
    count_from_size  BOOLEAN          NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_categories_code UNIQUE (code),
    CONSTRAINT uq_categories_position UNIQUE (position),
    CONSTRAINT chk_categories_counts CHECK (min_count <= max_count)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Produkty (składniki). Wartości odżywcze na jedną porcję (portion_g).
-- is_available – przełącza pracownik, gdy produktu zabraknie.
-- is_active    – kierownik może ukryć produkt na stałe (zamiast DELETE).
-- ---------------------------------------------------------------------
CREATE TABLE products (
    id            SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id   TINYINT UNSIGNED NOT NULL,
    name          VARCHAR(60)      NOT NULL,
    color_hex     CHAR(7)          NOT NULL DEFAULT '#999999',
    portion_g     SMALLINT UNSIGNED NOT NULL,
    kcal          DECIMAL(6,1)     NOT NULL,
    protein_g     DECIMAL(5,1)     NOT NULL,
    carbs_g       DECIMAL(5,1)     NOT NULL,
    fat_g         DECIMAL(5,1)     NOT NULL,
    image_url     VARCHAR(255)     NULL,      -- zdjęcie składnika (tekstura warstwy); NULL = sam kolor
    image_author  VARCHAR(80)      NULL,      -- autor zdjęcia (podpis w stopce)
    image_source  VARCHAR(255)     NULL,      -- strona zdjęcia (Pexels / własne)
    layer_url     VARCHAR(255)     NULL,      -- wycięte zdjęcie do podglądu burgera (assets/img/layers/…), NULL = kształt zastępczy
    layer_top_url VARCHAR(255)     NULL,      -- tylko bułki: wycięta górna połówka
    is_available  BOOLEAN          NOT NULL DEFAULT TRUE,
    is_active     BOOLEAN          NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_products_category FOREIGN KEY (category_id)
        REFERENCES categories (id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT uq_products_category_name UNIQUE (category_id, name),
    CONSTRAINT chk_products_values CHECK (
        portion_g > 0 AND kcal >= 0 AND protein_g >= 0 AND carbs_g >= 0 AND fat_g >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 14 alergenów, które w UE trzeba oznaczać.
-- ---------------------------------------------------------------------
CREATE TABLE allergens (
    id    TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name  VARCHAR(60) NOT NULL,
    CONSTRAINT uq_allergens_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE product_allergens (
    product_id   SMALLINT UNSIGNED NOT NULL,
    allergen_id  TINYINT UNSIGNED  NOT NULL,
    PRIMARY KEY (product_id, allergen_id),
    CONSTRAINT fk_pa_product  FOREIGN KEY (product_id)  REFERENCES products (id)  ON DELETE CASCADE,
    CONSTRAINT fk_pa_allergen FOREIGN KEY (allergen_id) REFERENCES allergens (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Dodatki płatne osobno (bekon, jajko, awokado, krążki cebulowe).
-- Każdy dodatek klient może wybrać raz; cena dodatku dolicza się do rozmiaru.
-- ---------------------------------------------------------------------
CREATE TABLE extras (
    id            TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code          VARCHAR(30)      NOT NULL,
    name          VARCHAR(60)      NOT NULL,
    color_hex     CHAR(7)          NOT NULL DEFAULT '#999999',
    price         DECIMAL(6,2)     NOT NULL,
    portion_g     SMALLINT UNSIGNED NOT NULL,
    kcal          DECIMAL(6,1)     NOT NULL,
    protein_g     DECIMAL(5,1)     NOT NULL,
    carbs_g       DECIMAL(5,1)     NOT NULL,
    fat_g         DECIMAL(5,1)     NOT NULL,
    image_url     VARCHAR(255)     NULL,
    image_author  VARCHAR(80)      NULL,
    image_source  VARCHAR(255)     NULL,
    layer_url     VARCHAR(255)     NULL,      -- wycięte zdjęcie do podglądu burgera
    is_available  BOOLEAN          NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_extras_code UNIQUE (code),
    CONSTRAINT chk_extras_price CHECK (price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE extra_allergens (
    extra_id     TINYINT UNSIGNED NOT NULL,
    allergen_id  TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (extra_id, allergen_id),
    CONSTRAINT fk_ea_extra    FOREIGN KEY (extra_id)    REFERENCES extras (id)    ON DELETE CASCADE,
    CONSTRAINT fk_ea_allergen FOREIGN KEY (allergen_id) REFERENCES allergens (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Konta personelu: jedno pracownika, jedno kierownika.
-- Hasła wyłącznie jako wynik password_hash() w PHP.
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id              TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    login           VARCHAR(40)                   NOT NULL,
    password_hash   VARCHAR(255)                  NOT NULL,
    role            ENUM('employee', 'manager')   NOT NULL,
    is_active       BOOLEAN                       NOT NULL DEFAULT TRUE,
    last_login_at   DATETIME                      NULL,
    CONSTRAINT uq_users_login UNIQUE (login)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Zamówienia. Ceny zapisywane jako kopia z chwili zakupu,
-- żeby późniejsza zmiana cennika nie psuła historii.
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_code       VARCHAR(10)      NOT NULL,
    size_id          TINYINT UNSIGNED NOT NULL,
    size_price       DECIMAL(6,2)     NOT NULL,
    extras_price     DECIMAL(6,2)     NOT NULL DEFAULT 0,
    total_price      DECIMAL(7,2)     NOT NULL,
    payment_method   ENUM('cash', 'online')                              NOT NULL DEFAULT 'cash',
    payment_status   ENUM('pending', 'paid', 'failed')                   NOT NULL DEFAULT 'pending',
    status           ENUM('new', 'preparing', 'ready', 'collected', 'cancelled') NOT NULL DEFAULT 'new',
    created_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_orders_code UNIQUE (order_code),
    CONSTRAINT fk_orders_size FOREIGN KEY (size_id) REFERENCES sizes (id) ON DELETE RESTRICT,
    CONSTRAINT chk_orders_prices CHECK (size_price >= 0 AND extras_price >= 0 AND total_price >= 0),
    INDEX idx_orders_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Jeden wiersz = jeden składnik w konkretnym miejscu burgera:
-- bun_1, patty_1…patty_3, cheese_1, veggie_1…veggie_3, sauce_1…sauce_2.
-- UNIQUE(order_id, slot) pilnuje, że każde miejsce jest zajęte raz.
-- Ten sam kotlet może wystąpić kilka razy (podwójna wołowina), więc nie ma
-- UNIQUE na produkt – brak powtórzeń w warzywach i sosach sprawdza src/pricing.php.
CREATE TABLE order_items (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id      INT UNSIGNED      NOT NULL,
    product_id    SMALLINT UNSIGNED NOT NULL,
    product_name  VARCHAR(60)       NOT NULL,
    slot          VARCHAR(12)       NOT NULL,
    CONSTRAINT fk_items_order   FOREIGN KEY (order_id)   REFERENCES orders (id)   ON DELETE CASCADE,
    CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT uq_items_slot    UNIQUE (order_id, slot),
    CONSTRAINT chk_items_slot   CHECK (slot REGEXP '^(bun_1|patty_[1-3]|cheese_1|veggie_[1-3]|sauce_[1-2])$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Płatne dodatki w zamówieniu, z KOPIĄ nazwy i ceny. Każdy dodatek raz.
CREATE TABLE order_extras (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id     INT UNSIGNED     NOT NULL,
    extra_id     TINYINT UNSIGNED NOT NULL,
    extra_name   VARCHAR(60)      NOT NULL,
    extra_price  DECIMAL(6,2)     NOT NULL,
    CONSTRAINT fk_oe_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_oe_extra FOREIGN KEY (extra_id) REFERENCES extras (id) ON DELETE RESTRICT,
    CONSTRAINT uq_oe_extra UNIQUE (order_id, extra_id),
    CONSTRAINT chk_oe_price CHECK (extra_price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historia statusów: kto i kiedy zmienił status zamówienia.
-- Pierwszy wpis powstaje przy złożeniu zamówienia przez klienta:
-- old_status = NULL (wcześniej nie było statusu), user_id = NULL (klient jest anonimowy).
CREATE TABLE order_status_log (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id    INT UNSIGNED     NOT NULL,
    user_id     TINYINT UNSIGNED NULL,
    old_status  ENUM('new', 'preparing', 'ready', 'collected', 'cancelled') NULL,
    new_status  ENUM('new', 'preparing', 'ready', 'collected', 'cancelled') NOT NULL,
    changed_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_log_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_log_user  FOREIGN KEY (user_id)  REFERENCES users (id)  ON DELETE RESTRICT,
    INDEX idx_log_order (order_id, changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nieudane próby logowania. Logowanie jest blokowane po 5 nieudanych
-- próbach w ciągu 15 minut dla jednego loginu albo po 20 z jednego adresu IP.
CREATE TABLE login_attempts (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    login         VARCHAR(40)  NOT NULL,
    ip            VARCHAR(45)  NOT NULL,   -- 45 znaków mieści też adres IPv6
    attempted_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_attempts_login (login, attempted_at),
    INDEX idx_attempts_ip (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Zamówienia z ostatniej godziny według adresu IP: limit w stałej ORDER_LIMIT_PER_IP (src/orders.php).
-- Starsze wiersze kasuje aplikacja przy kolejnym zamówieniu.
CREATE TABLE order_attempts (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ip          VARCHAR(45)  NOT NULL,   -- 45 znaków mieści też adres IPv6
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_order_attempts_ip (ip, created_at),
    INDEX idx_order_attempts_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
