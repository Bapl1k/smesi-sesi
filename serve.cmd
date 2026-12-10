@echo off
chcp 65001 >nul
title Сайт «Диполь» — локальный сервер
pushd "%~dp0"

rem Поднимает PHP-сервер и открывает сайт. Нужен для админки /admin/:
rem Live Server и npx serve PHP не выполняют.

set "PHP="
for %%P in (php.exe) do if not defined PHP set "PHP=%%~$PATH:P"
if not defined PHP if exist "C:\php\php.exe" set "PHP=C:\php\php.exe"
if not defined PHP if exist "C:\xampp\php\php.exe" set "PHP=C:\xampp\php\php.exe"

if not defined PHP (
  echo.
  echo PHP не найден.
  echo Поставьте PHP 8.1+ в C:\php — инструкция в tools\php-setup.md
  echo.
  pause
  exit /b 1
)

rem Без mbstring админка падает: проверяем и предупреждаем.
"%PHP%" -m | findstr /I /C:"mbstring" >nul
if errorlevel 1 (
  echo.
  echo ВНИМАНИЕ: у PHP не загружен mbstring — админка не запустится.
  echo Скопируйте tools\php.ini в папку с php.exe ^(рядом с php.exe^) и запустите снова.
  echo.
  pause
)

start "PHP Сервер" "%PHP%" -S 127.0.0.1:8000 -t "%CD%"
timeout /t 2 >nul
start "" http://127.0.0.1:8000/

echo.
echo Сайт:    http://127.0.0.1:8000/
echo Админка: http://127.0.0.1:8000/admin/
echo Логин:   указан в admin/config.php (ADMIN_LOGIN)
echo.
echo ВАЖНО: окно "PHP Сервер" не закрывать, пока смотришь сайт.
echo Закроешь — браузер скажет "отказано в подключении".
echo.
pause >nul
