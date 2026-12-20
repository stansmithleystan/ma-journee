import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// La logique commune vit dans ../src/core.ts (partagée avec l'app React Native).
// En production, servie sous https://stansmithleystan.github.io/ma-journee/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/ma-journee/' : '/',
  plugins: [react()],
  server: { host: true, fs: { allow: ['..'] } },
}));
