# Imágenes de producto

| Archivo | Uso | Origen |
| --- | --- | --- |
| `fireball-bottle.webp` | Foto principal de la botella: ficha de producto, carrito y línea de presentaciones del hero. | `references/fireball_idle_animation.webp` (copia) |
| `fireball-cold-shot-art.webp` | Botella helada con shot y hielo, en el bloque «Sírvelo bien frío en shots». | `references/Group-359-e1781690247449.webp` (sin el texto rojo) |
| `fireball-ice.webp` | Cubo de hielo decorativo junto a «Sírvelo bien frío en shots». | `references/Ice1.webp` (copia) |
| `fireball-toast-banner.webp` | Fondo del hero de `/aliados`, siempre bajo overlay azul marino. | `references/Fullscreen-Image-3.webp` (copia) |
| `fireball-dragon-mark.webp` | Marca de agua muy sutil (7 % de opacidad) detrás de la botella en la ficha de Fireball. | `references/fireball-footer-dragon-2x.webp` (copia) |
| `fireball-750ml.svg` | Ilustración de respaldo si la foto principal no carga (`imageFallbackPath`). | Propia |
| `fireball-bottle-750ml.png`, `fireball-cold-shot.png` | Versiones de la Fase 3 (recortes de la captura oficial). Ya no las usa la semilla v3. | `references/captura-oficial-fireball.png` |

## Regenerar desde `references/`

`references/` contiene los insumos crudos: está en `.gitignore` y fuera de `public/`, así que
no se versiona ni se copia a `dist/`.

```bash
node scripts/prepare-reference-webp.mjs   # WebP oficiales (copias + recorte del arte frío)
node scripts/crop-fireball-assets.mjs     # PNG de la Fase 3 desde la captura
```

Notas de la inspección: `fireball_idle_animation-1..5.webp` son la misma botella a menor
resolución (107 a 162 px de ancho), por eso se usa `fireball_idle_animation.webp` (329 × 652).
`Group-359-e1781690247449 (1).webp` es un duplicado exacto y se ignora.

## Reemplazar por otra fotografía

1. Copia la foto en esta carpeta con un nombre limpio (`.webp`, `.jpg` o `.png`; idealmente con
   fondo transparente y proporción vertical).
2. En `src/services/seed/initialData.ts`, cambia `imagePath` (y, si aplica, `servingImagePath`).

La ficha de producto, el carrito y el hero leen la ruta desde ese campo.

## Datos ya guardados en el navegador

El catálogo de la demo vive en `localStorage` (clave `sei_v1_products`). Al cambiar la semilla:

- incrementa `SEED_VERSION` y agrega la ruta anterior a `LEGACY_FIREBALL` en `initialData.ts`
  (la migración solo reemplaza valores que siguen iguales a los de la semilla vieja y preserva
  stock, precio y cambios del admin), o
- restablece los datos con `resetDemoData()` (exportada desde `src/services/index.ts`).

Orden de respaldo en la ficha: `imagePath` → `imageFallbackPath` (SVG) → tarjeta con el nombre del producto.

> Los archivos de `public/` se publican tal cual, por lo que este README también queda accesible en `/images/README.md`.
