/*
 * calc.js — Lógica pura del Cotizador de envíos para vendedores.
 * Sin dependencias. Funciona en el navegador (window.Calc) y en Node (module.exports).
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.Calc = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Divisor volumétrico estándar (cm³ por kg). */
  var VOLUMETRIC_DIVISOR = 5000;
  /** Máximo de kilos por caja para "Paquete express". */
  var EXPRESS_MAX_KG = 8;
  /** Máximo recomendado de kilos por caja. */
  var MAX_BOX_KG = 32;

  var CATEGORIES = {
    express: 'Paquete express',
    terrestre: 'Mercancía terrestre'
  };

  /**
   * Convierte texto o número a número. Acepta coma decimal ("8,5").
   * Devuelve NaN si no es un número válido.
   */
  function parseNumber(value) {
    if (typeof value === 'number') return isFinite(value) ? value : NaN;
    if (value === null || value === undefined) return NaN;
    var s = String(value).trim().replace(/\s+/g, '').replace(',', '.');
    if (s === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  /** Redondea a 3 decimales (gramos) para evitar errores de punto flotante. */
  function round3(x) {
    return Math.round(x * 1000) / 1000;
  }

  /**
   * Redondea kilos a entero: decimal >= .5 sube, < .5 baja. Mínimo 1 kg.
   * Se trabaja en gramos enteros para evitar errores de punto flotante.
   *   8.5 -> 9, 8.4 -> 8, 8.65 -> 9, 0.2 -> 1
   */
  function roundKg(kg) {
    var n = Number(kg);
    if (!(n > 0)) return 1;
    var grams = Math.round(n * 1000);
    var whole = Math.floor((grams + 500) / 1000);
    return Math.max(1, whole);
  }

  /**
   * Suma el peso total (kg) de una lista de productos.
   * Cada producto: { name, grams (por unidad), qty }.
   * Filas vacías o inválidas se ignoran.
   */
  function productsTotalKg(products) {
    if (!Array.isArray(products)) return 0;
    var totalGrams = 0;
    for (var i = 0; i < products.length; i++) {
      var p = products[i] || {};
      var g = parseNumber(p.grams);
      var q = parseNumber(p.qty);
      if (g > 0 && q > 0) totalGrams += g * q;
    }
    return round3(totalGrams / 1000);
  }

  /**
   * Peso volumétrico estimado (kg) = largo * ancho * alto / 5000.
   * Devuelve null si falta alguna medida o no es positiva.
   */
  function volumetricKg(dims) {
    if (!dims) return null;
    var l = parseNumber(dims.largo);
    var a = parseNumber(dims.ancho);
    var h = parseNumber(dims.alto);
    if (!(l > 0 && a > 0 && h > 0)) return null;
    return round3((l * a * h) / VOLUMETRIC_DIVISOR);
  }

  /** Peso a cobrar por caja (sin redondear): el mayor entre real y volumétrico. */
  function chargeableKg(realPerBox, volKg) {
    var real = Number(realPerBox) || 0;
    if (volKg === null || volKg === undefined) return round3(real);
    return round3(Math.max(real, volKg));
  }

  /** Tipo de envío según los kilos redondeados de una caja. */
  function categoryFor(roundedKg) {
    return roundedKg <= EXPRESS_MAX_KG ? 'express' : 'terrestre';
  }

  /**
   * Mínimo de cajas para que cada caja (redondeada) quede en <= maxKg.
   * Devuelve null si es imposible (p. ej. la caja sola ya pesa más por volumen).
   */
  function minBoxes(totalKg, maxKg, volKg) {
    var total = Number(totalKg) || 0;
    if (volKg !== null && volKg !== undefined && roundKg(volKg) > maxKg) return null;
    if (total <= 0) return 1;
    var start = Math.max(1, Math.floor(total / (maxKg + 0.5)));
    for (var n = start; n <= start + 100000; n++) {
      var perBox = round3(total / n);
      if (roundKg(chargeableKg(perBox, volKg)) <= maxKg) return n;
    }
    return null;
  }

  /**
   * Calcula la cotización completa.
   * input: {
   *   mode: 'products' | 'total',
   *   products: [{ name, grams, qty }],
   *   totalKg, boxes,
   *   dims: { largo, ancho, alto },
   *   pricePerKg
   * }
   */
  function quote(input) {
    input = input || {};
    var errors = [];
    var mode = input.mode === 'total' ? 'total' : 'products';

    var totalReal;
    if (mode === 'products') {
      totalReal = productsTotalKg(input.products);
      if (!(totalReal > 0)) errors.push('Agrega al menos un producto con peso y cantidad.');
    } else {
      var t = parseNumber(input.totalKg);
      totalReal = t > 0 ? round3(t) : 0;
      if (!(totalReal > 0)) errors.push('Escribe el peso total en kilos.');
    }

    var boxes = parseNumber(input.boxes);
    if (!(boxes >= 1) || Math.floor(boxes) !== boxes) {
      errors.push('El número de cajas debe ser un entero de 1 en adelante.');
    }

    if (errors.length) return { ok: false, errors: errors, mode: mode };

    var vol = volumetricKg(input.dims);
    var realPerBox = round3(totalReal / boxes);
    var chargeable = chargeableKg(realPerBox, vol);
    var kgPerBox = roundKg(chargeable);
    var category = categoryFor(kgPerBox);
    var totalKgCharged = kgPerBox * boxes;
    var over32 = kgPerBox > MAX_BOX_KG;

    var price = parseNumber(input.pricePerKg);
    var hasPrice = price > 0;

    return {
      ok: true,
      errors: [],
      mode: mode,
      totalRealKg: totalReal,
      boxes: boxes,
      realPerBoxKg: realPerBox,
      volumetricKg: vol,
      usesVolumetric: vol !== null && vol > realPerBox,
      chargeablePerBoxKg: chargeable,
      kgPerBox: kgPerBox,
      category: category,
      categoryLabel: CATEGORIES[category],
      totalKgCharged: totalKgCharged,
      over32: over32,
      suggestedBoxes32: over32 ? minBoxes(totalReal, MAX_BOX_KG, vol) : null,
      minBoxesExpress: minBoxes(totalReal, EXPRESS_MAX_KG, vol),
      pricePerKg: hasPrice ? price : null,
      estimatedCost: hasPrice ? Math.round(totalKgCharged * price) : null
    };
  }

  /** Formatea pesos colombianos: $ 120.000 */
  function formatCOP(value) {
    try {
      return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0,
        minimumFractionDigits: 0
      }).format(value);
    } catch (e) {
      return '$ ' + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
  }

  /** Formatea kilos con coma decimal (hasta 3 decimales): 8,65 */
  function formatKg(value) {
    var n = round3(Number(value) || 0);
    try {
      return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 }).format(n);
    } catch (e) {
      return String(n).replace('.', ',');
    }
  }

  /** Resumen en texto plano (español) para copiar o compartir. */
  function buildSummary(result, input) {
    if (!result || !result.ok) return '';
    input = input || {};
    var lines = [];
    lines.push('📦 Cotización de envío');
    lines.push('');

    if (result.mode === 'products' && Array.isArray(input.products)) {
      var items = input.products.filter(function (p) {
        return p && parseNumber(p.grams) > 0 && parseNumber(p.qty) > 0;
      });
      if (items.length) {
        lines.push('Productos:');
        items.forEach(function (p) {
          var name = String(p.name || '').trim() || 'Producto';
          lines.push('- ' + name + ': ' + formatKg(parseNumber(p.grams)) + ' g x ' + formatKg(parseNumber(p.qty)));
        });
        lines.push('');
      }
    }

    lines.push('Peso real total: ' + formatKg(result.totalRealKg) + ' kg');
    lines.push('Cajas: ' + result.boxes);
    lines.push('Peso real por caja: ' + formatKg(result.realPerBoxKg) + ' kg');
    if (result.volumetricKg !== null) {
      var d = input.dims || {};
      lines.push(
        'Peso volumétrico estimado por caja: ' + formatKg(result.volumetricKg) + ' kg (' +
        formatKg(parseNumber(d.largo)) + ' x ' + formatKg(parseNumber(d.ancho)) + ' x ' +
        formatKg(parseNumber(d.alto)) + ' cm)'
      );
    }
    lines.push('Peso a cobrar por caja: ' + result.kgPerBox + ' kg' + (result.usesVolumetric ? ' (por volumen)' : ''));
    lines.push('Tipo de envío: ' + result.categoryLabel);
    lines.push('Total kilos a cobrar: ' + result.totalKgCharged + ' kg');

    if (result.over32) {
      lines.push('');
      if (result.suggestedBoxes32) {
        lines.push('⚠️ Cada caja supera 32 kg: divide en más cajas (mínimo ' + result.suggestedBoxes32 + ').');
      } else {
        lines.push('⚠️ Cada caja supera 32 kg: usa cajas más pequeñas.');
      }
    }
    if (result.category !== 'express' && result.minBoxesExpress) {
      lines.push('Tip: con ' + result.minBoxesExpress + ' cajas todo iría como Paquete express.');
    }

    if (result.estimatedCost !== null) {
      lines.push('');
      lines.push('Costo estimado: ' + formatCOP(result.estimatedCost) + ' (a ' + formatCOP(result.pricePerKg) + ' por kilo)');
    }
    lines.push('');
    lines.push('Valores estimados. Los precios dependen de cada transportadora.');
    return lines.join('\n');
  }

  return {
    VOLUMETRIC_DIVISOR: VOLUMETRIC_DIVISOR,
    EXPRESS_MAX_KG: EXPRESS_MAX_KG,
    MAX_BOX_KG: MAX_BOX_KG,
    CATEGORIES: CATEGORIES,
    parseNumber: parseNumber,
    round3: round3,
    roundKg: roundKg,
    productsTotalKg: productsTotalKg,
    volumetricKg: volumetricKg,
    chargeableKg: chargeableKg,
    categoryFor: categoryFor,
    minBoxes: minBoxes,
    quote: quote,
    formatCOP: formatCOP,
    formatKg: formatKg,
    buildSummary: buildSummary
  };
});
