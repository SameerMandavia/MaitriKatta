import { formatDay } from '../lib/format.js';
import { addDays, isDay } from '../lib/indiaDays.js';

const MOST_DAY_BARS = 62;

const format = (day, options) => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...options }).format(new Date(day));

/** The first and last day that `params` ask for, or `problem` when they make no sense. */
export function salesPeriod(params, today) {
  const range = params.get('range') ?? '7';
  if (range !== 'dates') return { range, from: addDays(today, 1 - (range === '30' ? 30 : 7)), to: today };
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  if (!isDay(from) || !isDay(to)) return { range, from, to, problem: 'Choose the first and the last day.' };
  if (to < from) return { range, from, to, problem: 'The last day cannot be before the first.' };
  if (to > addDays(from, 365)) return { range, from, to, problem: 'Choose at most one year.' };
  return { range, from, to };
}

/** One bar per day, or per month when the days would be too thin to tell apart. */
export function salesBars(days) {
  if (days.length <= MOST_DAY_BARS) {
    const week = days.length <= 7;
    const every = Math.ceil(days.length / 6);
    return days.map(({ day, orders, salesPaise }, index) => ({
      key: day,
      name: `${format(day, { weekday: 'short' })}, ${formatDay(day)}`,
      label: week ? format(day, { weekday: 'short', day: 'numeric' }) : index % every === 0 ? format(day, { day: 'numeric', month: 'short' }) : null,
      orders,
      salesPaise,
    }));
  }
  const months = new Map();
  for (const { day, orders, salesPaise } of days) {
    const key = day.slice(0, 7);
    const month = months.get(key) ?? { key, name: format(day, { month: 'long', year: 'numeric' }), label: format(day, { month: 'short' }), orders: 0, salesPaise: 0 };
    months.set(key, { ...month, orders: month.orders + orders, salesPaise: month.salesPaise + salesPaise });
  }
  return [...months.values()];
}

/** Round amounts for the lines behind the bars, from 0 up to at least `most`. */
export function salesScale(most) {
  const rough = Math.max(most, 100) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((times) => times * power >= rough) * power;
  return Array.from({ length: Math.ceil(most / step) + 1 }, (_, i) => i * step);
}
