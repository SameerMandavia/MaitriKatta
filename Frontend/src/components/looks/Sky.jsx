import { lazy, Suspense } from 'react';

// Only the drawing of the day is loaded. Without it there are still the colours.
const drawing = (load) => lazy(() => load().catch(() => ({ default: () => null })));
const Tricolour = drawing(() => import('./Tricolour.jsx'));
const DRAWINGS = {
  'new-year': drawing(() => import('./NewYear.jsx')),
  sankranti: drawing(() => import('./Sankranti.jsx')),
  republic: Tricolour,
  holi: drawing(() => import('./Holi.jsx')),
  eid: drawing(() => import('./Eid.jsx')),
  'gudi-padwa': drawing(() => import('./GudiPadwa.jsx')),
  baisakhi: drawing(() => import('./Baisakhi.jsx')),
  independence: Tricolour,
  'raksha-bandhan': drawing(() => import('./RakshaBandhan.jsx')),
  janmashtami: drawing(() => import('./Janmashtami.jsx')),
  ganesh: drawing(() => import('./Ganesh.jsx')),
  onam: drawing(() => import('./Onam.jsx')),
  navratri: drawing(() => import('./Navratri.jsx')),
  diwali: drawing(() => import('./Diwali.jsx')),
  christmas: drawing(() => import('./Christmas.jsx')),
  summer: drawing(() => import('./Summer.jsx')),
  monsoon: drawing(() => import('./Monsoon.jsx')),
  winter: drawing(() => import('./Winter.jsx')),
};

/** What lies behind the top of the homepage at a festival or in a season. It begins above the navigation and fades into the white page. */
export default function Sky({ look, still }) {
  const Drawing = DRAWINGS[look.id];
  return (
    <div
      aria-hidden="true"
      data-sky={look.id}
      data-still={still || undefined}
      style={{ backgroundImage: look.sky }}
      className="pointer-events-none absolute inset-x-0 -top-36 -bottom-16 -z-10 overflow-hidden"
    >
      <Suspense fallback={null}><Drawing /></Suspense>
    </div>
  );
}
