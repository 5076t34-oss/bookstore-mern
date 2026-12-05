import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development, forward /api/* to the Express server,
    // so the frontend can call fetch('/api/books') with no CORS issues.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
