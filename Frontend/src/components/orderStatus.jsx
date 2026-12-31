export const STATUS_LABELS = {
  PLACED: 'New',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** The colours of a status, everywhere in the dashboard. */
export const STATUS_THEMES = {
  PLACED: { bg: '#c9252d', ink: '#fff3d6' },
  PREPARING: { bg: '#f7b51d', ink: '#48111b' },
  OUT_FOR_DELIVERY: { bg: '#f7a3b5', ink: '#5a0c26' },
  DELIVERED: { bg: '#0f6b4f', ink: '#fff3d6' },
  CANCELLED: { bg: '#6f4a50', ink: '#fff3d6' },
};

export const statusStyle = (status) => ({ backgroundColor: STATUS_THEMES[status].bg, color: STATUS_THEMES[status].ink });

export function StatusBadge({ status }) {
  return (
    <span style={statusStyle(status)} className="inline-block rounded-full px-3 font-display text-base font-bold whitespace-nowrap">
      {STATUS_LABELS[status]}
    </span>
  );
}
