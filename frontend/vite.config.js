import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, requests to /api go to the PHP server (php -S localhost:8000 -t backend).
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
