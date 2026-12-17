# Special Edition Imports – Plataforma digital

MVP web modular de **Special Edition Imports**, comercializadora formal de licores importados con
operación en **Medellín – Robledo Villa Flora**. Empieza con Fireball Cinnamon Whisky 750 ml y atiende
a consumidores finales y a aliados B2B (licoreras, estancos y bares temáticos sanandresanos de Medellín).

Producción: <https://specialedition.macariz.com>

## Funcionalidades

| Ruta | Contenido |
| --- | --- |
| `/` | Hero, vitrina con stock en vivo y carrito |
| `/transparencia` | Pilares de legalidad, guía de verificación de estampilla y preguntas frecuentes |
| `/aliados` | Beneficios B2B, lotes de referencia y formulario de cotización |
| `/checkout` | Carrito, compra como invitado o con cuenta, pago simulado y confirmación |
| `/mi-cuenta` | Registro simulado, puntos de fidelización y seguimiento de pedidos |
| `/admin` | Pedidos, inventario, leads B2B y pestañas roadmap (DIAN y contabilidad) |

Todas las páginas pasan por la puerta de verificación de edad (+18) y muestran las leyendas legales
de Colombia. Los datos de la demo viven en `localStorage` del navegador: no hay backend ni cobros reales.

## Stack

- [Astro 5](https://astro.build) con salida estática (`output: 'static'`)
- React 19 para las islas interactivas (`@astrojs/react`)
- TypeScript en modo estricto
- Tailwind CSS v4 (`@tailwindcss/vite`); los tokens de marca están en `src/styles/global.css`

## Estructura de `src/`

```
src/
├── modules/          Funcionalidades por dominio (componentes + datos propios)
│   ├── admin/        Panel administrativo
│   ├── age-gate/     Puerta +18 y franja legal
│   ├── b2b/          Portal de aliados y formulario de cotización
│   ├── catalog/      Vitrina, ficha de producto y presentaciones
│   ├── checkout/     Carrito, modalidad de compra, pago simulado
│   ├── legal-trust/  Transparencia y verificación de estampilla
│   └── loyalty/      Cuenta, puntos y seguimiento de pedidos
├── services/         Capa de datos desacoplada de la UI
│   ├── repositories/ Contratos (interfaces.ts) e implementación local
│   ├── cart/         Carrito sobre localStorage
│   ├── seed/         Datos semilla y migraciones (SEED_VERSION)
│   ├── storage/      Adaptador de localStorage (prefijo sei_v1_)
│   └── index.ts      Punto de entrada único: la UI importa desde aquí
├── shared/           Tipos de dominio, constantes de marca, layout, utilidades y campos de formulario
└── pages/            Rutas de Astro (incluye 404.astro)
```

## Comandos

Requiere Node 18.20.8, 20.3+ o 22+.

```bash
npm install       # dependencias
npm run dev       # servidor local en http://localhost:4321
npm run check     # validación de TypeScript y Astro
npm run build     # sitio estático en dist/
npm run preview   # sirve dist/ localmente
```

## Imágenes de producto

Los archivos públicos están en `public/images/`:

| Archivo | Uso |
| --- | --- |
| `fireball-bottle.webp` | Foto principal: ficha, carrito, inventario y línea de presentaciones del hero |
| `fireball-cold-shot-art.webp` | Botella helada con shot, en el bloque «Sírvelo bien frío en shots» |
| `fireball-ice.webp` | Cubo de hielo decorativo del bloque de servicio frío |
| `fireball-toast-banner.webp` | Fondo del hero de `/aliados` (siempre bajo overlay azul marino) |
| `og-share.webp` | Vista previa al compartir enlaces (recorte 2:1 del banner) |
| `fireball-dragon-mark.webp` | Marca de agua sutil en la ficha de Fireball |
| `fireball-750ml.svg` | Ilustración de respaldo si la foto principal no carga |

**Insumos crudos.** La carpeta `references/` guarda los originales y está ignorada en Git, así que
no se versiona ni llega a `dist/`. Para regenerar los WebP públicos desde ella:

```bash
node scripts/prepare-reference-webp.mjs
```

El script copia los WebP con nombres limpios, quita el texto del arte «Cold. Shot. Fire.» y genera
`og-share.webp`. Usa `sharp`, que ya viene instalado con Astro.

**Cambiar la foto de un producto.**

1. Copia la imagen en `public/images/` con un nombre en minúscula y sin espacios (`.webp`, `.jpg` o
   `.png`; idealmente con fondo transparente y proporción vertical).
2. Cambia `imagePath` (y, si aplica, `servingImagePath`) en `src/services/seed/initialData.ts`.
3. Los navegadores que ya visitaron el sitio tienen el catálogo guardado en `localStorage`. Para que
   vean la nueva ruta, incrementa `SEED_VERSION` y agrega la ruta anterior a `LEGACY_FIREBALL`: la
   migración solo reemplaza valores que siguen iguales a los de la semilla vieja y conserva stock,
   precio y cambios del admin. Otra opción es «Restaurar datos de prueba» en `/admin`.

Si una imagen falla, la ficha usa `imageFallbackPath` (el SVG) y, en último caso, una tarjeta con el
nombre del producto.

## Despliegue en Cloudflare

El sitio es 100 % estático: se publica el contenido de `dist/`.

- **Cloudflare Pages:** comando de build `npm run build`, directorio de salida `dist`.
- `public/_headers` agrega cabeceras de seguridad (`nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy`, `Permissions-Policy`).
- `public/robots.txt` excluye `/admin`, que además lleva `noindex, nofollow`.
- `dist/404.html` se usa como página de error. Si se publica con Workers Static Assets en lugar de
  Pages, configura `not_found_handling = "404-page"` en `wrangler.toml`.
- El dominio canónico (`site` en `astro.config.mjs`) es `https://specialedition.macariz.com`.

## Hoja de ruta (Fase 2)

- **Cloudflare Workers + D1:** reemplazar los repositorios locales por una API. La UI no cambia
  porque solo depende de los contratos de `src/services/repositories/interfaces.ts`.
- **Cloudflare R2:** almacenamiento de imágenes de producto y soportes documentales.
- **Cloudflare Zero Trust:** proteger `/admin`. Hoy la ruta es pública y solo lee el
  `localStorage` del propio navegador.
- **Facturación electrónica DIAN** mediante un proveedor tecnológico autorizado, y **contabilidad y
  costeo unitario** (pestañas roadmap ya visibles en `/admin`).
- Pagos reales con Nequi y códigos QR, y canje de puntos de fidelización.
