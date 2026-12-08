/* ==========================================================================
   form.js — валидация и отправка заявки
   Проверка полей, три попытки отправки, таймаут.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  var FAIL_MESSAGE = Dipol.cfg.FAIL_MESSAGE;
  var OK_MESSAGE = Dipol.cfg.OK_MESSAGE;
  var PHONE_TEXT = Dipol.cfg.PHONE_TEXT;
  var PHONE_HREF = Dipol.cfg.PHONE_HREF;
  var REQUEST_TIMEOUT = Dipol.cfg.REQUEST_TIMEOUT;

  var sleep = Dipol.util.sleep;
  var drawCaptcha = Dipol.captcha.draw;
  var isValidPhone = Dipol.phone.isValid;

  var showStatus = function (form, type, html) {
    var card = form.closest(".form-card") || form.parentElement;
    var status = card ? card.querySelector(".form-status") : null;
    if (!status) return;

    status.className = "form-status is-visible form-status--" + type;
    status.innerHTML = html;
    status.setAttribute("role", type === "error" ? "alert" : "status");
  };

  var clearStatus = function (form) {
    var card = form.closest(".form-card") || form.parentElement;
    var status = card ? card.querySelector(".form-status") : null;
    if (!status) return;
    status.className = "form-status";
    status.innerHTML = "";
    status.removeAttribute("role");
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

  /* Одна попытка отправки. Поля уходят обычной формой — FormSubmit
     складывает из них письмо.

     Почему no-cors. Ответ релея сайту не нужен, а прочитать его браузер всё
     равно не даёт: FormSubmit не отвечает CORS-заголовками, поэтому fetch
     падал с «Failed to fetch» уже после того, как письмо ушло. В режиме
     no-cors запрос уходит без предварительной проверки, ответ приходит
     пустым, а настоящую ошибку сети (нет интернета, домен не отвечает)
     браузер по-прежнему сообщает исключением — её и показываем клиенту. */
  var toFormBody = function (payload) {
    var body = new URLSearchParams();
    Object.keys(payload).forEach(function (key) {
      body.append(key, payload[key]);
    });
    return body;
  };

  var postRequest = function (endpoint, payload) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, REQUEST_TIMEOUT)
      : null;

    var done = function () {
      if (timer) window.clearTimeout(timer);
    };

    return fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      body: toFormBody(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function () {
        done();
      })
      .catch(function (error) {
        done();
        throw error;
      });
  };

  /* По ТЗ — три попытки, потом сообщение об ошибке. */
  var postWithRetry = function (endpoint, payload, attemptsLeft) {
    return postRequest(endpoint, payload).catch(function (error) {
      if (attemptsLeft <= 1) throw error;
      return sleep(700).then(function () {
        return postWithRetry(endpoint, payload, attemptsLeft - 1);
      });
    });
  };

  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    drawCaptcha(form);

    var refresh = form.querySelector(".captcha__refresh");
    if (refresh) {
      refresh.addEventListener("click", function () {
        drawCaptcha(form);
        var field = form.querySelector('[name="captcha"]');
        if (field) field.focus();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors(form);
      /* Прошлый результат («заявка принята») убираем сразу: при повторной
         отправке клиент должен видеть, что заявка снова уходит. */
      clearStatus(form);

      var honey = form.querySelector('[name="_honey"]');
      if (honey && honey.value) {
        /* Бот заполнил скрытое поле: показываем успех, но ничего не шлём. */
        showStatus(form, "ok", "<b>" + OK_MESSAGE + "</b>");
        form.reset();
        drawCaptcha(form);
        return;
      }

      var name = form.querySelector('[name="name"]');
      var phone = form.querySelector('[name="phone"]');
      var defect = form.querySelector('[name="defect"]');
      var place = form.querySelector('[name="place"]');
      var captcha = form.querySelector('[name="captcha"]');
      var consent = form.querySelector('[name="consent"]');
      var submit = form.querySelector('button[type="submit"]');
      var invalid = false;

      var nameValue = name ? name.value.trim() : "";
      if (name && !nameValue) {
        markError(name, "Заполните имя");
        invalid = true;
      } else if (name && nameValue.length < 2) {
        markError(name, "Имя должно быть не короче 2 букв");
        invalid = true;
      }

      if (phone && !isValidPhone(phone.value)) {
        markError(phone, "Введите телефон полностью: +7 (___) ___-__-__");
        invalid = true;
      }

      var defectValue = defect ? defect.value.trim() : "";
      if (defect && !defectValue) {
        markError(defect, "Заполните описание дефекта");
        invalid = true;
      } else if (defect && defectValue.length < 5) {
        markError(defect, "Слишком коротко — опишите неисправность подробнее");
        invalid = true;
      }

      var placeValue = place ? place.value.trim() : "";
      if (place && !placeValue) {
        markError(place, "Заполните адрес");
        invalid = true;
      } else if (place && placeValue.length < 3) {
        markError(place, "Укажите улицу и дом");
        invalid = true;
      }

      if (captcha) {
        var typedCode = captcha.value.replace(/\s+/g, "").toUpperCase();
        var rightCode = (form.getAttribute("data-captcha-answer") || "").toUpperCase();
        if (!typedCode) {
          markError(captcha, "Введите код с картинки");
          invalid = true;
        } else if (typedCode !== rightCode) {
          markError(captcha, "Неверный код, попробуйте ещё раз");
          drawCaptcha(form);
          invalid = true;
        }
      }

      if (consent && !consent.checked) {
        markError(consent, "Нужно согласие на обработку данных");
        invalid = true;
      }

      if (invalid) {
        var firstError = form.querySelector(".field.has-error .field__control");
        if (firstError) {
          firstError.focus();
        } else {
          var badField = form.querySelector(".field.has-error input");
          if (badField) badField.focus();
        }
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

      showStatus(form, "info", "Отправляем заявку…");

      /* Если релей отвечает долго, честно говорим об этом, а не молчим. */
      var slowHint = window.setTimeout(function () {
        showStatus(form, "info", "Отправляем заявку… сервер отвечает медленно, подождите");
      }, 10000);

      var stopHint = function () {
        window.clearTimeout(slowHint);
      };

      var done = function () {
        stopHint();
        showStatus(form, "ok", "<b>" + OK_MESSAGE + "</b>");
        form.reset();
        form.querySelectorAll("[data-counter]").forEach(function (field) {
          field.dispatchEvent(new Event("input"));
        });
        drawCaptcha(form);
        restore();
      };

      var fail = function (error) {
        stopHint();
        /* Причина сбоя — в консоль: клиенту она не нужна, а разработчику
           без неё не понять, сеть это, лимит релея или таймаут.
           Персональных данных здесь нет. */
        if (window.console && window.console.warn) {
          window.console.warn(
            "[Диполь] заявка не отправлена:",
            (error && (error.message || error.name)) || error
          );
        }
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
})(window.Dipol);
