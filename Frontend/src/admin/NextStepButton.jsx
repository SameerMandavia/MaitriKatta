import { formatPaise } from '../lib/format.js';
import { SOLID } from './buttons.js';

/** The one thing to do next with an order. Renders nothing when it is finished. */
export default function NextStepButton({ order, actions, className = '' }) {
  const steps = {
    PLACED: ['Start preparing', () => actions.moveTo('PREPARING')],
    PREPARING: ['Send out', () => actions.moveTo('OUT_FOR_DELIVERY')],
    OUT_FOR_DELIVERY:
      order.codPaymentStatus === 'COLLECTED'
        ? ['Delivered', () => actions.moveTo('DELIVERED')]
        : [`Delivered, ${formatPaise(order.totalPaise)} collected`, () => actions.moveTo('DELIVERED', true)],
  };
  const step = steps[order.status];
  if (!step) return null;
  const [label, onClick] = step;
  return (
    <button
      type="button"
      aria-label={`${label}: ${order.orderNumber}`}
      aria-disabled={actions.busy}
      onClick={onClick}
      className={`${SOLID} ${className}`}
    >
      {label}
    </button>
  );
}
