import { useState } from 'react';
import { formatPaise } from '../lib/format.js';
import { salesScale } from './sales.js';

const clamp = (value, most) => Math.min(Math.max(value, 0), most);

/** Sales as bars. The pointer, a finger or the arrow keys pick one to read. */
export default function SalesChart({ bars, label }) {
  const [picked, setPicked] = useState(null);
  const last = bars.length - 1;
  const active = picked === null ? null : Math.min(picked, last);
  const best = bars.reduce((most, bar, i) => (bar.salesPaise > bars[most].salesPaise ? i : most), 0);
  const lines = salesScale(bars[best].salesPaise);
  const height = (paise) => (paise / lines.at(-1)) * 100;
  const middle = (i) => ((i + 0.5) / bars.length) * 100;
  const describe = (bar) => `${bar.name}: ${formatPaise(bar.salesPaise)}, ${bar.orders} ${bar.orders === 1 ? 'order' : 'orders'}`;

  const point = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setPicked(clamp(Math.floor(((event.clientX - left) / width) * bars.length), last));
  };
  const onKeyDown = (event) => {
    const next = { ArrowLeft: (active ?? last) - 1, ArrowRight: (active ?? last) + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setPicked(clamp(next, last));
  };
  const shown = active ?? best;
  // Moves from its left edge to its right edge along the chart, so it never sticks out
  const over = { left: `${middle(shown)}%`, translate: `-${middle(shown)}%`, bottom: `calc(${height(bars[shown].salesPaise)}% + 0.5rem)` };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 pt-12">
      <div aria-hidden="true" className="relative h-56 text-base sm:h-64">
        {/* Takes the width of the widest amount */}
        <span className="invisible">{formatPaise(lines.at(-1))}</span>
        {lines.map((line) => <span key={line} style={{ bottom: `${height(line)}%` }} className="absolute right-0 translate-y-1/2 leading-none text-ink-soft">{formatPaise(line)}</span>)}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={bars.length}
        aria-valuenow={(active ?? last) + 1}
        aria-valuetext={describe(bars[active ?? last])}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
        onFocus={() => setPicked((old) => old ?? last)}
        onBlur={() => setPicked(null)}
        onKeyDown={onKeyDown}
        className="relative h-56 touch-pan-y sm:h-64"
      >
        {lines.map((line) => <div key={line} style={{ bottom: `${height(line)}%` }} className={`absolute inset-x-0 border-t ${line ? 'border-coal/12' : 'border-coal/50'}`} />)}
        <div className="absolute inset-0 flex">
          {bars.map((bar, i) => (
            <div key={bar.key} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
              <div style={{ height: `${height(bar.salesPaise)}%`, '--delay': `${(i / bars.length) * 400}ms` }} className={`grow-up w-full max-w-6 rounded-t-[4px] bg-orange transition-[height,opacity] duration-500 ${active !== null && active !== i ? 'opacity-45' : ''}`} />
            </div>
          ))}
        </div>
        <div style={over} className={`pointer-events-none absolute w-max max-w-full ${active === null ? 'bg-white px-1 font-display text-lg leading-none font-bold' : 'z-10 rounded-2xl bg-coal px-4 py-2 text-cream shadow-soft'}`}>
          {active === null ? formatPaise(bars[best].salesPaise) : (
            <>
              <strong className="block font-display text-2xl leading-tight font-extrabold">{formatPaise(bars[active].salesPaise)}</strong>
              <span className="block text-base leading-tight">{bars[active].name}, {bars[active].orders} {bars[active].orders === 1 ? 'order' : 'orders'}</span>
            </>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="relative col-start-2 mt-2 flex min-h-7 text-center text-base leading-tight text-ink-soft">
        {bars.map((bar) => <div key={bar.key} className={`flex min-w-0 flex-1 justify-center ${bars.length > 12 ? 'last:justify-end' : ''}`}><span className={bars.length > 12 ? 'whitespace-nowrap' : ''}>{bar.label}</span></div>)}
      </div>
    </div>
  );
}
