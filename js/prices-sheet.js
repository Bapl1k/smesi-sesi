/* ==========================================================================
   prices-sheet.js — цены из Google Таблицы заказчика
   Загружает данные через JSONP-эндпоинт gviz (у CSV-ответа нет CORS, а у
   этого режима — есть: он отдаётся как <script> и вызывает нашу функцию).
   Если таблица недоступна — оставляем запасные цены, которые лежат в HTML.
   Подключается на страницах с ценами, после app.js.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* ID таблицы — тот же, что в ссылке заказчика:
     https://docs.google.com/spreadsheets/d/<ID>/edit
     Меняется только здесь, ключей и настройки не требует. */
  var SHEET_ID = "1_qC87edme-290yr5TsHghcdEY1W1wfWOadoe2K99yOA";

  /* Сколько ждём ответа Google, прежде чем показать запасные цены. */
  var TIMEOUT = 8000;

  /* Заголовки колонок в таблице могут быть чуть разными — ищем по смыслу. */
  var COLUMN_KEYS = {
    "тип услуги": "name",
    "тип техники": "name",
    "услуга": "name",
    "диагностика": "diagnosis",
    "ремонт": "repair",
    "выезд": "visit"
  };

  var MONEY_COLUMNS = ["diagnosis", "repair", "visit"];

  /* Заказчик может оставить число числом, а может вписать «1000» текстом. */
  var asNumber = function (value) {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      var cleaned = value.replace(/[\s\u00A0]/g, "").replace(",", ".");
      if (/^\d+(\.\d+)?$/.test(cleaned)) return parseFloat(cleaned);
    }
    return null;
  };

  /* 1000 -> «1 000 ₽»; текст («бесплатно») отдаём как есть; пусто -> «—». */
  var formatPrice = function (value) {
    if (value === null || value === undefined || value === "") return "—";

    var number = asNumber(value);
    if (number === null) return String(value).trim();

    return String(Math.round(number)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0") + "\u00A0₽";
  };

  /* Разбираем ответ gviz в обычные объекты: имя услуги + три цены. */
  var parseTable = function (table) {
    var keys = table.cols.map(function (col) {
      return COLUMN_KEYS[String(col.label || "").trim().toLowerCase()] || null;
    });

    return table.rows.map(function (row) {
      var item = { name: "", prices: {} };

      row.c.forEach(function (cell, index) {
        var key = keys[index];
        if (!key || !cell) return;

        if (key === "name") {
          item.name = String(cell.v === null || cell.v === undefined ? "" : cell.v).trim();
        } else {
          item.prices[key] = formatPrice(cell.v);
        }
      });

      return item;
    }).filter(function (item) {
      return item.name !== "";
    });
  };

  /* Подписи колонок берём из самой таблицы в HTML — чтобы текст жил в разметке,
     а не дублировался в скрипте. */
  var readLabels = function (container) {
    var heads = container.querySelectorAll("thead th");
    var labels = [];
    for (var i = 0; i < heads.length; i += 1) {
      labels.push(heads[i].textContent.trim());
    }
    return labels;
  };

  var cell = function (text, label, className) {
    var td = document.createElement("td");
    td.textContent = text;
    if (label) td.setAttribute("data-label", label);
    if (className) td.className = className;
    return td;
  };

  /* Перерисовываем только тело таблицы: шапка и запасные строки остаются
     в разметке, поэтому сайт работает и без ответа Google, и без JS. */
  var render = function (containers, rows) {
    containers.forEach(function (container) {
      var body = container.querySelector("[data-prices-body]");
      if (!body) return;

      var labels = readLabels(container);
      var fragment = document.createDocumentFragment();

      rows.forEach(function (row) {
        var tr = document.createElement("tr");
        tr.appendChild(cell(row.name, labels[0]));
        MONEY_COLUMNS.forEach(function (key, index) {
          tr.appendChild(cell(row.prices[key] || "—", labels[index + 1]));
        });
        fragment.appendChild(tr);
      });

      body.textContent = "";
      body.appendChild(fragment);
      container.setAttribute("data-prices-state", "loaded");
    });
  };

  var markFallback = function (containers) {
    containers.forEach(function (container) {
      container.setAttribute("data-prices-state", "fallback");
    });
  };

  /* JSONP: создаём <script>, Google вызывает нашу функцию с данными. */
  var load = function () {
    var containers = document.querySelectorAll("[data-prices]");
    if (!containers.length) return;

    var callbackName = "__dipolPrices" + String(Date.now());
    var finished = false;
    var script = document.createElement("script");
    var timer = null;

    var cleanup = function () {
      window.clearTimeout(timer);
      if (script.parentNode) script.parentNode.removeChild(script);
      try {
        delete window[callbackName];
      } catch (error) {
        window[callbackName] = undefined;
      }
    };

    var fail = function () {
      cleanup();
      markFallback(containers);
    };

    window[callbackName] = function (response) {
      if (finished) return;
      finished = true;

      if (!response || response.status !== "ok" || !response.table) {
        fail();
        return;
      }

      var rows = parseTable(response.table);
      if (!rows.length) {
        fail();
        return;
      }

      cleanup();
      render(containers, rows);
    };

    script.onerror = function () {
      if (finished) return;
      finished = true;
      fail();
    };

    timer = window.setTimeout(function () {
      if (finished) return;
      finished = true;
      fail();
    }, TIMEOUT);

    script.src = "https://docs.google.com/spreadsheets/d/" + SHEET_ID +
      "/gviz/tq?tqx=out:json;responseHandler:" + callbackName;
    document.head.appendChild(script);
  };

  Dipol.prices = {
    load: load,
    formatPrice: formatPrice
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load);
  } else {
    load();
  }
})(window.Dipol);
