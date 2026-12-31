import { formatTime } from './format.js';
import { indiaDay } from './indiaDays.js';

export const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

/** The current weekday at the restaurant, such as "MONDAY". */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' }).format(now).toUpperCase();
}

export const dayName = (day) => day[0] + day.slice(1).toLowerCase();

export function describeSlots(slots) {
  if (!slots?.length) return 'Closed';
  return slots.map(({ open, close }) => `${formatTime(open)} to ${formatTime(close)}`).join(', ');
}

/** Closed days from today onwards. */
export function upcomingClosedDays(closedDays, now = new Date()) {
  return closedDays.filter(({ date }) => date >= indiaDay(now));
}
