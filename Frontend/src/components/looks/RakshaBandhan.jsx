import { Air, Ground, Thing } from './parts.jsx';
import { Lights, SPOT } from './things.jsx';

const around = (count) => Array.from({ length: count }, (_, i) => (i * 360) / count);

const Flower = ({ one, other }) => (
  <>
    {around(14).map((angle, i) => <ellipse key={angle} cy="-36" rx="9" ry="17" transform={`rotate(${angle})`} fill={i % 2 ? one : other} />)}
    <circle r="27" fill="#ffc247" />
    {around(12).map((angle) => <circle key={angle} cy="-21" r="3.4" transform={`rotate(${angle})`} fill="#fff" />)}
    <circle r="13" fill={one} /><circle r="5.5" fill="#fff" />
  </>
);

/** A rakhi: a flower on a twisted thread, which is `line`. */
const Rakhi = ({ line, width, viewBox, flowerAt, className }) => (
  <svg viewBox={viewBox} className={`swing w-full overflow-visible ${className}`}>
    <path d={line} stroke="#ffc247" strokeWidth={width} fill="none" />
    <path d={line} stroke="#d9245c" strokeWidth={width} strokeDasharray={`${width * 1.8} ${width * 1.8}`} fill="none" />
    <g transform={flowerAt}><Flower one="#d9245c" other="#ff8a3c" /></g>
  </svg>
);

const Turning = ({ i, className, ...colours }) => (
  <Thing move="burst" style={{ '--i': i }} className={className}>
    <svg viewBox="-54 -54 108 108" className="ring-turn block w-full"><Flower {...colours} /></svg>
  </Thing>
);

/** A rakhi that hangs from above, and flowers of two more. */
export default function RakshaBandhan() {
  return (
    <>
      <Ground colours={['#f59aa8', '#ffbcc4', '#ffdde0']} />
      <Air>
        <Lights colour="#ffe08a" />
        <Thing move="drop-in" className="left-[78%] -top-1 w-44 sm:left-[58%] lg:left-[54.5%] lg:w-42 xl:hidden">
          <Rakhi viewBox="0 0 220 60" line="M0 0Q50 26 100 27T220 2" width={4} flowerAt="translate(100 27) scale(.42)" className="block" />
        </Thing>
        <Thing move="drop-in" className={`${SPOT.main} -top-36 w-104 max-xl:hidden`}>
          <Rakhi viewBox="0 0 400 300" line="M0 0C60 150 130 240 200 240S340 150 400 0" width={6} flowerAt="translate(200 240) scale(1.1)" className="block" />
        </Thing>
        <Turning i={2} one="#7a3df0" other="#ff8ab8" className="left-[67%] top-90 w-10 lg:left-[96%] lg:top-32 lg:w-19" />
        <Turning i={3} one="#1f9a84" other="#ffd95a" className={`${SPOT.left} w-22`} />
      </Air>
    </>
  );
}
