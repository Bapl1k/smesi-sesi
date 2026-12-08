/* ==========================================================================
   name-input.js — фильтр поля «Как к вам обращаться»

   В поле попадают только буквы и пробел. Цифры, дефис и спецсимволы
   не вводятся и не вставляются из буфера, поэтому ругаться на них
   не нужно: form.js проверяет только пустое и слишком короткое имя.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* Всё, что не буква и не пробел, — удаляем. */
  var DISALLOWED = /[^А-Яа-яЁёA-Za-z ]/g;

  var sanitize = function (input) {
    var value = input.value;
    var clean = value.replace(DISALLOWED, "");
    if (clean === value) return;

    /* Курсор оставляем там же, с поправкой на удалённые символы. */
    var caret = input.selectionStart === null ? clean.length : input.selectionStart;
    var before = value.slice(0, caret).replace(DISALLOWED, "").length;

    input.value = clean;
    if (typeof input.setSelectionRange === "function") {
      input.setSelectionRange(before, before);
    }
  };

  document.querySelectorAll('input[name="name"]').forEach(function (input) {
    input.addEventListener("input", function () {
      sanitize(input);
    });
  });

  Dipol.name = {
    sanitize: sanitize
  };
})(window.Dipol);
