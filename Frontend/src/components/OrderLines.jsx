import { formatPaise } from '../lib/format.js';
import VegMark from './VegMark.jsx';

/** The dishes of a quote or an order. */
export default function OrderLines({ items }) {
  return (
    <ul className="space-y-2">
      {items.map((line) => (
        <li key={line.dishId ?? line.name} className="flex items-start gap-2">
          <VegMark veg={line.veg} className="mt-1" />
          <span className="flex-1 leading-snug">{line.quantity} × {line.name}</span>
          <span className="font-semibold">{formatPaise(line.lineTotalPaise)}</span>
        </li>
      ))}
    </ul>
  );
}
