import { useEffect, useState } from 'react';
import { formatClock } from '../lib/format.js';
import { STEPS, TRACKING } from '../lib/tracking.js';
import { DishPlate } from './DishPlate.jsx';
import { STATUS_ICONS } from './orderStatus.jsx';

/** A plate that rolls along the rim of the turntable, from placed to delivered. */
export default function OrderTrack({ order }) {
  const step = STEPS.indexOf(order.status);
  // Starts at the first stop, then rolls to where the order is
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setAt(step), 350);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <div className="track">
      <svg aria-hidden="true" viewBox="0 0 1000 134" className="track-rim">
        <path d="M0 134A1000 1000 0 0 1 1000 134" pathLength="300" strokeDasharray="2 3" opacity="0.5" />
        <path d="M0 134A1000 1000 0 0 1 1000 134" pathLength="3" strokeDasharray="3 3" strokeDashoffset={3 - at} className="track-done" />
      </svg>
      <ol aria-label="Progress">
        {STEPS.map((status, index) => {
          const time = order.statusHistory.find((entry) => entry.status === status)?.at;
          const Icon = STATUS_ICONS[status];
          return (
            <li key={status} aria-current={index === step ? 'step' : undefined} style={{ '--stop': index }} className="track-stop">
              <span aria-hidden="true" className={`track-dot ${index <= at ? 'bg-current' : 'band'}`}>
                <Icon className={`size-5 ${index <= at ? 'text-(--band)' : ''}`} />
              </span>
              <p className="font-display text-button leading-tight font-bold sm:text-2xl">{TRACKING[status].label}</p>
              {time && <p className="text-button leading-tight font-bold">{formatClock(time)}</p>}
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" style={{ '--stop': at }} className="track-arm">
        <DishPlate dish={order.items[0]} className="track-plate border-[5px]!" />
      </div>
    </div>
  );
}
