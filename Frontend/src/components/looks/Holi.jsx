import { Air, Ground, Thing } from './parts.jsx';

const YELLOW = '#ffd21f';
const ORANGE = '#ff8a1a';
const BLUE = '#1fb6e8';
const GREEN = '#49d06a';
const VIOLET = '#8b4df0';

/** They keep clear of the white text: the greeting and dish on the left, and the navigation above. */
const CLOUDS = [
  { colour: YELLOW, shape: 1, pace: '8s', className: 'left-[78%] top-4 w-48 sm:w-72 lg:left-[49%] lg:-top-4 lg:w-88' },
  { colour: ORANGE, shape: 2, pace: '9s', className: 'left-[104%] top-10 w-44 sm:w-64 lg:left-[101%] lg:-top-6 lg:w-96' },
  { colour: GREEN, shape: 2, pace: '10s', className: 'left-[60%] top-72 w-44 sm:w-64 lg:left-[45%] lg:top-84 lg:w-100' },
  { colour: BLUE, shape: 1, pace: '7s', className: 'left-[100%] top-60 w-52 sm:w-80 lg:left-[97%] lg:top-72 lg:w-130' },
  { colour: VIOLET, shape: 1, pace: '9s', className: 'left-[2%] top-112 w-88 max-lg:hidden' },
];

const SPECKS = [47, 52, 56, 61, 66, 71, 76, 81, 85, 89, 93, 97].map((left, i) => ({ left, top: 12 + ((i * 29) % 62), size: 4 + ((i * 3) % 6), colour: [YELLOW, GREEN, BLUE, '#fff'][i % 4], pace: `${4 + (i % 4)}s` }));

/** Clouds of colour powder that burst and then hang in the air. One picture gives them their shape, in any colour. */
export default function Holi() {
  return (
    <>
      <Ground colours={['#ff8f86', '#ffb3a0', '#ffd8c8']} />
      <Air>
        {CLOUDS.map(({ colour, shape, pace, className }, i) => (
          <Thing key={colour} move="burst" style={{ '--i': i }} className={className}>
            <div className="breathe aspect-square" style={{ '--pace': pace, backgroundColor: colour, mask: `url(/images/looks/powder-${shape}.webp) center / 100% 100% no-repeat` }} />
          </Thing>
        ))}
        {SPECKS.map(({ left, top, size, colour, pace }) => <span key={left} style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, backgroundColor: colour, '--pace': pace }} className="bob absolute rounded-full" />)}
      </Air>
    </>
  );
}
