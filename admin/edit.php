<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require_login();

$id    = (string)($_GET['id'] ?? '');
$items = load_all();
$item  = $id !== '' ? find_item($items, $id) : null;

if ($id !== '' && $item === null) {
    http_response_code(404);
    exit('Новость не найдена. <a href="index.php">Вернуться к списку</a>');
}

$isNew   = $item === null;
$title   = (string)($item['title'] ?? '');
$subtitle = (string)($item['subtitle'] ?? '');
$text    = (string)($item['text'] ?? '');
$tag     = (string)($item['tag'] ?? 'Сервис');
$date    = (string)($item['date'] ?? date('Y-m-d'));
$status  = (string)($item['status'] ?? 'draft');
$image   = (string)($item['image'] ?? '');
$images  = normalize_images($item ?? []);
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= $isNew ? 'Новая новость' : 'Редактирование новости' ?> — панель управления</title>
<link rel="stylesheet" href="assets/admin.css">
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="bar">
      <div class="brand">ДИПОЛЬ<span>Панель управления</span></div>
      <div class="user">
        <a class="btn btn--ghost btn--sm" href="index.php">← К списку</a>
        <a class="btn btn--ghost btn--sm" href="logout.php">Выйти</a>
      </div>
    </div>

    <form class="editor" method="post" action="save.php" enctype="multipart/form-data">
      <div class="editor__main">
        <h1 class="editor__title"><?= $isNew ? 'Новая новость' : 'Редактирование новости' ?></h1>

        <input type="hidden" name="action" value="save">
        <input type="hidden" name="id" value="<?= e($id) ?>">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">

        <div class="f">
          <label class="f__label" for="title">Заголовок</label>
          <input class="f__input" id="title" name="title" type="text" maxlength="80" required value="<?= e($title) ?>">
          <div class="f__hint">До 80 символов. Выводится на карточке и в списке.</div>
        </div>

        <div class="f">
          <label class="f__label" for="subtitle">Подзаголовок</label>
          <input class="f__input" id="subtitle" name="subtitle" type="text" maxlength="160" value="<?= e($subtitle) ?>">
          <div class="f__hint">До 160 символов. Короткий анонс под заголовком.</div>
        </div>

        <div class="f">
          <label class="f__label" for="text">Текст новости</label>
          <textarea class="f__area" id="text" name="text" rows="10"><?= e($text) ?></textarea>
          <div class="f__hint">Абзацы разделяйте пустой строкой. Ссылки можно вставлять как обычный текст.</div>
        </div>
      </div>

      <div class="editor__side">
        <div class="f">
          <label class="f__label">Фото</label>

          <?php foreach ($images as $img): ?>
            <div class="current" data-photo-card>
              <img src="../<?= e($img) ?>" alt="">
              <button class="current__del" type="button" data-photo-remove="<?= e($img) ?>" aria-label="Удалить фото" title="Удалить фото">×</button>
            </div>
          <?php endforeach; ?>

          <div class="drop">
            <input type="file" id="images" name="images[]" accept="image/jpeg,image/png,image/webp" multiple>
            <b>Перетащите фото или нажмите</b>
            <span>JPG, PNG, WebP до 2 МБ</span>
          </div>
        </div>

        <div class="f">
          <label class="f__label" for="tag">Тег</label>
          <input class="f__input" id="tag" name="tag" type="text" list="tag-list" maxlength="24" value="<?= e($tag) ?>" placeholder="Например: График">
          <datalist id="tag-list">
            <?php foreach (TAGS as $t): ?><option value="<?= e($t) ?>"></option><?php endforeach; ?>
          </datalist>
        </div>

        <div class="f">
          <label class="f__label" for="date">Дата публикации</label>
          <input class="f__input" id="date" name="date" type="date" required value="<?= e($date) ?>">
        </div>

        <label class="switch">
          <input type="checkbox" name="published" value="1"<?= $status === 'published' ? ' checked' : '' ?>>
          Опубликовать сразу
        </label>

        <div class="side-actions">
          <button class="btn btn--ghost btn--block" type="button" data-pf-open>Предпросмотр</button>
          <button class="btn btn--primary btn--block" type="submit">Сохранить</button>
          <a class="btn btn--ghost btn--block" href="index.php">Отмена</a>
        </div>
      </div>
          <div data-photo-removed></div>
    </form>
  </div>
</div>

<div class="pf" id="pf" hidden>
  <div class="pf__box">
    <p class="pf__label">Предпросмотр карточки</p>

    <article class="pf__card">
      <div class="pf__media" id="pf-media"><?php if ($images): ?><img class="pf__photo" src="../<?= e($images[0]) ?>" alt=""><?php endif; ?></div>
      <div class="pf__body">
        <span class="pf__tag" id="pf-tag"></span>
        <p class="pf__date" id="pf-date"></p>
        <h3 class="pf__title" id="pf-title"></h3>
        <p class="pf__text" id="pf-subtitle"></p>
        <p class="pf__text" id="pf-text"></p>
      </div>
    </article>

    <button class="btn btn--ghost" type="button" data-pf-close>Закрыть</button>
  </div>
</div>

<script src="assets/preview.js"></script>
<script src="assets/photos.js"></script>
</body>
</html>
