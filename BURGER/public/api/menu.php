<?php
/**
 * GET /api/menu.php
 *
 * Zwraca wszystko, czego konfigurator potrzebuje do zbudowania ekranów:
 * rozmiary z cenami, kategorie składników z zasadami wyboru i produktami
 * oraz płatne dodatki.
 * Produkty niedostępne (is_available = 0) są w odpowiedzi z "available": false,
 * żeby frontend mógł je wyszarzyć. Produkty ukryte (is_active = 0) są pomijane.
 *
 * Każdy produkt ma pole "image" ({url, author, source}) albo null
 * oraz "layer" ({url, top}) – wycięte zdjęcie do podglądu burgera – albo null.
 *
 * Format odpowiedzi opisuje kontrakt API (docs/projekt.md) oraz
 * plik public/assets/js/mock-menu.json (ten sam kształt danych).
 */

declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

require_method('GET');

/**
 * Zdjęcie produktu dla frontendu albo null, gdy produkt nie ma zdjęcia
 * (wtedy konfigurator użyje samego koloru).
 * url    – adres zdjęcia (Pexels) lub ścieżka do pliku w public/
 * author – autor do podpisu, source – strona zdjęcia
 */
function photo_info(array $row): ?array
{
    if (empty($row['image_url'])) {
        return null;
    }
    return [
        'url'    => $row['image_url'],
        'author' => $row['image_author'],
        'source' => $row['image_source'],
    ];
}

/**
 * Wycięte zdjęcie składnika (przezroczyste tło) do podglądu burgera albo null.
 * url – warstwa (dla bułki: dolna połówka), top – górna połówka bułki.
 */
function layer_info(array $row): ?array
{
    if (empty($row['layer_url'])) {
        return null;
    }
    return [
        'url' => $row['layer_url'],
        'top' => $row['layer_top_url'] ?? null,
    ];
}

// Błędy bazy łapie wspólna obsługa błędów (src/errors.php): klient dostaje
// ogólny komunikat, a szczegóły trafiają do logs/app.log.
$pdo = db();

// 1. Rozmiary ----------------------------------------------------------
$sizes = [];
$rows = $pdo->query(
    'SELECT code, name, patties_count, price
       FROM sizes
      WHERE is_active = 1
      ORDER BY patties_count'
)->fetchAll();

foreach ($rows as $row) {
    $sizes[] = [
        'code'    => $row['code'],
        'name'    => $row['name'],
        'patties' => (int) $row['patties_count'],
        'price'   => (float) $row['price'],
    ];
}

// 2. Alergeny wszystkich produktów jednym zapytaniem -------------------
$allergensByProduct = [];
$rows = $pdo->query(
    'SELECT pa.product_id, a.name
       FROM product_allergens pa
       JOIN allergens a ON a.id = pa.allergen_id
      ORDER BY a.id'
)->fetchAll();

foreach ($rows as $row) {
    $allergensByProduct[(int) $row['product_id']][] = $row['name'];
}

// 3. Kategorie (z zasadami wyboru) i produkty ----------------------------
$rows = $pdo->query(
    'SELECT c.id AS category_id, c.code AS category_code, c.name AS category_name, c.position,
            c.min_count, c.max_count, c.count_from_size,
            p.id, p.name, p.color_hex, p.portion_g, p.kcal,
            p.protein_g, p.carbs_g, p.fat_g, p.image_url, p.image_author, p.image_source,
            p.layer_url, p.layer_top_url,
            p.is_available
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
      ORDER BY c.position, p.id'
)->fetchAll();

$categories = []; // klucz: kod kategorii

foreach ($rows as $row) {
    $code = $row['category_code'];

    // Utwórz grupę kategorii przy pierwszym wierszu danej kategorii.
    if (!isset($categories[$code])) {
        $categories[$code] = [
            'code'            => $code,
            'category_id'     => (int) $row['category_id'],
            'name'            => $row['category_name'],
            'position'        => (int) $row['position'],
            'min'             => (int) $row['min_count'],
            'max'             => (int) $row['max_count'],
            'count_from_size' => (bool) $row['count_from_size'],
            'products'        => [],
        ];
    }

    if ($row['id'] === null) {
        continue; // kategoria bez produktów
    }

    $categories[$code]['products'][] = [
        'id'        => (int) $row['id'],
        'name'      => $row['name'],
        'color'     => $row['color_hex'],
        'portion_g' => (int) $row['portion_g'],
        'kcal'      => (float) $row['kcal'],
        'protein_g' => (float) $row['protein_g'],
        'carbs_g'   => (float) $row['carbs_g'],
        'fat_g'     => (float) $row['fat_g'],
        'allergens' => $allergensByProduct[(int) $row['id']] ?? [],
        'image'     => photo_info($row),
        'layer'     => layer_info($row),
        'available' => (bool) $row['is_available'],
    ];
}

// 4. Dodatki płatne ------------------------------------------------------
$rows = $pdo->query(
    'SELECT e.id, e.code, e.name, e.color_hex, e.price, e.portion_g, e.kcal, e.protein_g, e.carbs_g,
            e.fat_g, e.image_url, e.image_author, e.image_source, e.layer_url, e.is_available,
            GROUP_CONCAT(a.name ORDER BY a.id SEPARATOR "|") AS allergens
       FROM extras e
       LEFT JOIN extra_allergens ea ON ea.extra_id = e.id
       LEFT JOIN allergens a ON a.id = ea.allergen_id
      GROUP BY e.id
      ORDER BY e.id'
)->fetchAll();

$extras = array_map(fn ($e) => [
    'id'        => (int) $e['id'],
    'code'      => $e['code'],
    'name'      => $e['name'],
    'color'     => $e['color_hex'],
    'price'     => (float) $e['price'],
    'portion_g' => (int) $e['portion_g'],
    'kcal'      => (float) $e['kcal'],
    'protein_g' => (float) $e['protein_g'],
    'carbs_g'   => (float) $e['carbs_g'],
    'fat_g'     => (float) $e['fat_g'],
    'allergens' => $e['allergens'] ? explode('|', $e['allergens']) : [],
    'image'     => photo_info($e),
    'layer'     => layer_info($e),
    'available' => (bool) $e['is_available'],
], $rows);

json_ok([
    'currency'   => 'PLN',
    'sizes'      => $sizes,
    'categories' => array_values($categories),
    'extras'     => $extras,
]);
