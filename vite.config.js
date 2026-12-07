import react from '@vitejs/plugin-react';
import net from 'node:net';
import { defineConfig } from 'vite';
import { applyCors, sendJson } from './backend/middleware/httpHelpers.js';
import { handleApiRequest } from './backend/routes/apiRoutes.js';
import { ensureBackendDirectories, serveUploadedFile } from './backend/services/storageService.js';

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host: '127.0.0.1' });
    socket.setTimeout(300);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function embeddedBackendPlugin() {
  ensureBackendDirectories();

  const attach = (middlewares) => {
    middlewares.use(async (req, res, next) => {
      try {
        const reqPath = (req.url || '/').split('?')[0];
        if (!reqPath.startsWith('/api/') && !reqPath.startsWith('/uploads/')) {
          next();
          return;
        }

        // If standalone `npm run backend` is running on port 5000, forward via Vite proxy
        if (await isPortOpen(5000)) {
          next();
          return;
        }

        if (applyCors(req, res, '*')) {
          return;
        }

        if (req.method === 'GET' && reqPath.startsWith('/uploads/')) {
          if (serveUploadedFile(req, res, reqPath)) {
            return;
          }
          res.statusCode = 404;
          res.end('File not found');
          return;
        }

        await handleApiRequest(req, res);
      } catch (err) {
        console.error('[Vite API Middleware] Error:', err?.message || err);
        sendJson(res, 500, {
          success: false,
          error: 'Embedded API request failed.',
        });
      }
    });
  };

  return {
    name: 'sunrise-embedded-backend',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), embeddedBackendPlugin()],
  server: {
    watch: {
      ignored: ['**/backend/data/**', '**/backend/uploads/**'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('three') || id.includes('@react-three')) return 'three-vendor';
          if (id.includes('@reduxjs') || id.includes('react-redux') || id.includes('redux')) {
            return 'redux-vendor';
          }
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
            return 'react-vendor';
          }
          return 'vendor';
        },
      },
    },
  },
});
