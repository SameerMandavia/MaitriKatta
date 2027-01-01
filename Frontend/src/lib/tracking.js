import { GREEN, GREY, ORANGE } from './colours.js';
import { formatClock, formatDateTime } from './format.js';
import { wordsOf } from './website.js';

/** The steps of an order as its customer sees them, with the colours of the page at each step. */
export const STEPS = ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const TRACKING = {
  PLACED: { words: 'trackingPlaced', label: 'Placed', theme: ORANGE },
  PREPARING: { words: 'trackingPreparing', label: 'Cooking', theme: ORANGE },
  OUT_FOR_DELIVERY: { words: 'trackingOutForDelivery', label: 'On its way', theme: ORANGE },
  DELIVERED: { words: 'trackingDelivered', label: 'Delivered', theme: GREEN },
  CANCELLED: { label: 'Cancelled', theme: GREY },
};

/** What the customer reads in large letters. Staff choose the words, except for a cancelled order. */
export const headlineOf = (order, settings) => (order.status === 'CANCELLED' ? 'Order cancelled' : wordsOf(settings, TRACKING[order.status].words));

export const isFinished = (order) => ['DELIVERED', 'CANCELLED'].includes(order.status);

/** When the food should arrive. `late` once that time has passed. */
export function arrival(order) {
  const due = order.scheduledFor ? new Date(order.scheduledFor) : new Date(Date.parse(order.placedAt) + order.estimatedMinutes * 60_000);
  const minutes = Math.ceil((due - Date.now()) / 60_000);
  if (minutes <= 0) return { late: true, text: 'This is taking longer than we planned.' };
  if (order.scheduledFor) return { late: false, text: `It should reach you around ${formatDateTime(due)}.` };
  return { late: false, text: `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} to go. It should reach you by ${formatClock(due)}.` };
}
