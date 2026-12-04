import { sendJson, parseJsonBody } from '../middleware/httpHelpers.js';
import { validateMeetingPayload } from '../middleware/validation.js';
import { dataService } from '../services/dataService.js';

export const meetingsController = {
  list(_req, res) {
    sendJson(res, 200, { success: true, data: dataService.getMeetings() });
  },

  getById(_req, res, { id }) {
    const meeting = dataService.getMeetingByTrackingId(id);
    if (!meeting) {
      sendJson(res, 404, { success: false, error: 'No meeting found with that Tracking ID.' });
      return;
    }
    sendJson(res, 200, { success: true, data: meeting });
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

    const slotTaken = dataService.findActiveMeetingBySlot(body.preferredDate, body.preferredTime);
    if (slotTaken) {
      sendJson(res, 409, {
        success: false,
        code: 'SLOT_BOOKED',
        error: `This slot (${body.preferredDate} at ${body.preferredTime}) is already booked. Please choose another time or date.`,
        bookedSlot: {
          preferredDate: slotTaken.preferredDate,
          preferredTime: slotTaken.preferredTime,
          status: slotTaken.status,
        },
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
