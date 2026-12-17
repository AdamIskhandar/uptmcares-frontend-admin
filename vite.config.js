import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development, requests to /api and /uploads are forwarded to the backend,
// so the browser sees one origin and you don't need to change CORS settings.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
