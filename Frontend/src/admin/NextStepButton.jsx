import { useAuth } from '../context/AuthContext.jsx';
import { formatPaise } from '../lib/format.js';
import { mayReach } from '../lib/roles.js';
import { STATUS_ICONS } from '../components/orderStatus.jsx';
import { OUTLINE, SAVE } from './buttons.js';

/** The one thing that this person does next with an order. `quiet` is for where others matter more. Renders nothing when there is none. */
export default function NextStepButton({ order, actions, quiet = false, className = '' }) {
  const { user } = useAuth();
  const next = { PLACED: 'PREPARING', PREPARING: 'OUT_FOR_DELIVERY', OUT_FOR_DELIVERY: 'DELIVERED' }[order.status];
  const steps = {
    PLACED: ['Start preparing', () => actions.moveTo('PREPARING')],
    PREPARING: ['Send out', () => actions.moveTo('OUT_FOR_DELIVERY')],
    OUT_FOR_DELIVERY:
      order.codPaymentStatus === 'COLLECTED'
        ? ['Delivered', () => actions.moveTo('DELIVERED')]
        : [`Delivered, ${formatPaise(order.totalPaise)} collected`, () => actions.moveTo('DELIVERED', true)],
  };
  const step = steps[order.status];
  if (!step || !mayReach(user, next)) return null;
  const [label, onClick] = step;
  const Icon = STATUS_ICONS[next];
  return (
    <button
      type="button"
      aria-label={`${label}: ${order.orderNumber}`}
      aria-disabled={actions.busy}
      onClick={onClick}
      className={`${quiet ? OUTLINE : SAVE} ${className}`}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      {label}
    </button>
  );
}
