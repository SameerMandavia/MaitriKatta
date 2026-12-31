import { formatClock, formatDateTime } from './format.js';

/** The steps of an order as its customer sees them, with the colours of the page at each step. */
export const STEPS = ['PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const TRACKING = {
  PLACED: { headline: 'We have your order', label: 'Placed', theme: { bg: '#f7b51d', ink: '#48111b' } },
  PREPARING: { headline: 'Your food is being cooked', label: 'Cooking', theme: { bg: '#c9252d', ink: '#fff3d6' } },
  OUT_FOR_DELIVERY: { headline: 'On its way to you', label: 'On its way', theme: { bg: '#f7a3b5', ink: '#5a0c26' } },
  DELIVERED: { headline: 'Enjoy your food', label: 'Delivered', theme: { bg: '#0f6b4f', ink: '#fff3d6' } },
  CANCELLED: { headline: 'Order cancelled', label: 'Cancelled', theme: { bg: '#6f4a50', ink: '#fff3d6' } },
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
