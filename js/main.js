/* ==========================================================================
   Сервисный центр «Диполь» — вся клиентская логика.

   Форма отправляет заявку на почту через formsubmit.co: на статическом
   хостинге нет серверной части, поэтому используется готовый relay.
   Адрес получателя и формат письма — из ТЗ:
     тема:  ЗАЯВКА | <телефон клиента>
     тело:  1. Имя  2. Телефон  3. Описание дефекта  4. Местоположение

   ВАЖНО: ящик получателя должен один раз подтвердить активацию — письмо
   приходит на первую же отправленную заявку. До подтверждения форма
   показывает успех, но письма не доставляются.
   ========================================================================== */

(function () {
  "use strict";

  /* Лимиты полей из правок заказчика. */
  var LIMITS = {
    name: 50,
    defect: 1000,
    place: 200
  };

  var FAIL_MESSAGE = "Не удалось отправить, позвоните по телефону";
  var OK_MESSAGE = "Ваша заявка принята. Оператор скоро с вами свяжется";
  var PHONE_TEXT = "+7 (912) 880-55-56";
  var PHONE_HREF = "tel:+79128805556";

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

  /* --- Отправка формы ----------------------------------------------------- */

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

  var sleep = function (ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  };

  /* Одна попытка отправки. */
  var postRequest = function (endpoint, payload) {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      return response.json().catch(function () {
        return {};
      });
    });
  };

  /* По ТЗ — три попытки, потом сообщение об ошибке. */
  var postWithRetry = function (endpoint, payload, attemptsLeft) {
    return postRequest(endpoint, payload).catch(function (error) {
      if (attemptsLeft <= 1) throw error;
      return sleep(900).then(function () {
        return postWithRetry(endpoint, payload, attemptsLeft - 1);
      });
    });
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
      var submit = form.querySelector('button[type="submit"]');
      var invalid = false;

      if (name && (name.value.trim().length < 2 || name.value.length > LIMITS.name)) {
        markError(name, "Укажите имя — не больше " + LIMITS.name + " символов");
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

      var endpoint = form.getAttribute("data-endpoint") || "";
      var phoneValue = phone ? phone.value : "";

      var payload = {
        "1. Имя": name ? name.value.trim() : "",
        "2. Телефон": phoneValue,
        "3. Описание дефекта": defect ? defect.value.trim() : "",
        "4. Местоположение": place ? place.value.trim() : "",
        _subject: "ЗАЯВКА | " + phoneValue,
        _template: "box",
        _captcha: "false"
      };

      var restore = function () {
        if (!submit) return;
        submit.disabled = false;
        submit.textContent = "Отправить заявку";
      };

      if (submit) {
        submit.disabled = true;
        submit.textContent = "Отправляем…";
      }

      var done = function () {
        showStatus(form, "ok", "<b>" + OK_MESSAGE + "</b>");
        form.reset();
        form.querySelectorAll("[data-counter]").forEach(function (field) {
          field.dispatchEvent(new Event("input"));
        });
        restore();
      };

      var fail = function () {
        showStatus(
          form,
          "error",
          "<b>" + FAIL_MESSAGE + "</b>Позвоните: <a href='" + PHONE_HREF + "'>" + PHONE_TEXT + "</a>"
        );
        restore();
      };

      if (!endpoint) {
        /* Без адреса отправки не притворяемся, что письмо ушло. */
        fail();
        return;
      }

      postWithRetry(endpoint, payload, 3).then(done).catch(fail);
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
