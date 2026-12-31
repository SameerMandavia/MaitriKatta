/** How a dish is doing. Its colour is the same on the menu board and in the dish's own page. */
export const STOCK_STATES = {
  OK: { label: 'In stock', theme: { bg: '#0f6b4f', ink: '#fff3d6' } },
  LOW: { label: 'Running low', theme: { bg: '#f7b51d', ink: '#48111b' } },
  OUT: { label: 'Sold out', theme: { bg: '#c9252d', ink: '#fff3d6' } },
  HIDDEN: { label: 'Hidden', theme: { bg: '#6f4a50', ink: '#fff3d6' } },
};

export function stockState(dish) {
  if (!dish.active) return 'HIDDEN';
  if (dish.stockQuantity === 0) return 'OUT';
  return dish.lowStock ? 'LOW' : 'OK';
}

export const REASONS = {
  ORDER_PLACED: 'Ordered',
  ORDER_CANCELLED: 'Order cancelled',
  RESTOCK: 'New stock',
  ADJUSTMENT: 'Corrected',
  INITIAL: 'First stock',
};

/** Reads a whole number of portions. NaN when it is not one. */
export const portions = (text) => (/^\d{1,6}$/.test(text.trim()) ? Number(text) : NaN);
