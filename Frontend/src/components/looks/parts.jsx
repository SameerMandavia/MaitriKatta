/** Something in the sky. `className` says where; `move` is how it moves there, and `style` sets its pace. */
export function Thing({ className, move = '', style, children }) {
  return (
    <div className={`absolute -translate-x-1/2 ${className}`}>
      <div className={move} style={style}>{children}</div>
    </div>
  );
}

/** Where things are placed: over the turntable, in front of `Ground`. */
export const Air = ({ children }) => <div className="absolute inset-x-0 top-36 bottom-0">{children}</div>;

const WIDTH = 1920; // wider than most windows, which cut it, so that the shapes keep their size
const HEIGHT = 330;
const LINES = [115, 165, 215]; // how far down the rows stand, the farthest first

/**
 * Rows of pale shapes at the lower edge, which fade into the page. `colours` are those of the rows, the farthest first.
 * `shape(x, y, width, height)` draws one with its foot at `y` as the data of a path; without it there are only hills.
 */
export function Ground({ colours, shape }) {
  return (
    <>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="absolute bottom-0 h-56 w-full overflow-visible lg:h-74 lg:[@media(max-height:52rem)]:translate-y-20">
        {colours.map((colour, row) => {
          const y = LINES[row];
          const gap = 150 + row * 45;
          const count = shape ? Math.ceil(WIDTH / gap) + 1 : 0;
          const shapes = Array.from({ length: count }, (_, i) => {
            const size = gap * (0.36 + ((i * 7 + row * 3) % 5) * 0.06); // uneven, but the same on every visit
            return shape(i * gap + row * 40 + ((i * 5) % 3) * 14, y + 24, size, size * (1.15 + ((i * 3 + row) % 4) * 0.2));
          });
          return <path key={colour} fill={colour} opacity="0.7" d={`${shapes.join('')}M0 ${y + 18}Q${WIDTH / 4} ${y - 6} ${WIDTH / 2} ${y + 16}T${WIDTH} ${y + 10}V${HEIGHT}H0Z`} />;
        })}
      </svg>
      <div className="absolute inset-0 bg-linear-to-b from-transparent from-72% to-white to-97%" />
    </>
  );
}
