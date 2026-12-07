/**
 * Converts a 24-hour "HH:MM" time string into 12-hour format (e.g. "01:05 PM").
 */
export function formatTime12h(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return timeStr || '';
  const [hRaw, m] = timeStr.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}
