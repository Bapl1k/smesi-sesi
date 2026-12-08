/* ==========================================================================
   header.js — шапка
   Тень у прилипшей шапки и мобильное меню.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Тень у прилипшей шапки -------------------------------------------- */

  var header = document.querySelector(".header");
  if (header) {
    /* Прилипает вся верхняя плашка целиком — и синяя полоса, и шапка. */
    var stickyBar = document.querySelector(".site-top") || header;
    var toggleHeaderShadow = function () {
      stickyBar.classList.toggle("is-stuck", window.scrollY > 4);
    };
    toggleHeaderShadow();
    window.addEventListener("scroll", toggleHeaderShadow, { passive: true });
  }

  /* --- Мобильное меню ----------------------------------------------------- */

  var burger = document.querySelector(".burger");
  var mobileMenu = document.querySelector(".mobile-menu");

  if (burger && mobileMenu) {
    var setMenu = function (open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      mobileMenu.classList.toggle("is-open", open);
      mobileMenu.hidden = !open;
    };

    setMenu(false);

    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });

    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenu(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && mobileMenu.classList.contains("is-open")) {
        setMenu(false);
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && mobileMenu.classList.contains("is-open")) {
        setMenu(false);
      }
    });
  }
})(window.Dipol);
