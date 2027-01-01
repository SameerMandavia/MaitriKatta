const COLOURS = ['bg-amber', 'bg-tangerine', 'bg-melon'];
const PETALS = Array.from({ length: 26 }, (_, i) => ({
  look: COLOURS[i % COLOURS.length],
  // Spread out, but the same each time
  style: { '--x': `${(i * 37) % 100}%`, '--delay': `${((i * 53) % 100) * 12}ms`, '--drift': `${((i * 29) % 9) - 4}rem`, '--turn': `${180 + ((i * 71) % 360)}deg` },
}));

/** Petals that fall once over the coloured top of a new order. */
export const Petals = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    {PETALS.map(({ look, style }, i) => <span key={i} style={style} className={`petal ${look}`} />)}
  </div>
);

/** A tick that draws itself. */
export const Tick = () => (
  <svg aria-hidden="true" viewBox="0 0 52 52" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="mr-3 inline-block size-[0.95em] align-[-0.1em]">
    <circle cx="26" cy="26" r="23" pathLength="1" className="draw" />
    <path d="M15 27l8 8 15-17" pathLength="1" className="draw [--delay:0.5s]" />
  </svg>
);
