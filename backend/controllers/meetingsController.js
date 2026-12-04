import { sendJson, parseJsonBody } from '../middleware/httpHelpers.js';
import { validateMeetingPayload } from '../middleware/validation.js';
import { dataService } from '../services/dataService.js';

export const meetingsController = {
  list(_req, res) {
    sendJson(res, 200, { success: true, data: dataService.getMeetings() });
  },

  async create(req, res) {
    const body = await parseJsonBody(req);
    const errors = validateMeetingPayload(body);
    if (errors.length > 0) {
      sendJson(res, 400, { success: false, errors });
      return;
    }

    const existing = dataService.findActiveMeetingByCredentials(body.email, body.phone);
    if (existing) {
      const slot = existing.preferredTime
        ? `${existing.preferredDate} at ${existing.preferredTime}`
        : existing.preferredDate;
      const isConfirmed = existing.status === 'Confirmed';
      sendJson(res, 409, {
        success: false,
        code: isConfirmed ? 'MEETING_CONFIRMED' : 'MEETING_PENDING',
        error: isConfirmed
          ? `A meeting is already confirmed with these credentials (${slot}).`
          : `A meeting request is already pending with these credentials (${slot}). Please wait until it is completed or cancelled.`,
        existing,
      });
      return;
    }

    const created = dataService.createMeeting(body);
    sendJson(res, 201, {
      success: true,
      message: 'Meeting request submitted successfully.',
      data: created,
    });
  },

  remove(_req, res, { id }) {
    const deleted = dataService.deleteMeeting(id);
    if (!deleted) {
      sendJson(res, 404, { success: false, error: 'Meeting not found.' });
      return;
    }
    sendJson(res, 200, { success: true, message: 'Meeting deleted.' });
  },

  async updateStatus(req, res, { id }) {
    const body = await parseJsonBody(req);
    const allowed = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
    if (!allowed.includes(body.status)) {
      sendJson(res, 400, { success: false, error: 'Invalid meeting status.' });
      return;
    }
    const updated = dataService.updateMeetingStatus(id, body.status);
    if (!updated) {
      sendJson(res, 404, { success: false, error: 'Meeting not found.' });
      return;
    }
    sendJson(res, 200, { success: true, data: updated });
  },
};
