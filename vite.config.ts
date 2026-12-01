import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Aplikacja publikowana na GitHub Pages pod https://<user>.github.io/porownywarka-ean/
export default defineConfig({
  base: '/porownywarka-ean/',
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
