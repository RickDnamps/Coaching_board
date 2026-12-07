import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : l'APK sert les fichiers depuis https://localhost/
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  test: { environment: 'node' },
} as never);
