/* app.js — Interfaz del Cotizador de envíos. Usa window.Calc (calc.js). */
(function () {
  'use strict';

  var Calc = window.Calc;
  var STORAGE_KEY = 'cotizador-envios-v1';

  function emptyProduct() {
    return { name: '', grams: '', qty: '1' };
  }

  function defaultState() {
    return {
      mode: 'products',
      products: [emptyProduct()],
      totalKg: '',
      boxes: '1',
      largo: '',
      ancho: '',
      alto: '',
      price: ''
    };
  }

  // ---------- Elementos ----------
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    form: $('form'),
    modeProducts: $('mode-products'),
    modeTotal: $('mode-total'),
    panelProducts: $('panel-products'),
    panelTotal: $('panel-total'),
    list: $('product-list'),
    add: $('add-product'),
    productsTotal: $('products-total'),
    totalKg: $('total-kg'),
    boxes: $('boxes'),
    largo: $('largo'),
    ancho: $('ancho'),
    alto: $('alto'),
    price: $('price'),
    clear: $('clear'),
    results: $('results'),
    live: $('live'),
    summaryWrap: $('summary-wrap'),
    summary: $('summary'),
    copy: $('copy'),
    whatsapp: $('whatsapp'),
    copyStatus: $('copy-status')
  };

  // ---------- Estado y almacenamiento ----------
  var state = load();
  var rowCounter = 0;

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var data = JSON.parse(raw);
      var s = defaultState();
      Object.keys(s).forEach(function (k) {
        if (data[k] !== undefined && data[k] !== null) s[k] = data[k];
      });
      if (!Array.isArray(s.products)) s.products = [emptyProduct()];
      s.products = s.products.map(function (p) {
        return { name: String(p.name || ''), grams: String(p.grams || ''), qty: String(p.qty || '') };
      });
      if (!s.products.length) s.products = [emptyProduct()];
      if (s.mode !== 'total') s.mode = 'products';
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* almacenamiento no disponible: seguimos sin guardar */ }
  }

  // ---------- Utilidades ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toInput() {
    return {
      mode: state.mode,
      products: state.products,
      totalKg: state.totalKg,
      boxes: state.boxes,
      dims: { largo: state.largo, ancho: state.ancho, alto: state.alto },
      pricePerKg: state.price
    };
  }

  // ---------- Productos ----------
  function productRowHTML(p, i) {
    var id = 'p' + (++rowCounter);
    var n = i + 1;
    return '' +
      '<li class="product-row" data-index="' + i + '">' +
        '<div class="field f-name">' +
          '<label for="' + id + '-name">Producto ' + n + '</label>' +
          '<input id="' + id + '-name" data-field="name" type="text" autocomplete="off" placeholder="Ej: Camiseta" value="' + esc(p.name) + '">' +
        '</div>' +
        '<div class="field f-grams">' +
          '<label for="' + id + '-grams">Gramos c/u</label>' +
          '<input id="' + id + '-grams" data-field="grams" type="text" inputmode="decimal" autocomplete="off" placeholder="g" value="' + esc(p.grams) + '">' +
        '</div>' +
        '<div class="field f-qty">' +
          '<label for="' + id + '-qty">Cantidad</label>' +
          '<input id="' + id + '-qty" data-field="qty" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="' + esc(p.qty) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-icon remove" data-action="remove" aria-label="Quitar producto ' + n + '" title="Quitar producto">✕</button>' +
      '</li>';
  }

  function renderProducts() {
    el.list.innerHTML = state.products.map(productRowHTML).join('');
    var only = state.products.length === 1;
    Array.prototype.forEach.call(el.list.querySelectorAll('[data-action="remove"]'), function (b) {
      b.disabled = only;
    });
  }

  function updateProductsTotal() {
    el.productsTotal.textContent = Calc.formatKg(Calc.productsTotalKg(state.products)) + ' kg';
  }

  el.list.addEventListener('input', function (e) {
    var t = e.target;
    var row = t.closest('.product-row');
    if (!row || !t.dataset.field) return;
    var i = Number(row.dataset.index);
    state.products[i][t.dataset.field] = t.value;
    update();
  });

  el.list.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action="remove"]');
    if (!btn || btn.disabled) return;
    var i = Number(btn.closest('.product-row').dataset.index);
    state.products.splice(i, 1);
    if (!state.products.length) state.products.push(emptyProduct());
    renderProducts();
    update();
    // Mueve el foco a un lugar lógico
    var rows = el.list.querySelectorAll('.product-row');
    var target = rows[Math.min(i, rows.length - 1)];
    var focusEl = target && target.querySelector('input');
    (focusEl || el.add).focus();
  });

  el.add.addEventListener('click', function () {
    state.products.push(emptyProduct());
    renderProducts();
    update();
    var rows = el.list.querySelectorAll('.product-row');
    rows[rows.length - 1].querySelector('input').focus();
  });

  // ---------- Modo ----------
  function applyMode() {
    var isProducts = state.mode === 'products';
    el.modeProducts.checked = isProducts;
    el.modeTotal.checked = !isProducts;
    el.panelProducts.hidden = !isProducts;
    el.panelTotal.hidden = isProducts;
  }

  [el.modeProducts, el.modeTotal].forEach(function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return;
      state.mode = r.value === 'total' ? 'total' : 'products';
      applyMode();
      update();
    });
  });

  // ---------- Campos simples ----------
  var simpleFields = { totalKg: el.totalKg, boxes: el.boxes, largo: el.largo, ancho: el.ancho, alto: el.alto, price: el.price };
  Object.keys(simpleFields).forEach(function (key) {
    simpleFields[key].addEventListener('input', function (e) {
      state[key] = e.target.value;
      update();
    });
  });

  function fillFields() {
    Object.keys(simpleFields).forEach(function (key) {
      simpleFields[key].value = state[key];
    });
  }

  el.form.addEventListener('submit', function (e) { e.preventDefault(); });

  // ---------- Resultados ----------
  var lastSummary = '';
  var liveTimer = null;

  function announce(text) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () { el.live.textContent = text; }, 700);
  }

  function renderResults(r) {
    if (!r.ok) {
      el.results.innerHTML =
        '<div class="empty"><p>Completa los datos y aquí verás tu cotización ✨</p><ul>' +
        r.errors.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') +
        '</ul></div>';
      el.summaryWrap.hidden = true;
      lastSummary = '';
      announce('Faltan datos: ' + r.errors.join(' '));
      return;
    }

    var kg = Calc.formatKg;
    var cajasTxt = r.boxes === 1 ? 'caja' : 'cajas';
    var html = '';

    html += '<div class="big">' +
      '<p class="big-label">Peso a cobrar por caja</p>' +
      '<p class="big-value">' + r.kgPerBox + ' <small>kg</small></p>' +
      '<span class="badge ' + (r.category === 'express' ? 'badge-express' : 'badge-terrestre') + '">' + esc(r.categoryLabel) + '</span>' +
      '</div>';

    html += '<dl class="stats">';
    html += stat('Peso real total', kg(r.totalRealKg) + ' kg');
    html += stat('Cajas', r.boxes + ' ' + cajasTxt);
    html += stat('Peso real por caja', kg(r.realPerBoxKg) + ' kg');
    if (r.volumetricKg !== null) {
      html += stat('Peso volumétrico por caja <span class="estimado">estimado</span>', kg(r.volumetricKg) + ' kg');
    } else {
      html += stat('Peso volumétrico <span class="estimado">estimado</span>', 'Sin medidas');
    }
    html += stat('Total kilos a cobrar', r.totalKgCharged + ' kg', 'stat-wide');
    if (r.estimatedCost !== null) {
      html += stat('Costo estimado (' + r.totalKgCharged + ' kg × ' + esc(Calc.formatCOP(r.pricePerKg)) + ')',
        esc(Calc.formatCOP(r.estimatedCost)), 'stat-wide stat-cost');
    }
    html += '</dl>';

    if (r.usesVolumetric) {
      html += '<p class="tip">📐 Tu caja abulta más de lo que pesa: se cobra por <strong>peso volumétrico estimado</strong>. Una caja más pequeña te puede salir más barata.</p>';
    }

    if (r.over32) {
      html += '<p class="alert"><strong>Ojo: cada caja supera 32 kg: divide en más cajas.</strong> ' +
        (r.suggestedBoxes32
          ? 'Necesitas mínimo <strong>' + r.suggestedBoxes32 + ' cajas</strong> para que ninguna pase de 32 kg.'
          : 'Con estas medidas la caja ya pasa de 32 kg por volumen; usa cajas más pequeñas.') +
        '</p>';
    }

    if (r.category !== 'express') {
      if (r.minBoxesExpress) {
        html += '<p class="tip">💡 Tip: si lo divides en <strong>' + r.minBoxesExpress + ' cajas</strong>, cada una queda en 8 kg o menos y todo iría como <strong>Paquete express</strong>.</p>';
      } else {
        html += '<p class="tip">💡 Tip: con estas medidas cada caja pesa más de 8 kg por volumen, así que no alcanza para Paquete express. Prueba con cajas más pequeñas.</p>';
      }
    }

    html += '<p class="note">Paquete express: hasta 8 kg por caja. Mercancía terrestre: desde 9 kg. Valores estimados; los precios y reglas exactas dependen de cada transportadora.</p>';

    el.results.innerHTML = html;

    lastSummary = Calc.buildSummary(r, toInput());
    el.summary.textContent = lastSummary;
    el.whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(lastSummary);
    el.summaryWrap.hidden = false;

    announce('Resultado: ' + r.boxes + ' ' + cajasTxt + ' de ' + r.kgPerBox + ' kilos, ' + r.categoryLabel +
      '. Total ' + r.totalKgCharged + ' kilos a cobrar' +
      (r.estimatedCost !== null ? ', costo estimado ' + Calc.formatCOP(r.estimatedCost) : '') +
      (r.over32 ? '. Atención: cada caja supera 32 kilos.' : '.'));
  }

  function stat(label, value, cls) {
    return '<div class="stat ' + (cls || '') + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }

  function update() {
    updateProductsTotal();
    renderResults(Calc.quote(toInput()));
    el.copyStatus.textContent = '';
    save();
  }

  // ---------- Copiar y compartir ----------
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copied(ok) {
    el.copyStatus.textContent = ok
      ? '¡Listo! Resumen copiado. Pégalo donde quieras.'
      : 'No pudimos copiar automáticamente. Selecciona el resumen y cópialo a mano.';
    el.copy.focus();
  }

  el.copy.addEventListener('click', function () {
    if (!lastSummary) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(lastSummary).then(
        function () { copied(true); },
        function () { copied(fallbackCopy(lastSummary)); }
      );
    } else {
      copied(fallbackCopy(lastSummary));
    }
  });

  el.whatsapp.addEventListener('click', function (e) {
    if (!lastSummary) e.preventDefault();
  });

  // ---------- Limpiar ----------
  el.clear.addEventListener('click', function () {
    if (!window.confirm('¿Seguro que quieres borrar todos los datos?')) return;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* nada */ }
    state = defaultState();
    fillFields();
    applyMode();
    renderProducts();
    update();
    el.copyStatus.textContent = 'Datos borrados.';
    el.list.querySelector('input').focus();
  });

  // ---------- Inicio ----------
  fillFields();
  applyMode();
  renderProducts();
  update();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* sin modo offline */ });
    });
  }
})();
