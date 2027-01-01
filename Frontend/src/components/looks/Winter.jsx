import { Air, Ground, Thing } from './parts.jsx';
import { mountain } from './skylines.js';
import { Falling, Lights, SPOT } from './things.jsx';

/** A glass of hot chai. */
const Chai = () => (
  <svg viewBox="-38 -112 76 166" className="block w-full">
    {[-12, 12].map((x, i) => <path key={x} style={{ '--pace': `${2 + i * 0.7}s` }} className="twinkle blur-[2px]" d={`M${x} -52q-12 -14 0 -28t0 -28`} stroke="#fff" strokeOpacity="0.7" strokeWidth="5" fill="none" strokeLinecap="round" />)}
    <path d="M-34 -40H34L24 46Q0 54 -24 46Z" fill="#ffffff55" /><path d="M-31 -24H31L23 42Q0 49 -23 42Z" fill="#c07a3c" /><ellipse cy="-24" rx="31" ry="6" fill="#dca268" />
    <path d="M-34 -40H34" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><path d="M-18 -12L-13 32" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

const Flake = () => (
  <svg viewBox="-33 -33 66 66" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" className="ring-turn block w-full">
    {[0, 60, 120].map((angle) => <path key={angle} transform={`rotate(${angle})`} d="M0 -30V30M0 -18l-8 -7M0 -18l8 -7M0 18l-8 7M0 18l8 7" />)}
  </svg>
);

/** Chai and snow before the mountains. */
export default function Winter() {
  return (
    <>
      <Ground colours={['#86a6c9', '#adc5de', '#d7e4f0']} shape={mountain} />
      <Air>
        <Lights colour="#ffe3b0" count={12} />
        <Falling count={22} slowest={18} styleOf={(i) => ({ width: 4 + (i % 3) * 1.5, height: 4 + (i % 3) * 1.5 })} className="rounded-full bg-white" />
        <Thing move="fly-in" className="left-[67%] top-83 w-9 sm:w-11 lg:left-[46.5%] lg:top-20 lg:w-22 lg:max-xl:hidden 2xl:left-[48%]"><Chai /></Thing>
        <Thing move="burst" style={{ '--i': 1 }} className={`${SPOT.main} top-1 w-6 sm:w-8 lg:top-3 xl:left-[52%]! xl:w-9`}><Flake /></Thing>
        <Thing move="burst" style={{ '--i': 2 }} className={`${SPOT.corner} top-1 w-6 lg:top-12 lg:w-12`}><Flake /></Thing>
        <Thing move="burst" style={{ '--i': 3 }} className={`${SPOT.left} w-10`}><Flake /></Thing>
      </Air>
    </>
  );
}
