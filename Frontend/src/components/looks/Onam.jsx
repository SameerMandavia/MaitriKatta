import { Air, Ground, Thing } from './parts.jsx';
import { palm } from './skylines.js';
import { Falling, Garlands } from './things.jsx';

const Boat = () => (
  <svg viewBox="-132 -36 272 62" className="block w-full">
    <path d="M-60 2C-54 -34 44 -36 54 2Z" fill="#fbe2b4" />
    <path d="M-40 2Q-36 -24 -30 -27M-8 3V-30M26 3Q24 -24 18 -27" stroke="#c98a3a" strokeWidth="3" fill="none" />
    <path d="M-130 -34C-118 6 -60 22 10 22S120 10 138 -14C110 2 60 4 0 4S-96 -6 -130 -34Z" fill="#5a2410" />
  </svg>
);

/** A house boat under the palms, with strings of flowers. */
export default function Onam() {
  return (
    <>
      <Ground colours={['#d98432', '#f0ac5c', '#fbd39a']} shape={palm} />
      <Air>
        <Falling slowest={18} styleOf={(i) => ({ backgroundColor: ['#ffb31a', '#fff', '#ff6a3a'][i % 3] })} className="h-2 w-2.5 rounded-[100%_0]" />
        <Garlands />
        <Thing move="drift" style={{ '--pace': '12s' }} className="left-[68%] top-95 w-24 lg:left-[49.5%] lg:top-130 lg:w-44 lg:max-xl:hidden 2xl:left-[51%] min-[110rem]:left-[55.5%]"><div className="bob"><Boat /></div></Thing>
      </Air>
    </>
  );
}
