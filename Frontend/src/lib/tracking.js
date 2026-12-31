import { GREEN, GREY, PINK, RED, YELLOW } from './colours.js';
import { formatClock, formatDateTime } from './format.js';

/** The steps of an order as its customer sees them, with the colours of the page at each step. */
export const STEPS = ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const TRACKING = {
  PLACED: { headline: 'We have your order', label: 'Placed', theme: YELLOW },
  PREPARING: { headline: 'Your food is being cooked', label: 'Cooking', theme: RED },
  OUT_FOR_DELIVERY: { headline: 'On its way to you', label: 'On its way', theme: PINK },
  DELIVERED: { headline: 'Enjoy your food', label: 'Delivered', theme: GREEN },
  CANCELLED: { headline: 'Order cancelled', label: 'Cancelled', theme: GREY },
};

export const isFinished = (order) => ['DELIVERED', 'CANCELLED'].includes(order.status);

/** When the food should arrive. `late` once that time has passed. */
export function arrival(order) {
  const due = order.scheduledFor ? new Date(order.scheduledFor) : new Date(Date.parse(order.placedAt) + order.estimatedMinutes * 60_000);
  const minutes = Math.ceil((due - Date.now()) / 60_000);
  if (minutes <= 0) return { late: true, text: 'This is taking longer than we planned.' };
  if (order.scheduledFor) return { late: false, text: `It should reach you around ${formatDateTime(due)}.` };
  return { late: false, text: `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} to go. It should reach you by ${formatClock(due)}.` };
}
