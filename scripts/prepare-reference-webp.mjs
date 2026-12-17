/**
 * Copia a public/images/ los WebP oficiales de references/ que usa el portal,
 * con nombres limpios, y genera el recorte del arte "Cold. Shot. Fire.".
 *
 *   node scripts/prepare-reference-webp.mjs
 *
 * references/ no se versiona ni se publica (está en .gitignore y fuera de public/).
 * Notas de inspección:
 *  - fireball_idle_animation-1..5.webp son la misma botella a menor resolución
 *    (107–162 px de ancho); se usa fireball_idle_animation.webp (329 × 652, la más nítida).
 *  - "Group-359-e1781690247449 (1).webp" es un duplicado byte a byte y se ignora.
 *
 * Usa `sharp`, que ya está instalado como dependencia de Astro.
 */
import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCES = path.join(ROOT, 'references');
const OUT_DIR = path.join(ROOT, 'public', 'images');

/** Copias directas (sin recomprimir, para conservar la calidad original). */
const COPIES = [
  ['fireball_idle_animation.webp', 'fireball-bottle.webp'],
  ['Ice1.webp', 'fireball-ice.webp'],
  ['Fullscreen-Image-3.webp', 'fireball-toast-banner.webp'],
  ['fireball-footer-dragon-2x.webp', 'fireball-dragon-mark.webp'],
];

/**
 * Arte "Cold. Shot. Fire.": se borra el texto rojo de la izquierda y se recorta
 * la botella helada con el vaso. El texto ocupa x < 440 y y < 480; en esa zona
 * la botella solo tiene borde crema y whisky ámbar, así que el rojo es solo texto.
 */
const COLD_SHOT = {
  source: 'Group-359-e1781690247449.webp',
  output: 'fireball-cold-shot-art.webp',
  textArea: { maxX: 440, maxY: 480 },
  /** Las letras son regiones rojas grandes; los destellos del vidrio, pequeños. */
  minLetterPixels: 300,
  padding: 6,
};

function isTextRed(r, g, b) {
  return r > 120 && g < 120 && b < 130 && r - g > 60;
}

async function cropColdShot() {
  const { data, info } = await sharp(path.join(REFERENCES, COLD_SHOT.source))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  const total = width * height;

  // 1. Borra el texto rojo: solo regiones rojas grandes (letras) dentro de la zona del texto,
  //    para no perforar el borde de la botella, que tiene destellos rojizos pequeños.
  const isRed = new Uint8Array(total);
  for (let index = 0; index < total; index += 1) {
    const x = index % width;
    const y = (index - x) / width;
    const offset = index * 4;
    const inTextArea = x < COLD_SHOT.textArea.maxX && y < COLD_SHOT.textArea.maxY;
    isRed[index] =
      inTextArea && data[offset + 3] > 0 && isTextRed(data[offset], data[offset + 1], data[offset + 2])
        ? 1
        : 0;
  }
  const visited = new Uint8Array(total);
  const regionStack = new Int32Array(total);
  for (let start = 0; start < total; start += 1) {
    if (!isRed[start] || visited[start]) continue;
    const region = [];
    let top = 0;
    visited[start] = 1;
    regionStack[top++] = start;
    while (top > 0) {
      const index = regionStack[--top];
      region.push(index);
      const x = index % width;
      for (const next of [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, index - width, index + width]) {
        if (next >= 0 && next < total && isRed[next] && !visited[next]) {
          visited[next] = 1;
          regionStack[top++] = next;
        }
      }
    }
    if (region.length >= COLD_SHOT.minLetterPixels) {
      for (const index of region) data[index * 4 + 3] = 0;
    }
  }

  // 2. Conserva solo las piezas grandes (botella y vaso); elimina restos del contorno del texto.
  const opaque = (index) => data[index * 4 + 3] > 16;
  const component = new Int32Array(total).fill(-1);
  const sizes = [];
  const stack = new Int32Array(total);
  for (let start = 0; start < total; start += 1) {
    if (!opaque(start) || component[start] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    let top = 0;
    component[start] = id;
    stack[top++] = start;
    while (top > 0) {
      const index = stack[--top];
      size += 1;
      const x = index % width;
      const neighbors = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        index - width,
        index + width,
      ];
      for (const next of neighbors) {
        if (next >= 0 && next < total && opaque(next) && component[next] === -1) {
          component[next] = id;
          stack[top++] = next;
        }
      }
    }
    sizes.push(size);
  }
  const minKeep = Math.max(...sizes) * 0.05;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let index = 0; index < total; index += 1) {
    const id = component[index];
    if (id === -1) continue;
    if (sizes[id] < minKeep) {
      data[index * 4 + 3] = 0;
      continue;
    }
    const x = index % width;
    const y = (index - x) / width;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (maxX < 0) throw new Error('El recorte quedó vacío.');

  const left = Math.max(0, minX - COLD_SHOT.padding);
  const top = Math.max(0, minY - COLD_SHOT.padding);
  const extract = {
    left,
    top,
    width: Math.min(width - 1, maxX + COLD_SHOT.padding) - left + 1,
    height: Math.min(height - 1, maxY + COLD_SHOT.padding) - top + 1,
  };

  return sharp(data, { raw: { width, height, channels: 4 } })
    .extract(extract)
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(path.join(OUT_DIR, COLD_SHOT.output));
}

/**
 * Imagen para compartir (og:image / twitter:image). El banner original es 1920 × 417 (4,6:1) y
 * WhatsApp exige una proporción de 4:1 o menos; se recorta el centro en 2:1 a resolución nativa
 * (sin reescalar), formato aceptado por WhatsApp, Facebook, LinkedIn y X.
 */
const SHARE_IMAGE = {
  source: 'Fullscreen-Image-3.webp',
  output: 'og-share.webp',
  aspect: 2,
};

async function cropShareImage() {
  const input = sharp(path.join(REFERENCES, SHARE_IMAGE.source));
  const { width, height } = await input.metadata();
  const cropWidth = Math.min(width, Math.round(height * SHARE_IMAGE.aspect));
  return input
    .extract({ left: Math.round((width - cropWidth) / 2), top: 0, width: cropWidth, height })
    .webp({ quality: 85, effort: 6 })
    .toFile(path.join(OUT_DIR, SHARE_IMAGE.output));
}

for (const [source, target] of COPIES) {
  await copyFile(path.join(REFERENCES, source), path.join(OUT_DIR, target));
  console.log(`copiado: ${source} → ${target}`);
}
const share = await cropShareImage();
console.log(`${SHARE_IMAGE.output}: ${share.width}×${share.height}px, ${Math.round(share.size / 1024)} KB`);
const result = await cropColdShot();
console.log(`${COLD_SHOT.output}: ${result.width}×${result.height}px, ${Math.round(result.size / 1024)} KB`);
