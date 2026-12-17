# Imágenes de producto

`fireball-750ml.svg` es una ilustración provisional de la botella de Fireball Cinnamon Whisky 750 ml.
Se puede reemplazar por la fotografía oficial de dos formas:

## Opción A: foto con otro nombre o formato (recomendada)

1. Copia la foto en esta carpeta, por ejemplo `public/images/fireball-750ml.webp`.
   Formatos válidos: `.webp`, `.jpg`, `.png`. Proporción sugerida 4:5 (ej. 960 × 1200 px), fondo limpio.
2. En `src/services/seed/initialData.ts`, cambia `imagePath` del producto:

   ```ts
   imagePath: '/images/fireball-750ml.webp',
   ```

La portada (hero) y la vitrina leen la ruta desde ese mismo campo, así que no hay que tocar nada más.

## Opción B: mismo nombre de archivo

Sobrescribe `fireball-750ml.svg` con otro archivo **SVG**. No renombres un `.jpg` o `.png` a `.svg`:
el navegador lo interpretaría como SVG y la imagen no cargaría.

## Importante: datos ya guardados en el navegador

El catálogo de la demo se guarda en `localStorage` (clave `sei_v1_products`) la primera vez que se abre el sitio.
Si cambias `imagePath` (opción A), los navegadores que ya visitaron el sitio seguirán viendo la ruta anterior
hasta que se restablezcan los datos de demostración:

- borrando la clave `sei_v1_products` desde las herramientas de desarrollo del navegador, o
- llamando a `resetDemoData()` (exportada desde `src/services/index.ts`).

Si la imagen no carga, la ficha de producto muestra automáticamente una tarjeta de respaldo con el nombre del producto.

> Nota: los archivos de `public/` se publican tal cual, por lo que este README también queda accesible en `/images/README.md`.
