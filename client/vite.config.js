import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * vite.config.js
 *
 * During development (npm run dev):
 *   - React app serves on http://localhost:5173
 *   - All /auth, /projects, /admin API calls are PROXIED to Express on :5000
 *   - This avoids CORS issues and mimics production behaviour
 *
 * For production (npm run build):
 *   - Creates dist/ folder
 *   - Express serves dist/ as static files (configured in server.js)
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy API routes to Express backend.
      // Custom bypass: if the browser requests HTML (page reload), skip the proxy and serve the SPA.
      '/auth':     { target: 'http://localhost:5000', changeOrigin: true },
      '/uploads':  { target: 'http://localhost:5000', changeOrigin: true },
      '/admin/':   { target: 'http://localhost:5000', changeOrigin: true },
      '/dashboard': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass(req) {
          if (req.headers.accept && req.headers.accept.includes('text/html')) return '/index.html';
        },
      },
      '/projects': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass(req) {
          if (req.headers.accept && req.headers.accept.includes('text/html')) return '/index.html';
        },
      },
    },
  },
  build: {
    outDir: '../client-dist',   // build output goes outside src, Express will serve it
  },
});