import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// La logique commune vit dans ../src/core.ts (partagée avec l'app React Native).
export default defineConfig({
  plugins: [react()],
  server: { host: true, fs: { allow: ['..'] } },
});
