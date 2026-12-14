/* MOTO 7 — página inicial: estoque em destaque, guia de 3 passos,
   financiamento, avaliação na troca, prova social e vídeo destaque. */
(function () {
  'use strict';

  var M = window.M7;
  var stock = [];

  /* ---------------- estoque em destaque ---------------- */
  function renderFeatured() {
    var box = document.querySelector('#featured-list');
    if (!box) return;
    var available = stock.filter(M.isAvailable);
    var featured = available.filter(function (b) { return b.destaque; });
    var rest = available.filter(function (b) { return !b.destaque; });
    var list = featured.concat(rest).slice(0, 3);
    if (!list.length) {
      box.innerHTML = M.emptyStock('O estoque é atualizado pela loja. Fale com Vilmar pelo WhatsApp para saber quais motos estão disponíveis agora.');
      return;
    }
    box.innerHTML = '<div class="card-grid">' + list.map(function (b, i) {
      return M.bikeCard(b, { featured: !!b.destaque, eager: i === 0 });
    }).join('') + '</div>';
  }

  /* ---------------- guia: encontre sua moto em 3 passos ---------------- */
  var USO_LABEL = { cidade: 'Cidade', estrada: 'Estrada', trabalho: 'Trabalho', tanto: 'Tanto faz' };
  var ORCAMENTO = {
    'ate-10': { label: 'Até R$ 10 mil', max: 10000 },
    '10-20': { label: 'R$ 10 a 20 mil', max: 20000 },
    '20-30': { label: 'R$ 20 a 30 mil', max: 30000 },
    'acima-30': { label: 'Acima de R$ 30 mil', max: Infinity },
    'sem-limite': { label: 'Não defini ainda', max: Infinity }
  };
  var USO_TIPOS = {
    cidade: ['street', 'scooter'],
    estrada: ['trail', 'custom', 'esportiva'],
    trabalho: ['street', 'trabalho'],
    tanto: []
  };

  function setupFinder() {
    var finder = document.querySelector('#finder');
    if (!finder) return;
    var answers = { uso: '', orcamento: '', tipo: '' };
    var step = 0;
    var steps = finder.querySelectorAll('.finder-step');
    var bars = finder.querySelectorAll('.finder-progress span');
    var count = finder.querySelector('.steps-count');
    var back = finder.querySelector('[data-finder-back]');
    var choiceButtons = finder.querySelectorAll('.chip[data-key]');

    function show(n) {
      step = n;
      steps.forEach(function (el, i) { el.classList.toggle('is-active', i === n); });
      bars.forEach(function (el, i) { el.classList.toggle('on', i <= Math.min(n, bars.length - 1)); });
      if (count) count.textContent = n >= steps.length - 1 ? 'Resultado' : 'Passo ' + (n + 1) + ' de 3';
      if (back) back.disabled = n === 0;
    }

    choiceButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.key;
        answers[key] = btn.dataset.value;
        finder.querySelectorAll('.chip[data-key="' + key + '"]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        window.setTimeout(function () { step < 2 ? show(step + 1) : finish(); }, 140);
      });
    });

    if (back) back.addEventListener('click', function () { if (step > 0) show(step - 1); });

    function finish() {
      var orc = ORCAMENTO[answers.orcamento] || ORCAMENTO['sem-limite'];
      var tipos = USO_TIPOS[answers.uso] || [];
      var tipoFiltro = answers.tipo !== 'tanto' ? answers.tipo : '';
      var available = stock.filter(M.isAvailable);
      var matches = available.filter(function (b) {
        if (b.preco && Number(b.preco) > orc.max) return false;
        if (tipoFiltro) return b.tipo === tipoFiltro;
        if (tipos.length) return tipos.indexOf(b.tipo) > -1;
        return true;
      });

      var resumo = [
        'Uso: ' + (USO_LABEL[answers.uso] || 'Não informado'),
        'Orçamento: ' + (orc.label),
        'Tipo: ' + (answers.tipo === 'tanto' ? 'Tanto faz' : (M.TYPE_TEXT[answers.tipo] || 'Não informado'))
      ];

      var resultBox = finder.querySelector('#finder-result');
      var cards = matches.slice(0, 3).map(function (b) { return M.bikeCard(b); }).join('');
      var msg = 'Olá, Vilmar! Usei o guia do site da MOTO 7 e procuro uma moto com este perfil:\n' +
        resumo.join('\n') + '\n\nPode me mostrar as opções disponíveis?';
      var query = '?uso=' + encodeURIComponent(answers.uso || '') +
        '&preco=' + encodeURIComponent(answers.orcamento || '') +
        '&tipo=' + encodeURIComponent(answers.tipo || '');

      resultBox.innerHTML =
        '<div class="finder-summary"><b>' + (matches.length
          ? matches.length + (matches.length === 1 ? ' moto combina com seu perfil.' : ' motos combinam com seu perfil.')
          : 'Ainda não há moto cadastrada com esse perfil.') + '</b>' +
          '<ul>' + resumo.map(function (r) { return '<li>' + M.esc(r) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        (cards ? '<div class="card-grid" style="margin-top:16px">' + cards + '</div>' : '') +
        '<div class="finder-nav">' +
          '<a class="btn btn--wa" href="' + M.wa(msg) + '" target="_blank" rel="noopener">' +
            'Enviar meu perfil para o Vilmar</a>' +
          '<a class="btn btn--ghost" href="/estoque.html' + query + '">Ver estoque com filtros</a>' +
          '<button class="link-button" type="button" data-finder-restart>Começar de novo</button>' +
        '</div>';

      steps.forEach(function (el) { el.classList.remove('is-active'); });
      resultBox.classList.add('is-active');
      bars.forEach(function (el) { el.classList.add('on'); });
      if (count) count.textContent = 'Resultado';
      if (back) back.hidden = true;
      finder.querySelector('#finder-result [data-finder-restart]').addEventListener('click', function () {
        answers = { uso: '', orcamento: '', tipo: '' };
        resultBox.classList.remove('is-active');
        resultBox.innerHTML = '';
        choiceButtons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        if (back) back.hidden = false;
        show(0);
        finder.querySelector('.finder-head').scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
      resultBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    show(0);
  }

  /* ---------------- financiamento ---------------- */
  function setupFinance() {
    var form = document.querySelector('#finance-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!M.validate(form)) return;
      var d = new FormData(form);
      var msg = 'Olá, Vilmar! Quero consultar o financiamento na MOTO 7.\n' +
        'Moto de interesse: ' + (d.get('moto') || 'Ainda não definida') + '\n' +
        'Entrada pretendida: ' + (d.get('entrada') || 'Ainda não definida') + '\n' +
        'Nome: ' + d.get('nome') + '\n' +
        'WhatsApp: ' + d.get('whatsapp') + '\n\n' +
        'Pode me passar as condições disponíveis?';
      window.open(M.wa(msg), '_blank', 'noopener');
    });
  }

  /* ---------------- avaliação na troca (2 etapas) ---------------- */
  function setupTrade() {
    var form = document.querySelector('#trade-form');
    if (!form) return;
    var steps = form.querySelectorAll('.form-step');
    var bar = form.querySelector('.step-bar i');
    var label = form.querySelector('.step-bar span');
    var next = form.querySelector('[data-trade-next]');
    var back = form.querySelector('[data-trade-back]');
    var send = form.querySelector('[data-trade-send]');
    var summary = form.querySelector('#trade-summary');
    var photos = form.querySelector('input[name="fotos"]');
    var photosNote = form.querySelector('[data-photos-note]');

    function show(n, scroll) {
      steps.forEach(function (el, i) { el.classList.toggle('is-active', i === n); });
      if (label) label.textContent = 'Etapa ' + (n + 1) + ' de 2';
      if (bar) bar.style.width = n === 0 ? '50%' : '100%';
      if (n === 1) {
        updateSummary();
        var first = steps[1].querySelector('input');
        if (first) first.focus({ preventScroll: true });
      }
      if (scroll !== false) form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function bikeAnswer(name) {
      var d = new FormData(form);
      return String(d.get(name) || '').trim();
    }

    function updateSummary() {
      if (!summary) return;
      var d = new FormData(form);
      var rows = [
        ['Moto', [bikeAnswer('marca'), bikeAnswer('modelo')].filter(Boolean).join(' ')],
        ['Ano', bikeAnswer('ano')],
        ['Quilometragem', d.get('km') ? M.km(d.get('km')) : 'Não informada'],
        ['Valor pretendido', bikeAnswer('valor') || 'A combinar'],
        ['Nome', bikeAnswer('nome')],
        ['WhatsApp', bikeAnswer('whatsapp')]
      ];
      summary.innerHTML = '<dl>' + rows.filter(function (r) { return r[1]; }).map(function (r) {
        return '<dt>' + M.esc(r[0]) + '</dt><dd>' + M.esc(r[1]) + '</dd>';
      }).join('') + '</dl>' +
      '<div class="warn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>' +
      '<span>As fotos não são enviadas pelo site. Anexe-as na conversa do WhatsApp depois de abrir.</span></div>';
    }

    if (next) next.addEventListener('click', function () {
      if (!M.validate(form, steps[0])) return;
      show(1);
    });
    if (back) back.addEventListener('click', function () { show(0); });
    form.addEventListener('input', function () { if (steps[1].classList.contains('is-active')) updateSummary(); });
    if (photos && photosNote) {
      photos.addEventListener('change', function () {
        var n = photos.files ? photos.files.length : 0;
        photosNote.textContent = n
          ? n + (n === 1 ? ' foto selecionada' : ' fotos selecionadas') + '. Anexe na conversa do WhatsApp.'
          : 'O site não envia arquivos. Anexe as fotos na conversa do WhatsApp.';
      });
    }
    if (send) send.addEventListener('click', function () {
      if (!M.validate(form)) return;
      var d = new FormData(form);
      var nome = d.get('nome');
      var msg = 'Olá, Vilmar! Quero avaliar minha moto na troca.\n\n' +
        'Moto: ' + [d.get('marca'), d.get('modelo')].filter(Boolean).join(' ') + ' ' + d.get('ano') + '\n' +
        (d.get('km') ? 'Quilometragem: ' + M.km(d.get('km')) + '\n' : '') +
        (d.get('valor') ? 'Valor pretendido: ' + d.get('valor') + '\n' : '') +
        (d.get('descricao') ? 'Observações: ' + d.get('descricao') + '\n' : '') +
        '\nNome: ' + nome + '\n' +
        'WhatsApp: ' + d.get('whatsapp') + '\n\n' +
        'Vou enviar as fotos da moto nesta conversa.';
      window.open(M.wa(msg), '_blank', 'noopener');
      var feedback = form.querySelector('[data-trade-feedback]');
      if (feedback) {
        feedback.hidden = false;
        feedback.textContent = 'Pronto. O WhatsApp abriu com o resumo. Anexe as fotos na conversa.';
      }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    show(0, false);
  }

  /* ---------------- prova social ---------------- */
  function renderClients(clients) {
    var box = document.querySelector('#clients-list');
    if (!box) return;
    var withPhoto = (clients || []).filter(function (c) { return c && c.foto; });
    if (!withPhoto.length) return; // o bloco de convite permanece visível
    var cta = box.querySelector('[data-clients-invite]');
    box.innerHTML = '<div class="social-grid">' + withPhoto.slice(0, 6).map(function (c) {
      return '<figure class="social-item">' +
        '<img src="' + M.esc(c.foto) + '" alt="' + M.esc('Cliente ' + (c.nome || 'da MOTO 7') + ' com sua moto' + (c.moto ? ': ' + c.moto : '')) + '" loading="lazy" decoding="async">' +
        '<figcaption><b>' + M.esc(c.nome || 'Cliente MOTO 7') + '</b>' +
        M.esc(c.moto || '') + (c.depoimento ? '<br>' + M.esc(c.depoimento) : '') + '</figcaption>' +
      '</figure>';
    }).join('') + (cta ? cta.outerHTML : '') + '</div>';
  }

  /* ---------------- vídeo destaque ---------------- */
  function renderVideo(cfg) {
    var section = document.querySelector('#video-destaque');
    if (!section) return;
    if (!cfg || !cfg.ativo || !cfg.video) return;
    section.hidden = false;
    var frame = section.querySelector('.video-frame');
    frame.innerHTML = '<span class="video-label">Destaque da semana</span>' +
      '<video src="' + M.esc(cfg.video) + '" ' + (cfg.poster ? 'poster="' + M.esc(cfg.poster) + '" ' : '') +
      'controls muted loop playsinline preload="metadata" aria-label="' +
      M.esc((cfg.titulo || 'Moto em destaque na MOTO 7') + ' — vídeo sem som') + '"></video>';
    if (cfg.titulo) section.querySelector('h2').textContent = cfg.titulo;
    if (cfg.legenda) section.querySelector('[data-video-caption]').textContent = cfg.legenda;
  }

  /* ---------------- boot ---------------- */
  M.loadJSON('/data/motos.json', []).then(function (rows) {
    stock = rows;
    renderFeatured();
    setupFinder();
  });
  M.loadJSONAny('/data/destaque.json', null).then(renderVideo);
  M.loadJSON('/data/clientes.json', []).then(renderClients);
  setupFinance();
  setupTrade();
})();
