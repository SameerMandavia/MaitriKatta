import { Air, Ground, Thing } from './parts.jsx';
import { temple } from './skylines.js';
import { Hanging, SPOT, Stars } from './things.jsx';

/** The pot of butter that is hung up high. */
const Pot = () => (
  <svg viewBox="-46 -62 92 120" className="block w-full">
    <path d="M0 -60L-26 -24M0 -60L26 -24" stroke="#ffe7ae" strokeWidth="2" />
    <path d="M-22 -26H22L18 -14C46 -4 50 40 22 54H-22C-50 40 -46 -4 -18 -14Z" fill="#c8602a" />
    <path d="M-22 -26H22L18 -14H-18Z" fill="#e88a4a" />
    <path d="M-20 -28C-14 -44 14 -46 20 -28C12 -20 8 -10 2 -18C-4 -10 -12 -18 -20 -28Z" fill="#fffaf0" />
    <path d="M-41 14Q0 30 41 14" stroke="#ffd95a" strokeWidth="4" fill="none" />
    {[-30, -15, 0, 15, 30].map((x) => <circle key={x} cx={x} cy={30 - Math.abs(x) * 0.16} r="3.5" fill="#fff" />)}
  </svg>
);

const BARBS = Array.from({ length: 15 }, (_, i) => ({ y: 70 - i * 7, side: i % 2 ? 1 : -1, reach: 22 + i }));

/** A feather of a peacock. */
const Feather = () => (
  <svg viewBox="-42 -72 84 164" className="block w-full">
    <path d="M0 90Q-6 30 0 -20" stroke="#2c7a5a" strokeWidth="3" fill="none" />
    {BARBS.map(({ y, side, reach }) => <path key={y} d={`M0 ${y}Q${side * 16} ${y - 14} ${side * reach} ${y - 30}`} stroke="#3aa57a" strokeWidth="2" fill="none" opacity="0.8" />)}
    <ellipse cy="-34" rx="26" ry="34" fill="#3fae6e" /><ellipse cy="-30" rx="19" ry="25" fill="#e0b23c" /><ellipse cy="-27" rx="13" ry="17" fill="#1fb5c9" />
    <path d="M0 -36C12 -40 12 -14 0 -12C-12 -14 -12 -40 0 -36Z" fill="#17256e" />
  </svg>
);

/** Pots of butter and a peacock's feather over the temples at night. */
export default function Janmashtami() {
  return (
    <>
      <Ground colours={['#6a9fd6', '#9cc4e8', '#cfe3f6']} shape={temple} />
      <Air>
        <Stars count={34} />
        <Hanging className="left-[59%] -top-2 w-9 [--cord:0.25rem] sm:w-12 lg:left-[52%] lg:-top-36 lg:w-16 lg:[--cord:10rem] xl:left-[50%] xl:w-22 2xl:left-[51.5%]"><Pot /></Hanging>
        <Hanging i={2} pace="6s" className={`${SPOT.corner} -top-2 w-7 [--cord:0rem] lg:-top-7 lg:w-17 lg:[--cord:3rem]`}><Pot /></Hanging>
        <Thing move="fly-in" style={{ '--i': 2 }} className="left-[66%] top-88 w-7 rotate-45 sm:w-10 lg:left-[43.5%] lg:top-44 lg:w-20 lg:-rotate-24 lg:max-xl:hidden 2xl:left-[45%]"><div className="sway"><Feather /></div></Thing>
      </Air>
    </>
  );
}
