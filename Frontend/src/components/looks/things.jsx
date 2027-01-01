import { Thing } from './parts.jsx';

// What more than one look has in its sky.

/** Where the larger things go, clear of the words on the left and of the plate. How far down is up to each. */
export const SPOT = {
  main: 'left-[58%] lg:left-[51.5%] xl:left-[46.5%] 2xl:left-[48%]',
  corner: 'left-[94%] sm:max-lg:hidden lg:left-[96.5%]',
  low: 'left-[67%] top-90 lg:left-[47.5%] lg:top-112 lg:max-xl:hidden 2xl:left-[50%] min-[110rem]:left-[54.5%]',
  left: 'left-[10%] top-118 max-lg:hidden lg:[@media(max-height:52rem)]:hidden',
};

export const Cloud = ({ colour = '#fff' }) => (
  <svg viewBox="-96 -62 192 88" fill={colour} className="block w-full overflow-visible blur-[3px] lg:blur-[5px]">
    <ellipse rx="90" ry="20" /><circle cx="-30" cy="-14" r="26" /><circle cx="14" cy="-24" r="34" /><circle cx="52" cy="-8" r="22" />
  </svg>
);

export const Kite = ({ left, right, turn }) => (
  <svg viewBox="-52 -60 104 144" className="block w-full overflow-visible">
    <g transform={`rotate(${turn})`}>
      <path d="M0 66Q-10 110 34 160T40 270" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none" />
      <path d="M0 -58L50 0L0 66L-50 0Z" fill={left} />
      <path d="M0 -58L50 0L0 66Z" fill={right} />
      <path d="M0 -58V66M-50 0Q0 -34 50 0" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" fill="none" />
      <path d="M0 62L-11 82H11Z" fill={left} />
    </g>
  </svg>
);

/** Light around something. It lies behind what follows it in the same box. */
export const Halo = ({ colour, className = '-inset-[45%]' }) => (
  <div style={{ backgroundImage: `radial-gradient(closest-side, ${colour}99, ${colour}40 50%, transparent)` }} className={`absolute rounded-full ${className}`} />
);

export const Leaf = ({ x = 0, y = 0, length, angle = 0, colour = '#3aa655' }) => (
  <path transform={`translate(${x} ${y}) rotate(${angle}) scale(${length})`} d="M0 0C.2 .25 .17 .7 0 1C-.17 .7 -.2 .25 0 0Z" fill={colour} />
);

/** Round petals along a circle, as dots on its line. */
const petals = (r, size, count) => ({ r, strokeWidth: size, strokeDasharray: `0 ${(2 * Math.PI * r) / count}`, strokeLinecap: 'round' });

/** A marigold. */
export const Bloom = ({ x = 0, y = 0, r, inner, outer }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle {...petals(r * 0.72, r * 0.56, 11)} fill={outer} stroke={outer} />
    <circle {...petals(r * 0.42, r * 0.46, 8)} fill={inner} stroke={inner} />
    <circle r={r * 0.25} fill="#fff3b0" />
  </g>
);

/** Something on a cord that comes down and swings. `className` also sets `--cord`, the length of it. */
export const Hanging = ({ className, i = 0, pace = '5s', cord = '#ffe7ae', children }) => (
  <Thing move="drop-in" style={{ '--i': i }} className={className}>
    <div className="swing" style={{ '--pace': pace }}>
      <div style={{ backgroundImage: `linear-gradient(transparent, ${cord} 40%)` }} className="mx-auto h-(--cord) w-px lg:w-0.5" />
      <div className="relative">{children}</div>
    </div>
  </Thing>
);

const STRINGS = [
  [4, 'left-[57%] -top-1 w-2.5 sm:w-3.5 lg:hidden'],
  [6, 'left-[62%] -top-1 w-2.5 sm:w-3.5 lg:hidden'],
  [3, 'left-[92%] -top-1 w-2.5 sm:hidden'],
  [5, 'left-[97%] -top-1 w-2.5 sm:hidden'],
  // On computers they come from the top of the window, and on the right from under the cart
  [13, 'left-[47%] -top-36 w-4.5 max-lg:hidden'],
  [17, 'left-[49.3%] -top-36 w-4.5 max-lg:hidden'],
  [14, 'left-[51.6%] -top-36 w-4.5 max-lg:hidden'],
  [10, 'left-[53.9%] -top-36 w-4.5 max-xl:hidden'],
  [4, 'left-[94%] -top-7 w-4.5 max-lg:hidden'],
  [8, 'left-[96.2%] -top-7 w-4.5 max-lg:hidden'],
  [12, 'left-[98.4%] -top-7 w-4.5 max-lg:hidden'],
];

const marigold = (i) => (Math.floor(i / 3) % 2 ? <Bloom r={8.5} inner="#ffe27a" outer="#ffb31a" /> : <Bloom r={8.5} inner="#ff9a3a" outer="#f0620f" />);

/** Strings of flowers, or of what `bead(i)` draws, with a leaf at their ends. `right` leaves out those in the middle. */
export const Garlands = ({ bead = marigold, leaf = true, right }) =>
  STRINGS.filter(([, className]) => !right || className.startsWith('left-[9')).map(([count, className], i) => (
    <Thing key={className} move="drop-in" style={{ '--i': i % 7 }} className={className}>
      <svg viewBox={`-10 0 20 ${count * 15 + 36}`} style={{ '--pace': `${4.5 + (i % 4) * 0.6}s` }} className="swing block w-full overflow-visible mask-linear-[to_bottom,transparent,#000_1rem]">
        <path d={`M0 0V${count * 15}`} stroke="#e9a13a" strokeWidth="1.5" />
        {Array.from({ length: count }, (_, n) => <g key={n} transform={`translate(0 ${n * 15 + 8})`}>{bead(n)}</g>)}
        {leaf && <Leaf y={count * 15 - 1} length={34} />}
      </svg>
    </Thing>
  ));

// Scattered by sums rather than at random, so that they are in the same places on every visit. All are right of the words.
const scattered = (count, from = 46) => Array.from({ length: count }, (_, i) => ({ i, left: from + ((i * 37) % 97) * ((99 - from) / 97), top: 2 + ((i * 53) % 61) }));

export const Stars = ({ count = 30, colour = '#fff' }) =>
  scattered(count).map(({ i, left, top }) => (
    <span key={i} style={{ left: `${left}%`, top: `${top}%`, width: 2 + (i % 3), height: 2 + (i % 3), backgroundColor: colour, '--pace': `${1.8 + (i % 5) * 0.6}s`, '--wait': `${-(i % 7) * 0.5}s` }} className="twinkle absolute rounded-full" />
  ));

/** Soft lights out of focus. */
export const Lights = ({ colour, count = 16 }) =>
  scattered(count, 47).map(({ i, left, top }) => {
    const size = 14 + ((i * 29) % 40);
    return <span key={i} style={{ left: `${left}%`, top: `${top * 1.1}%`, width: size, height: size, backgroundImage: `radial-gradient(closest-side, ${colour}66 75%, transparent)`, '--pace': `${3 + (i % 4)}s`, '--wait': `${-(i % 5)}s` }} className={`twinkle absolute rounded-full ${i % 2 ? 'max-lg:hidden' : ''}`} />;
  });

/** Small things that fall, each at its own pace, so that no two fall alike. `styleOf(i)` and `className` say what they look like. */
export const Falling = ({ count = 12, move = 'confetti-fall', slowest = 15, className, styleOf }) =>
  Array.from({ length: count }, (_, i) => (
    <span key={i} style={{ left: `${48 + (i * 51) / count}%`, '--pace': `${(slowest * (0.6 + ((i * 5) % 7) * 0.06)).toFixed(2)}s`, '--wait': `${((-slowest * ((i * 5) % 13)) / 13).toFixed(2)}s`, ...styleOf?.(i) }} className={`${move} absolute -top-4 ${className}`} />
  ));
