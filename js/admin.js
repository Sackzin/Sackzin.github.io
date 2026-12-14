/* MOTO 7 — gerenciador de estoque (ferramenta local).
   Grava no localStorage deste navegador. Para publicar, exporte o JSON
   e substitua data/motos.json no site. */
(function () {
  'use strict';

  var KEY = 'moto7-admin-stock-v1';
  var form = document.querySelector('#bike-form');
  var list = document.querySelector('#admin-list');
  var toastEl = document.querySelector('#toast');
  var photosField = form.elements.fotos;
  var preview = document.querySelector('#photo-preview');
  var storageNote = document.querySelector('#storage-note');
  var stock = [];
  var toastTimer;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(v) {
    var n = Number(v);
    return v && isFinite(n) && n > 0 ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }) : 'Sem preço';
  }
  function newId() {
    return 'm7-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function notify(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3400);
  }

  function validBike(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return false;
    if (typeof b.marca !== 'string' || !b.marca.trim()) return false;
    if (typeof b.modelo !== 'string' || !b.modelo.trim()) return false;
    if (!Number.isInteger(Number(b.ano)) || Number(b.ano) < 1950 || Number(b.ano) > 2027) return false;
    if (b.preco !== undefined && b.preco !== '' && (!isFinite(Number(b.preco)) || Number(b.preco) < 0)) return false;
    if (b.km !== undefined && b.km !== '' && (!isFinite(Number(b.km)) || Number(b.km) < 0)) return false;
    if (b.status && ['disponivel', 'reservada', 'vendida'].indexOf(b.status) === -1) return false;
    if (b.fotos !== undefined && !Array.isArray(b.fotos)) return false;
    return true;
  }

  function photosFromField() {
    return String(photosField.value || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function setPhotos(arr) {
    photosField.value = arr.join('\n');
    renderPreview();
  }

  function renderPreview() {
    var arr = photosFromField();
    preview.innerHTML = arr.map(function (src, i) {
      return '<div class="admin-thumb"><img src="' + esc(src) + '" alt="Foto ' + (i + 1) + '" loading="lazy">' +
        '<button type="button" data-remove-photo="' + i + '" aria-label="Remover foto ' + (i + 1) + '">×</button></div>';
    }).join('');
  }

  function storageBytes() {
    try { return new Blob([JSON.stringify(stock)]).size; } catch (e) { return 0; }
  }

  function updateStorageNote() {
    if (!storageNote) return;
    var kb = Math.round(storageBytes() / 1024);
    storageNote.textContent = 'Estoque local: ' + stock.length + ' moto(s) · ' + kb + ' KB. ' +
      (kb > 3500 ? 'Atenção: perto do limite do navegador. Exporte o JSON e use fotos menores.' : 'O navegador guarda até cerca de 5 MB.');
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(stock));
    } catch (e) {
      notify('Não foi possível salvar: o navegador está cheio. Remova fotos ou exporte o JSON.');
      return false;
    }
    render();
    return true;
  }

  function render() {
    var q = String(document.querySelector('#search').value || '').toLowerCase();
    var filtered = stock.filter(function (b) {
      return (b.marca + ' ' + b.modelo + ' ' + (b.versao || '') + ' ' + b.ano + ' ' + (b.tipo || '')).toLowerCase().indexOf(q) > -1;
    });
    document.querySelector('#bike-count').textContent = String(stock.length);
    updateStorageNote();

    if (!filtered.length) {
      list.innerHTML = '<div class="admin-empty">' +
        (stock.length ? 'Nenhuma moto para esta busca.' : 'Nenhuma moto cadastrada. Preencha o formulário acima ou importe um arquivo JSON.') +
        '</div>';
      return;
    }

    list.innerHTML = filtered.map(function (b) {
      var status = b.status || 'disponivel';
      var thumb = b.fotos && b.fotos[0]
        ? '<img src="' + esc(b.fotos[0]) + '" alt="">'
        : 'M7';
      return '<article class="admin-row">' +
        '<div class="admin-row-photo">' + thumb + '</div>' +
        '<div><div class="admin-row-title">' + esc([b.marca, b.modelo, b.versao].filter(Boolean).join(' ')) + '</div>' +
          '<div class="admin-row-meta">' +
            '<span>' + esc(b.ano) + '</span>' +
            (b.km !== undefined && b.km !== '' ? '<span>' + Number(b.km).toLocaleString('pt-BR') + ' km</span>' : '') +
            '<span>' + esc(money(b.preco)) + '</span>' +
            (b.tipo ? '<span>' + esc({ street: 'Street', trail: 'Trail', esportiva: 'Esportiva', scooter: 'Scooter', custom: 'Custom', trabalho: 'Trabalho', outra: 'Outra' }[b.tipo] || b.tipo) + '</span>' : '') +
            '<span class="pill ' + esc(status) + '">' + esc({ disponivel: 'Disponível', reservada: 'Reservada', vendida: 'Vendida' }[status] || status) + '</span>' +
            (b.destaque ? '<span class="pill">Destaque</span>' : '') +
          '</div></div>' +
        '<div class="admin-row-actions">' +
          '<button type="button" data-action="edit" data-id="' + esc(b.id) + '">Editar</button>' +
          '<button type="button" data-action="status" data-id="' + esc(b.id) + '">Mudar status</button>' +
          '<button type="button" data-action="feature" data-id="' + esc(b.id) + '">' + (b.destaque ? 'Tirar destaque' : 'Destacar') + '</button>' +
          '<button type="button" data-action="delete" data-id="' + esc(b.id) + '">Excluir</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function resetForm() {
    form.reset();
    form.elements.id.value = '';
    document.querySelector('#form-mode').textContent = 'Nova motocicleta';
    document.querySelector('#save-bike').textContent = 'Cadastrar motocicleta';
    document.querySelector('#cancel-edit').hidden = true;
    form.querySelectorAll('.has-error').forEach(function (el) { el.classList.remove('has-error'); });
    renderPreview();
  }

  function markError(field, msg) {
    var wrap = field.closest('.field');
    if (!wrap) { notify(msg); return; }
    wrap.classList.add('has-error');
    var err = wrap.querySelector('.field-error');
    if (err) err.textContent = msg;
    field.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var bike = {
      id: d.get('id') || newId(),
      marca: String(d.get('marca') || '').trim(),
      modelo: String(d.get('modelo') || '').trim(),
      ano: Number(d.get('ano')),
      status: d.get('status') || 'disponivel',
      destaque: d.has('destaque'),
      fotos: photosFromField()
    };
    ['versao', 'cor', 'descricao', 'tipo'].forEach(function (f) {
      var v = String(d.get(f) || '').trim();
      if (v) bike[f] = v;
    });
    ['km', 'cilindrada', 'preco'].forEach(function (f) {
      if (d.get(f) !== '') bike[f] = Number(d.get(f));
    });

    if (!bike.marca) { markError(form.elements.marca, 'Informe a marca.'); return; }
    if (!bike.modelo) { markError(form.elements.modelo, 'Informe o modelo.'); return; }
    if (!Number.isInteger(bike.ano) || bike.ano < 1950 || bike.ano > 2027) {
      markError(form.elements.ano, 'Ano entre 1950 e 2027.');
      return;
    }
    if (bike.preco !== undefined && bike.preco < 0) { markError(form.elements.preco, 'Preço inválido.'); return; }
    if (!validBike(bike)) { notify('Revise os campos antes de salvar.'); return; }

    var index = stock.findIndex(function (item) { return item.id === bike.id; });
    if (index >= 0) stock[index] = bike; else stock.unshift(bike);
    if (persist()) notify(index >= 0 ? 'Moto atualizada neste navegador.' : 'Moto cadastrada neste navegador.');
    resetForm();
  });

  document.querySelector('#cancel-edit').addEventListener('click', resetForm);
  document.querySelector('#search').addEventListener('input', render);

  list.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-action]');
    if (!btn) return;
    var bike = stock.filter(function (item) { return item.id === btn.dataset.id; })[0];
    if (!bike) return;

    if (btn.dataset.action === 'edit') {
      form.elements.id.value = bike.id;
      ['marca', 'modelo', 'versao', 'ano', 'km', 'cilindrada', 'cor', 'preco', 'tipo', 'status', 'descricao']
        .forEach(function (name) {
          if (form.elements[name]) form.elements[name].value = bike[name] == null ? '' : bike[name];
        });
      form.elements.destaque.checked = !!bike.destaque;
      setPhotos(bike.fotos || []);
      document.querySelector('#form-mode').textContent = 'Editando motocicleta';
      document.querySelector('#save-bike').textContent = 'Salvar alterações';
      document.querySelector('#cancel-edit').hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      form.elements.marca.focus({ preventScroll: true });
    } else if (btn.dataset.action === 'status') {
      var states = ['disponivel', 'reservada', 'vendida'];
      bike.status = states[(states.indexOf(bike.status || 'disponivel') + 1) % states.length];
      persist();
      notify('Status: ' + bike.status + '.');
    } else if (btn.dataset.action === 'feature') {
      bike.destaque = !bike.destaque;
      persist();
      notify(bike.destaque ? 'Moto marcada como destaque.' : 'Destaque removido.');
    } else if (btn.dataset.action === 'delete') {
      if (confirm('Excluir ' + bike.marca + ' ' + bike.modelo + '? A exclusão vale só para este navegador. Exporte o JSON antes se precisar guardar.')) {
        stock = stock.filter(function (item) { return item.id !== bike.id; });
        persist();
        notify('Moto excluída deste navegador.');
      }
    }
  });

  /* upload de fotos: reduz antes de guardar no JSON */
  document.querySelector('#a-upload').addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    var loaded = 0;
    var results = [];
    document.querySelector('#upload-note').textContent = 'Preparando ' + files.length + ' foto(s)…';
    files.forEach(function (file, index) {
      if (!/^image\//.test(file.type)) { loaded++; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 1280;
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          results[index] = canvas.toDataURL('image/jpeg', 0.72);
          done();
        };
        img.onerror = done;
        img.src = reader.result;
      };
      reader.onerror = done;
      reader.readAsDataURL(file);
    });
    function done() {
      loaded++;
      if (loaded < files.length) return;
      var novas = results.filter(Boolean);
      setPhotos(photosFromField().concat(novas));
      var kb = Math.round(novas.reduce(function (sum, uri) { return sum + uri.length * 0.75; }, 0) / 1024);
      document.querySelector('#upload-note').textContent = novas.length
        ? novas.length + ' foto(s) adicionada(s), cerca de ' + kb + ' KB.'
        : 'Nenhuma imagem válida foi selecionada.';
      e.target.value = '';
    }
  });

  preview.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-remove-photo]');
    if (!btn) return;
    var arr = photosFromField();
    arr.splice(Number(btn.dataset.removePhoto), 1);
    setPhotos(arr);
  });
  photosField.addEventListener('input', renderPreview);

  document.querySelector('#export-button').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(stock, null, 2) + '\n'], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'motos.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    notify('motos.json exportado. Substitua data/motos.json no site e publique.');
  });

  /* ---------- pacote ZIP: motos.json + fotos em arquivos ---------- */
  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStore(files) {
    var parts = [];
    var central = [];
    var offset = 0;
    files.forEach(function (f) {
      var name = new TextEncoder().encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var head = new Uint8Array(30 + name.length);
      var dv = new DataView(head.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0x0021, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true);
      head.set(name, 30);
      parts.push(head, data);

      var cen = new Uint8Array(46 + name.length);
      var cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x0021, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      cen.set(name, 46);
      central.push(cen);
      offset += head.length + data.length;
    });
    var centralSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  }

  function base64Bytes(uri) {
    var raw = atob(uri.slice(uri.indexOf(',') + 1));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function download(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }

  document.querySelector('#export-zip').addEventListener('click', function () {
    if (!stock.length) { notify('Cadastre pelo menos uma moto antes de baixar o pacote.'); return; }
    var files = [];
    var json = stock.map(function (bike) {
      var copy = Object.assign({}, bike);
      var base = String(bike.id || newId()).replace(/[^a-z0-9-]/gi, '');
      copy.fotos = (bike.fotos || []).map(function (uri, i) {
        if (!/^data:image\//.test(uri)) return uri;
        var m = /^data:image\/(png|webp|jpeg|jpg)/.exec(uri);
        var ext = m ? (m[1] === 'jpeg' ? 'jpg' : m[1]) : 'jpg';
        var name = 'assets/motos/' + base + '-' + (i + 1) + '.' + ext;
        files.push({ name: name, data: base64Bytes(uri) });
        return '/' + name;
      }).filter(Boolean);
      return copy;
    });
    files.unshift({
      name: 'motos.json',
      data: new TextEncoder().encode(JSON.stringify(json, null, 2) + '\n')
    });
    download(zipStore(files), 'moto7-estoque.zip');
    notify('Pacote pronto: motos.json + ' + (files.length - 1) + ' foto(s). Envie o ZIP para publicar.');
  });

  document.querySelector('#import-button').addEventListener('click', function () {
    document.querySelector('#import-file').click();
  });
  document.querySelector('#import-file').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('O arquivo precisa ser uma lista JSON.');
      var normalized = data.map(function (item) { return Object.assign({}, item, { id: item.id || newId() }); });
      var bad = normalized.findIndex(function (item) { return !validBike(item); });
      if (bad !== -1) throw new Error('Registro ' + (bad + 1) + ' inválido: confira marca, modelo, ano, preço e status.');
      if (!confirm('Importar ' + normalized.length + ' moto(s) e substituir o estoque local atual?')) return;
      stock = normalized;
      persist();
      notify(normalized.length + ' moto(s) importada(s).');
    }).catch(function (err) {
      alert('Importação não realizada: ' + err.message);
    }).finally(function () {
      e.target.value = '';
    });
  });

  document.querySelector('#reset-local').addEventListener('click', function () {
    if (!confirm('Descartar as alterações deste navegador e recarregar data/motos.json?')) return;
    localStorage.removeItem(KEY);
    loadBase();
  });

  function loadBase() {
    fetch('/data/motos.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        stock = Array.isArray(data) ? data : [];
        persist();
        notify('Estoque carregado de data/motos.json.');
      })
      .catch(function (err) {
        stock = [];
        render();
        notify('Não foi possível ler data/motos.json: ' + err.message);
      });
  }

  var stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { stored = null; }
  if (Array.isArray(stored)) {
    stock = stored;
    render();
    notify('Editando o estoque salvo neste navegador.');
  } else {
    loadBase();
  }
  renderPreview();
})();
