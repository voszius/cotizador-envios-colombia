# Cotizador de envíos para vendedores 📦

[![Captura](og.png)](https://voszius.github.io/cotizador-envios-colombia/)


Herramienta gratis para vendedores en línea de Colombia: calcula cuántos kilos te van a cobrar por tu envío, cuántas cajas necesitas y si tu pedido va como **Paquete express** o **Mercancía terrestre**.

👉 **Úsalo aquí:** https://voszius.github.io/cotizador-envios-colombia/

Funciona sin internet (después de la primera visita), se puede instalar en el celular y **tus datos se quedan en tu celular**: no se envían a ningún lado.

## ¿Qué hace?

- Ingresas el peso de dos formas:
  - **Por productos:** nombre, peso de una unidad en gramos y cantidad. Puedes agregar y quitar filas.
  - **Peso total** en kilos.
- Eliges el **número de cajas** (el peso se reparte por igual entre todas).
- Opcional: pones las **medidas de la caja** (largo, ancho y alto en cm) para calcular el peso volumétrico estimado.
- Opcional: pones **tu precio por kilo** (COP) para ver un costo estimado.
- Te muestra el peso a cobrar por caja, el tipo de envío, el total de kilos, advertencias y tips.
- Puedes **copiar el resumen** o **compartirlo por WhatsApp**.
- Guarda tus productos y datos en el navegador (localStorage). El botón **Limpiar** los borra.

## ¿Cómo se calcula?

### 1. Peso real por caja
Se suma el peso de todos los productos (gramos × cantidad) y se divide por igual entre las cajas.

> Ejemplo: 17,3 kg en 2 cajas → 8,65 kg por caja.

### 2. Peso volumétrico (estimado)
Si escribes las medidas de la caja:

```
peso volumétrico = largo × ancho × alto ÷ 5000   (cm → kg)
```

Se cobra el **mayor** entre el peso real por caja y el volumétrico.

> Ejemplo: caja de 50 × 40 × 30 cm = 12 kg volumétricos. Si el peso real es 5 kg, se cobran 12 kg.

Es un **estimado**: cada transportadora puede usar un factor distinto.

### 3. Redondeo a kilos enteros
- Si el decimal es **0,5 o más**, sube: 8,5 → 9 · 8,65 → 9
- Si es **menos de 0,5**, baja: 8,4 → 8
- Mínimo **1 kg** por caja.

Para evitar errores de punto flotante, el cálculo se hace en gramos enteros (3 decimales) antes de decidir.

### 4. Tipo de envío
- **8 kg o menos** por caja → **Paquete express**
- **9 kg o más** por caja → **Mercancía terrestre**

Si quedas en mercancía terrestre, la app te dice cuántas cajas necesitarías como mínimo para que todo vaya como paquete express.

### 5. Límite de 32 kg
Si una caja supera **32 kg**, verás una advertencia (“supera 32 kg: divide en más cajas”) con el número mínimo de cajas para que ninguna pase de 32 kg.

> Ejemplo: 70 kg en 2 cajas → 35 kg cada una → te sugiere 3 cajas.

### 6. Costo estimado
`total de kilos redondeados × tu precio por kilo`. La app **no incluye tarifas reales**: los precios dependen de cada transportadora.

## Correrlo en tu computador

No necesita instalar nada ni compilar. Solo descarga el proyecto y abre `index.html` en tu navegador.

Para probar el modo sin internet (service worker) usa un servidor local, por ejemplo:

```bash
python3 -m http.server 8080
# luego abre http://localhost:8080
```

### Pruebas

```bash
node test.js
```

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Página principal |
| `styles.css` | Estilos (colores y fuentes como variables CSS al inicio) |
| `app.js` | Interfaz |
| `calc.js` | Lógica de cálculo (sirve en el navegador y en Node) |
| `test.js` | Pruebas con `node:assert` |
| `sw.js` | Caché para usarlo sin internet |
| `manifest.webmanifest`, `icon.svg` | Para instalarlo como app |

## Créditos

Hecho con Grok y Claude.

## Licencia

[MIT](LICENSE) © 2026 Kevin Prado
