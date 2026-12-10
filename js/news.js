/* ==========================================================================
   news.js — новости на сайте

   Три режима, все висят на data-атрибутах:
     [data-news]          — список карточек (главная и страница новостей);
     [data-news-related]  — «Читать также» на странице новости;
     [data-news-single]   — сама новость (html/news-item.html?id=…).

   Источник — data/news.json. Если в браузере есть правки из админки
   (localStorage), показываем их.
   ========================================================================== */

(function (Dipol) {
  "use strict";

  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня",
                "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  var STORAGE_KEY = "dipol.news";

  /* Сколько символов текста показываем в карточке — иначе длинная новость
     растягивает соседнюю и ломает сетку. */
  var EXCERPT_LIMIT = 160;

  /* Несколько фото листаются сами. */
  var SLIDE_DELAY = 6000;

  var ICONS = {
    "График": "M7 3v3M17 3v3M4 9h16M5 7h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z",
    "Советы": "M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.4 10.9c.6.4 1 1.1 1 1.8V17h4.8v-1.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z",
    "Сервис": "M14.5 6.5a3 3 0 1 0-4.9 2.3L4 14.4V18h3.6l5.6-5.6a3 3 0 0 0 1.3-5.9Z",
    "Акции": "M4 12 12 4h8v8l-8 8-8-8Zm11-3h.01"
  };

  /* Фото лежат в uploads/ от корня сайта, а страницы — в html/.
     Поэтому путь к картинке собираем от текущего расположения. */
  var assetBase = function () {
    return window.location.pathname.indexOf("/html/") !== -1 ? "../" : "";
  };

  var formatDate = function (iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var day = parseInt(parts[2], 10);
    var month = parseInt(parts[1], 10) - 1;
    if (isNaN(day) || month < 0 || month > 11) return iso;
    return day + " " + MONTHS[month] + " " + parts[0];
  };

  var makeIcon = function (tag) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "news-card__icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONS[tag] || ICONS["Советы"]);
    svg.appendChild(path);
    return svg;
  };

  var readLocal = function () {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return Array.isArray(data) ? data : null;
    } catch (error) {
      return null;
    }
  };

  var imagesOf = function (item) {
    var list = Array.isArray(item.images) ? item.images : [];
    list = list.filter(function (src) { return typeof src === "string" && src !== ""; });
    if (!list.length && typeof item.image === "string" && item.image !== "") {
      list = [item.image];
    }
    return list;
  };

  var excerpt = function (item) {
    var text = String(item.subtitle || item.text || "").replace(/\s+/g, " ").trim();
    if (text.length <= EXCERPT_LIMIT) return text;
    return text.slice(0, EXCERPT_LIMIT).replace(/\s+\S*$/, "") + "…";
  };

  var makeSlides = function (images, alt, sizeClass) {
    var track = document.createElement("div");
    track.className = "news-card__track";

    images.forEach(function (src) {
      var img = document.createElement("img");
      img.className = sizeClass || "news-card__photo";
      img.src = assetBase() + src;
      img.alt = alt;
      img.loading = "lazy";
      track.appendChild(img);
    });

    if (images.length < 2) {
      return track;
    }

    var dots = document.createElement("div");
    dots.className = "news-card__dots";

    var dotNodes = images.map(function () {
      var dot = document.createElement("span");
      dot.className = "news-card__dot";
      dots.appendChild(dot);
      return dot;
    });

    var index = 0;
    var paint = function () {
      track.style.transform = "translateX(-" + index * 100 + "%)";
      dotNodes.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === index);
      });
    };

    paint();
    window.setInterval(function () {
      index = (index + 1) % images.length;
      paint();
    }, SLIDE_DELAY);

    var box = document.createElement("div");
    box.className = "news-card__slides";
    box.appendChild(track);
    box.appendChild(dots);
    return box;
  };

  var buildCard = function (item, linkPrefix) {
    var card = document.createElement("article");
    card.className = "news-card";

    var images = imagesOf(item);
    var media = document.createElement("div");
    media.className = "news-card__media" + (images.length ? "" : " news-card__media--empty");

    if (images.length) {
      media.appendChild(makeSlides(images, item.title || ""));
    } else {
      media.appendChild(makeIcon(item.tag));
    }

    var tag = document.createElement("span");
    tag.className = "news-card__tag";
    tag.textContent = item.tag || "Новости";
    media.appendChild(tag);
    card.appendChild(media);

    var body = document.createElement("div");
    body.className = "news-card__body";

    var date = document.createElement("p");
    date.className = "news-card__date";
    date.textContent = formatDate(item.date);
    body.appendChild(date);

    var title = document.createElement("h3");
    title.className = "news-card__title";
    title.textContent = item.title || "";
    body.appendChild(title);

    var text = document.createElement("p");
    text.className = "news-card__text";
    text.textContent = excerpt(item);
    body.appendChild(text);

    if (linkPrefix && item.id) {
      var link = document.createElement("a");
      link.className = "news-card__link";
      link.href = linkPrefix.indexOf("?") !== -1
        ? linkPrefix + encodeURIComponent(item.id)
        : linkPrefix + "#" + item.id;
      link.textContent = "Читать →";
      body.appendChild(link);
    }

    card.appendChild(body);
    return card;
  };

  var fetchNews = function (source) {
    var local = readLocal();
    if (local) {
      return Promise.resolve(local);
    }

    return fetch(source, { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .catch(function () { return []; });
  };

  var published = function (items) {
    return items
      .filter(function (item) { return item && item.published !== false; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  };

  /* --- Список карточек --------------------------------------------------- */

  document.querySelectorAll("[data-news]").forEach(function (box) {
    var limit = parseInt(box.getAttribute("data-news-limit"), 10) || 0;
    var linkPrefix = box.getAttribute("data-news-link") || "";
    var source = box.getAttribute("data-news-source") || "data/news.json";

    fetchNews(source).then(function (items) {
      var list = published(items);
      if (limit > 0) list = list.slice(0, limit);

      box.innerHTML = "";
      if (!list.length) {
        var empty = document.createElement("p");
        empty.className = "news__empty";
        empty.textContent = "Пока новостей нет.";
        box.appendChild(empty);
        return;
      }
      list.forEach(function (item) { box.appendChild(buildCard(item, linkPrefix)); });
    });
  });

  /* --- Страница одной новости -------------------------------------------- */

  var single = document.querySelector("[data-news-single]");
  if (!single) return;

  var setText = function (selector, value) {
    var node = single.querySelector(selector);
    if (node) node.textContent = value;
  };

  var params = new URLSearchParams(window.location.search);
  var wantedId = params.get("id") || "";

  fetchNews("../data/news.json").then(function (items) {
    var item = published(items).filter(function (row) { return row.id === wantedId; })[0];

    if (!item) {
      var missing = document.querySelector("[data-news-missing]");
      if (missing) missing.hidden = false;
      single.hidden = true;
      var relatedBoxEmpty = document.querySelector("[data-news-related]");
      if (relatedBoxEmpty) relatedBoxEmpty.parentElement.hidden = true;
      return;
    }

    document.title = item.title + " — новости сервисного центра «Диполь»";
    var crumb = document.querySelector("[data-news-crumb]");
    if (crumb) crumb.textContent = item.title;

    setText("[data-news-tag]", item.tag || "Новости");
    setText("[data-news-date]", formatDate(item.date));
    setText("[data-news-title]", item.title || "");
    setText("[data-news-subtitle]", item.subtitle || "");

    var gallery = single.querySelector("[data-news-gallery]");
    var images = imagesOf(item);
    if (gallery) {
      if (images.length) {
        gallery.appendChild(makeSlides(images, item.title || "", "post__photo"));
      } else {
        gallery.hidden = true;
      }
    }

    var body = single.querySelector("[data-news-text]");
    if (body) {
      String(item.text || "").split(/\n+/).forEach(function (chunk) {
        if (!chunk.trim()) return;
        var p = document.createElement("p");
        p.textContent = chunk.trim();
        body.appendChild(p);
      });
    }

    var related = document.querySelector("[data-news-related]");
    if (related) {
      var others = published(items)
        .filter(function (row) { return row.id !== item.id; })
        .slice(0, 2);
      if (!others.length) {
        related.parentElement.hidden = true;
      } else {
        others.forEach(function (row) {
          related.appendChild(buildCard(row, "news-item.html?id="));
        });
      }
    }
  });
})(window.Dipol);
