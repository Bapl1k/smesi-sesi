/* ==========================================================================
   footer.js — год в подвале
   Подставляет текущий год в [data-year].
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Год в подвале ------------------------------------------------------ */

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });

  /* --- Скрытый вход в панель управления ---------------------------------
     Пять кликов по году в подвале открывают /html/admin.html. В меню
     ссылки нет — так попросил заказчик.
     ---------------------------------------------------------------------- */
  var adminUrl =
    window.location.pathname.indexOf("/html/") === -1 ? "html/admin.html" : "admin.html";
  var clicks = 0;
  var timer = null;

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.addEventListener("click", function () {
      clicks += 1;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        clicks = 0;
      }, 2500);

      if (clicks >= 5) {
        clicks = 0;
        window.location.href = adminUrl;
      }
    });
  });
})(window.Dipol);
