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
     Границы городов приходят из assets/zones.js (данные OpenStreetMap,
     упрощённые до нескольких сотен точек). Клик по чипу или по городу —
     перелёт и подсветка. Колесо мыши зумит карту.
     ---------------------------------------------------------------------- */

  var zoneMapEl = document.getElementById("zone-map");
  var zoneShapes = window.ZONE_SHAPES || [];

  /* Рамка панорамы — границы России, минимальный зум 5.
     Дальше страны карта не уезжает, и весь мир не увидеть. */
  var ZONE_BOUNDS = [[41.0, 19.0], [82.0, 180.0]];

  if (zoneMapEl && window.L && zoneShapes.length) {
    var zoneMap = L.map(zoneMapEl, {
      scrollWheelZoom: true,
      zoomControl: true,
      minZoom: 5,
      maxBounds: ZONE_BOUNDS,
      maxBoundsViscosity: 1.0
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      minZoom: 5,
      maxZoom: 13,
      attribution: "© OpenStreetMap"
    }).addTo(zoneMap);

    var chipsBox = document.getElementById("zone-chips");
    var layers = [];

    var setActiveCity = function (index, withLabel) {
      layers.forEach(function (layer, i) {
        var active = i === index;
        layer.setStyle({
          weight: active ? 3 : 2,
          fillOpacity: active ? 0.42 : 0.16,
          opacity: active ? 1 : 0.9
        });
        if (active) {
          layer.bringToFront();
          if (withLabel !== false) layer.openTooltip();
        } else {
          layer.closeTooltip();
        }
      });

      if (!chipsBox) return;
      chipsBox.querySelectorAll(".zone__chip").forEach(function (chip, i) {
        chip.classList.toggle("is-active", i === index);
      });
    };

    var focusCity = function (index) {
      setActiveCity(index, true);
      zoneMap.flyToBounds(layers[index].getBounds(), {
        padding: [24, 24],
        maxZoom: 12,
        duration: 0.8
      });
    };

    zoneShapes.forEach(function (city, i) {
      var layer = L.polygon(city.rings, {
        color: city.color,
        weight: 2,
        fillColor: city.color,
        fillOpacity: 0.16,
        lineJoin: "round"
      }).addTo(zoneMap);

      layer.bindTooltip(city.name, { sticky: true, className: "zone__label" });

      layer.on("mouseover", function () {
        setActiveCity(i, false);
      });

      layer.on("click", function () {
        focusCity(i);
      });

      layers.push(layer);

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

    /* Стартуем на Перми: первый город в списке. Остальные города
       остаются на карте — до них можно доехать чипом или мышкой. */
    zoneMap.fitBounds(layers[0].getBounds(), { padding: [22, 22], maxZoom: 12 });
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
