<?php
declare(strict_types=1);

/**
 * Настройки админки.
 * Логин и пароль по умолчанию: admin@dipol-perm.ru / dipol2026
 * Пароль хранится в виде PBKDF2-хэша, поменять — см. README.
 */

const ADMIN_LOGIN      = 'admin@dipol-perm.ru';
const ADMIN_SALT       = 'D1pol_Salt_2026';
const ADMIN_HASH       = '56d44c8b019674883a94e08417e89918bec32a766e592fac631ae45232b40de8';
const ADMIN_ITERATIONS = 120000;

const NEWS_ALL_FILE    = __DIR__ . '/data/news.json';          // все новости, включая черновики (закрыт .htaccess)
const NEWS_PUBLIC_FILE = __DIR__ . '/../data/news.json';       // только опубликованные, читает сайт
const ATTEMPTS_FILE    = __DIR__ . '/data/attempts.json';

const UPLOAD_DIR  = __DIR__ . '/../uploads/news';
const UPLOAD_URL  = 'uploads/news';
const MAX_UPLOAD  = 2097152; // 2 МБ

const TAGS = ['График', 'Советы', 'Сервис', 'Акции'];
