# Smesi Sesi

Учебный проект команды: статический сайт на **HTML + CSS + JavaScript**.
Без сборки, без фреймворков и без зависимостей — открывается прямо в браузере.

## Структура проекта

```
index.html               главная страница
css/style.css            все стили
js/main.js               весь JavaScript
assets/                  картинки, иконки, шрифты
.github/                 шаблон pull request
CONTRIBUTING.md          правила работы в команде
```

## Как запустить локально

Вариант 1 — просто открыть `index.html` двойным кликом.

Вариант 2 — через локальный сервер (нужен, если появятся `fetch`, ES-модули или картинки с относительными путями):

```bash
npx serve .
# или
python -m http.server 8000
```

Вариант 3 — VS Code + расширение **Live Server** → кнопка «Go Live».

## Работа в команде

`main` — стабильная ветка. Прямо в неё не пушим: каждая задача делается в своей ветке и попадает в `main` через pull request.

```bash
git switch main
git pull
git switch -c feature/short-name   # или fix/, docs/, chore/
# ... правки ...
git add .
git commit -m "feat: добавил шапку сайта"
git push -u origin feature/short-name
```

Дальше на GitHub → **Compare & pull request** → ревью хотя бы от одного участника → **Squash and merge**.

Префиксы коммитов: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `chore:`.

Подробнее — в [CONTRIBUTING.md](CONTRIBUTING.md).

## Первый пуш в GitHub

1. Создать **пустой** репозиторий: [github.com/new](https://github.com/new), имя `smesi-sesi`, видимость Private, галочки README/.gitignore/license **не ставить**.
2. Привязать и запушить:

```bash
git remote add origin https://github.com/ВАШ_ЛОГИН/smesi-sesi.git
git push -u origin main
```

Пароль от GitHub по HTTPS не подойдёт — нужен Personal Access Token ([Settings → Developer settings → Tokens](https://github.com/settings/tokens), галочка `repo`) либо GitHub Desktop / SSH-ключ.

## Доступ для команды

- Репозиторий на личном аккаунте: **Settings → Collaborators → Add people**.
- Репозиторий в организации (лучше для команды): **Teams** → команда → **Add repository**, роль Write.
- Защита `main`: **Settings → Branches → Add branch protection rule** → *Require a pull request before merging* + *Require approvals: 1*.

## Публикация сайта (бесплатно)

**Settings → Pages → Source: Deploy from a branch → main / (root)**.
Через минуту сайт доступен по адресу `https://ВАШ_ЛОГИН.github.io/smesi-sesi/`.

## Что дальше

- [ ] Придумать название/логотип и описание проекта в `README.md`
- [ ] Разложить задачи по Issues и назначить ответственных
- [ ] Договориться о стиле кода: 2 пробела, имена классов в kebab-case
