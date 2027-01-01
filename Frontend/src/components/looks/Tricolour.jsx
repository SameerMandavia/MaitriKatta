import { Air, Ground, Thing } from './parts.jsx';
import { Falling } from './things.jsx';

const SAFFRON = '#ff9a3c';
const GREEN = '#1f8f4a';

const BALLOONS = [
  { colour: SAFFRON, pace: '4.4s', className: 'left-[56%] top-1 w-5 sm:w-7 lg:left-[44%] lg:top-19 lg:w-15' },
  { colour: '#fff', pace: '5.2s', className: 'left-[63%] -top-1 w-5 sm:w-7 lg:left-[47.8%] lg:top-8 lg:w-14' },
  { colour: GREEN, pace: '4.8s', className: 'left-[93%] -top-1 w-5 sm:max-lg:hidden lg:left-[50.4%] lg:top-25 lg:w-15' },
  { colour: '#fff', pace: '5.6s', className: 'left-[93.5%] top-10 w-12 max-lg:hidden' },
  { colour: GREEN, pace: '4.6s', className: 'left-[96.5%] top-28 w-13 max-lg:hidden' },
];

const Balloon = ({ colour }) => (
  <svg viewBox="-27 -33 54 128" className="block w-full">
    <path d="M0 30Q8 60 -4 92" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" fill="none" />
    <ellipse rx="25" ry="31" fill={colour} />
    <path d="M-6 36L0 29L6 36Z" fill={colour} />
    <ellipse cx="-9" cy="-11" rx="5" ry="9" transform="rotate(20 -9 -11)" fill={colour === '#fff' ? '#d5dfec' : '#fff'} opacity="0.6" />
  </svg>
);

const Kite = () => (
  <svg viewBox="-54 -62 108 220" className="block w-full">
    <g transform="rotate(14)">
      <path d="M0 -58L50 0H-50Z" fill={SAFFRON} /><path d="M-50 0H50L24 32H-24Z" fill="#fff" /><path d="M-24 32H24L0 66Z" fill={GREEN} />
      <path d="M0 66Q26 110 -6 150" stroke={GREEN} strokeWidth="2" fill="none" />
    </g>
  </svg>
);

/** Balloons, a kite and confetti in the colours of the flag, for Republic Day and Independence Day. */
export default function Tricolour() {
  return (
    <>
      <Ground colours={['#a9dab0', '#8cca95', '#bfe5c5']} />
      <Air>
        <Falling styleOf={(i) => ({ backgroundColor: [SAFFRON, '#fff', GREEN][i % 3] })} className="h-2.5 w-1.5 rounded-[2px] lg:h-3 lg:w-2" />
        {BALLOONS.map(({ colour, pace, className }, i) => (
          <Thing key={className} move="fly-in" style={{ '--i': i }} className={className}>
            <div className="bob" style={{ '--pace': pace }}><Balloon colour={colour} /></div>
          </Thing>
        ))}
        <Thing move="fly-in" style={{ '--i': 5 }} className="left-[68%] top-88 w-9 sm:w-12 lg:left-[10%] lg:top-118 lg:w-19 lg:[@media(max-height:52rem)]:hidden"><div className="sway"><Kite /></div></Thing>
      </Air>
    </>
  );
}
