/* ==========================================================================
   captcha.js — капча с картинкой
   Рисует код на canvas, кнопка «↻» перерисовывает.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  /* --- Капча с картинкой и защита от ботов -------------------------------
     Код рисуется на canvas: искажённые буквы, наклон, шум и линии.
     Никаких внешних сервисов и ключей — работает и без интернета.
     Скрытое поле-ловушка дополнительно ловит простых ботов.
     ---------------------------------------------------------------------- */

  var CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var CAPTCHA_LENGTH = 5;

  var drawCaptcha = function (form) {
    var canvas = form.querySelector(".captcha__image");
    if (!canvas || !canvas.getContext) {
      form.setAttribute("data-captcha-answer", "");
      return;
    }

    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var code = "";
    var i;

    for (i = 0; i < CAPTCHA_LENGTH; i += 1) {
      code += CAPTCHA_CHARS.charAt(Math.floor(Math.random() * CAPTCHA_CHARS.length));
    }

    form.setAttribute("data-captcha-answer", code);

    /* Фон */
    var bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#f4f8fc");
    bg.addColorStop(1, "#e2edf6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Шумовые линии */
    for (i = 0; i < 7; i += 1) {
      ctx.strokeStyle = "rgba(15, 43, 70, " + (0.06 + Math.random() * 0.12).toFixed(2) + ")";
      ctx.lineWidth = 1 + Math.random();
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }

    /* Буквы: своя позиция, наклон и цвет у каждой */
    var colors = ["#0f2b46", "#0b7c86", "#1d4d8c", "#7d3c98", "#c0392b"];
    for (i = 0; i < code.length; i += 1) {
      ctx.save();
      ctx.translate(16 + i * 25, h / 2 + 9 + (Math.random() * 6 - 3));
      ctx.rotate((Math.random() - 0.5) * 0.55);
      ctx.font = "bold " + Math.round(24 + Math.random() * 6) + "px 'Segoe UI', Arial, sans-serif";
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.textAlign = "center";
      ctx.fillText(code.charAt(i), 0, 0);
      ctx.restore();
    }

    /* Точки поверх */
    for (i = 0; i < 45; i += 1) {
      ctx.fillStyle = "rgba(15, 43, 70, " + (0.08 + Math.random() * 0.2).toFixed(2) + ")";
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }

    var input = form.querySelector('[name="captcha"]');
    if (input) input.value = "";
  };

  Dipol.captcha = {
      draw: drawCaptcha
    };
})(window.Dipol);
