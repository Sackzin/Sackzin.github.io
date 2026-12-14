/* MOTO 7 — catálogo (/estoque.html) com filtros e ficha individual (?id=). */
(function () {
  'use strict';

  var M = window.M7;
  var root = document.querySelector('#catalog-root');
  if (!root) return;

  var bikes = [];
  var params = new URLSearchParams(location.search);
  var detailId = params.get('id');
  var BASE = 'https://sackzin.github.io';

  function fotosDo(b) {
    var f = (b && b.fotos && b.fotos[0]) || '';
    if (!f) return BASE + '/assets/banner/fachada-moto7.jpg';
    return /^https?:|^data:/.test(f) ? f : BASE + (f.charAt(0) === '/' ? '' : '/') + f;
  }

  var PRICE_RANGES = {
    'ate-10': { label: 'Até R$ 10 mil', max: 10000 },
    '10-20': { label: 'R$ 10 a 20 mil', max: 20000 },
    '20-30': { label: 'R$ 20 a 30 mil', max: 30000 },
    'acima-30': { label: 'Acima de R$ 30 mil', max: Infinity },
    'sem-limite': { label: 'Sem limite', max: Infinity }
  };
  var USO_TIPOS = {
    cidade: ['street', 'scooter'],
    estrada: ['trail', 'custom', 'esportiva'],
    trabalho: ['street', 'trabalho']
  };

  M.loadJSON('/data/motos.json', []).then(function (rows) {
    bikes = rows;
    if (detailId) renderDetail(detailId); else renderList();
  });

  /* ------------------------- listagem ------------------------- */
  function renderList() {
    var marcas = unique(bikes.map(function (b) { return b.marca; }));
    var anos = unique(bikes.map(function (b) { return b.ano; })).sort(function (a, b) { return b - a; });
    var tipos = unique(bikes.map(function (b) { return b.tipo; }));

    root.innerHTML =
      '<form class="filters" id="filters" role="search" aria-label="Filtros do estoque">' +
        field('Buscar', '<input type="search" name="q" id="f-q" placeholder="Marca, modelo ou versão" autocomplete="off">') +
        field('Marca', select('marca', marcas, 'Todas')) +
        (tipos.length ? field('Tipo', select('tipo', tipos, 'Todos', M.TYPE_TEXT)) : '') +
        (anos.length ? field('Ano', select('ano', anos, 'Todos')) : '') +
        '<div class="field"><label for="f-preco">Preço</label><select name="preco" id="f-preco">' +
          '<option value="">Todos</option>' +
          Object.keys(PRICE_RANGES).map(function (k) {
            return '<option value="' + k + '">' + PRICE_RANGES[k].label + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="field"><label for="f-ordem">Ordenar</label><select name="ordem" id="f-ordem">' +
          '<option value="recentes">Mais recentes</option>' +
          '<option value="menor">Menor preço</option>' +
          '<option value="maior">Maior preço</option>' +
          '<option value="ano">Ano mais novo</option>' +
        '</select></div>' +
        '<button class="btn btn--ghost btn--sm filter-reset" type="reset">Limpar</button>' +
      '</form>' +
      '<div class="catalog-bar"><p class="count" id="count" role="status" aria-live="polite"></p>' +
        '<span class="count" id="stock-note"></span></div>' +
      '<div class="active-filters" id="active-filters"></div>' +
      '<div id="cards">' + skeleton() + '</div>';

    var form = root.querySelector('#filters');
    ['q', 'marca', 'tipo', 'ano', 'preco', 'ordem'].forEach(function (name) {
      var el = form.elements[name];
      if (!el) return;
      var initial = params.get(name);
      if (initial && el.tagName === 'SELECT') {
        var found = Array.prototype.some.call(el.options, function (o) { return o.value === initial; });
        if (found) el.value = initial;
      } else if (initial) {
        el.value = initial;
      }
    });
    if (params.get('uso') && USO_TIPOS[params.get('uso')]) form.dataset.uso = params.get('uso');

    form.addEventListener('input', schedule);
    form.addEventListener('change', schedule);
    form.addEventListener('reset', function () {
      window.setTimeout(function () { delete form.dataset.uso; update(true); }, 0);
    });
    update(true);
  }

  var timer;
  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { update(true); }, 90);
  }

  function update(pushUrl) {
    var form = root.querySelector('#filters');
    if (!form) return;
    var d = new FormData(form);
    var q = String(d.get('q') || '').trim().toLowerCase();
    var marca = String(d.get('marca') || '');
    var tipo = String(d.get('tipo') || '');
    var ano = String(d.get('ano') || '');
    var precoKey = String(d.get('preco') || '');
    var ordem = String(d.get('ordem') || 'recentes');
    var uso = form.dataset.uso || '';
    var range = PRICE_RANGES[precoKey];
    var max = range ? range.max : Infinity;
    var tiposUso = !tipo && uso ? (USO_TIPOS[uso] || []) : [];

    var list = bikes.filter(function (b) {
      var name = M.fullName(b).toLowerCase();
      if (q && name.indexOf(q) === -1) return false;
      if (marca && b.marca !== marca) return false;
      if (tipo && b.tipo !== tipo) return false;
      if (!tipo && tiposUso.length && tiposUso.indexOf(b.tipo) === -1) return false;
      if (ano && String(b.ano) !== ano) return false;
      if (b.preco && Number(b.preco) > max) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (ordem === 'menor') return Number(a.preco || Infinity) - Number(b.preco || Infinity);
      if (ordem === 'maior') return Number(b.preco || 0) - Number(a.preco || 0);
      if (ordem === 'ano') return Number(b.ano || 0) - Number(a.ano || 0);
      return 0;
    });

    var count = root.querySelector('#count');
    count.textContent = !bikes.length
      ? 'Estoque em atualização'
      : list.length
        ? list.length + (list.length === 1 ? ' moto encontrada' : ' motos encontradas')
        : 'Nenhuma moto com esses filtros';
    root.querySelector('#stock-note').textContent = bikes.length ? 'Atualizado pela loja' : 'Fale com o Vilmar';

    var tags = [];
    if (q) tags.push(tag('Busca: ' + q, 'q'));
    if (marca) tags.push(tag('Marca: ' + marca, 'marca'));
    if (tipo) tags.push(tag('Tipo: ' + (M.TYPE_TEXT[tipo] || tipo), 'tipo'));
    if (ano) tags.push(tag('Ano: ' + ano, 'ano'));
    if (precoKey) tags.push(tag('Preço: ' + (PRICE_RANGES[precoKey] || {}).label, 'preco'));
    if (!tipo && uso) tags.push(tag('Uso: ' + uso, 'uso'));
    var tagsBox = root.querySelector('#active-filters');
    tagsBox.innerHTML = tags.join('');
    tagsBox.querySelectorAll('button[data-clear]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.clear;
        if (key === 'uso') {
          delete root.querySelector('#filters').dataset.uso;
          params.delete('uso');
        } else {
          var el = root.querySelector('#filters').elements[key];
          if (el) el.value = '';
        }
        update(true);
      });
    });

    var cards = root.querySelector('#cards');
    if (!bikes.length) {
      cards.innerHTML =
        '<div class="notice"><span class="m7-mark">M7</span><h2>Consulte o estoque</h2>' +
        '<p>O estoque é atualizado pela loja. Fale com Vilmar para saber quais motos estão disponíveis agora.</p>' +
        '<a class="btn btn--red" href="' + M.wa('Olá, Vilmar! Quero consultar as motos disponíveis na MOTO 7.') + '" target="_blank" rel="noopener">Consultar pelo WhatsApp</a></div>';
    } else if (!list.length) {
      cards.innerHTML =
        '<div class="notice"><h2>Nenhuma moto com esses filtros</h2>' +
        '<p>Tente outro tipo, outro ano ou outra faixa de preço.</p>' +
        '<button class="btn btn--light" type="button" id="clear-filters">Limpar filtros</button></div>';
      var clear = root.querySelector('#clear-filters');
      if (clear) clear.addEventListener('click', function () {
        root.querySelector('#filters').reset();
        delete root.querySelector('#filters').dataset.uso;
      });
    } else {
      cards.innerHTML = '<div class="card-grid">' + list.map(function (b) {
        return M.bikeCard(b);
      }).join('') + '</div>';
    }

    if (pushUrl) syncUrl({ q: q, marca: marca, tipo: tipo, ano: ano, preco: precoKey, ordem: ordem === 'recentes' ? '' : ordem, uso: uso });
  }

  function syncUrl(values) {
    var next = new URLSearchParams();
    Object.keys(values).forEach(function (k) { if (values[k]) next.set(k, values[k]); });
    var url = location.pathname + (next.toString() ? '?' + next.toString() : '');
    history.replaceState(null, '', url);
  }

  /* ------------------------- ficha da moto ------------------------- */
  function renderDetail(id) {
    var hero = document.querySelector('.page-hero');
    if (hero) hero.remove();
    var b = bikes.filter(function (item) { return String(item.id) === id; })[0];
    if (!b) {
      document.title = 'Anúncio não encontrado | MOTO 7';
      var robots = document.querySelector('meta[name="robots"]');
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, follow');
      root.innerHTML =
        '<div class="notice"><p class="breadcrumb"><a href="/">Início</a> / <a href="/estoque.html">Estoque</a></p>' +
        '<h1 style="font-size:2rem">Anúncio não encontrado</h1>' +
        '<p>Esta moto pode ter saído do estoque. Veja as motos disponíveis agora.</p>' +
        '<a class="btn btn--light" href="/estoque.html">Ver catálogo</a></div>';
      return;
    }
    var name = M.fullName(b) || 'Motocicleta';
    var fotos = (b.fotos || []).filter(Boolean);
    var status = b.status || 'disponivel';
    var price = M.money(b.preco);
    var msg = 'Olá, Vilmar! Quero esta moto: ' + name + (b.ano ? ' ' + b.ano : '') +
      '. Vi o anúncio no site da MOTO 7 e gostaria de mais informações.';

    var specs = [
      ['Marca', b.marca], ['Modelo', b.modelo], ['Versão', b.versao], ['Ano', b.ano],
      ['Quilometragem', M.km(b.km)], ['Cilindrada', b.cilindrada ? b.cilindrada + ' cc' : ''],
      ['Cor', b.cor], ['Tipo', M.TYPE_TEXT[b.tipo] || '']
    ].filter(function (s) { return s[1] !== undefined && s[1] !== null && s[1] !== ''; });

    var gallery = fotos.length
      ? '<div class="gallery-main"><img id="main-photo" src="' + M.esc(fotos[0]) + '" alt="' +
          M.esc(name + ' ' + (b.ano || '') + ' na MOTO 7, Tubarão SC') + '" fetchpriority="high" width="900" height="675"></div>' +
        (fotos.length > 1 ? '<div class="gallery-thumbs">' + fotos.map(function (f, i) {
          return '<button type="button" data-src="' + M.esc(f) + '" aria-label="Ver foto ' + (i + 1) + ' de ' + name + '" aria-current="' + (i === 0) + '">' +
            '<img src="' + M.esc(f) + '" alt="" loading="lazy" decoding="async"></button>';
        }).join('') + '</div>' : '')
      : '<div class="gallery-main"><div class="bike-ph" style="height:100%">M7</div></div>' +
        '<p class="form-hint">Fotos desta moto ainda não foram cadastradas. Peça fotos atuais pelo WhatsApp.</p>';

    root.innerHTML =
      '<p class="breadcrumb"><a href="/">Início</a> / <a href="/estoque.html">Estoque</a> / ' + M.esc(name) + '</p>' +
      '<article class="detail-grid">' +
        '<div>' + gallery + '</div>' +
        '<div class="detail-info">' +
          '<span class="bike-status ' + M.esc(status) + '" style="position:static;display:inline-block">' +
            M.esc(M.STATUS_TEXT[status] || status) + '</span>' +
          '<h1>' + M.esc(name) + '</h1>' +
          '<div class="detail-price">' + (price || 'Consulte o valor') +
            '<small>' + (price ? 'Valor sujeito à confirmação com a loja.' : 'Fale com Vilmar para consultar o valor.') + '</small></div>' +
          '<dl class="specs">' + specs.map(function (s) {
            return '<div><dt>' + M.esc(s[0]) + '</dt><dd>' + M.esc(s[1]) + '</dd></div>';
          }).join('') + '</dl>' +
          (b.descricao ? '<p class="detail-desc">' + M.esc(b.descricao) + '</p>' : '') +
          '<div class="detail-actions">' +
            (status === 'vendida'
              ? '<a class="btn btn--light" href="/estoque.html">Ver motos disponíveis</a>'
              : '<a class="btn btn--wa" href="' + M.wa(msg) + '" target="_blank" rel="noopener" data-bike-cta="' + M.esc(b.id) + '">' +
                  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.02L2 22l5.1-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18a8 8 0 0 1-4.1-1.12l-.3-.18-3.02.88.87-2.94-.2-.3A8 8 0 1 1 12.04 20Zm4.4-6a14 14 0 0 1-1.65-.78c-.22-.12-.39-.12-.55.12-.16.24-.63.78-.77.94-.14.16-.28.18-.52.06a12 12 0 0 1-1.92-1.18 8.1 8.1 0 0 1-1.33-1.65c-.14-.24-.02-.37.1-.49.1-.11.24-.28.36-.42.12-.14.16-.24.24-.4a.44.44 0 0 0-.02-.42c-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg>' +
                  'Quero esta moto</a>' +
                '<a class="btn btn--ghost" href="/#financiamento">Consultar financiamento</a>' +
                '<a class="btn btn--ghost" href="/#troca">Avaliar minha moto na troca</a>') +
          '</div>' +
          '<div class="trust-line"><span>Atendimento direto com Vilmar</span><span>Em Tubarão, SC</span></div>' +
        '</div>' +
      '</article>' +
      '<section class="section--tight" style="margin-top:44px">' +
        '<div class="section-head"><h2 style="font-size:clamp(1.7rem,4vw,2.4rem)">Outras opções</h2>' +
        '<a class="text-link" href="/estoque.html">Ver estoque completo <span class="arw">→</span></a></div>' +
        related(b) +
      '</section>';

    var main = root.querySelector('#main-photo');
    root.querySelectorAll('.gallery-thumbs button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        main.src = btn.dataset.src;
        main.alt = 'Foto da ' + name + ' na MOTO 7, Tubarão SC';
        root.querySelectorAll('.gallery-thumbs button').forEach(function (other) {
          other.setAttribute('aria-current', String(other === btn));
        });
      });
    });

    updateMeta(b, name);
    var layout = root.closest('.catalog-layout');
    if (layout) layout.style.paddingTop = 'calc(var(--header-h) + 26px)';
  }

  function related(b) {
    var others = bikes.filter(function (x) {
      return x.id !== b.id && M.isAvailable(x) && (!b.tipo || x.tipo === b.tipo);
    });
    if (others.length < 3) {
      others = others.concat(bikes.filter(function (x) {
        return x.id !== b.id && M.isAvailable(x) && others.indexOf(x) === -1;
      }));
    }
    if (!others.length) return '<p class="lead">Veja o catálogo completo para outras motos.</p>';
    return '<div class="card-grid">' + others.slice(0, 3).map(function (x) { return M.bikeCard(x); }).join('') + '</div>';
  }

  function updateMeta(b, name) {
    var used = b.condicao !== 'nova';
    var url = BASE + '/estoque.html?id=' + encodeURIComponent(b.id);
    var titulo = name + (b.ano ? ' ' + b.ano : '');
    var image = fotosDo(b);
    document.title = titulo + (used ? ' usada em Tubarão' : ' em Tubarão') + ' | MOTO 7';
    var descText = titulo + (used ? ' usada' : '') + (b.km ? ', ' + M.km(b.km) : '') +
      ' na MOTO 7 em Tubarão, SC.' + (b.preco ? ' Valor: ' + M.money(b.preco) + '.' : '') +
      ' Veja as fotos e fale com o Vilmar pelo WhatsApp.';
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', descText);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:title', titulo + ' | MOTO 7');
    setMeta('property', 'og:description', descText);
    setMeta('property', 'og:type', 'product');
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:title', titulo + ' | MOTO 7');
    setMeta('name', 'twitter:description', descText);
    setMeta('name', 'twitter:image', image);
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', url);

    var ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: name,
      image: (b.fotos || []).slice(0, 5).map(function (f) {
        return /^https?:|^data:/.test(f) ? f : BASE + (f.charAt(0) === '/' ? '' : '/') + f;
      }),
      description: b.descricao || (name + ' disponível na MOTO 7, revenda de motos em Tubarão, SC.'),
      sku: String(b.id),
      itemCondition: used ? 'https://schema.org/UsedCondition' : 'https://schema.org/NewCondition',
      brand: { '@type': 'Brand', name: b.marca || 'MOTO 7' },
      model: b.modelo || undefined,
      color: b.cor || undefined,
      mileageFromOdometer: b.km ? { '@type': 'QuantitativeValue', value: Number(b.km), unitCode: 'KMT' } : undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BRL',
        price: b.preco || undefined,
        availability: b.status === 'vendida' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
        url: url,
        seller: { '@type': 'AutoDealer', name: 'MOTO 7', telephone: '+5548998457651' }
      },
      additionalProperty: [
        { '@type': 'PropertyValue', name: 'Ano', value: b.ano },
        { '@type': 'PropertyValue', name: 'Quilometragem', value: M.km(b.km) },
        { '@type': 'PropertyValue', name: 'Cilindrada', value: b.cilindrada ? b.cilindrada + ' cc' : undefined },
        { '@type': 'PropertyValue', name: 'Cor', value: b.cor }
      ].filter(function (p) { return p.value; })
    };
    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'bike-ld';
    script.textContent = JSON.stringify(ld);
    var old = document.getElementById('bike-ld');
    if (old) old.remove();
    document.head.appendChild(script);

    var bc = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: 'Estoque de motos usadas', item: BASE + '/estoque.html' },
        { '@type': 'ListItem', position: 3, name: titulo, item: url }
      ]
    };
    var estoqueBc = document.getElementById('estoque-breadcrumb');
    if (estoqueBc) estoqueBc.remove();
    var bcScript = document.createElement('script');
    bcScript.type = 'application/ld+json';
    bcScript.id = 'bike-breadcrumb';
    bcScript.textContent = JSON.stringify(bc);
    var oldBc = document.getElementById('bike-breadcrumb');
    if (oldBc) oldBc.remove();
    document.head.appendChild(bcScript);
  }

  /* ------------------------- helpers ------------------------- */
  function setMeta(attr, name, value) {
    var el = document.querySelector('meta[' + attr + '="' + name + '"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
    el.setAttribute('content', value);
  }

  function unique(list) {
    return Array.from(new Set(list.filter(function (v) { return v !== undefined && v !== null && v !== ''; })));
  }

  function field(label, control) {
    var match = control.match(/id="([^"]+)"/);
    return '<div class="field"><label for="' + (match ? match[1] : '') + '">' + label + '</label>' + control + '</div>';
  }

  function select(name, options, emptyLabel, labels) {
    return '<select name="' + name + '" id="f-' + name + '"><option value="">' + emptyLabel + '</option>' +
      options.map(function (o) {
        return '<option value="' + M.esc(o) + '">' + M.esc(labels ? (labels[o] || o) : o) + '</option>';
      }).join('') + '</select>';
  }

  function tag(label, key) {
    return '<span class="filter-tag">' + M.esc(label) +
      '<button type="button" data-clear="' + key + '" aria-label="Remover filtro ' + M.esc(label) + '">×</button></span>';
  }

  function skeleton() {
    return '<div class="card-grid">' + [1, 2, 3].map(function () {
      return '<div class="bike-card" aria-hidden="true"><div class="bike-media"><div class="bike-ph">M7</div></div>' +
        '<div class="bike-body"><h3>Carregando…</h3></div></div>';
    }).join('') + '</div>';
  }
})();
