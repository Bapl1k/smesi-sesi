/* ==========================================================================
   app.js — пространство имён, константы, утилиты
   Подключается первым. Другие файлы вешают свои модули на window.Dipol.
   ========================================================================== */

window.Dipol = window.Dipol || {};

(function (Dipol) {
  "use strict";

  /* Тексты сообщений и телефон — из ТЗ. Меняются только здесь. */
  var FAIL_MESSAGE = "Не удалось отправить, позвоните по телефону";
  var OK_MESSAGE = "Ваша заявка принята. Оператор скоро с вами свяжется";
  var PHONE_TEXT = "+7 (912) 880-55-56";
  var PHONE_HREF = "tel:+79128805556";

  /* Лимиты полей из правок заказчика. */
  var LIMITS = {
    name: 50,
    defect: 1000,
    place: 200
  };

  /* Таймаут одной попытки: три попытки с паузами дают около трёх минут
     ожидания — столько заказчик готов ждать ответа релея. */
  var REQUEST_TIMEOUT = 60000;

  var digitsOnly = function (value) {
    return value.replace(/\D/g, "");
  };

  var sleep = function (ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  };

  Dipol.cfg = {
    LIMITS: LIMITS,
    FAIL_MESSAGE: FAIL_MESSAGE,
    OK_MESSAGE: OK_MESSAGE,
    PHONE_TEXT: PHONE_TEXT,
    PHONE_HREF: PHONE_HREF,
    REQUEST_TIMEOUT: REQUEST_TIMEOUT
  };

  Dipol.util = {
    digitsOnly: digitsOnly,
    sleep: sleep
  };
})(window.Dipol);
