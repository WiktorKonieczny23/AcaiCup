<?php
/**
 * Kopia zapasowa bazy aplikacji (P3) – uruchamiana z crona DirectAdmin.
 *
 * Leży w <katalog domeny>/scripts/backup.php, obok public_html (poza document root).
 * Dane logowania bierze z ../config/config.php (ten sam użytkownik co aplikacja,
 * wystarczy mu SELECT), więc żadne hasło nie trafia do crona ani do tego pliku.
 * Nie używa exec()/mysqldump – na hostingu współdzielonym bywają wyłączone.
 *
 * Wynik: ../backups/<baza>-RRRRMMDD-GGMMSS.sql.gz (uprawnienia 600), trzymane 14 dni.
 * Cron (DirectAdmin → Zadania cron), np. codziennie 3:15:
 *   /usr/local/php83/bin/php /home/srv131426/domains/acai.mikawi.pl/scripts/backup.php
 */

declare(strict_types=1);

const KEEP_DAYS = 14;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$root = dirname(__DIR__);
$config = require $root . '/config/config.php';
$db = $config['db'];
$dir = $root . '/backups';

if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
    fwrite(STDERR, "Brak katalogu $dir\n");
    exit(1);
}

$pdo = new PDO(
    sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $db['host'], $db['port'], $db['name']),
    $db['user'],
    $db['pass'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_NUM]
);
$pdo->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');

$file = sprintf('%s/%s-%s.sql.gz', $dir, $db['name'], date('Ymd-His'));
$tmp = $file . '.part';
$gz = gzopen($tmp, 'wb6');
if ($gz === false) {
    fwrite(STDERR, "Nie mogę zapisać $tmp\n");
    exit(1);
}
chmod($tmp, 0600);

gzwrite($gz, sprintf("-- Kopia %s, %s\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n\n", $db['name'], date('c')));

$tables = $pdo->query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")->fetchAll();
foreach ($tables as [$table]) {
    $quoted = '`' . str_replace('`', '``', $table) . '`';
    $create = $pdo->query("SHOW CREATE TABLE $quoted")->fetch()[1];
    gzwrite($gz, "DROP TABLE IF EXISTS $quoted;\n$create;\n\n");

    $rows = $pdo->query("SELECT * FROM $quoted");
    while (($row = $rows->fetch()) !== false) {
        $values = array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string) $v), $row);
        gzwrite($gz, "INSERT INTO $quoted VALUES (" . implode(',', $values) . ");\n");
    }
    gzwrite($gz, "\n");
}

gzwrite($gz, "SET FOREIGN_KEY_CHECKS=1;\n");
gzclose($gz);
$pdo->exec('COMMIT');
rename($tmp, $file);

// Rotacja: usuń kopie starsze niż KEEP_DAYS dni (tylko pliki tej bazy).
foreach (glob($dir . '/' . $db['name'] . '-*.sql.gz') ?: [] as $old) {
    if (filemtime($old) < time() - KEEP_DAYS * 86400) {
        unlink($old);
    }
}

echo date('c') . " OK $file (" . count($tables) . " tabel)\n";
