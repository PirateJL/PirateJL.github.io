// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://piratejl.github.io',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  server: {
    host: '127.0.0.1',
    port: 8000,
  },
});
