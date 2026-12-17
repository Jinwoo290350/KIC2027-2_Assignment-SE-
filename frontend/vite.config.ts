import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser only talks to Vite, so the API needs no CORS setup.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
});
