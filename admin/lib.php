<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function start_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => !empty($_SERVER['HTTPS']),
        ]);
        session_start();
    }
}

function e($value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function is_logged(): bool
{
    start_session();
    return !empty($_SESSION['admin']);
}

function require_login(): void
{
    if (!is_logged()) {
        header('Location: login.php');
        exit;
    }
}

function csrf_token(): string
{
    start_session();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function csrf_ok(): bool
{
    start_session();
    return isset($_POST['csrf'], $_SESSION['csrf'])
        && hash_equals((string)$_SESSION['csrf'], (string)$_POST['csrf']);
}

function load_all(): array
{
    if (!is_file(NEWS_ALL_FILE)) {
        return [];
    }
    $data = json_decode((string)file_get_contents(NEWS_ALL_FILE), true);
    return is_array($data) ? $data : [];
}

function save_all(array $items): void
{
    $items = array_values($items);
    $json  = json_encode($items, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    $tmp   = NEWS_ALL_FILE . '.tmp';
    if (file_put_contents($tmp, $json, LOCK_EX) === false) {
        throw new RuntimeException('Не удалось записать файл новостей.');
    }
    rename($tmp, NEWS_ALL_FILE);
    publish_public($items);
}

function publish_public(array $items): void
{
    $published = array_values(array_filter(
        $items,
        static fn(array $i): bool => ($i['status'] ?? '') === 'published'
    ));

    usort($published, static fn(array $a, array $b): int => strcmp((string)($b['date'] ?? ''), (string)($a['date'] ?? '')));

    $public = array_map(static fn(array $i): array => [
        'id'       => $i['id'] ?? '',
        'title'    => $i['title'] ?? '',
        'subtitle' => $i['subtitle'] ?? '',
        'text'     => $i['text'] ?? '',
        'tag'      => $i['tag'] ?? '',
        'date'     => $i['date'] ?? '',
        'image'    => $i['image'] ?? '',
        'images'   => normalize_images($i),
    ], $published);

    $dir = dirname(NEWS_PUBLIC_FILE);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    file_put_contents(
        NEWS_PUBLIC_FILE,
        json_encode($public, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
        LOCK_EX
    );
}

function find_item(array $items, string $id): ?array
{
    foreach ($items as $item) {
        if (($item['id'] ?? '') === $id) {
            return $item;
        }
    }
    return null;
}

function new_id(): string
{
    return 'n_' . date('Ymd_His') . '_' . bin2hex(random_bytes(3));
}

function client_ip(): string
{
    return (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

function too_many_attempts(string $ip): bool
{
    $data = is_file(ATTEMPTS_FILE)
        ? json_decode((string)file_get_contents(ATTEMPTS_FILE), true)
        : [];
    if (!is_array($data)) {
        $data = [];
    }
    $now  = time();
    $list = array_values(array_filter(
        (array)($data[$ip] ?? []),
        static fn($t): bool => (int)$t > $now - 900
    ));
    $data[$ip] = $list;
    file_put_contents(ATTEMPTS_FILE, json_encode($data), LOCK_EX);
    return count($list) >= 5;
}

function register_attempt(string $ip): void
{
    $data = is_file(ATTEMPTS_FILE)
        ? json_decode((string)file_get_contents(ATTEMPTS_FILE), true)
        : [];
    if (!is_array($data)) {
        $data = [];
    }
    $data[$ip][] = time();
    file_put_contents(ATTEMPTS_FILE, json_encode($data), LOCK_EX);
}

function check_password(string $password): bool
{
    /* hash_pbkdf2(..., 32) без raw_output возвращает 32 hex-символа (16 байт),
       а в конфиге лежит 32-байтовый хэш в hex (64 символа). Берём raw и кодируем сами. */
    $hash = bin2hex(hash_pbkdf2('sha256', $password, ADMIN_SALT, ADMIN_ITERATIONS, 32, true));
    return hash_equals(ADMIN_HASH, $hash);
}

/**
 * @return string|null путь к загруженному файлу относительно корня сайта
 */
function handle_upload(array $file): ?string
{
    $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($error === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    if ($error !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Ошибка загрузки файла.');
    }
    if (($file['size'] ?? 0) > MAX_UPLOAD) {
        throw new RuntimeException('Файл больше 2 МБ.');
    }

    $info = @getimagesize((string)$file['tmp_name']);
    $types = [
        IMAGETYPE_JPEG => 'jpg',
        IMAGETYPE_PNG  => 'png',
        IMAGETYPE_WEBP => 'webp',
    ];
    if (!$info || !isset($types[$info[2]])) {
        throw new RuntimeException('Поддерживаются только JPG, PNG и WebP.');
    }

    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0755, true);
    }
    $name = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $types[$info[2]];
    if (!move_uploaded_file((string)$file['tmp_name'], UPLOAD_DIR . '/' . $name)) {
        throw new RuntimeException('Не удалось сохранить файл.');
    }
    return UPLOAD_URL . '/' . $name;
}

function valid_date(string $date): bool
{
    $d = DateTime::createFromFormat('Y-m-d', $date);
    return $d !== false && $d->format('Y-m-d') === $date;
}

/**
 * Список фото новости. Новое поле images[], старое одиночное image — для совместимости.
 *
 * @return string[]
 */
function normalize_images(array $item): array
{
    $images = $item['images'] ?? [];
    if (!is_array($images)) {
        $images = [];
    }
    $images = array_values(array_filter(array_map('strval', $images), static fn(string $s): bool => $s !== ''));

    if (!$images && !empty($item['image'])) {
        $images = [(string)$item['image']];
    }

    return $images;
}

/** Удаляет файл из uploads, только если путь действительно ведёт туда. */
function delete_upload(string $path): void
{
    $prefix = UPLOAD_URL . '/';
    if (strncmp($path, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $file = dirname(UPLOAD_DIR) . '/' . basename(UPLOAD_DIR) . '/' . basename($path);
    if (is_file($file)) {
        @unlink($file);
    }
}

/**
 * Итоговый список фото: оставляем прежние минус удалённые, добавляем новые,
 * больше MAX_IMAGES не берём.
 *
 * @param string[] $remove
 * @param string[] $uploaded
 * @return string[]
 */
function merge_images(array $item, array $remove, array $uploaded): array
{
    $remove = array_map('strval', $remove);
    $final  = [];

    foreach (normalize_images($item) as $path) {
        if (in_array($path, $remove, true)) {
            delete_upload($path);
            continue;
        }
        $final[] = $path;
    }

    foreach ($uploaded as $path) {
        if (count($final) >= MAX_IMAGES) {
            break;
        }
        $final[] = $path;
    }

    return array_slice($final, 0, MAX_IMAGES);
}

/**
 * Загрузка нескольких файлов из поля images[].
 *
 * @return string[] пути относительно корня сайта
 */
function handle_uploads(array $files): array
{
    $names = $files['name'] ?? null;
    if ($names === null) {
        return [];
    }

    if (!is_array($names)) {
        $single = handle_upload($files);
        return $single === null ? [] : [$single];
    }

    $result = [];
    foreach ($names as $index => $name) {
        if (count($result) >= MAX_IMAGES) {
            break;
        }
        $file = [
            'name'     => $name,
            'type'     => $files['type'][$index] ?? '',
            'tmp_name' => $files['tmp_name'][$index] ?? '',
            'error'    => $files['error'][$index] ?? UPLOAD_ERR_NO_FILE,
            'size'     => $files['size'][$index] ?? 0,
        ];
        $path = handle_upload($file);
        if ($path !== null) {
            $result[] = $path;
        }
    }

    return $result;
}
