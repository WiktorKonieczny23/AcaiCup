<?php
/**
 * /api/admin/prices.php – ceny rozmiarów i dodatków płatnych.
 *
 * GET  – aktualne ceny.
 * POST – {"sizes": {"S": 24.00, "D": 31.00, "T": 37.00}, "extras": {"bacon": 5.00, "egg": 4.00}}
 *        Można wysłać tylko część, np. same "extras".
 * Dostęp: tylko kierownik (+ token CSRF przy zmianie).
 *
 * Złożone zamówienia mają własną kopię ceny (orders.size_price, order_extras.extra_price),
 * więc zmiana cennika nie zmienia historii ani podsumowania sprzedaży.
 */

declare(strict_types=1);

require __DIR__ . '/../../../src/bootstrap.php';
require_once __DIR__ . '/../../../src/auth.php';

require_role('manager');
$pdo = db();

/** Aktualny cennik w formacie odpowiedzi. */
function current_prices(PDO $pdo): array
{
    $sizes  = $pdo->query('SELECT code, name, patties_count, price FROM sizes ORDER BY patties_count')->fetchAll();
    $extras = $pdo->query('SELECT code, name, portion_g, price FROM extras ORDER BY id')->fetchAll();
    return [
        'sizes' => array_map(fn ($s) => [
            'code' => $s['code'], 'name' => $s['name'], 'patties' => (int) $s['patties_count'], 'price' => (float) $s['price'],
        ], $sizes),
        'extras' => array_map(fn ($e) => [
            'code' => $e['code'], 'name' => $e['name'], 'portion_g' => (int) $e['portion_g'], 'price' => (float) $e['price'],
        ], $extras),
    ];
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    json_ok(current_prices($pdo));
}

require_method('POST');
require_csrf();

$input = read_json_body();
$sizes = $input['sizes'] ?? [];
if (!is_array($sizes)) {
    throw new AppError('INVALID_PRICE', 'Niepoprawne ceny rozmiarów.');
}

// Najpierw sprawdzamy WSZYSTKO, potem zapisujemy – żeby nie zapisać połowy zmian.
$sizeCodes  = $pdo->query('SELECT code FROM sizes')->fetchAll(PDO::FETCH_COLUMN);
$extraCodes = $pdo->query('SELECT code FROM extras')->fetchAll(PDO::FETCH_COLUMN);

$sizeUpdates = [];
foreach ($sizes as $code => $value) {
    $price = money_value($value);
    if (!in_array($code, $sizeCodes, true) || $price === null) {
        throw new AppError('INVALID_PRICE', 'Cena rozmiaru musi być kwotą od 0,01 do 999,99 zł.');
    }
    $sizeUpdates[$code] = $price;
}

$extras = $input['extras'] ?? [];
if (!is_array($extras)) {
    throw new AppError('INVALID_PRICE', 'Niepoprawne ceny dodatków.');
}
$extraUpdates = [];
foreach ($extras as $code => $value) {
    $price = money_value($value);
    if (!in_array($code, $extraCodes, true) || $price === null) {
        throw new AppError('INVALID_PRICE', 'Cena dodatku musi być kwotą od 0,01 do 999,99 zł.');
    }
    $extraUpdates[$code] = $price;
}
if (!$sizeUpdates && !$extraUpdates) {
    throw new AppError('INVALID_PRICE', 'Nie podano żadnej ceny.');
}

$pdo->beginTransaction();
try {
    $update = $pdo->prepare('UPDATE sizes SET price = ? WHERE code = ?');
    foreach ($sizeUpdates as $code => $price) {
        $update->execute([$price, $code]);
    }
    $update = $pdo->prepare('UPDATE extras SET price = ? WHERE code = ?');
    foreach ($extraUpdates as $code => $price) {
        $update->execute([$price, $code]);
    }
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

json_ok(current_prices($pdo));
