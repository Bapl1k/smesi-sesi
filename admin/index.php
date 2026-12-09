<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require_login();

$items = load_all();
usort($items, static fn(array $a, array $b): int => strcmp((string)($b['date'] ?? ''), (string)($a['date'] ?? '')));

$saved   = isset($_GET['saved']);
$deleted = isset($_GET['deleted']);
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Новости — панель управления</title>
<link rel="stylesheet" href="assets/admin.css">
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="bar">
      <div class="brand">ДИПОЛЬ<span>Панель управления</span></div>
      <div class="user">
        <span><?= e(ADMIN_LOGIN) ?></span>
        <a class="btn btn--ghost btn--sm" href="../index.html" target="_blank" rel="noopener">На сайт</a>
        <a class="btn btn--ghost btn--sm" href="logout.php">Выйти</a>
      </div>
    </div>

    <div class="body">
      <?php if ($saved): ?><div class="flash">Новость сохранена.</div><?php endif; ?>
      <?php if ($deleted): ?><div class="flash">Новость удалена.</div><?php endif; ?>

      <div class="head">
        <h1 class="title">Новости</h1>
        <a class="btn btn--primary btn--sm" href="edit.php">+ Добавить новость</a>
      </div>

      <?php if (!$items): ?>
        <p class="empty">Пока нет ни одной новости. Нажмите «Добавить новость».</p>
      <?php else: ?>
        <table>
          <thead>
            <tr><th>Дата</th><th>Заголовок</th><th>Тег</th><th>Статус</th><th></th></tr>
          </thead>
          <tbody>
          <?php foreach ($items as $item): ?>
            <tr>
              <td><?= e(date('d.m.Y', strtotime((string)($item['date'] ?? 'now')))) ?></td>
              <td><?= e($item['title'] ?? '') ?></td>
              <td><?= e($item['tag'] ?? '') ?></td>
              <td>
                <?php if (($item['status'] ?? '') === 'published'): ?>
                  <span class="pill pill--ok">Опубликована</span>
                <?php else: ?>
                  <span class="pill pill--draft">Черновик</span>
                <?php endif; ?>
              </td>
              <td>
                <div class="actions">
                  <a class="btn btn--ghost btn--sm" href="edit.php?id=<?= e((string)($item['id'] ?? '')) ?>">Изменить</a>
                  <form method="post" action="save.php" onsubmit="return confirm('Удалить новость?');">
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="id" value="<?= e((string)($item['id'] ?? '')) ?>">
                    <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">
                    <button class="link-danger" type="submit">Удалить</button>
                  </form>
                </div>
              </td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      <?php endif; ?>
    </div>
  </div>
</div>
</body>
</html>
