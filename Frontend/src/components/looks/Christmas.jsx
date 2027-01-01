import { Air, Ground } from './parts.jsx';
import { pine } from './skylines.js';
import { Falling, Hanging, Lights, SPOT } from './things.jsx';

const Bauble = ({ colour, band }) => (
  <svg viewBox="-30 -5 60 66" className="block w-full">
    <path d="M-7 -4H7V5H-7Z" fill="#ffd98a" /><circle cy="32" r="28" fill={colour} /><path d="M-27 26Q0 42 27 26V38Q0 54 -27 38Z" fill={band} />
    <ellipse cx="-10" cy="20" rx="6" ry="9" fill="#fff" opacity="0.5" transform="rotate(28 -10 20)" />
  </svg>
);

const Star = () => <svg viewBox="-34 -36 68 66" className="block w-full"><path d="M0 -34L8 -10L32 -10.5L13 4L20 27.5L0 13.6L-20 27.5L-13 4L-32 -10.5L-8 -10Z" fill="#ffd98a" /></svg>;

/** Baubles, a star and snow over the pines. */
export default function Christmas() {
  return (
    <>
      <Ground colours={['#5fa488', '#93c7af', '#d3eade']} shape={pine} />
      <Air>
        <Lights colour="#ffffff" count={12} />
        <Falling count={26} slowest={17} styleOf={(i) => ({ width: 4 + (i % 4) * 1.5, height: 4 + (i % 4) * 1.5 })} className="rounded-full bg-white" />
        <Hanging i={1} className="left-[57%] -top-2 w-6 [--cord:0.25rem] sm:w-9 lg:hidden xl:left-[44%] xl:-top-36 xl:block xl:w-13 xl:[--cord:11rem] 2xl:left-[45.5%]"><Bauble colour="#d9263a" band="#ffd98a" /></Hanging>
        <Hanging pace="5.8s" className="left-[65%] -top-2 w-7 [--cord:0.9rem] sm:left-[64%] sm:w-10 lg:left-[52%] lg:-top-36 lg:w-12 lg:[--cord:10rem] xl:left-[49.5%] xl:w-16 xl:[--cord:15rem] 2xl:left-[50.5%]"><Bauble colour="#ffc247" band="#d9263a" /></Hanging>
        <Hanging i={2} pace="4.6s" className={`${SPOT.corner} -top-2 w-6 [--cord:0.25rem] lg:-top-7 lg:w-14 lg:[--cord:4rem]`}><Bauble colour="#d9263a" band="#fff" /></Hanging>
        <Hanging i={3} pace="4.2s" className="left-[92.5%] -top-7 w-11 [--cord:9.5rem] max-lg:hidden"><Star /></Hanging>
      </Air>
    </>
  );
}
