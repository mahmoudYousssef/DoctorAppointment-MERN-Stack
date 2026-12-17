export const CLINIC_TIME_ZONE = 'Africa/Cairo';
const horizonDays = 30;
const slotMinutes = 30;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CLINIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});
const offsetFormatter = new Intl.DateTimeFormat('en', {
  timeZone: CLINIC_TIME_ZONE, timeZoneName: 'longOffset',
});

export function clinicDay(value) {
  const parts = Object.fromEntries(dateFormatter.formatToParts(value).map(({type, value}) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function parseDay(day) {
  if (typeof day !== 'string' || !dayPattern.test(day)) return null;
  const timestamp = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(day) ? timestamp : null;
}

function clinicOffset(wall) {
  const offset = offsetFormatter.formatToParts(new Date(wall)).find(part => part.type === 'timeZoneName').value;
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(offset);
  if (!match) throw new Error('Unexpected clinic time zone offset');
  return (match[1] === '+' ? 1 : -1) * (+match[2] * 60 + +match[3]) * 60000;
}

export function slotsForDay(day, now = new Date()) {
  const base = parseDay(day);
  const today = parseDay(clinicDay(now));
  if (base === null || base < today || base > today + horizonDays * 86400000) return null;
  const weekday = new Date(base).getUTCDay();
  if (weekday === 5 || weekday === 6) return [];
  const slots = [];
  for (let minute = 9 * 60; minute < 15 * 60; minute += slotMinutes) {
    const wall = base + minute * 60000;
    // Clinic sessions are during the day, outside any Cairo clock change.
    const slot = new Date(wall - clinicOffset(wall));
    if (slot > now) slots.push(slot);
  }
  return slots;
}
