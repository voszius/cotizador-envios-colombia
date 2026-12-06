/* Pruebas de calc.js — ejecuta: node test.js */
'use strict';
var assert = require('assert');
var Calc = require('./calc.js');

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (err) {
    failed++;
    console.log('  ✗ ' + name);
    console.log('    ' + (err && err.message));
  }
}

console.log('Cotizador de envíos — pruebas de calc.js\n');

// --- Redondeo ---
test('8,5 kg redondea a 9', function () {
  assert.strictEqual(Calc.roundKg(8.5), 9);
});
test('8,4 kg redondea a 8', function () {
  assert.strictEqual(Calc.roundKg(8.4), 8);
});
test('8,65 kg redondea a 9', function () {
  assert.strictEqual(Calc.roundKg(8.65), 9);
});
test('mínimo 1 kg', function () {
  assert.strictEqual(Calc.roundKg(0.2), 1);
  assert.strictEqual(Calc.roundKg(0), 1);
});
test('evita errores de punto flotante (0.1 + 0.2 + 8.2 = 8.5 -> 9)', function () {
  assert.strictEqual(Calc.roundKg(0.1 + 0.2 + 8.2), 9);
  assert.strictEqual(Calc.roundKg(1.005 + 7.495), 9);
});

// --- parseNumber ---
test('acepta coma decimal', function () {
  assert.strictEqual(Calc.parseNumber('8,5'), 8.5);
  assert.strictEqual(Calc.parseNumber(' 12 '), 12);
  assert.ok(isNaN(Calc.parseNumber('')));
  assert.ok(isNaN(Calc.parseNumber('abc')));
});

// --- Productos ---
test('productos suman 17,3 kg', function () {
  var products = [
    { name: 'Camisetas', grams: 250, qty: 40 },   // 10 kg
    { name: 'Gorras', grams: '150', qty: '30' },  // 4,5 kg
    { name: 'Termos', grams: '350', qty: 8 },     // 2,8 kg
    { name: '', grams: '', qty: '' }              // fila vacía ignorada
  ];
  assert.strictEqual(Calc.productsTotalKg(products), 17.3);
});

test('17,3 kg en 2 cajas -> 8,65 c/u -> 9 kg c/u, Mercancía terrestre', function () {
  var r = Calc.quote({
    mode: 'products',
    products: [
      { name: 'Camisetas', grams: 250, qty: 40 },
      { name: 'Gorras', grams: 150, qty: 30 },
      { name: 'Termos', grams: 350, qty: 8 }
    ],
    boxes: 2
  });
  assert.ok(r.ok);
  assert.strictEqual(r.totalRealKg, 17.3);
  assert.strictEqual(r.realPerBoxKg, 8.65);
  assert.strictEqual(r.kgPerBox, 9);
  assert.strictEqual(r.category, 'terrestre');
  assert.strictEqual(r.categoryLabel, 'Mercancía terrestre');
  assert.strictEqual(r.totalKgCharged, 18);
  assert.strictEqual(r.over32, false);
  assert.strictEqual(r.minBoxesExpress, 3);
});

test('8,4 kg en 1 caja -> 8 kg, Paquete express', function () {
  var r = Calc.quote({ mode: 'total', totalKg: '8,4', boxes: 1 });
  assert.ok(r.ok);
  assert.strictEqual(r.kgPerBox, 8);
  assert.strictEqual(r.category, 'express');
  assert.strictEqual(r.categoryLabel, 'Paquete express');
  assert.strictEqual(r.minBoxesExpress, 1);
});

test('8,5 kg en 1 caja -> 9 kg, Mercancía terrestre', function () {
  var r = Calc.quote({ mode: 'total', totalKg: 8.5, boxes: 1 });
  assert.strictEqual(r.kgPerBox, 9);
  assert.strictEqual(r.category, 'terrestre');
  assert.strictEqual(r.minBoxesExpress, 2);
});

test('70 kg en 2 cajas -> 35 c/u -> advertencia, sugiere 3 cajas', function () {
  var r = Calc.quote({ mode: 'total', totalKg: 70, boxes: 2 });
  assert.strictEqual(r.realPerBoxKg, 35);
  assert.strictEqual(r.kgPerBox, 35);
  assert.strictEqual(r.over32, true);
  assert.strictEqual(r.suggestedBoxes32, 3);
  assert.strictEqual(r.minBoxesExpress, 9);
  assert.ok(/supera 32 kg/.test(Calc.buildSummary(r, {})));
});

test('volumétrico 50x40x30 = 12 kg gana sobre real 5 kg -> 12', function () {
  var dims = { largo: 50, ancho: 40, alto: 30 };
  assert.strictEqual(Calc.volumetricKg(dims), 12);
  var r = Calc.quote({ mode: 'total', totalKg: 5, boxes: 1, dims: dims });
  assert.strictEqual(r.volumetricKg, 12);
  assert.strictEqual(r.usesVolumetric, true);
  assert.strictEqual(r.kgPerBox, 12);
  assert.strictEqual(r.category, 'terrestre');
  // Por volumen la caja ya pesa 12 kg: no se puede llegar a express.
  assert.strictEqual(r.minBoxesExpress, null);
});

test('peso real gana si es mayor que el volumétrico', function () {
  var r = Calc.quote({ mode: 'total', totalKg: 20, boxes: 1, dims: { largo: 30, ancho: 20, alto: 10 } });
  assert.strictEqual(r.volumetricKg, 1.2);
  assert.strictEqual(r.usesVolumetric, false);
  assert.strictEqual(r.kgPerBox, 20);
});

test('medidas incompletas -> sin volumétrico', function () {
  assert.strictEqual(Calc.volumetricKg({ largo: 50, ancho: '', alto: 30 }), null);
});

test('costo estimado = kilos totales * precio', function () {
  var r = Calc.quote({ mode: 'total', totalKg: 17.3, boxes: 2, pricePerKg: '2500' });
  assert.strictEqual(r.estimatedCost, 45000);
  var r2 = Calc.quote({ mode: 'total', totalKg: 17.3, boxes: 2 });
  assert.strictEqual(r2.estimatedCost, null);
});

test('formato COP es-CO', function () {
  var s = Calc.formatCOP(1250000);
  assert.ok(s.indexOf('$') !== -1, s);
  assert.ok(/1\.250\.000/.test(s), s);
});

test('errores: sin peso o cajas inválidas', function () {
  assert.strictEqual(Calc.quote({ mode: 'total', totalKg: '', boxes: 1 }).ok, false);
  assert.strictEqual(Calc.quote({ mode: 'total', totalKg: 5, boxes: 0 }).ok, false);
  assert.strictEqual(Calc.quote({ mode: 'total', totalKg: 5, boxes: 1.5 }).ok, false);
  assert.strictEqual(Calc.quote({ mode: 'products', products: [], boxes: 1 }).ok, false);
});

test('resumen en texto plano incluye lo importante', function () {
  var input = { mode: 'total', totalKg: 17.3, boxes: 2, pricePerKg: 2500 };
  var s = Calc.buildSummary(Calc.quote(input), input);
  assert.ok(/Peso real total: 17,3 kg/.test(s), s);
  assert.ok(/Peso a cobrar por caja: 9 kg/.test(s), s);
  assert.ok(/Mercancía terrestre/.test(s), s);
  assert.ok(/transportadora/.test(s), s);
});

console.log('\n' + passed + ' pruebas pasaron, ' + failed + ' fallaron.');
if (failed > 0) process.exit(1);
