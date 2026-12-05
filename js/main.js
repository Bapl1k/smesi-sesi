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

  var sleep = function (ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  };

  /* Параметр запроса с таймаутом: без него зависший релей держит кнопку
     в состоянии «Отправляем…» бесконечно. */
  /* Таймаут одной попытки. Три попытки с паузами дают около трёх минут
     ожидания — столько заказчик готов ждать ответа релея. */
  var REQUEST_TIMEOUT = 60000;

  /* Одна попытка отправки. Формат — JSON: только его документирует
     formsubmit.co для ajax-эндпоинта. */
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
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        done();
        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }
        return response.json().catch(function () {
          return {};
        });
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

  /* --- Простая капча и защита от ботов ------------------------------------
     Сложение двух чисел: отсекает автоматические отправки без сервиса
     и без невидимых проверок. Скрытое поле-ловушка ловит простых ботов.
     ---------------------------------------------------------------------- */

  var NAME_RE = /^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\- ]*$/;

  var makeCaptcha = function (form) {
    var a = 2 + Math.floor(Math.random() * 8);
    var b = 2 + Math.floor(Math.random() * 8);
    form.setAttribute("data-captcha-answer", String(a + b));

    var question = form.querySelector("[data-captcha-question]");
    if (question) question.textContent = a + " + " + b;

    var input = form.querySelector('[name="captcha"]');
    if (input) input.value = "";
  };

  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    makeCaptcha(form);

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
        makeCaptcha(form);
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
        markError(name, "Заполните поле");
        invalid = true;
      } else if (name && nameValue.length < 2) {
        markError(name, "Имя должно быть не короче 2 букв");
        invalid = true;
      } else if (name && /\d/.test(nameValue)) {
        markError(name, "Имя не может содержать цифры");
        invalid = true;
      } else if (name && !NAME_RE.test(nameValue)) {
        markError(name, "Имя не может содержать спецсимволы");
        invalid = true;
      }

      if (phone && !isValidPhone(phone.value)) {
        markError(phone, "Введите телефон полностью: +7 (___) ___-__-__");
        invalid = true;
      }

      var defectValue = defect ? defect.value.trim() : "";
      if (defect && !defectValue) {
        markError(defect, "Заполните поле");
        invalid = true;
      } else if (defect && defectValue.length < 5) {
        markError(defect, "Слишком коротко — опишите неисправность подробнее");
        invalid = true;
      }

      var placeValue = place ? place.value.trim() : "";
      if (place && !placeValue) {
        markError(place, "Заполните поле");
        invalid = true;
      } else if (place && placeValue.length < 3) {
        markError(place, "Укажите улицу и дом");
        invalid = true;
      }

      if (captcha) {
        var answer = parseInt(form.getAttribute("data-captcha-answer"), 10);
        if (!captcha.value.trim()) {
          markError(captcha, "Введите ответ");
          invalid = true;
        } else if (parseInt(captcha.value, 10) !== answer) {
          markError(captcha, "Неверный ответ, посчитайте ещё раз");
          invalid = true;
        }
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
        makeCaptcha(form);
        restore();
      };

      var fail = function () {
        stopHint();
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

  /* --- Карта зоны обслуживания -------------------------------------------
     Города нарисованы кругами — это схема вместо точных границ районов.
     Пунктирный контур вокруг — вся зона выезда (агломерация).
     Клик по чипу или по городу — перелёт и подсветка.
     ---------------------------------------------------------------------- */

  var ZONE_CITIES = [
    { name: "Пермь", lat: 58.0105, lon: 56.2502, radius: 14000, color: "#0b7c86", dir: "right" },
    { name: "Краснокамск", lat: 58.0796, lon: 55.7551, radius: 8500, color: "#e4572e", dir: "left" },
    { name: "Нытва", lat: 57.9356, lon: 55.3372, radius: 8000, color: "#8e44ad", dir: "left" },
    { name: "Добрянка", lat: 58.4644, lon: 56.4126, radius: 8500, color: "#f2a541", dir: "right" },
    { name: "Чусовой", lat: 58.2833, lon: 57.8167, radius: 10500, color: "#2e86ab", dir: "right" },
    { name: "Лысьва", lat: 58.1003, lon: 57.8044, radius: 9500, color: "#c0392b", dir: "right" },
    { name: "Кунгур", lat: 57.4287, lon: 56.9443, radius: 10500, color: "#4c956c", dir: "right" },
    { name: "Соликамск", lat: 59.6667, lon: 56.7667, radius: 10500, color: "#7d3c98", dir: "right" }
  ];

  /* Внешний контур зоны выезда: [широта, долгота]. */
  var ZONE_AREA = [
    [59.72, 56.60], [59.60, 57.15], [59.18, 57.45], [58.78, 57.60],
    [58.58, 57.35], [58.48, 58.10], [58.08, 58.20], [57.78, 57.95],
    [57.58, 57.50], [57.26, 57.25], [57.22, 56.85], [57.32, 56.45],
    [57.60, 56.05], [57.82, 55.70], [57.86, 55.15], [58.16, 55.10],
    [58.46, 55.45], [58.80, 55.85], [59.14, 56.05], [59.72, 56.60]
  ];

  var zoneMapEl = document.getElementById("zone-map");
  if (zoneMapEl && window.L) {
    var zoneMap = L.map(zoneMapEl, { scrollWheelZoom: false, zoomControl: true });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 13,
      attribution: "© OpenStreetMap"
    }).addTo(zoneMap);

    var zoneArea = L.polygon(ZONE_AREA, {
      color: "#0b7c86",
      weight: 2,
      dashArray: "7 6",
      fillColor: "#0b7c86",
      fillOpacity: 0.05
    }).addTo(zoneMap);

    var chipsBox = document.getElementById("zone-chips");
    var shapes = [];

    var setActiveCity = function (index, withLabel) {
      shapes.forEach(function (shape, i) {
        var active = i === index;
        shape.setStyle({ weight: active ? 4 : 2, fillOpacity: active ? 0.45 : 0.18 });
        if (active) {
          shape.bringToFront();
          if (withLabel !== false) shape.openTooltip();
        } else {
          shape.closeTooltip();
        }
      });

      if (!chipsBox) return;
      chipsBox.querySelectorAll(".zone__chip").forEach(function (chip, i) {
        chip.classList.toggle("is-active", i === index);
      });
    };

    var focusCity = function (index) {
      var city = ZONE_CITIES[index];
      setActiveCity(index, true);
      zoneMap.flyTo([city.lat, city.lon], 10, { duration: 0.8 });
    };

    ZONE_CITIES.forEach(function (city, i) {
      var circle = L.circle([city.lat, city.lon], {
        radius: city.radius,
        color: city.color,
        weight: 2.5,
        fillColor: city.color,
        fillOpacity: 0.25
      }).addTo(zoneMap);

      circle.bindTooltip(city.name, {
        direction: city.dir,
        offset: [8, 0],
        className: "zone__label"
      });

      circle.on("mouseover", function () {
        setActiveCity(i, false);
      });

      circle.on("click", function () {
        focusCity(i);
      });

      shapes.push(circle);

      if (chipsBox) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "zone__chip";
        chip.textContent = city.name;
        chip.addEventListener("click", function () {
          focusCity(i);
        });
        chipsBox.appendChild(chip);
      }
    });

    zoneMap.fitBounds(zoneArea.getBounds(), { padding: [18, 18] });
    setActiveCity(0, true);

    window.addEventListener("resize", function () {
      zoneMap.invalidateSize();
    });
  }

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
