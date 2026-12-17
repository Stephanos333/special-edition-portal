# Imágenes de producto

| Archivo | Uso |
| --- | --- |
| `fireball-bottle-750ml.png` | Foto principal de la botella (ficha de producto y hero). Fondo transparente. |
| `fireball-cold-shot.png` | Botella helada con shot y hielo (bloque «Sírvelo bien frío en shots»). |
| `fireball-750ml.svg` | Ilustración de respaldo: se muestra si la foto principal no carga. |

Los dos PNG se recortaron de la captura de la página oficial de Fireball, guardada en
`references/captura-oficial-fireball.png` (fuera de `public/`, así no se publica).
Para regenerarlos:

```bash
node scripts/crop-fireball-assets.mjs
```

## Reemplazar por la fotografía oficial

1. Copia la foto en esta carpeta, por ejemplo `public/images/fireball-750ml.webp`
   (`.webp`, `.jpg` o `.png`; idealmente con fondo transparente o limpio, proporción vertical).
2. En `src/services/seed/initialData.ts`, cambia `imagePath` (y, si aplica, `servingImagePath`).

La ficha de producto y el hero leen la ruta desde ese campo. Si conservas el mismo nombre
de archivo, no hace falta tocar el código; no renombres un `.jpg` a `.png` o `.svg`.

## Datos ya guardados en el navegador

El catálogo de la demo vive en `localStorage` (clave `sei_v1_products`). Al cambiar la semilla:

- Incrementa `SEED_VERSION` y agrega la migración correspondiente en `ensureSeedData()`
  (así se hizo en la v2 para pasar del SVG a la foto sin perder el stock), o
- restablece los datos con `resetDemoData()` (exportada desde `src/services/index.ts`) o
  borrando `sei_v1_products` en las herramientas de desarrollo.

Orden de respaldo en la ficha: `imagePath` → `imageFallbackPath` (SVG) → tarjeta con el nombre del producto.

> Los archivos de `public/` se publican tal cual, por lo que este README también queda accesible en `/images/README.md`.
