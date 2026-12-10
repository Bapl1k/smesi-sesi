<?php
declare(strict_types=1);

/**
 * Настройки админки.
 * Логин заказчика: jsproject430@gmail.com (пароль — PBKDF2-хэш ниже).
 * Пароль хранится в виде PBKDF2-хэша, поменять — см. README.
 */

const ADMIN_LOGIN      = 'jsproject430@gmail.com';
const ADMIN_SALT       = 'D1pol_Salt_2026';
const ADMIN_HASH       = 'dba377d31f83ad8beb2abb49755bf2e41b3e70c3711ec377df7646a2d79d695a';
const ADMIN_ITERATIONS = 120000;

const NEWS_ALL_FILE    = __DIR__ . '/data/news.json';          // все новости, включая черновики (закрыт .htaccess)
const NEWS_PUBLIC_FILE = __DIR__ . '/../data/news.json';       // только опубликованные, читает сайт
const ATTEMPTS_FILE    = __DIR__ . '/data/attempts.json';

const UPLOAD_DIR  = __DIR__ . '/../uploads/news';
const UPLOAD_URL  = 'uploads/news';
const MAX_UPLOAD  = 2097152; // 2 МБ на файл
const MAX_IMAGES  = 5;       // сколько фото можно приложить к новости // 2 МБ

const TAGS = ['График', 'Советы', 'Сервис', 'Акции'];
