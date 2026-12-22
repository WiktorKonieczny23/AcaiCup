<?php
/**
 * POST /api/orders.php  – złożenie zamówienia przez klienta.
 *
 * Treść żądania (JSON):
 *   {"size": "D",
 *    "choices": {"bun": [2], "patty": [4, 4], "cheese": [8], "veggie": [11, 12], "sauce": [17]},
 *    "extras": ["bacon"], "payment_method": "cash"}
 *
 * Kolejność:
 *  1. price_order()      – walidacja składu i cena liczona z bazy (src/pricing.php),
 *  2. payment_gateway()  – czy wybrana płatność jest dostępna (src/payments/),
 *  3. reserve_order_slot(), create_order() – limit zamówień z adresu IP, potem zapis w jednej
 *                          transakcji z numerem do odbioru (src/orders.php),
 *  4. $gateway->start()  – rozpoczęcie płatności (przy kasie: nic do zrobienia).
 *
 * Odpowiedź 201: {"ok": true, "data": {"order_code": "BA-042", "total_price": 36.0, ...}}
 * Za dużo zamówień z jednego adresu IP: 429 TOO_MANY_ORDERS.
 * Płatność online (na razie wyłączona): 409 PAYMENT_UNAVAILABLE i zamówienie NIE jest zapisywane.
 */

declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';
require_once __DIR__ . '/../../src/pricing.php';
require_once __DIR__ . '/../../src/orders.php';
require_once __DIR__ . '/../../src/payments/payments.php';

require_method('POST');

$input = read_json_body();
$pdo = db();

// 1. Skład i cena – wszystko z bazy, nic z przeglądarki.
$priced = price_order($pdo, $input);

// 2. Płatność.
$gateway = payment_gateway($input['payment_method'] ?? null);
if (!$gateway->isAvailable()) {
    throw new AppError('PAYMENT_UNAVAILABLE', 'Płatność online będzie dostępna wkrótce. Wybierz płatność przy kasie.', 409);
}

// 3. Limit z jednego adresu IP i zapis. Liczą się tylko zamówienia, które naprawdę powstały.
$slotId = reserve_order_slot($pdo);
try {
    $order = create_order($pdo, $priced, $gateway->code());
} catch (Throwable $e) {
    release_order_slot($pdo, $slotId);
    throw $e;
}

// 4. Start płatności (dla Przelewy24 tu pojawi się adres bramki w redirect_url).
$payment = $gateway->start($order);

json_ok([
    'order_code'     => $order['order_code'],
    'status'         => 'new',
    'status_label'   => ORDER_STATUSES['new'],
    'total_price'    => $order['total_price'],
    'payment_method' => $gateway->code(),
    'payment_status' => $payment['payment_status'],
    'redirect_url'   => $payment['redirect_url'],
    'size'           => $priced['size']['code'],
    'items'          => array_map(fn ($item) => ['slot' => $item['slot'], 'name' => $item['name']], $priced['items']),
    'extras'         => array_column($priced['extras'], 'name'),
    'nutrition'      => $priced['nutrition'],
    'allergens'      => $priced['allergens'],
], 201);
