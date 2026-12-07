import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ROOT, '');
  return {
    root: ROOT,
    envDir: ROOT,
    plugins: [react()],
    // Chemins relatifs : l'APK sert les fichiers depuis https://localhost/
    base: './',
    build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
    server: {
      // En développement, on relaie Carte Dek pour éviter le blocage CORS du navigateur.
      proxy: env.VITE_CARTEDEK_URL
        ? { '/cartedek': { target: env.VITE_CARTEDEK_URL, changeOrigin: true, rewrite: (p: string) => p.replace(/^\/cartedek/, '') } }
        : undefined,
    },
    test: { environment: 'node' },
  } as never;
});
