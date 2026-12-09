(function () {
  'use strict';

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  function formatDate(iso) {
    if (!iso) return '';
    var parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    var d = parseInt(parts[2], 10);
    var m = parseInt(parts[1], 10) - 1;
    if (isNaN(d) || isNaN(m) || m < 0 || m > 11) return iso;
    return d + ' ' + MONTHS[m] + ' ' + parts[0];
  }

  function placeholderIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', '3'); rect.setAttribute('y', '5');
    rect.setAttribute('width', '18'); rect.setAttribute('height', '14');
    rect.setAttribute('rx', '2');
    var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '9'); circle.setAttribute('cy', '10'); circle.setAttribute('r', '2');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'm21 15-4.5-4.5L9 18');
    svg.appendChild(rect); svg.appendChild(circle); svg.appendChild(path);
    return svg;
  }

  var modal = null;

  function buildModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'news-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="news-modal__dialog">' +
        '<button class="news-modal__close" type="button" aria-label="Закрыть">×</button>' +
        '<img class="news-modal__img" alt="" hidden>' +
        '<div class="news-modal__body">' +
          '<div class="news-modal__date"></div>' +
          '<h2 class="news-modal__title"></h2>' +
          '<p class="news-modal__sub"></p>' +
          '<div class="news-modal__text"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (event) {
      if (event.target === modal || event.target.closest('.news-modal__close')) {
        closeModal();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeModal();
    });
    return modal;
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function openModal(item, base) {
    var m = buildModal();
    var img = m.querySelector('.news-modal__img');
    var text = m.querySelector('.news-modal__text');

    m.querySelector('.news-modal__date').textContent = formatDate(item.date);
    m.querySelector('.news-modal__title').textContent = item.title || '';
    m.querySelector('.news-modal__sub').textContent = item.subtitle || '';

    text.textContent = '';
    String(item.text || '').split(/\n\s*\n/).forEach(function (paragraph) {
      var p = document.createElement('p');
      p.textContent = paragraph;
      text.appendChild(p);
    });

    if (item.image) {
      img.src = base + item.image;
      img.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
    }

    m.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function makeCard(item, base) {
    var card = document.createElement('article');
    card.className = 'news-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Читать: ' + (item.title || ''));

    var imgWrap = document.createElement('div');
    imgWrap.className = 'news-card__img';

    if (item.image) {
      var img = document.createElement('img');
      img.src = base + item.image;
      img.alt = '';
      img.loading = 'lazy';
      imgWrap.appendChild(img);
    } else {
      imgWrap.appendChild(placeholderIcon());
    }

    if (item.tag) {
      var tag = document.createElement('span');
      tag.className = 'news-card__tag';
      tag.textContent = item.tag;
      imgWrap.appendChild(tag);
    }

    var body = document.createElement('div');
    body.className = 'news-card__body';

    var date = document.createElement('span');
    date.className = 'news-card__date';
    date.textContent = formatDate(item.date);

    var title = document.createElement('h3');
    title.className = 'news-card__title';
    title.textContent = item.title || '';

    var sub = document.createElement('p');
    sub.className = 'news-card__text';
    sub.textContent = item.subtitle || '';

    var more = document.createElement('span');
    more.className = 'news-card__more';
    more.textContent = 'Читать →';

    body.appendChild(date); body.appendChild(title); body.appendChild(sub); body.appendChild(more);
    card.appendChild(imgWrap); card.appendChild(body);

    card.addEventListener('click', function () { openModal(item, base); });
    card.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openModal(item, base);
      }
    });

    return card;
  }

  function renderBlock(block, items) {
    var target = block.querySelector('[data-news-cards]');
    if (!target) return;

    var base = block.getAttribute('data-base') || '';
    var limit = parseInt(block.getAttribute('data-limit') || '0', 10);
    var list = limit > 0 ? items.slice(0, limit) : items;

    target.textContent = '';

    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'news-empty';
      empty.textContent = 'Пока нет новостей.';
      target.appendChild(empty);
      return;
    }

    list.forEach(function (item) {
      target.appendChild(makeCard(item, base));
    });
  }

  function initBlock(block) {
    var src = block.getAttribute('data-src') || 'data/news.json';
    fetch(src, { headers: { 'Accept': 'application/json' } })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (items) {
        if (Array.isArray(items)) renderBlock(block, items);
      })
      .catch(function () {
        var target = block.querySelector('[data-news-cards]');
        if (target) {
          target.textContent = '';
          var empty = document.createElement('p');
          empty.className = 'news-empty';
          empty.textContent = 'Не удалось загрузить новости.';
          target.appendChild(empty);
        }
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var blocks = document.querySelectorAll('[data-news]');
    Array.prototype.forEach.call(blocks, initBlock);
  });
})();
