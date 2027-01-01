import { Air, Ground, Thing } from './parts.jsx';
import { house } from './skylines.js';
import { Cloud, Kite } from './things.jsx';

const KITES = [
  { left: '#ff7a1a', right: '#ffc247', turn: 18, pace: '5.5s', className: 'left-[56%] top-3 w-9 sm:w-12 lg:left-[41%] lg:top-6 lg:w-16 xl:top-16 xl:w-28 2xl:left-[45%]' },
  { left: '#ff5f9a', right: '#ffd0e0', turn: -14, pace: '4.6s', className: 'left-[93%] top-3 w-8 sm:max-lg:hidden lg:left-[49.5%] lg:top-4 lg:w-15 2xl:left-[51.5%]' },
  { left: '#3bb273', right: '#c8f08f', turn: 20, pace: '5s', className: 'left-[62%] top-92 w-9 sm:w-12 lg:left-[95.5%] lg:top-40 lg:w-18' },
  { left: '#8a5cf0', right: '#d8c8ff', turn: 24, pace: '6.2s', className: 'left-[33%] top-0 w-8 max-xl:hidden 2xl:left-[39%]' },
  { left: '#ffc247', right: '#ff7a1a', turn: -10, pace: '4.2s', className: 'left-[90%] top-1 w-8 max-lg:hidden' },
];

/** Kites over the roofs. */
export default function Sankranti() {
  return (
    <>
      <Ground colours={['#8cc6ee', '#aed9f5', '#d3ecfb']} shape={house} />
      <Air>
        <Thing move="drift" className="left-[74%] -top-2 w-20 opacity-80 sm:left-[61%] sm:w-32 lg:hidden"><Cloud /></Thing>
        <Thing move="drift" className="left-[36%] top-2 w-48 opacity-80 max-xl:hidden 2xl:left-[41.5%]"><Cloud /></Thing>
        <Thing move="drift" style={{ '--pace': '26s' }} className="left-[93%] top-4 w-52 opacity-75 max-lg:hidden"><Cloud /></Thing>
        <Thing move="drift" style={{ '--pace': '22s' }} className="left-[15%] top-118 w-60 opacity-60 max-lg:hidden"><Cloud /></Thing>
        {KITES.map(({ className, pace, ...kite }, i) => (
          <Thing key={kite.left} move="fly-in" style={{ '--i': i }} className={className}>
            <div className="sway" style={{ '--pace': pace }}><Kite {...kite} /></div>
          </Thing>
        ))}
      </Air>
    </>
  );
}
