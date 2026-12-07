const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates product payloads on create/update.
 */
export function validateProductPayload(body, isPartial = false) {
  const errors = [];

  if (!isPartial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      errors.push('Product name must be at least 2 characters.');
    }
  }

  if (!isPartial || body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.trim().length < 10) {
      errors.push('Product description must be at least 10 characters.');
    }
  }

  if (body.price !== undefined && body.price !== null && body.price !== '') {
    const price = Number(body.price);
    if (Number.isNaN(price) || price < 0) {
      errors.push('Product price must be a non-negative number.');
    }
  }

  const mediaCount = Array.isArray(body.media)
    ? body.media.filter((m) => m && typeof m.url === 'string' && m.url.trim()).length
    : (Array.isArray(body.images) ? body.images.length : 0) +
      (typeof body.model3dUrl === 'string' && body.model3dUrl.trim() ? 1 : 0) +
      (typeof body.image3dUrl === 'string' && body.image3dUrl.trim() ? 1 : 0);

  if (mediaCount > 12) {
    errors.push('A product can have at most 12 media items (images and 3D models combined).');
  }

  if (!isPartial && mediaCount === 0) {
    errors.push('At least one product photo or 3D model is required.');
  }

  return errors;
}

function getTodayLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentLocalTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function isValidUpcomingDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return false;
  }
  return dateStr >= getTodayLocalDateString();
}

/**
 * Validates meeting booking request payloads.
 */
export function validateMeetingPayload(body) {
  const errors = [];

  if (typeof body.customerName !== 'string' || body.customerName.trim().length < 2) {
    errors.push('Customer name is required.');
  }
  if (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('A valid email address is required.');
  }
  if (typeof body.phone !== 'string' || body.phone.trim().length < 6) {
    errors.push('A valid phone number is required.');
  }
  const cleanDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
  if (!cleanDate) {
    errors.push('Preferred meeting date is required.');
  } else if (!isValidUpcomingDate(cleanDate)) {
    errors.push('Preferred meeting date must be today or a future date.');
  }

  const cleanTime = typeof body.preferredTime === 'string' ? body.preferredTime.trim() : '';
  if (!cleanTime || !/^([01]\d|2[0-3]):[0-5]\d$/.test(cleanTime)) {
    errors.push('Preferred meeting time is required.');
  } else if (cleanDate === getTodayLocalDateString() && cleanTime < getCurrentLocalTimeString()) {
    errors.push('Preferred meeting time cannot be in the past for today.');
  }

  return errors;
}

/**
 * Validates general contact inquiry payloads.
 */
export function validateContactPayload(body) {
  const errors = [];

  if (typeof body.name !== 'string' || body.name.trim().length < 2) {
    errors.push('Name is required.');
  }
  if (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('A valid email address is required.');
  }
  if (typeof body.message !== 'string' || body.message.trim().length < 8) {
    errors.push('Message must be at least 8 characters.');
  }

  return errors;
}
