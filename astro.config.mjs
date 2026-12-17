// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Sitio 100 % estático, listo para desplegar en Cloudflare Pages.
export default defineConfig({
  site: 'https://specialedition.macariz.com',
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
