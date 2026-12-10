/* ==========================================================================
   photos.js — удаление фото в редакторе новости
   Крестик в углу картинки: фото сразу пропадает из формы, а скрытое поле
   remove_images[] говорит save.php удалить файл при сохранении.
   ========================================================================== */

(function () {
  "use strict";

  var holder = document.querySelector("[data-photo-removed]");
  if (!holder) return;

  document.querySelectorAll("[data-photo-remove]").forEach(function (button) {
    button.addEventListener("click", function () {
      var card = button.closest("[data-photo-card]");
      var path = button.getAttribute("data-photo-remove");
      if (!path) return;

      var input = document.createElement("input");
      input.type = "hidden";
      input.name = "remove_images[]";
      input.value = path;
      holder.appendChild(input);

      if (card) card.remove();
    });
  });
})();
