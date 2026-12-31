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

/** The days of the week with the same hours in a row taken together, as [first day, last day, slots]. */
export function groupDays(openingHours) {
  const groups = [];
  for (const day of DAYS) {
    const slots = openingHours[day] ?? [];
    const last = groups.at(-1);
    if (last && describeSlots(last[2]) === describeSlots(slots)) last[1] = day;
    else groups.push([day, day, slots]);
  }
  return groups;
}

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

/** When the restaurant closes, such as "11 pm", if it is within today's opening hours. */
export function closingTime(openingHours, now = new Date()) {
  const time = clock.format(now);
  const slot = openingHours[todayInIndia(now)]?.find(({ open, close }) => open.slice(0, 5) <= time && time < close.slice(0, 5));
  return slot && formatTime(slot.close).replace(':00', '');
}
