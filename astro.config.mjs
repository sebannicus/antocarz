import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel/serverless';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.antocarz.cl',
  output: 'server',
  adapter: vercel(),
  integrations: [
    sitemap({
      // /tienda se arma en el servidor (lee AntoDev): no la detecta sola.
      // customPages: ['https://www.antocarz.cl/tienda'], // activar junto con el link «Tienda» del menú
      filter: (page) => !page.includes('/dproducto') && !page.includes('.php'),
    }),
  ],
});
