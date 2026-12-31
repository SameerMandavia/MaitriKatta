/** The day in India at that moment, such as "2027-01-26". */
export const indiaDay = (time = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(time));

/** The first and the last moment of a day in India, for the server. */
export const startOfDay = (day) => `${day}T00:00:00+05:30`;
export const endOfDay = (day) => `${day}T23:59:59+05:30`;

/** Counts on from a day such as "2027-01-26". `count` may be negative. */
export const addDays = (day, count) => new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0, 10);

export const isDay = (text) => /^20\d\d-\d\d-\d\d$/.test(text);

/** The same day some months on, or the last one of a shorter month. */
export function addMonths(day, count) {
  const [year, month, date] = day.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + count, Math.min(date, last))).toISOString().slice(0, 10);
}

/** 0 for Monday to 6 for Sunday. */
export const weekday = (day) => (new Date(day).getUTCDay() + 6) % 7;
