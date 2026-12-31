import { GREEN, GREY, PINK, RED, YELLOW } from '../lib/colours.js';

export const STATUS_LABELS = {
  PLACED: 'New',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** The colours of a status, everywhere in the dashboard. */
export const STATUS_THEMES = {
  PLACED: RED,
  PREPARING: YELLOW,
  OUT_FOR_DELIVERY: PINK,
  DELIVERED: GREEN,
  CANCELLED: GREY,
};

export const statusStyle = (status) => ({ backgroundColor: STATUS_THEMES[status].bg, color: STATUS_THEMES[status].ink });

export function StatusBadge({ status }) {
  return (
    <span style={statusStyle(status)} className="inline-block rounded-full px-3 font-display text-base font-bold whitespace-nowrap">
      {STATUS_LABELS[status]}
    </span>
  );
}
