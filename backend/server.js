import http from 'node:http';
import { config } from './config/env.js';
import { applyCors, sendJson } from './middleware/httpHelpers.js';
import { handleApiRequest } from './routes/apiRoutes.js';
import { ensureBackendDirectories, serveUploadedFile } from './services/storageService.js';

ensureBackendDirectories();

const server = http.createServer(async (req, res) => {
  try {
    if (applyCors(req, res, config.corsOrigin)) {
      return;
    }

    const reqPath = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && reqPath.startsWith('/uploads/')) {
      if (serveUploadedFile(req, res, reqPath)) {
        return;
      }
    }

    await handleApiRequest(req, res);
  } catch (err) {
    console.error('[Backend] Request error:', err?.message || err);
    sendJson(res, 500, {
      success: false,
      error: 'Internal server error.',
    });
  }
});

// Allow large video/3D uploads without premature request timeouts
server.requestTimeout = 0;

server.on('clientError', (err, socket) => {
  if (err?.code === 'ECONNRESET' || !socket.writable) return;
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

server.on('error', (err) => {
  if (err?.code === 'EADDRINUSE') {
    console.error(
      `[Backend] Port ${config.port} is already in use. Close the other process using port ${config.port} or use Vite's built-in /api server directly.`
    );
    process.exit(1);
  }
  console.error('[Backend] Server error:', err?.message || err);
});

process.on('uncaughtException', (err) => {
  console.error('[Backend] Uncaught exception (kept alive):', err?.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Backend] Unhandled promise rejection (kept alive):', reason);
});

server.listen(config.port, () => {
  console.log(`Sunrise Ceramics API running at http://localhost:${config.port}`);
});
