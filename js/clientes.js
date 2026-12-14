/* MOTO 7 — galeria de clientes (/clientes.html). Dados: data/clientes.json */
(function () {
  'use strict';
  var M = window.M7;
  var box = document.querySelector('#clients-list');
  if (!box) return;

  M.loadJSON('/data/clientes.json', []).then(function (rows) {
    var clients = (rows || []).filter(function (c) { return c && c.foto; });
    if (!clients.length) return;
    box.innerHTML = '<div class="social-grid">' + clients.map(function (c) {
      var alt = 'Cliente ' + (c.nome || 'da MOTO 7') + ' com sua moto' + (c.moto ? ' ' + c.moto : '') + ' na MOTO 7, Tubarão SC';
      return '<figure class="social-item">' +
        '<img src="' + M.esc(c.foto) + '" alt="' + M.esc(alt) + '" loading="lazy" decoding="async" width="480" height="600">' +
        '<figcaption><b>' + M.esc(c.nome || 'Cliente MOTO 7') + '</b>' +
          (c.moto ? M.esc(c.moto) + '<br>' : '') +
          (c.depoimento ? M.esc(c.depoimento) : '') +
        '</figcaption>' +
      '</figure>';
    }).join('') + '</div>';
  });
})();
