import { Check } from 'lucide-react';
import { formatClock } from '../lib/format.js';
import { STEPS, TRACKING } from '../lib/tracking.js';
import { DishPlate } from './DishPlate.jsx';
import { STATUS_ICONS } from './orderStatus.jsx';

/** The way of an order on phones: its dishes on the edge of the coloured top, and the steps below each other. */
export default function OrderSteps({ order }) {
  const step = STEPS.indexOf(order.status);
  const [first, second, third] = order.items;
  return (
    <div className="mb-8">
      <div aria-hidden="true" className="relative -mt-18 flex items-center justify-center">
        {second && <DishPlate dish={second} className="plate-in -mr-6 size-24" />}
        <DishPlate dish={first} className="plate-in relative z-10 size-34 border-[5px]!" />
        {third && <DishPlate dish={third} className="plate-in -ml-6 size-24" />}
      </div>
      <ol aria-label="Progress" className="mx-auto mt-5 max-w-sm">
        {STEPS.map((status, index) => {
          const time = order.statusHistory.find((entry) => entry.status === status)?.at;
          const current = index === step;
          const done = index < step || order.status === 'DELIVERED';
          const Icon = done ? Check : STATUS_ICONS[status];
          return (
            <li key={status} aria-current={current ? 'step' : undefined} className={`relative flex min-h-14 items-center gap-4 ${index ? 'before:absolute before:bottom-[calc(50%+1.25rem)] before:left-[1.1875rem] before:h-[calc(100%-2.5rem)] before:border-l-2 before:border-maroon-deep/25' : ''}`}>
              <span aria-hidden="true" className={`relative grid size-10 shrink-0 place-items-center rounded-full ${done ? 'bg-leaf text-white' : current ? 'bg-turmeric text-maroon-deep' : 'border-2 border-ink-soft bg-white text-ink-soft'}`}>
                <Icon className="size-5" />
              </span>
              <span className={`flex-1 font-display leading-tight ${current ? 'text-2xl font-extrabold' : done ? 'text-xl font-bold' : 'text-xl font-semibold text-ink-soft'}`}>{TRACKING[status].label}</span>
              {time && <span className="text-ink-soft">{formatClock(time)}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
