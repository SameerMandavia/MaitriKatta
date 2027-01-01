import { Air, Ground, Thing } from './parts.jsx';
import { Cloud, Falling } from './things.jsx';

const Umbrella = () => (
  <svg viewBox="-64 -48 128 120" className="block w-full">
    <path d="M0 -44V56a12 12 0 0 0 24 0" stroke="#ffe9c9" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M-62 16C-58 -24 -30 -46 0 -46S58 -24 62 16C52 4 38 4 30 16C24 4 8 4 0 16C-8 4 -24 4 -30 16C-38 4 -52 4 -62 16Z" fill="#ffc247" />
    <path d="M0 -46C-18 -30 -28 -10 -30 16C-24 4 -8 4 0 16C8 4 24 4 30 16C28 -10 18 -30 0 -46Z" fill="#ff5200" />
  </svg>
);

/** Rain clouds and an umbrella. */
export default function Monsoon() {
  return (
    <>
      <Ground colours={['#5f9a9a', '#8fbfba', '#c5e0da']} />
      <Air>
        <Falling count={46} move="rain-fall" slowest={1.9} className="h-6 w-0.5 rotate-10 rounded-full bg-[#e3f7fb]" />
        <Thing move="drift" className="left-[62%] top-0 w-20 opacity-60 sm:w-28 lg:left-[49%] lg:-top-1 lg:w-44 2xl:left-[51%]"><Cloud /></Thing>
        <Thing move="drift" style={{ '--pace': '25s' }} className="left-[92%] -top-2 w-20 opacity-55 sm:max-lg:hidden lg:top-5 lg:w-56"><Cloud /></Thing>
        <Thing move="drift" style={{ '--pace': '21s' }} className="left-[14%] top-118 w-56 opacity-40 max-lg:hidden"><Cloud /></Thing>
        <Thing move="fly-in" style={{ '--i': 2 }} className="left-[67%] top-88 w-14 lg:left-[46%] lg:top-52 lg:w-32 lg:max-xl:hidden 2xl:left-[48%]"><div className="sway" style={{ '--pace': '3.6s', '--turn': '10deg' }}><Umbrella /></div></Thing>
      </Air>
    </>
  );
}
