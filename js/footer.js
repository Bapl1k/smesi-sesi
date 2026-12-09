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
})(window.Dipol);
