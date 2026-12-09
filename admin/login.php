<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';

start_session();

if (!empty($_SESSION['admin'])) {
    header('Location: index.php');
    exit;
}

$error = '';
$ip    = client_ip();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $login    = trim((string)($_POST['login'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    if (too_many_attempts($ip)) {
        $error = 'Слишком много попыток. Попробуйте через 15 минут.';
    } elseif ($login === ADMIN_LOGIN && check_password($password)) {
        session_regenerate_id(true);
        $_SESSION['admin'] = ADMIN_LOGIN;
        header('Location: index.php');
        exit;
    } else {
        register_attempt($ip);
        $error = 'Неверный e-mail или пароль.';
    }
}
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Вход — Диполь</title>
<link rel="stylesheet" href="assets/admin.css">
</head>
<body>
<div class="login-wrap">
  <div class="login">
    <div class="login__logo">ДИПОЛЬ</div>
    <div class="login__sub">Панель управления сайтом</div>

    <?php if ($error !== ''): ?>
      <div class="alert"><?= e($error) ?></div>
    <?php endif; ?>

    <form method="post" action="login.php" autocomplete="on">
      <div class="f">
        <label class="f__label" for="login">E-mail</label>
        <input class="f__input" id="login" name="login" type="email" placeholder="admin@dipol-perm.ru" required autofocus>
      </div>
      <div class="f">
        <label class="f__label" for="password">Пароль</label>
        <input class="f__input" id="password" name="password" type="password" placeholder="••••••••" required>
      </div>
      <button class="btn btn--primary btn--block" type="submit">Войти</button>
    </form>

    <div class="login__note">Доступ только для сотрудников. Если забыли пароль — обратитесь к администратору сайта.</div>
  </div>
</div>
</body>
</html>
