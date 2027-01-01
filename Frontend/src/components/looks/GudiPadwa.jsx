import { Air, Ground, Thing } from './parts.jsx';
import { house } from './skylines.js';
import { Bloom, Falling, Garlands, Leaf, SPOT } from './things.jsx';

const FLOWERS = Array.from({ length: 11 }, (_, i) => ({ x: -24 + i * 4.8, y: -44 + Math.sin((i / 10) * Math.PI) * 34 }));

/** The pole with a silk cloth, a garland, neem leaves and a pot on top. */
const Gudi = () => (
  <svg viewBox="-46 -106 92 440" className="block w-full">
    <path d="M0 -70V334" stroke="#c98a3a" strokeWidth="6" />
    <path d="M-20 -62C-4 -56 4 -56 20 -62C26 -20 46 20 34 92C20 84 8 98 -4 88C-16 98 -28 84 -38 92C-46 20 -26 -20 -20 -62Z" fill="#e0336e" />
    <path d="M34 92C20 84 8 98 -4 88C-16 98 -28 84 -38 92L-39 76C-28 70 -16 82 -4 74C8 82 22 70 36 76Z" fill="#ffc247" />
    <path d="M-8 -50Q-16 20 -18 74M8 -50Q14 20 14 74" stroke="#a81c4c" strokeWidth="2.5" fill="none" />
    <path d="M-16 -66C-20 -92 -10 -102 0 -102S20 -92 16 -66Z" fill="#e8a33a" />
    <path d="M-20 -68H20V-60H-20Z" fill="#ffcf6b" />
    {FLOWERS.map(({ x, y }, i) => <Bloom key={x} x={x} y={y} r={6.5} inner="#ffe27a" outer={i % 2 ? '#ff9a1a' : '#ffb31a'} />)}
    <Leaf x={-20} y={-56} length={30} angle={24} /><Leaf x={20} y={-56} length={30} angle={-24} />
  </svg>
);

/** A gudi over the roofs, with strings of marigolds. */
export default function GudiPadwa() {
  return (
    <>
      <Ground colours={['#9cc06a', '#cfd98a', '#f0e6b5']} shape={house} />
      <Air>
        <Falling slowest={18} styleOf={(i) => ({ backgroundColor: ['#ffb31a', '#ff8a2a', '#ffe27a'][i % 3] })} className="h-2 w-2.5 rounded-[100%_0]" />
        <Thing move="fly-in" className={`${SPOT.main} top-0 w-5.5 sm:w-9 lg:top-4 lg:w-15 xl:w-24`}><div className="sway" style={{ '--turn': '1.5deg', '--pace': '4s' }}><Gudi /></div></Thing>
        <Garlands right />
      </Air>
    </>
  );
}
