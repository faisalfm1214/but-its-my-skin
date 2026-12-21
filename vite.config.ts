import { defineConfig } from 'vite';

// Relative base so the build works at any path: GitHub Pages project URL now,
// a folder on your own website later.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
});
