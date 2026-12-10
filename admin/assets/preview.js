/* ==========================================================================
   preview.js — предпросмотр карточки новости в админке
   Показывает, как новость будет выглядеть на сайте, до сохранения.
   ========================================================================== */

(function () {
  "use strict";

  var openButton = document.querySelector("[data-pf-open]");
  var modal = document.getElementById("pf");
  if (!openButton || !modal) return;

  var media = document.getElementById("pf-media");
  var initialMedia = media ? media.innerHTML : "";
  var closeButtons = modal.querySelectorAll("[data-pf-close]");

  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня",
                "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  var field = function (id) {
    var node = document.getElementById(id);
    return node ? String(node.value || "") : "";
  };

  var formatDate = function (iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var day = parseInt(parts[2], 10);
    var month = parseInt(parts[1], 10) - 1;
    if (isNaN(day) || month < 0 || month > 11) return iso;
    return day + " " + MONTHS[month] + " " + parts[0];
  };

  var setText = function (id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  };

  var render = function () {
    setText("pf-title", field("title") || "Заголовок новости");
    setText("pf-tag", field("tag") || "Сервис");
    setText("pf-date", formatDate(field("date")));
    setText("pf-subtitle", field("subtitle") || "Подзаголовок появится здесь");
    setText("pf-text", field("text").split("\n")[0] || "");

    var input = document.getElementById("images");
    var files = input && input.files ? input.files : null;

    if (media) {
      if (files && files.length) {
        media.innerHTML = "";
        var img = document.createElement("img");
        img.className = "pf__photo";
        img.src = URL.createObjectURL(files[0]);
        media.appendChild(img);
      } else {
        media.innerHTML = initialMedia;
      }
    }
  };

  openButton.addEventListener("click", function () {
    render();
    modal.hidden = false;
  });

  closeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      modal.hidden = true;
    });
  });

  modal.addEventListener("click", function (event) {
    if (event.target === modal) modal.hidden = true;
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") modal.hidden = true;
  });
})();
