<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require_login();

function fail(string $message): void
{
    http_response_code(400);
    echo '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Ошибка</title>'
        . '<link rel="stylesheet" href="assets/admin.css"></head><body><div class="wrap"><div class="card"><div class="body">'
        . '<div class="alert">' . e($message) . '</div>'
        . '<p><a class="btn btn--ghost" href="javascript:history.back()">← Вернуться и исправить</a></p>'
        . '</div></div></div></body></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Метод не поддерживается.');
}

if (!csrf_ok()) {
    fail('Сессия устарела. Обновите страницу и попробуйте снова.');
}

$action = (string)($_POST['action'] ?? 'save');
$id     = (string)($_POST['id'] ?? '');
$items  = load_all();

if ($action === 'delete') {
    $items = array_values(array_filter($items, static fn(array $i): bool => ($i['id'] ?? '') !== $id));
    save_all($items);
    header('Location: index.php?deleted=1');
    exit;
}

$title    = trim((string)($_POST['title'] ?? ''));
$subtitle = trim((string)($_POST['subtitle'] ?? ''));
$text     = trim((string)($_POST['text'] ?? ''));
$tag      = (string)($_POST['tag'] ?? 'Сервис');
$date     = (string)($_POST['date'] ?? '');
$published = !empty($_POST['published']);

if ($title === '') {
    fail('Заполните заголовок новости.');
}
if (mb_strlen($title) > 80) {
    fail('Заголовок длиннее 80 символов.');
}
if (mb_strlen($subtitle) > 160) {
    fail('Подзаголовок длиннее 160 символов.');
}
if ($text === '') {
    fail('Добавьте текст новости.');
}
if (!valid_date($date)) {
    fail('Укажите корректную дату публикации.');
}
$tag = trim((string)preg_replace('/\s+/u', ' ', $tag));
if ($tag === '') {
    $tag = 'Сервис';
}
if (mb_strlen($tag) > 24) {
    $tag = mb_substr($tag, 0, 24);
}

$uploads = [];
try {
    $uploads = handle_uploads($_FILES['images'] ?? []);
} catch (RuntimeException $ex) {
    fail($ex->getMessage());
}

$now    = date('c');
$exists = find_item($items, $id);

if ($exists !== null) {
    foreach ($items as $index => $item) {
        if (($item['id'] ?? '') !== $id) {
            continue;
        }
        $items[$index]['title']      = $title;
        $items[$index]['subtitle']   = $subtitle;
        $items[$index]['text']       = $text;
        $items[$index]['tag']        = $tag;
        $items[$index]['date']       = $date;
        $items[$index]['status']     = $published ? 'published' : 'draft';
        $items[$index]['updated_at'] = $now;

        $final = merge_images($items[$index], (array)($_POST['remove_images'] ?? []), $uploads);
        $items[$index]['images'] = $final;
        $items[$index]['image']  = $final[0] ?? '';
        break;
    }
} else {
    $items[] = [
        'id'         => new_id(),
        'title'      => $title,
        'subtitle'   => $subtitle,
        'text'       => $text,
        'tag'        => $tag,
        'date'       => $date,
        'status'     => $published ? 'published' : 'draft',
        'images'     => $uploads,
        'image'      => $uploads[0] ?? '',
        'created_at' => $now,
        'updated_at' => $now,
    ];
}

save_all($items);

header('Location: index.php?saved=1');
exit;
