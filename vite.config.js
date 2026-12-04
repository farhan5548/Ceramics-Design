import react from '@vitejs/plugin-react';
import net from 'node:net';
import { defineConfig } from 'vite';
import { applyCors } from './backend/middleware/httpHelpers.js';
import { handleApiRequest } from './backend/routes/apiRoutes.js';
import { ensureBackendDirectories, serveUploadedFile } from './backend/services/storageService.js';

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      resolve(false);
    });
  });
}

function embeddedBackendPlugin() {
  ensureBackendDirectories();

  const attach = (middlewares) => {
    middlewares.use(async (req, res, next) => {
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
});
