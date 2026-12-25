import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const pushWorker = fileURLToPath(new URL('./src/firebase-messaging-sw.js', import.meta.url));

// En desarrollo el worker también debe servirse desde la raíz del sitio.
const pushWorkerDev = () => ({
  name: 'viax-push-worker',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.split('?')[0] === '/firebase-messaging-sw.js') {
        req.url = '/src/firebase-messaging-sw.js';
      }
      next();
    });
  },
});

export default defineConfig({
  plugins: [react(), pushWorkerDev()],
  build: {
    sourcemap: false,
    rollupOptions: {
      input: { app: fileURLToPath(new URL('./index.html', import.meta.url)), 'firebase-messaging-sw': pushWorker },
      output: {
        entryFileNames: (chunk) => chunk.name === 'firebase-messaging-sw'
          ? 'firebase-messaging-sw.js' : 'assets/[name]-[hash].js',
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (
            id.includes('react-router-dom') ||
            id.includes('react-helmet-async') ||
            id.includes('/react/') ||
            id.includes('/react-dom/')
          ) {
            return 'react';
          }

          if (id.includes('/mapbox-gl/')) {
            return 'mapbox';
          }

          if (id.includes('/recharts/')) {
            return 'charts';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://viaxcol.online',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  css: {
    preprocessorOptions: {},
  },
});
