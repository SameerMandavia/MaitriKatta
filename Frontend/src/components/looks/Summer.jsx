import { useId } from 'react';
import { Air, Ground, Thing } from './parts.jsx';
import { palm } from './skylines.js';
import { Cloud, Hanging, Leaf, SPOT } from './things.jsx';

const Skin = ({ id }) => <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7a2b" /><stop offset="0.45" stopColor="#ffb81f" /><stop offset="1" stopColor="#ffd84d" /></linearGradient>;

const Fruit = ({ skin, at }) => (
  <g transform={at}>
    <path d="M4 -30C34 -34 46 -2 36 24C26 46 -2 54 -20 42C-40 30 -42 4 -30 -12C-22 -24 -10 -28 4 -30Z" fill={`url(#${skin})`} />
    <path d="M-22 -4C-18 -12 -10 -17 -4 -18" stroke="#fff" strokeOpacity="0.6" strokeWidth="5" strokeLinecap="round" fill="none" />
  </g>
);

function Mango() {
  const skin = useId();
  return <svg viewBox="-42 -36 84 86" className="block w-full"><Skin id={skin} /><Fruit skin={skin} /></svg>;
}

function Mangoes() {
  const skin = useId();
  return (
    <svg viewBox="-66 -22 132 160" className="block w-full">
      <Skin id={skin} />
      <path d="M0 -22V0M0 -6Q-22 10 -26 34M0 -6Q20 20 20 58" stroke="#5b3a16" strokeWidth="3" fill="none" />
      <Leaf y={-12} length={66} angle={62} colour="#2f8f46" /><Leaf y={-12} length={70} angle={-66} colour="#3fa654" /><Leaf y={-16} length={60} angle={24} colour="#57bb62" /><Leaf y={-16} length={56} angle={-22} colour="#2f8f46" />
      <Fruit skin={skin} at="translate(-28 64) scale(.72)" /><Fruit skin={skin} at="translate(22 92) scale(.86) rotate(10)" />
    </svg>
  );
}

/** Mangoes over the palms. */
export default function Summer() {
  return (
    <>
      <Ground colours={['#8fbf52', '#bcd678', '#e0ebb0']} shape={palm} />
      <Air>
        <Thing move="drift" style={{ '--pace': '24s' }} className="left-[12%] top-116 w-56 opacity-50 max-lg:hidden"><Cloud /></Thing>
        <Hanging cord="#5b3a16" className={`${SPOT.main} -top-2 w-14 [--cord:0rem] sm:w-18 lg:-top-36 lg:w-22 lg:[--cord:9rem] xl:w-36`}><Mangoes /></Hanging>
        <Hanging i={2} pace="6s" cord="#5b3a16" className={`${SPOT.corner} -top-2 w-11 [--cord:0rem] lg:-top-7 lg:left-[95.5%]! lg:w-28 lg:[--cord:1.5rem]`}><Mangoes /></Hanging>
        <Thing move="fly-in" style={{ '--i': 3 }} className={`${SPOT.low} w-9 rotate-12 xl:w-18`}><div className="bob"><Mango /></div></Thing>
      </Air>
    </>
  );
}
