import { StickyNote } from 'lucide-react';
import { formatPaise } from '../lib/format.js';
import { DishPlate } from './DishPlate.jsx';
import VegMark from './VegMark.jsx';

/** The dishes of an order with large photos, and the customer's notes. */
export default function OrderDishes({ order, title, titleSize = 'text-4xl' }) {
  return (
    <section aria-labelledby="dishes">
      <h2 id="dishes" className={`mb-3 leading-none font-extrabold ${titleSize}`}>{title}</h2>
      {order.notes && (
        <p className="mb-3 flex gap-3 rounded-3xl bg-turmeric-soft px-5 py-3 text-xl leading-snug font-semibold whitespace-pre-line">
          <StickyNote aria-label="Note" className="shrink-0" /> <span className="min-w-0 break-words">{order.notes}</span>
        </p>
      )}
      <ul className="divide-y-3 divide-dashed divide-maroon-deep/20">
        {order.items.map((item) => (
          <li key={item.dishId} className="flex items-center gap-4 py-4">
            <DishPlate dish={item} className="size-20 sm:size-28" />
            <p className="min-w-0 flex-1 font-display text-xl leading-tight font-bold sm:text-2xl">
              <span className="mr-2 text-3xl font-extrabold sm:text-4xl">{item.quantity} ×</span>
              {item.name} <VegMark veg={item.veg} className="ml-1 inline-grid align-middle" />
            </p>
            <p className="font-display text-xl font-bold">{formatPaise(item.lineTotalPaise)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
