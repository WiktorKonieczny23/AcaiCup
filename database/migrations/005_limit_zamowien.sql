-- Migracja 005 (22.12.2026): limit zamówień z jednego adresu IP (U3).
-- Uruchom na istniejącej bazie (phpMyAdmin → baza srv131426_acai → SQL) po migracjach 001–004,
-- ZANIM wgrasz nowe pliki PHP. Stara wersja aplikacji działa z tą tabelą bez zmian.
-- Nowa instalacja (schema.sql + seed.sql) ma już tę zmianę.

SET NAMES utf8mb4;

-- Zamówienia z ostatniej godziny według adresu IP: limit w stałej ORDER_LIMIT_PER_IP (src/orders.php).
-- Starsze wiersze kasuje aplikacja przy kolejnym zamówieniu.
CREATE TABLE IF NOT EXISTS order_attempts (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ip          VARCHAR(45)  NOT NULL,   -- 45 znaków mieści też adres IPv6
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_order_attempts_ip (ip, created_at),
    INDEX idx_order_attempts_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
