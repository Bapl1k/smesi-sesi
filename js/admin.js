/* ==========================================================================
   admin.js — панель управления новостями

   Работает без сервера: новости редактируются в localStorage браузера.
   Заказчик видит свои изменения сразу, но другим посетителям они не видны —
   публичный список лежит в data/news.json. Для боевого сайта нужен бэкенд
   (этап WordPress) или PHP-админка.
   ========================================================================== */

(function () {
  "use strict";

  /* ВРЕМЕННО: логин и пароль подставлены для проверки.
     Заказчик пришлёт свои — заменить здесь (и больше нигде). */
  var ADMIN_LOGIN = "admin@dipol-perm.ru";
  var ADMIN_PASSWORD = "dipol2026";

  var SESSION_KEY = "dipol.admin";
  var STORAGE_KEY = "dipol.news";

  var TAGS = ["График", "Советы", "Сервис", "Акции"];

  var loginScreen = document.querySelector("[data-admin-login]");
  var loginForm = document.querySelector("[data-admin-form]");
  var loginError = document.querySelector("[data-admin-error]");
  var panel = document.querySelector("[data-admin-panel]");
  var rows = document.querySelector("[data-admin-rows]");
  var editor = document.querySelector("[data-admin-editor]");
  var editorTitle = document.querySelector("[data-admin-editor-title]");
  var form = document.querySelector("[data-admin-editor-form]");

  var news = [];
  var editingId = null;

  var read = function () {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      return Array.isArray(data) ? data : null;
    } catch (error) {
      return null;
    }
  };

  var save = function () {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(news));
  };

  var sortByDate = function () {
    news.sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
  };

  /* ---------- вход ---------- */

  var showPanel = function () {
    if (loginScreen) loginScreen.hidden = true;
    if (panel) panel.hidden = false;
  };

  var check = function (login, password) {
    return login.trim().toLowerCase() === ADMIN_LOGIN && password === ADMIN_PASSWORD;
  };

  if (window.sessionStorage.getItem(SESSION_KEY) === "1") showPanel();

  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var login = loginForm.querySelector('[name="login"]');
      var password = loginForm.querySelector('[name="password"]');

      if (check(login.value, password.value)) {
        window.sessionStorage.setItem(SESSION_KEY, "1");
        if (loginError) loginError.textContent = "";
        showPanel();
        load();
        return;
      }

      if (loginError) loginError.textContent = "Неверный логин или пароль";
      password.value = "";
      password.focus();
    });
  }

  var logout = document.querySelector("[data-admin-logout]");
  if (logout) {
    logout.addEventListener("click", function () {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.location.reload();
    });
  }

  /* ---------- данные ---------- */

  var load = function () {
    var local = read();
    if (local) {
      news = local;
      renderRows();
      return;
    }

    fetch("../data/news.json", { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (items) {
        news = items;
        renderRows();
      })
      .catch(function () {
        news = [];
        renderRows();
      });
  };

  /* ---------- таблица ---------- */

  var renderRows = function () {
    if (!rows) return;
    sortByDate();
    rows.innerHTML = "";

    if (!news.length) {
      var tr = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = 5;
      td.className = "admin-empty";
      td.textContent = "Новостей пока нет — нажмите «Добавить новость».";
      tr.appendChild(td);
      rows.appendChild(tr);
      return;
    }

    news.forEach(function (item) {
      var tr = document.createElement("tr");

      var date = document.createElement("td");
      date.textContent = item.date || "";
      tr.appendChild(date);

      var title = document.createElement("td");
      title.textContent = item.title || "";
      tr.appendChild(title);

      var tag = document.createElement("td");
      tag.textContent = item.tag || "";
      tr.appendChild(tag);

      var status = document.createElement("td");
      var badge = document.createElement("span");
      badge.className = "admin-status" + (item.published === false ? " admin-status--draft" : "");
      badge.textContent = item.published === false ? "Черновик" : "Опубликована";
      status.appendChild(badge);
      tr.appendChild(status);

      var actions = document.createElement("td");
      var box = document.createElement("div");
      box.className = "admin-row-actions";

      var edit = document.createElement("button");
      edit.type = "button";
      edit.className = "admin-link";
      edit.textContent = "Изменить";
      edit.addEventListener("click", function () { openEditor(item.id); });

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-link admin-link--danger";
      remove.textContent = "Удалить";
      remove.addEventListener("click", function () {
        if (!window.confirm("Удалить новость «" + (item.title || "") + "»?")) return;
        news = news.filter(function (row) { return row.id !== item.id; });
        save();
        renderRows();
      });

      box.appendChild(edit);
      box.appendChild(remove);
      actions.appendChild(box);
      tr.appendChild(actions);

      rows.appendChild(tr);
    });
  };

  /* ---------- редактор ---------- */

  var openEditor = function (id) {
    if (!editor || !form) return;
    editingId = id || null;

    var item = editingId
      ? news.filter(function (row) { return row.id === editingId; })[0]
      : null;

    editorTitle.textContent = item ? "Изменить новость" : "Новая новость";
    form.elements.title.value = item ? item.title : "";
    form.elements.subtitle.value = item ? item.subtitle : "";
    form.elements.text.value = item ? item.text : "";
    form.elements.tag.value = item ? item.tag : TAGS[0];
    form.elements.date.value = item ? item.date : new Date().toISOString().slice(0, 10);
    form.elements.published.checked = item ? item.published !== false : true;

    editor.hidden = false;
    form.elements.title.focus();
  };

  var closeEditor = function () {
    if (editor) editor.hidden = true;
    editingId = null;
  };

  var add = document.querySelector("[data-admin-add]");
  if (add) add.addEventListener("click", function () { openEditor(null); });

  var cancel = document.querySelector("[data-admin-cancel]");
  if (cancel) cancel.addEventListener("click", closeEditor);

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var data = {
        title: form.elements.title.value.trim(),
        subtitle: form.elements.subtitle.value.trim(),
        text: form.elements.text.value.trim(),
        tag: form.elements.tag.value,
        date: form.elements.date.value,
        published: form.elements.published.checked
      };

      if (!data.title) return;

      if (editingId) {
        news = news.map(function (row) {
          if (row.id !== editingId) return row;
          return Object.assign({}, row, data);
        });
      } else {
        data.id = "news-" + Date.now().toString(36);
        news.push(data);
      }

      save();
      closeEditor();
      renderRows();
    });
  }

  var reset = document.querySelector("[data-admin-reset]");
  if (reset) {
    reset.addEventListener("click", function () {
      if (!window.confirm("Вернуть новости из опубликованного списка? Ваши правки в этом браузере пропадут.")) return;
      window.localStorage.removeItem(STORAGE_KEY);
      load();
    });
  }

  if (panel && !panel.hidden) load();
  else if (loginScreen && loginScreen.hidden) load();
})();
