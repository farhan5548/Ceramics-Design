import { sendJson, parseJsonBody } from '../middleware/httpHelpers.js';
import { validateProductPayload } from '../middleware/validation.js';
import { dataService } from '../services/dataService.js';

export const productsController = {
  list(_req, res) {
    sendJson(res, 200, { success: true, data: dataService.getProducts() });
  },

  getById(_req, res, { id }) {
    const product = dataService.getProductById(id);
    if (!product) {
      sendJson(res, 404, { success: false, error: 'Product not found' });
      return;
    }
    sendJson(res, 200, { success: true, data: product });
  },

  async create(req, res) {
    const body = await parseJsonBody(req);
    const errors = validateProductPayload(body, false);
    if (errors.length > 0) {
      sendJson(res, 400, { success: false, errors });
      return;
    }
    const created = dataService.createProduct(body);
    sendJson(res, 201, { success: true, data: created });
  },

  async update(req, res, { id }) {
    const body = await parseJsonBody(req);
    const errors = validateProductPayload(body, true);
    if (errors.length > 0) {
      sendJson(res, 400, { success: false, errors });
      return;
    }
    const updated = dataService.updateProduct(id, body);
    if (!updated) {
      sendJson(res, 404, { success: false, error: 'Product not found' });
      return;
    }
    sendJson(res, 200, { success: true, data: updated });
  },

  remove(_req, res, { id }) {
    const deleted = dataService.deleteProduct(id);
    if (!deleted) {
      sendJson(res, 404, { success: false, error: 'Product not found' });
      return;
    }
    sendJson(res, 200, { success: true, id });
  },

  async replaceAll(req, res) {
    const body = await parseJsonBody(req);
    const updated = dataService.replaceAllProducts(body.products);
    sendJson(res, 200, { success: true, data: updated });
  },

  clearAll(_req, res) {
    const cleared = dataService.clearProducts();
    sendJson(res, 200, { success: true, data: cleared });
  },
};
