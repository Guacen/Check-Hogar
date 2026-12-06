import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` => rutas relativas, funciona en GitHub Pages (https://usuario.github.io/repo/)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 900 },
});
