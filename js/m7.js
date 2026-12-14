/* MOTO 7 — dados fixos, utilitários e modelos de cartão.
   Troque aqui o WhatsApp, o endereço e os textos de contato. */
(function () {
  'use strict';

  var CONFIG = {
    whatsapp: '5548998457651',
    phoneDisplay: '+55 48 99845-7651',
    defaultMessage: 'Olá, Vilmar! Vim pelo site da MOTO 7.',
    address: 'Rua Manoel Miguel Bittencourt, 88, Humaitá de Cima, Tubarão/SC, CEP 88708-050',
    mapsSearch: 'https://www.google.com/maps/search/?api=1&query=Rua+Manoel+Miguel+Bittencourt%2C+88%2C+Humait%C3%A1+de+Cima%2C+Tubar%C3%A3o%2C+SC',
    instagram: 'https://www.instagram.com/moto7tubarao/',
    facebook: 'https://www.facebook.com/share/1AKkynuxGs/'
  };

  function wa(text) {
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text || CONFIG.defaultMessage);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function money(value) {
    var n = Number(value);
    if (!value || !isFinite(n) || n <= 0) return '';
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  }

  function km(value) {
    var n = Number(value);
    if (value === undefined || value === null || value === '' || !isFinite(n)) return '';
    return n.toLocaleString('pt-BR') + ' km';
  }

  function fullName(b) {
    return [b.marca, b.modelo, b.versao].filter(Boolean).join(' ');
  }

  function isAvailable(b) {
    return (b.status || 'disponivel') === 'disponivel';
  }

  var STATUS_TEXT = { disponivel: 'Disponível', reservada: 'Reservada', vendida: 'Vendida' };
  var TYPE_TEXT = {
    street: 'Street', trail: 'Trail', esportiva: 'Esportiva', scooter: 'Scooter',
    custom: 'Custom', trabalho: 'Trabalho/Utilitária', outra: 'Outra'
  };

  function photo(b) {
    return Array.isArray(b.fotos) && b.fotos.length ? b.fotos[0] : '';
  }

  function mediaMarkup(b, name, eager) {
    var src = photo(b);
    if (src) {
      return '<img src="' + esc(src) + '" alt="' +
        esc(name + ' à venda na MOTO 7 em Tubarão, SC') + '" loading="' + (eager ? 'eager' : 'lazy') +
        '" decoding="async" width="640" height="400">';
    }
    return '<div class="bike-ph" role="img" aria-label="Foto da ' + esc(name) + ' ainda não cadastrada">M7</div>';
  }

  function bikeCard(b, opts) {
    opts = opts || {};
    var name = fullName(b) || 'Motocicleta';
    var status = b.status || 'disponivel';
    var url = '/estoque.html?id=' + encodeURIComponent(b.id);
    var price = money(b.preco);
    var meta = [b.ano, km(b.km), TYPE_TEXT[b.tipo] || ''].filter(Boolean).join('</span><span>');
    var message = 'Olá, Vilmar! Quero esta moto: ' + name + (b.ano ? ' ' + b.ano : '') +
      '. Vi o anúncio no site da MOTO 7 e gostaria de mais informações.';
    var tag = opts.featured ? '<span class="bike-tag">Destaque</span>' : '';

    return '<article class="bike-card">' +
      '<div class="bike-media">' +
        '<span class="bike-status ' + esc(status) + '">' + esc(STATUS_TEXT[status] || status) + '</span>' + tag +
        mediaMarkup(b, name, opts.eager) +
      '</div>' +
      '<div class="bike-body">' +
        '<h3><a href="' + url + '">' + esc(name) + '</a></h3>' +
        (meta ? '<p class="bike-meta"><span>' + meta + '</span></p>' : '<p class="bike-meta"><span>Consulte os detalhes</span></p>') +
        '<div class="bike-price">' + (price || 'Consulte o valor') +
          (price ? '<small>Valor sujeito à confirmação com a loja</small>' : '<small>Fale com Vilmar para consultar</small>') +
        '</div>' +
        '<div class="bike-actions">' +
          '<a class="btn btn--ghost btn--sm" href="' + url + '">Ver ficha</a>' +
          '<a class="btn btn--wa btn--sm" href="' + wa(message) + '" target="_blank" rel="noopener" data-bike-cta="' + esc(b.id) + '">' +
            '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.02L2 22l5.1-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18a8 8 0 0 1-4.1-1.12l-.3-.18-3.02.88.87-2.94-.2-.3A8 8 0 1 1 12.04 20Zm4.4-6a14 14 0 0 1-1.65-.78c-.22-.12-.39-.12-.55.12-.16.24-.63.78-.77.94-.14.16-.28.18-.52.06a12 12 0 0 1-1.92-1.18 8.1 8.1 0 0 1-1.33-1.65c-.14-.24-.02-.37.1-.49.1-.11.24-.28.36-.42.12-.14.16-.24.24-.4a.44.44 0 0 0-.02-.42c-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg>' +
            'Quero esta moto</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function emptyStock(message) {
    return '<div class="notice"><span class="m7-mark">M7</span>' +
      '<h3>Consulte o estoque</h3>' +
      '<p>' + esc(message || 'As motos disponíveis são atualizadas pela loja. Fale com Vilmar para saber o que está disponível agora.') + '</p>' +
      '<a class="btn btn--red" href="' + wa('Olá, Vilmar! Quero consultar as motos disponíveis na MOTO 7.') + '" target="_blank" rel="noopener">Consultar pelo WhatsApp</a>' +
      '</div>';
  }

  function loadJSON(path, fallback) {
    return loadJSONAny(path, fallback).then(function (data) {
      return Array.isArray(data) ? data : fallback;
    });
  }

  function loadJSONAny(path, fallback) {
    return fetch(path, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return fallback; });
  }

  function formatPhone(value) {
    var d = String(value || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  function markInvalid(field, message) {
    var wrap = field.closest('.field');
    if (!wrap) return;
    wrap.classList.add('has-error');
    var err = wrap.querySelector('.field-error');
    if (err && message) err.textContent = message;
    if (err) {
      if (!err.id) err.id = (field.id || 'campo') + '-erro';
      err.setAttribute('role', 'alert');
      field.setAttribute('aria-describedby', err.id);
    }
    field.setAttribute('aria-invalid', 'true');
  }

  function clearInvalid(form) {
    form.querySelectorAll('.has-error').forEach(function (el) { el.classList.remove('has-error'); });
    form.querySelectorAll('[aria-invalid]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
  }

  function validate(form, scope) {
    clearInvalid(form);
    var box = scope || form;
    var ok = true;
    box.querySelectorAll('[required]').forEach(function (field) {
      if (!String(field.value || '').trim()) {
        markInvalid(field, 'Preencha este campo.');
        ok = false;
      }
    });
    var tel = box.querySelector('input[type="tel"], input[name="whatsapp"]');
    if (tel && tel.value) {
      var digits = tel.value.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 11) {
        markInvalid(tel, 'Use DDD + número, com 10 ou 11 dígitos.');
        ok = false;
      }
    }
    var year = box.querySelector('input[name="ano"]');
    if (year && year.value) {
      var y = Number(year.value);
      if (y < 1950 || y > new Date().getFullYear() + 1) {
        markInvalid(year, 'Informe um ano válido.');
        ok = false;
      }
    }
    if (!ok) {
      var first = form.querySelector('.has-error input, .has-error select, .has-error textarea');
      if (first) first.focus();
    }
    return ok;
  }

  function setupReveal() {
    var targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    targets.forEach(function (el) { el.classList.add('js-reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  function setupHeader() {
    var header = document.querySelector('.site-header');
    var toggle = document.querySelector('.menu-toggle');
    var nav = document.querySelector('.main-nav');
    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    if (!toggle || !nav) return;
    function close() {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menu');
      document.body.classList.remove('nav-open');
    }
    function open() {
      nav.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Fechar menu');
      document.body.classList.add('nav-open');
    }
    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') close(); else open();
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020) close();
    });
  }

  function setupForms() {
    document.querySelectorAll('input[name="whatsapp"]').forEach(function (input) {
      input.addEventListener('input', function () { input.value = formatPhone(input.value); });
    });
    document.querySelectorAll('.field input, .field textarea, .field select').forEach(function (field) {
      field.addEventListener('input', function () {
        var wrap = field.closest('.field');
        if (wrap) wrap.classList.remove('has-error');
        field.removeAttribute('aria-invalid');
      });
    });
  }

  function init() {
    setupHeader();
    setupForms();
    setupReveal();
    var yearEl = document.querySelector('[data-year]');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    document.querySelectorAll('[data-wa-default]').forEach(function (a) {
      a.href = wa(CONFIG.defaultMessage);
    });
  }

  window.M7 = {
    CONFIG: CONFIG, wa: wa, esc: esc, money: money, km: km, fullName: fullName,
    isAvailable: isAvailable, photo: photo, bikeCard: bikeCard, emptyStock: emptyStock,
    loadJSON: loadJSON, loadJSONAny: loadJSONAny, validate: validate, formatPhone: formatPhone,
    setupReveal: setupReveal, init: init, STATUS_TEXT: STATUS_TEXT, TYPE_TEXT: TYPE_TEXT
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
