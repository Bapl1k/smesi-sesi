/* ==========================================================================
   char-counter.js — счётчик символов
   Лимиты полей и счётчик «0 / 1000».
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Ограничение длины и счётчик символов -------------------------------
     maxlength обрезает ввод, но вставка из буфера и автозаполнение его
     обходят, поэтому длину добиваем вручную.
     ---------------------------------------------------------------------- */

  document.querySelectorAll("[data-counter]").forEach(function (field) {
    var max = parseInt(field.getAttribute("data-counter"), 10);
    var counter = field.parentElement.querySelector(".field__counter");

    var render = function () {
      field.value = field.value.slice(0, max);
      if (!counter) return;
      counter.textContent = field.value.length + " / " + max;
      counter.classList.toggle("is-near", field.value.length / max > 0.9);
    };

    field.addEventListener("input", render);
    render();
  });
})(window.Dipol);
