/**
 * Genera los recortes de Fireball a partir de la captura de referencia.
 *
 *   node scripts/crop-fireball-assets.mjs
 *
 * Entrada: references/captura-oficial-fireball.png (fuera de public/, no se publica).
 * Salida:  public/images/fireball-bottle-750ml.png y public/images/fireball-cold-shot.png
 *
 * En la página oficial cada imagen es un "sticker" con borde de papel crema.
 * El script rellena desde los bordes del recorte todo lo que NO es papel
 * (fondo amarillo, textos, llamas) y lo vuelve transparente; el relleno se
 * detiene en el borde crema, de modo que la botella queda intacta.
 *
 * Usa `sharp`, que ya está instalado como dependencia de Astro.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'references', 'captura-oficial-fireball.png');
const OUT_DIR = path.join(ROOT, 'public', 'images');

/**
 * Regiones en píxeles de la captura original (1823 × 6119).
 * `seedBottom: false` + `fadeBottom`: en la sección "Cold. Shot. Fire." la franja roja
 * inferior tapa la base del sticker, así que el corte inferior se difumina.
 */
const CROPS = [
  {
    file: 'fireball-bottle-750ml.png',
    region: { left: 705, top: 185, width: 310, height: 640 },
    seedBottom: true,
    fadeBottom: 0,
  },
  {
    file: 'fireball-cold-shot.png',
    region: { left: 470, top: 2690, width: 570, height: 585 },
    seedBottom: false,
    fadeBottom: 40,
    // El vaso de shot no tiene borde de papel: el vidrio escarchado también frena el relleno.
    glassBarrier: true,
    // Contorno del vaso (coordenadas dentro del recorte), protegido del relleno.
    protect: [
      [350, 393],
      [372, 382],
      [445, 376],
      [512, 381],
      [536, 393],
      [524, 550],
      [516, 584],
      [382, 584],
      [376, 550],
    ],
  },
];

/** Fondo amarillo de la página oficial (se limpia incluso dentro de zonas protegidas). */
function isYellowBackground(r, g, b) {
  return r >= 225 && g >= 180 && b <= 120 && r - b >= 140;
}

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Papel crema/blanco: canales altos y poca saturación. */
const PAPER_MIN_CHANNEL = 195;
const PAPER_MAX_SPREAD = 70;
/** Vidrio escarchado: gris claro poco saturado (el fondo amarillo/rojo y el texto negro no cumplen). */
const GLASS_MIN_CHANNEL = 110;
const GLASS_MAX_SPREAD = 60;
/** Radio (px) para cerrar pequeñas interrupciones del borde de papel. */
const GAP_CLOSE_RADIUS = 2;
const PADDING = 8;

function neighbors4(index, width, height) {
  const x = index % width;
  const y = (index - x) / width;
  const out = [];
  if (x > 0) out.push(index - 1);
  if (x < width - 1) out.push(index + 1);
  if (y > 0) out.push(index - width);
  if (y < height - 1) out.push(index + width);
  return out;
}

async function cutSticker({ region, seedBottom, fadeBottom, glassBarrier = false, protect }) {
  const { data, info } = await sharp(SOURCE)
    .extract(region)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const total = width * height;

  // 1. Máscaras de papel y de "sólido" (papel + vidrio, si aplica).
  const isPaper = new Uint8Array(total);
  const isSolid = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const min = Math.min(r, g, b);
    const spread = Math.max(r, g, b) - min;
    isPaper[i] = min >= PAPER_MIN_CHANNEL && spread <= PAPER_MAX_SPREAD ? 1 : 0;
    const isGlass = glassBarrier && min >= GLASS_MIN_CHANNEL && spread <= GLASS_MAX_SPREAD;
    isSolid[i] = isPaper[i] || isGlass ? 1 : 0;
  }

  // 2. Barrera = sólido dilatado (cierra huecos de pocos píxeles en el borde).
  const barrier = new Uint8Array(total);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isSolid[y * width + x]) continue;
      for (let dy = -GAP_CLOSE_RADIUS; dy <= GAP_CLOSE_RADIUS; dy += 1) {
        for (let dx = -GAP_CLOSE_RADIUS; dx <= GAP_CLOSE_RADIUS; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) barrier[ny * width + nx] = 1;
        }
      }
    }
  }

  // Sin semilla inferior, la última fila actúa como barrera: cierra el vaso cortado por el recorte.
  if (!seedBottom) barrier.fill(1, (height - 1) * width);

  // 3. Relleno por inundación desde los bordes del recorte a través de lo que no es barrera.
  const background = new Uint8Array(total);
  const stack = new Int32Array(total);
  let top = 0;
  const seed = (index) => {
    if (!background[index] && !barrier[index]) {
      background[index] = 1;
      stack[top++] = index;
    }
  };
  for (let x = 0; x < width; x += 1) {
    seed(x);
    if (seedBottom) seed((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    seed(y * width);
    seed(y * width + width - 1);
  }
  while (top > 0) {
    for (const next of neighbors4(stack[--top], width, height)) seed(next);
  }

  // 4. Recupera el anillo que agregó la dilatación: el fondo avanza solo sobre píxeles no sólidos.
  for (let step = 0; step < GAP_CLOSE_RADIUS; step += 1) {
    const grow = [];
    for (let index = 0; index < total; index += 1) {
      if (background[index] || isSolid[index]) continue;
      if (neighbors4(index, width, height).some((n) => background[n])) grow.push(index);
    }
    for (const index of grow) background[index] = 1;
  }

  // 4b. Zona protegida (vaso): se conserva completa, salvo el amarillo del fondo que
  //     entra desde afuera (el whisky ámbar del interior no está conectado y se respeta).
  if (protect) {
    const isProtected = new Uint8Array(total);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!insidePolygon(x + 0.5, y + 0.5, protect)) continue;
        const index = y * width + x;
        isProtected[index] = 1;
        background[index] = 0;
      }
    }
    const isYellowAt = (index) =>
      isYellowBackground(data[index * 3], data[index * 3 + 1], data[index * 3 + 2]);
    top = 0;
    for (let index = 0; index < total; index += 1) {
      if (!isProtected[index] || !isYellowAt(index)) continue;
      const touchesOutside = neighbors4(index, width, height).some(
        (n) => !isProtected[n] && background[n],
      );
      if (touchesOutside) {
        background[index] = 1;
        stack[top++] = index;
      }
    }
    while (top > 0) {
      for (const next of neighbors4(stack[--top], width, height)) {
        if (isProtected[next] && !background[next] && isYellowAt(next)) {
          background[next] = 1;
          stack[top++] = next;
        }
      }
    }
  }

  // 5. Conserva el sticker principal y las piezas completas que no tocan el borde;
  //    descarta stickers vecinos cortados (ej. cubos de hielo) y ruido.
  const component = new Int32Array(total).fill(-1);
  const components = [];
  for (let start = 0; start < total; start += 1) {
    if (background[start] || component[start] !== -1) continue;
    const id = components.length;
    let size = 0;
    let touchesEdge = false;
    component[start] = id;
    stack[0] = start;
    top = 1;
    while (top > 0) {
      const index = stack[--top];
      const x = index % width;
      const y = (index - x) / width;
      size += 1;
      if (x === 0 || y === 0 || x === width - 1 || (seedBottom && y === height - 1)) {
        touchesEdge = true;
      }
      for (const next of neighbors4(index, width, height)) {
        if (!background[next] && component[next] === -1) {
          component[next] = id;
          stack[top++] = next;
        }
      }
    }
    components.push({ size, touchesEdge });
  }
  if (components.length === 0) throw new Error('No se encontró el sticker dentro de la región.');
  const largest = components.reduce((best, c, id) => (c.size > components[best].size ? id : best), 0);
  const minSize = total * 0.01;
  for (let index = 0; index < total; index += 1) {
    const id = component[index];
    if (id === -1 || id === largest) continue;
    if (components[id].touchesEdge || components[id].size < minSize) background[index] = 1;
  }

  // 6. Canal alfa con borde suave y, si aplica, difuminado inferior.
  const backgroundNeighbors = (x, y) => {
    let count = 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        const outside = nx < 0 || nx >= width || ny < 0 || (ny >= height && seedBottom);
        if (outside || (ny < height && background[ny * width + nx])) count += 1;
      }
    }
    return count;
  };

  const rgba = Buffer.alloc(total * 4);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    const fade = fadeBottom > 0 ? Math.min(1, (height - 1 - y) / fadeBottom) : 1;
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const edge = backgroundNeighbors(x, y);
      let alpha;
      if (background[index]) alpha = 0;
      else alpha = edge > 0 ? 215 : 255; // contorno ligeramente translúcido para suavizar
      alpha = Math.round(alpha * fade);

      const offset = index * 4;
      rgba[offset] = data[index * 3];
      rgba[offset + 1] = data[index * 3 + 1];
      rgba[offset + 2] = data[index * 3 + 2];
      rgba[offset + 3] = alpha;

      if (alpha > 0) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  const left = Math.max(0, minX - PADDING);
  const topEdge = Math.max(0, minY - PADDING);
  const right = Math.min(width - 1, maxX + PADDING);
  const bottom = Math.min(height - 1, maxY + PADDING);

  return sharp(rgba, { raw: { width, height, channels: 4 } })
    .extract({ left, top: topEdge, width: right - left + 1, height: bottom - topEdge + 1 })
    .png({ compressionLevel: 9, adaptiveFiltering: true });
}

for (const crop of CROPS) {
  const output = path.join(OUT_DIR, crop.file);
  const result = await (await cutSticker(crop)).toFile(output);
  console.log(`${crop.file}: ${result.width}×${result.height}px, ${Math.round(result.size / 1024)} KB`);
}
