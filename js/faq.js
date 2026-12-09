/* ==========================================================================
   faq.js — аккордеон FAQ
   Открыт только один вопрос одновременно.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Аккордеон FAQ: открыт только один вопрос -------------------------- */

  var faqItems = document.querySelectorAll(".faq__item");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})(window.Dipol);
