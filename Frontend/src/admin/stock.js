import { GREEN, GREY, RED, YELLOW } from '../lib/colours.js';

/** How a dish is doing. Its colour is the same on the menu board and in the dish's own page. */
export const STOCK_STATES = {
  OK: { label: 'In stock', theme: GREEN },
  LOW: { label: 'Running low', theme: YELLOW },
  OUT: { label: 'Sold out', theme: RED },
  HIDDEN: { label: 'Hidden', theme: GREY },
};

export function stockState(dish) {
  if (!dish.active) return 'HIDDEN';
  if (dish.stockQuantity === 0) return 'OUT';
  return dish.lowStock ? 'LOW' : 'OK';
}

export const REASONS = {
  ORDER_PLACED: 'Ordered',
  ORDER_CANCELLED: 'Order cancelled',
  ORDER_CHANGED: 'Order changed',
  RESTOCK: 'New stock',
  ADJUSTMENT: 'Corrected',
  INITIAL: 'First stock',
};

/** Reads a whole number of portions. NaN when it is not one. */
export const portions = (text) => (/^\d{1,6}$/.test(text.trim()) ? Number(text) : NaN);
