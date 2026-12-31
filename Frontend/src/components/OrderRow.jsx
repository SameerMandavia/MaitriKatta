import { Link } from 'react-router-dom';
import { formatPaise } from '../lib/format.js';
import { PlateStack } from './DishPlate.jsx';
import { StatusBadge } from './orderStatus.jsx';

/** One order in a list. `subtitle` goes under its number and `children` under its status. */
export default function OrderRow({ order, to, subtitle, children }) {
  return (
    <li className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 hover:bg-turmeric-soft md:grid-cols-[9rem_1.5fr_1.5fr_1fr_6rem] md:px-3">
      <div className={`max-md:row-start-3 ${order.status === 'CANCELLED' ? 'grayscale' : ''}`}><PlateStack items={order.items} /></div>
      <div className="min-w-0">
        {/* The link covers the whole row */}
        <Link to={to} className="font-display text-xl font-bold after:absolute after:inset-0">{order.orderNumber}</Link>
        <p className="line-clamp-2 leading-snug break-words">{subtitle}</p>
      </div>
      <p className="line-clamp-2 leading-snug max-md:col-span-2">{order.items.map((item) => `${item.quantity}\u00a0×\u00a0${item.name}`).join(', ')}</p>
      <div className="flex flex-col items-end gap-1 max-md:col-start-2 max-md:row-start-3 md:items-start">
        <StatusBadge status={order.status} />
        {children}
      </div>
      <p className="text-right font-display text-2xl leading-none font-extrabold max-md:col-start-2 max-md:row-start-1">{formatPaise(order.totalPaise)}</p>
    </li>
  );
}
