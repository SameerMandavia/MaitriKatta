import { Bike, Check, ChefHat, ReceiptText, X } from 'lucide-react';
import { DARK, GREEN, GREY, ORANGE, YELLOW } from '../lib/colours.js';

export const STATUS_LABELS = {
  PLACED: 'New',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** The picture of a status, for customers and staff alike. */
export const STATUS_ICONS = {
  PLACED: ReceiptText,
  PREPARING: ChefHat,
  OUT_FOR_DELIVERY: Bike,
  DELIVERED: Check,
  CANCELLED: X,
};

/** The colours of a status, everywhere in the dashboard. */
export const STATUS_THEMES = {
  PLACED: ORANGE,
  PREPARING: YELLOW,
  OUT_FOR_DELIVERY: DARK,
  DELIVERED: GREEN,
  CANCELLED: GREY,
};

export const statusStyle = (status) => ({ backgroundColor: STATUS_THEMES[status].bg, color: STATUS_THEMES[status].ink });

export function StatusBadge({ status }) {
  const Icon = STATUS_ICONS[status];
  return (
    <span style={statusStyle(status)} className="inline-flex items-center gap-1.5 rounded-full px-3 font-display text-button leading-snug font-bold whitespace-nowrap">
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {STATUS_LABELS[status]}
    </span>
  );
}
