import { Air, Ground, Thing } from './parts.jsx';
import { dome } from './skylines.js';
import { Halo, Hanging, Lights, SPOT } from './things.jsx';

/** A paper lantern with its streamers. */
const Lantern = ({ colour, side }) => (
  <>
    <Halo colour="#ffcf6b" />
    <svg viewBox="-36 -3 72 104" className="relative block w-full">
      <path d="M-12 0H12L34 30L12 60H-12L-34 30Z" fill={colour} />
      <path d="M-12 0L-6 30L-12 60L-34 30ZM12 0L6 30L12 60L34 30Z" fill={side} />
      <path d="M-12 0H12L6 30L12 60H-12L-6 30Z" fill="#fff" opacity="0.28" />
      <path d="M-34 30H34" stroke="#ffe7ae" strokeWidth="2" />
      <path d="M-14 0H14M-14 60H14" stroke="#ffe7ae" strokeWidth="4" strokeLinecap="round" />
      {[-10, -3.3, 3.3, 10].map((x, i) => <path key={x} d={`M${x} 62q${i % 2 ? 4 : -4} 14 0 ${30 + (i % 2) * 6}`} stroke={colour} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
    </svg>
  </>
);

/** An oil lamp whose flame moves. */
const Diya = () => (
  <>
    <Halo colour="#ffdf8a" className="-inset-[30%]" />
    <div className="sway relative mx-auto w-[22%]" style={{ '--pace': '1.1s', '--turn': '4deg' }}>
      <svg viewBox="-12 -44 24 46" className="block w-full"><path d="M0 -44C4 -28 12 -22 11 -10C10 0 5 2 0 2S-10 0 -11 -10C-12 -22 -4 -28 0 -44Z" fill="#ffb02e" /><path d="M0 -26C2 -18 6 -14 5 -7C4 -1 2 0 0 0S-4 -1 -5 -7C-6 -14 -2 -18 0 -26Z" fill="#fff6cf" /></svg>
    </div>
    <svg viewBox="-54 -6 108 46" className="relative block w-full">
      <path d="M-52 0C-44 30 -22 38 0 38S44 30 52 0C30 8 -30 8 -52 0Z" fill="#b5481d" /><ellipse cy="1" rx="52" ry="7" fill="#e07a3a" /><ellipse cy="1" rx="42" ry="4" fill="#7c2c10" />
      {[-30, -15, 0, 15, 30].map((x) => <circle key={x} cx={x} cy={24 - Math.abs(x) * 0.18} r="3" fill="#ffd98a" />)}
    </svg>
  </>
);

/** Lanterns, a lamp and soft lights over the domes. */
export default function Diwali() {
  return (
    <>
      <Ground colours={['#f0795c', '#ffa877', '#ffd2b4']} shape={dome} />
      <Air>
        <Lights colour="#ffcf6b" count={20} />
        <Hanging i={1} className="left-[43.5%] -top-36 w-11 [--cord:15rem] max-xl:hidden 2xl:left-[47%]"><Lantern colour="#ffb02e" side="#ef6a1f" /></Hanging>
        <Hanging pace="5.6s" className="left-[58%] -top-2 w-7 [--cord:0.5rem] sm:w-10 lg:left-[52%] lg:-top-36 lg:w-13 lg:[--cord:10rem] xl:left-[49.5%] xl:w-17 xl:[--cord:12rem] 2xl:left-[52%]"><Lantern colour="#ff7a3d" side="#d9345f" /></Hanging>
        <Hanging i={2} pace="4.6s" className={`${SPOT.corner} -top-2 w-6 [--cord:0.25rem] lg:-top-7 lg:w-15 lg:[--cord:4rem]`}><Lantern colour="#ff5f8f" side="#a8266e" /></Hanging>
        <Thing move="burst" style={{ '--i': 3 }} className={`${SPOT.low} w-14 xl:w-25`}><Diya /></Thing>
      </Air>
    </>
  );
}
