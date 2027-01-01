import { Air, Ground, Thing } from './parts.jsx';
import { dome } from './skylines.js';
import { Halo, Hanging, SPOT, Stars } from './things.jsx';

const GOLD = '#ffd98a';

const Lantern = ({ colour }) => (
  <>
    <Halo colour={GOLD} />
    <svg viewBox="-28 -2 56 86" className="relative block w-full">
      <circle cy="4" r="5" fill="none" stroke={GOLD} strokeWidth="2.5" />
      <path d="M-16 20Q0 -4 16 20Z" fill={GOLD} />
      <path d="M-18 20H18L26 40L16 68H-16L-26 40Z" fill={colour} />
      <path d="M-8 20H8L12 40L7 68H-7L-12 40Z" fill="#fff3c9" opacity="0.85" />
      <path d="M-26 40H26M-18 20H18M-16 68H16" stroke={GOLD} strokeWidth="3" />
      <path d="M-10 69H10L0 84Z" fill={GOLD} />
    </svg>
  </>
);

/** A crescent moon and lanterns over the domes. */
export default function Eid() {
  return (
    <>
      <Ground colours={['#4f9f84', '#8cc8ab', '#c7e8d6']} shape={dome} />
      <Air>
        <Stars count={34} />
        <Thing move="burst" className={`${SPOT.main} top-1 w-10 sm:w-14 lg:top-4 lg:w-20 xl:left-[49.5%]! xl:w-28 2xl:left-[50.5%]!`}>
          <Halo colour="#ffe9b0" className="-inset-[55%]" />
          <svg viewBox="-50 -50 100 100" className="breathe relative block w-full"><path d="M14 -46A48 48 0 1 0 46 20A38 38 0 1 1 14 -46Z" fill="#ffeec2" /></svg>
        </Thing>
        <Hanging i={1} className="left-[43.5%] -top-36 w-11 [--cord:17rem] max-xl:hidden 2xl:left-[45%]"><Lantern colour="#1f9a84" /></Hanging>
        <Hanging i={2} pace="5.8s" className={`${SPOT.corner} -top-2 w-6 [--cord:0.75rem] lg:-top-7 lg:w-13 lg:[--cord:4.5rem]`}><Lantern colour="#d98a2e" /></Hanging>
        <Hanging i={3} pace="4.4s" className="left-[93%] -top-7 w-9 [--cord:10rem] max-lg:hidden"><Lantern colour="#2f7fb0" /></Hanging>
        <Hanging i={2} pace="4.8s" className="left-[72%] -top-2 w-5 [--cord:0.25rem] sm:hidden"><Lantern colour="#1f9a84" /></Hanging>
      </Air>
    </>
  );
}
