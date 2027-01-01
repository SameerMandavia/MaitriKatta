import { Air, Ground, Thing } from './parts.jsx';
import { temple } from './skylines.js';
import { Garlands, Lights } from './things.jsx';

const COLOURS = ['#1fd0c0', '#ffc247', '#ff7ab8', '#7ee06a'];
const pompom = (i) => (i % 2 ? <circle r="4.5" fill="#fff" stroke="#ffc247" strokeWidth="2" /> : <circle r="8.5" fill={COLOURS[(i / 2) % 4]} />);

const Stick = ({ colour }) => (
  <svg viewBox="-12 -80 24 190" className="block w-full overflow-visible">
    <rect x="-6" y="-78" width="12" height="156" rx="6" fill={colour} />
    {[-60, -36, -12, 12, 36, 60].map((y, i) => <rect key={y} x="-6" y={y} width="12" height="9" fill={i % 2 ? '#fff' : '#d6246a'} />)}
    <path d="M0 78q-8 14 -3 28M0 78q4 14 8 26" stroke="#ffe08a" strokeWidth="3" fill="none" />
  </svg>
);

/** Strings of pompoms, and two dandiya sticks that dance. */
export default function Navratri() {
  return (
    <>
      <Ground colours={['#ff8a62', '#ffb18c', '#ffd6bf']} shape={temple} />
      <Air>
        <Lights colour="#ffd56b" />
        <Garlands bead={pompom} leaf={false} />
        <Thing move="burst" style={{ '--i': 3 }} className="left-[67%] top-88 lg:left-[46.5%] lg:top-50 lg:max-xl:hidden 2xl:left-[48%]">
          <div className="relative size-14 lg:size-36">
            {[['#1fb5a8', 'rotate-38'], ['#ffc247', '-rotate-38']].map(([colour, turned]) => (
              <div key={colour} className={`absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 lg:w-4.5 ${turned}`}><div className="sway" style={{ '--pace': '0.8s', '--turn': '5deg' }}><Stick colour={colour} /></div></div>
            ))}
          </div>
        </Thing>
      </Air>
    </>
  );
}
