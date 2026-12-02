import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` permet de servir le build depuis n'importe quel sous-dossier.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
