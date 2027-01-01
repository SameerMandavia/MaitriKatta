import { Air, Ground, Thing } from './parts.jsx';
import { wheat } from './skylines.js';
import { Cloud, Kite, SPOT } from './things.jsx';

const Dhol = () => (
  <svg viewBox="-60 -46 120 92" className="block w-full">
    <path d="M-44 -28C-20 -44 20 -44 44 -28V28C20 44 -20 44 -44 28Z" fill="#c8431f" />
    <path d="M-44 -28L-22 38L0 -40L22 38L44 -28" stroke="#ffe08a" strokeWidth="3" fill="none" />
    <ellipse cx="-45" rx="12" ry="30" fill="#fff1d0" stroke="#8a2a12" strokeWidth="4" />
    <ellipse cx="45" rx="12" ry="30" fill="#fff1d0" stroke="#8a2a12" strokeWidth="4" />
  </svg>
);

/** A kite and a drum over the ripe wheat. */
export default function Baisakhi() {
  return (
    <>
      <Ground colours={['#d9a02e', '#eabb4e', '#f8d880']} shape={wheat} />
      <Air>
        <Thing move="drift" className="left-[78%] -top-1 w-18 opacity-70 sm:max-lg:hidden lg:left-[54%] lg:-top-4 lg:w-36 2xl:left-[56%]"><Cloud /></Thing>
        <Thing move="drift" style={{ '--pace': '26s' }} className="left-[94%] top-14 w-44 opacity-70 max-lg:hidden"><Cloud /></Thing>
        <Thing move="fly-in" className={`${SPOT.main} top-2 w-9 sm:w-12 lg:w-16 xl:top-16 xl:w-25`}><div className="sway"><Kite left="#ff7a1a" right="#ffc247" turn={16} /></div></Thing>
        <Thing move="fly-in" style={{ '--i': 2 }} className={`${SPOT.low} w-14 xl:w-28`}><div className="sway" style={{ '--pace': '0.9s', '--turn': '4deg' }}><Dhol /></div></Thing>
      </Air>
    </>
  );
}
