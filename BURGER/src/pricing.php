<?php
/**
 * Walidacja konfiguracji burgera i wyliczenie ceny PO STRONIE SERWERA.
 *
 * Najważniejsza zasada: serwer nie wierzy przeglądarce. Klient wysyła tylko
 * CO wybrał (kod rozmiaru, id produktów w każdej kategorii, kody dodatków).
 * Ceny, nazwy, kcal i alergeny serwer bierze z bazy. Nawet jeśli ktoś dopisze
 * do żądania "price": 0.01, to pole zostanie zignorowane.
 *
 * Zasady biznesowe (liczby z tabel sizes i categories):
 *  - rozmiar Single / Double / Triple = 1 / 2 / 3 kotlety,
 *  - bułka: dokładnie 1, mięso: dokładnie tyle kotletów, ile ma rozmiar
 *    (kotlety mogą się powtarzać, np. podwójna wołowina),
 *  - ser: 0–1, warzywa: 0–3 różne, sosy: 0–2 różne,
 *  - produkt musi należeć do właściwej kategorii, być aktywny i dostępny,
 *  - dodatki płatne (bekon, jajko…): każdy najwyżej raz,
 *  - cena = cena rozmiaru + suma cen wybranych dodatków.
 *
 * Wywołuje: public/api/orders.php
 */

declare(strict_types=1);

require_once __DIR__ . '/errors.php';
require_once __DIR__ . '/request.php';

/** Komunikaty dla kategorii, gdy liczba składników się nie zgadza. */
const CATEGORY_LABELS = [
    'bun'    => ['bułkę', 'bułki'],
    'patty'  => ['kotlet', 'kotlety'],
    'cheese' => ['ser', 'sery'],
    'veggie' => ['warzywo', 'warzywa'],
    'sauce'  => ['sos', 'sosy'],
];

/**
 * Sprawdza konfigurację i liczy cenę.
 *
 * $input – dane od klienta, np.:
 *   ["size" => "D",
 *    "choices" => ["bun" => [2], "patty" => [4, 4], "cheese" => [8], "veggie" => [11, 12], "sauce" => [17]],
 *    "extras" => ["bacon"]]
 *
 * Zwraca tablicę z rozmiarem, listą pozycji (ze slotami bun_1, patty_1…),
 * dodatkami, cenami, wartościami odżywczymi i alergenami.
 * Przy błędzie rzuca AppError z kodem dla frontendu.
 */
function price_order(PDO $pdo, array $input): array
{
    $size       = load_size($pdo, $input['size'] ?? null);
    $categories = load_categories($pdo);

    $choices = $input['choices'] ?? null;
    if (!is_array($choices) || array_is_list($choices) && $choices !== []) {
        throw new AppError('INVALID_CHOICES', 'Niepoprawny wybór składników.');
    }
    // Nieznane kategorie w żądaniu to błąd – nie chcemy po cichu ich pomijać.
    foreach (array_keys($choices) as $code) {
        if (!isset($categories[$code])) {
            throw new AppError('INVALID_CHOICES', 'Niepoprawny wybór składników.');
        }
    }

    // 1. Zbieramy, jaki produkt ma trafić do którego miejsca w burgerze ---
    $wanted = []; // slot => [id, kod kategorii], np. 'patty_2' => [4, 'patty']
    foreach ($categories as $code => $category) {
        $ids = $choices[$code] ?? [];
        if (!is_array($ids) || !array_is_list($ids)) {
            throw new AppError('INVALID_CHOICES', 'Niepoprawny wybór składników.');
        }

        [$min, $max] = $category['count_from_size']
            ? [$size['patties_count'], $size['patties_count']]
            : [$category['min_count'], $category['max_count']];
        $count = count($ids);
        if ($count < $min || $count > $max) {
            throw new AppError('INVALID_COUNT', count_message($code, $min, $max, $size));
        }

        $clean = [];
        foreach ($ids as $value) {
            $id = positive_int($value);
            if ($id === null) {
                throw new AppError('INVALID_CHOICES', 'Niepoprawny wybór składników.');
            }
            $clean[] = $id;
        }

        // Powtórzenia wolno tylko w mięsie (np. dwa kotlety wołowe).
        if (!$category['count_from_size'] && count(array_unique($clean)) !== count($clean)) {
            throw new AppError('DUPLICATE_PRODUCT', 'Ten sam składnik można wybrać tylko raz (wyjątek: kotlety).');
        }

        foreach ($clean as $index => $id) {
            $wanted[$code . '_' . ($index + 1)] = [$id, $code];
        }
    }

    // 2. Pobieramy wszystkie te produkty z bazy jednym zapytaniem ----------
    $products = load_products($pdo, array_values(array_unique(array_column($wanted, 0))));

    $items = [];
    foreach ($wanted as $slot => [$id, $code]) {
        $product = $products[$id] ?? null;
        if ($product === null) {
            throw new AppError('PRODUCT_NOT_FOUND', 'Wybrany składnik nie istnieje. Odśwież stronę.', 404);
        }
        if ($product['category_code'] !== $code) {
            throw new AppError('PRODUCT_WRONG_CATEGORY', "Składnik „{$product['name']}” nie pasuje do tego miejsca w burgerze.");
        }
        if (!$product['is_available']) {
            throw new AppError('PRODUCT_UNAVAILABLE', "„{$product['name']}” jest chwilowo niedostępne. Wybierz inny składnik.", 409);
        }

        $items[] = [
            'slot'       => $slot,
            'product_id' => $id,
            'name'       => $product['name'],
            'kcal'       => (float) $product['kcal'],
            'protein_g'  => (float) $product['protein_g'],
            'carbs_g'    => (float) $product['carbs_g'],
            'fat_g'      => (float) $product['fat_g'],
        ];
    }

    // 3. Dodatki płatne ------------------------------------------------------
    $extras = load_extras($pdo, $input['extras'] ?? []);

    // 4. Cena: liczymy w groszach (liczby całkowite), żeby uniknąć błędów zaokrągleń
    $sizeGrosze   = (int) round((float) $size['price'] * 100);
    $extrasGrosze = array_sum(array_map(fn ($e) => (int) round((float) $e['price'] * 100), $extras));

    // 5. Wartości odżywcze i alergeny (tak jak w podglądzie na stronie) ------
    $nutritionRows = array_merge($items, $extras);
    $nutrition = [];
    foreach (['kcal', 'protein_g', 'carbs_g', 'fat_g'] as $key) {
        $nutrition[$key] = round(array_sum(array_map(fn ($row) => (float) $row[$key], $nutritionRows)), 1);
    }

    return [
        'size' => [
            'id'            => (int) $size['id'],
            'code'          => $size['code'],
            'name'          => $size['name'],
            'patties_count' => $size['patties_count'],
        ],
        'items'        => $items,
        'extras'       => array_map(fn ($e) => [
            'id'    => (int) $e['id'],
            'code'  => $e['code'],
            'name'  => $e['name'],
            'price' => (float) $e['price'],
        ], $extras),
        'size_price'   => $sizeGrosze / 100.0,
        'extras_price' => $extrasGrosze / 100.0,
        'total_price'  => ($sizeGrosze + $extrasGrosze) / 100.0, // 100.0, żeby zawsze była liczba z groszami (31.0, nie 31)
        'nutrition'    => $nutrition,
        'allergens'    => load_allergens($pdo, array_column($items, 'product_id'), array_map(fn ($e) => (int) $e['id'], $extras)),
    ];
}

/** Czytelny komunikat, gdy liczba składników w kategorii jest zła. */
function count_message(string $code, int $min, int $max, array $size): string
{
    [$one, $many] = CATEGORY_LABELS[$code];
    if ($code === 'patty') {
        return $max === 1
            ? "Rozmiar {$size['name']} ma 1 kotlet – wybierz go."
            : "Rozmiar {$size['name']} ma {$max} kotlety – wybierz każdy z nich.";
    }
    if ($min === $max) {
        return "Wybierz {$one}.";
    }
    return "Możesz wybrać najwyżej {$max} " . ($max === 1 ? $one : $many) . '.';
}

/** Rozmiar po kodzie (S/D/T); tylko aktywne rozmiary. */
function load_size(PDO $pdo, mixed $code): array
{
    if (!is_string($code) || $code === '') {
        throw new AppError('INVALID_SIZE', 'Wybierz rozmiar burgera.');
    }
    $stmt = $pdo->prepare(
        'SELECT id, code, name, patties_count, price
           FROM sizes
          WHERE code = ? AND is_active = 1'
    );
    $stmt->execute([$code]);
    $size = $stmt->fetch();
    if (!$size) {
        throw new AppError('INVALID_SIZE', 'Taki rozmiar nie istnieje.');
    }
    $size['patties_count'] = (int) $size['patties_count'];
    return $size;
}

/** Kategorie z zasadami wyboru, w kolejności kroków: kod => kategoria. */
function load_categories(PDO $pdo): array
{
    $rows = $pdo->query(
        'SELECT code, name, position, min_count, max_count, count_from_size
           FROM categories
          ORDER BY position'
    )->fetchAll();

    $byCode = [];
    foreach ($rows as $row) {
        $row['min_count']       = (int) $row['min_count'];
        $row['max_count']       = (int) $row['max_count'];
        $row['count_from_size'] = (bool) $row['count_from_size'];
        $byCode[$row['code']]   = $row;
    }
    return $byCode;
}

/**
 * Produkty o podanych id razem z kodem kategorii.
 * Zwraca tablicę id => produkt. Ukryte produkty (is_active = 0) pomija,
 * więc dla klienta wyglądają tak, jakby nie istniały.
 */
function load_products(PDO $pdo, array $ids): array
{
    if ($ids === []) {
        return [];
    }
    // Tyle znaków zapytania, ile id: "?, ?, ?". Same id idą osobno do execute().
    $placeholders = implode(', ', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare(
        "SELECT p.id, p.name, p.kcal, p.protein_g, p.carbs_g, p.fat_g, p.is_available,
                c.code AS category_code
           FROM products p
           JOIN categories c ON c.id = p.category_id
          WHERE p.id IN ($placeholders) AND p.is_active = 1"
    );
    $stmt->execute($ids);

    $byId = [];
    foreach ($stmt->fetchAll() as $row) {
        $row['is_available'] = (bool) $row['is_available'];
        $byId[(int) $row['id']] = $row;
    }
    return $byId;
}

/**
 * Dodatki płatne po kodach (np. ["bacon", "egg"]). Każdy najwyżej raz.
 * Przerywa, gdy kod jest nieznany albo dodatek jest chwilowo niedostępny.
 */
function load_extras(PDO $pdo, mixed $codes): array
{
    if (!is_array($codes) || !array_is_list($codes)) {
        throw new AppError('INVALID_EXTRA', 'Niepoprawny wybór dodatków.');
    }
    if ($codes === []) {
        return [];
    }
    foreach ($codes as $code) {
        if (!is_string($code) || !preg_match('/^[a-z_]{1,30}$/', $code)) {
            throw new AppError('INVALID_EXTRA', 'Niepoprawny wybór dodatków.');
        }
    }
    if (count(array_unique($codes)) !== count($codes)) {
        throw new AppError('DUPLICATE_EXTRA', 'Każdy dodatek można wybrać tylko raz.');
    }

    $placeholders = implode(', ', array_fill(0, count($codes), '?'));
    $stmt = $pdo->prepare(
        "SELECT id, code, name, price, portion_g, kcal, protein_g, carbs_g, fat_g, is_available
           FROM extras
          WHERE code IN ($placeholders)
          ORDER BY id"
    );
    $stmt->execute($codes);
    $extras = $stmt->fetchAll();

    if (count($extras) !== count($codes)) {
        throw new AppError('INVALID_EXTRA', 'Wybrany dodatek nie istnieje. Odśwież stronę.');
    }
    foreach ($extras as $extra) {
        if (!$extra['is_available']) {
            throw new AppError('EXTRA_UNAVAILABLE', "Dodatek „{$extra['name']}” jest chwilowo niedostępny.", 409);
        }
    }
    return $extras;
}

/** Nazwy alergenów wybranych produktów i dodatków, bez powtórzeń. */
function load_allergens(PDO $pdo, array $productIds, array $extraIds): array
{
    $parts  = [];
    $params = [];

    if ($productIds !== []) {
        $placeholders = implode(', ', array_fill(0, count($productIds), '?'));
        $parts[] = "SELECT DISTINCT a.id, a.name FROM product_allergens pa
                      JOIN allergens a ON a.id = pa.allergen_id
                     WHERE pa.product_id IN ($placeholders)";
        array_push($params, ...$productIds);
    }
    if ($extraIds !== []) {
        $placeholders = implode(', ', array_fill(0, count($extraIds), '?'));
        $parts[] = "SELECT DISTINCT a.id, a.name FROM extra_allergens ea
                      JOIN allergens a ON a.id = ea.allergen_id
                     WHERE ea.extra_id IN ($placeholders)";
        array_push($params, ...$extraIds);
    }
    if ($parts === []) {
        return [];
    }

    // DISTINCT i UNION usuwają powtórzenia; sortujemy po id, czyli w kolejności z listy UE.
    $stmt = $pdo->prepare('SELECT id, name FROM (' . implode(' UNION ', $parts) . ') AS x ORDER BY id');
    $stmt->execute($params);
    return $stmt->fetchAll(PDO::FETCH_COLUMN, 1); // tylko kolumna name
}
