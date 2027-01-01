import { Air, Ground, Thing } from './parts.jsx';
import { highRise } from './skylines.js';
import { SPOT, Stars } from './things.jsx';

const RAYS = Array.from({ length: 20 }, (_, i) => ({ angle: i * 18, length: i % 2 ? 46 : 62 }));

const Firework = ({ colour }) => (
  <svg viewBox="-70 -70 140 140" className="block w-full">
    {RAYS.map(({ angle, length }) => (
      <g key={angle} transform={`rotate(${angle})`}>
        <path d={`M0 ${-length * 0.28}Q3 ${-length * 0.7} 0 ${-length}`} stroke={colour} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cy={-length - 5} r="2.2" fill="#fff" />
        <circle cy={-length * 0.6} r="1.2" fill={colour} />
      </g>
    ))}
  </svg>
);

const FIREWORKS = [
  { colour: '#ffd24d', pace: '5.2s', wait: '-2.6s', className: `${SPOT.main} -top-1 w-17 sm:w-24 lg:top-2 lg:w-36 xl:w-52` },
  { colour: '#ff8ac0', pace: '6.1s', wait: '-1.5s', className: `${SPOT.corner} top-0 w-14 lg:top-2 lg:w-40` },
  { colour: '#8adfff', pace: '5.6s', wait: '-4.4s', className: 'left-[67%] top-90 w-13 lg:left-[45.5%] lg:top-78 lg:w-25 lg:max-xl:hidden 2xl:left-[47%]' },
  { colour: '#c9a0ff', pace: '6.6s', wait: '-3.5s', className: `${SPOT.left} w-30` },
];

/** Fireworks over the city at night. */
export default function NewYear() {
  return (
    <>
      <Ground colours={['#8a5fb5', '#b892cf', '#e0c6e2']} shape={highRise} />
      <Air>
        <Stars count={36} />
        {FIREWORKS.map(({ colour, pace, wait, className }) => (
          <Thing key={colour} move="firework" style={{ '--pace': pace, '--wait': wait }} className={className}><Firework colour={colour} /></Thing>
        ))}
      </Air>
    </>
  );
}
