/* ==========================================================================
   Сервисный центр «Диполь» — вся клиентская логика.
   Заглушки: формы НЕ отправляют письма, а показывают демо-ответ.
   Реальная отправка на почту появится на этапе WordPress.
   ========================================================================== */

(function () {
  "use strict";

  /* --- Тень у прилипшей шапки -------------------------------------------- */

  var header = document.querySelector(".header");
  if (header) {
    var toggleHeaderShadow = function () {
      header.classList.toggle("is-stuck", window.scrollY > 4);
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

  /* --- Маска телефона -----------------------------------------------------
     Приводит ввод к виду +7 (912) 880-55-56. Работает и при вставке из буфера.
     ---------------------------------------------------------------------- */

  var digitsOnly = function (value) {
    return value.replace(/\D/g, "");
  };

  var formatPhone = function (raw) {
    var digits = digitsOnly(raw);

    if (digits.charAt(0) === "8") {
      digits = "7" + digits.slice(1);
    }
    if (digits.charAt(0) !== "7") {
      digits = "7" + digits;
    }
    digits = digits.slice(0, 11);

    var rest = digits.slice(1);
    var out = "+7";

    if (rest.length > 0) out += " (" + rest.slice(0, 3);
    if (rest.length >= 3) out += ")";
    if (rest.length > 3) out += " " + rest.slice(3, 6);
    if (rest.length > 6) out += "-" + rest.slice(6, 8);
    if (rest.length > 8) out += "-" + rest.slice(8, 10);

    return out;
  };

  document.querySelectorAll('input[type="tel"]').forEach(function (input) {
    input.addEventListener("focus", function () {
      if (!input.value) {
        input.value = "+7 (";
      }
    });

    input.addEventListener("input", function () {
      var atEnd = input.selectionStart === input.value.length;
      input.value = formatPhone(input.value);
      if (atEnd) {
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    input.addEventListener("blur", function () {
      if (digitsOnly(input.value).length <= 1) {
        input.value = "";
      }
    });
  });

  /* --- Демо-отправка форм -------------------------------------------------
     В заглушке письмо не уходит: показываем номер заявки и сообщение из ТЗ.
     ---------------------------------------------------------------------- */

  var REQUEST_PREFIX = "Д-26-";
  var requestCounter = 1;

  var isValidPhone = function (value) {
    return digitsOnly(value).length === 11;
  };

  var showStatus = function (form, type, html) {
    var card = form.closest(".form-card") || form.parentElement;
    var status = card ? card.querySelector(".form-status") : null;
    if (!status) return;

    status.className = "form-status is-visible form-status--" + type;
    status.innerHTML = html;
    status.setAttribute("role", type === "error" ? "alert" : "status");
  };

  var clearErrors = function (form) {
    form.querySelectorAll(".field.has-error").forEach(function (field) {
      field.classList.remove("has-error");
    });
    form.querySelectorAll(".field__error").forEach(function (error) {
      error.textContent = "";
    });
  };

  var markError = function (input, message) {
    var field = input.closest(".field");
    if (!field) return;
    field.classList.add("has-error");
    var error = field.querySelector(".field__error");
    if (error) error.textContent = message;
  };

  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors(form);

      var name = form.querySelector('[name="name"]');
      var phone = form.querySelector('[name="phone"]');
      var defect = form.querySelector('[name="defect"]');
      var place = form.querySelector('[name="place"]');
      var consent = form.querySelector('[name="consent"]');
      var invalid = false;

      if (name && name.value.trim().length < 2) {
        markError(name, "Укажите, как к вам обращаться");
        invalid = true;
      }

      if (phone && !isValidPhone(phone.value)) {
        markError(phone, "Введите телефон полностью: +7 (___) ___-__-__");
        invalid = true;
      }

      if (defect && defect.value.trim().length < 5) {
        markError(defect, "Опишите неисправность хотя бы в двух словах");
        invalid = true;
      }

      if (place && place.value.trim().length < 3) {
        markError(place, "Укажите город и адрес");
        invalid = true;
      }

      if (consent && !consent.checked) {
        showStatus(
          form,
          "error",
          "<b>Нужно согласие на обработку данных</b>Без него мы не можем принять заявку."
        );
        invalid = true;
      }

      if (invalid) {
        var firstError = form.querySelector(".field.has-error .field__control");
        if (firstError) firstError.focus();
        return;
      }

      var number = REQUEST_PREFIX + String(requestCounter).padStart(4, "0");
      requestCounter += 1;

      showStatus(
        form,
        "ok",
        "<b>Заявка № " +
          number +
          " принята</b>Перезвоним в течение 15 минут. Это демо-режим: письмо пока не отправляется."
      );

      form.reset();
      form.dispatchEvent(new CustomEvent("demo:submitted", { bubbles: true, detail: { number: number } }));
    });
  });

  /* --- Год в подвале ------------------------------------------------------ */

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });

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
})();
