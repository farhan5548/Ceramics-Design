import { config } from '../config/env.js';
import { parseBinaryBody, parseJsonBody, sendJson } from '../middleware/httpHelpers.js';
import { validateContactPayload } from '../middleware/validation.js';
import { generateChatbotReply } from '../services/chatbotService.js';
import { dataService } from '../services/dataService.js';
import { saveUploadedBuffer } from '../services/storageService.js';

export const siteController = {
  health(_req, res) {
    sendJson(res, 200, {
      success: true,
      service: 'Sunrise Ceramics API',
      timestamp: new Date().toISOString(),
    });
  },

  async login(req, res) {
    const body = await parseJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (
      email === config.adminCredentials.email.toLowerCase() &&
      password === config.adminCredentials.password
    ) {
      sendJson(res, 200, {
        success: true,
        user: {
          email: config.adminCredentials.email,
          name: 'Admin',
          role: 'Administrator',
        },
        token: `sc-admin-${Date.now().toString(36)}`,
      });
      return;
    }

    sendJson(res, 401, {
      success: false,
      error: 'Invalid admin email or password.',
    });
  },

  listInquiries(_req, res) {
    sendJson(res, 200, { success: true, data: dataService.getInquiries() });
  },

  deleteInquiry(_req, res, params) {
    const removed = dataService.deleteInquiry(params.id);
    if (!removed) {
      sendJson(res, 404, { success: false, error: 'Inquiry not found.' });
      return;
    }
    sendJson(res, 200, { success: true, message: 'Inquiry deleted.' });
  },

  async submitContact(req, res) {
    const body = await parseJsonBody(req);
    const errors = validateContactPayload(body);
    if (errors.length > 0) {
      sendJson(res, 400, { success: false, errors });
      return;
    }
    const inquiry = dataService.createInquiry(body);
    sendJson(res, 201, {
      success: true,
      message: 'Thank you for contacting Sunrise Ceramics. Our studio team will respond shortly.',
      data: inquiry,
    });
  },

  async chat(req, res) {
    const body = await parseJsonBody(req);
    const response = generateChatbotReply(body.message || '');
    sendJson(res, 200, { success: true, data: response });
  },

  getSettings(_req, res) {
    sendJson(res, 200, { success: true, data: dataService.getSettings() });
  },

  async updateSettings(req, res) {
    const body = await parseJsonBody(req);
    const updated = dataService.updateSettings(body);
    sendJson(res, 200, { success: true, data: updated });
  },

  async uploadMedia(req, res, query) {
    const buffer = await parseBinaryBody(req);
    if (!buffer || buffer.length === 0) {
      sendJson(res, 400, { success: false, error: 'Uploaded file is empty.' });
      return;
    }
    const fileName = query.get('name') || req.headers['x-file-name'] || 'upload';
    const folder = query.get('folder') || '';
    const mimeType = req.headers['content-type'] || '';
    const url = saveUploadedBuffer(buffer, { fileName, mimeType, folder });
    sendJson(res, 201, { success: true, url });
  },
};
