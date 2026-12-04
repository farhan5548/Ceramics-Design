import http from 'node:http';
import { config } from './config/env.js';
import { applyCors } from './middleware/httpHelpers.js';
import { handleApiRequest } from './routes/apiRoutes.js';
import { ensureBackendDirectories, serveUploadedFile } from './services/storageService.js';

ensureBackendDirectories();

const server = http.createServer(async (req, res) => {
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
});

server.listen(config.port, () => {
  console.log(`Sunrise Ceramics API running at http://localhost:${config.port}`);
});
