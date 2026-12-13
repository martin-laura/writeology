import { defineConfig } from 'astro/config';
import { optimiseImages } from './scripts/optimise-images.mjs';

export default defineConfig({
  integrations: [{
    name: 'cms-images',
    hooks: { 'astro:build:done': ({ dir }) => optimiseImages(dir) },
  }],
});
