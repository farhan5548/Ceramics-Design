import { productsController } from '../controllers/productsController.js';
import { meetingsController } from '../controllers/meetingsController.js';
import { siteController } from '../controllers/siteController.js';
import { sendJson } from '../middleware/httpHelpers.js';

/**
 * Simple, readable URL router for all /api/* endpoints.
 */
export async function handleApiRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;
  const method = req.method;

  try {
    // Health check & Admin Login
    if (method === 'GET' && path === '/api/health') {
      return siteController.health(req, res);
    }
    if (method === 'POST' && path === '/api/auth/login') {
      return await siteController.login(req, res);
    }

    // Products CRUD (/api/products, /api/products/bulk, and /api/products/:id)
    if (method === 'GET' && path === '/api/products') {
      return productsController.list(req, res);
    }
    if (method === 'POST' && path === '/api/products') {
      return await productsController.create(req, res);
    }
    if (method === 'PUT' && path === '/api/products/bulk') {
      return await productsController.replaceAll(req, res);
    }
    if (method === 'DELETE' && path === '/api/products') {
      return productsController.clearAll(req, res);
    }
    if (path.startsWith('/api/products/')) {
      const id = decodeURIComponent(path.replace('/api/products/', ''));
      if (id && !id.includes('/')) {
        if (method === 'GET') return productsController.getById(req, res, { id });
        if (method === 'PUT') return await productsController.update(req, res, { id });
        if (method === 'DELETE') return productsController.remove(req, res, { id });
      }
    }

    // Meetings (/api/meetings, /api/meetings/:id, and /api/meetings/:id/status)
    if (method === 'GET' && path === '/api/meetings') {
      return meetingsController.list(req, res);
    }
    if (method === 'POST' && path === '/api/meetings') {
      return await meetingsController.create(req, res);
    }
    if (method === 'GET' && path.startsWith('/api/meetings/')) {
      const id = decodeURIComponent(path.replace('/api/meetings/', ''));
      if (id && !id.includes('/')) {
        return meetingsController.getById(req, res, { id });
      }
    }
    if (method === 'DELETE' && path.startsWith('/api/meetings/')) {
      const id = decodeURIComponent(path.replace('/api/meetings/', ''));
      if (id && !id.includes('/')) {
        return meetingsController.remove(req, res, { id });
      }
    }
    if (method === 'PATCH' && path.startsWith('/api/meetings/') && path.endsWith('/status')) {
      const id = decodeURIComponent(
        path.replace('/api/meetings/', '').replace('/status', '')
      );
      if (id && !id.includes('/')) {
        return await meetingsController.updateStatus(req, res, { id });
      }
    }

    // Product Inquiries, AI Chatbot & Website Settings
    if (method === 'GET' && path === '/api/inquiries') {
      return siteController.listInquiries(req, res);
    }
    if (method === 'DELETE' && path.startsWith('/api/inquiries/')) {
      const id = decodeURIComponent(path.replace('/api/inquiries/', ''));
      if (id && !id.includes('/')) {
        return siteController.deleteInquiry(req, res, { id });
      }
    }
    if (method === 'POST' && path === '/api/contact') {
      return await siteController.submitContact(req, res);
    }
    if (method === 'POST' && path === '/api/chat') {
      return await siteController.chat(req, res);
    }
    if (method === 'GET' && path === '/api/settings') {
      return siteController.getSettings(req, res);
    }
    if (method === 'PUT' && path === '/api/settings') {
      return await siteController.updateSettings(req, res);
    }
    if (method === 'POST' && path === '/api/upload') {
      return await siteController.uploadMedia(req, res, url.searchParams);
    }

    sendJson(res, 404, { success: false, error: `Route not found: ${method} ${path}` });
  } catch (error) {
    sendJson(res, 400, {
      success: false,
      error: error.message || 'Unable to process request.',
    });
  }
}
