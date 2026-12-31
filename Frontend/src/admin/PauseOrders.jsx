import { Play } from 'lucide-react';
import { onShortBreak } from '../components/OpenStatus.jsx';
import { formatClock, formatDateTime } from '../lib/format.js';
import { SAVE } from './buttons.js';
import { usePause } from './usePause.js';

const HALF_HOUR = 30;

/** A plate that empties as the break runs out. */
function BreakPlate({ until }) {
  const minutes = Math.max(1, Math.ceil((new Date(until) - Date.now()) / 60_000));
  const left = `${Math.min(100, (minutes / HALF_HOUR) * 100)}%`;
  return (
    <div className="plate plate-in grid size-22 shrink-0 place-items-center border-[4px]!" style={{ background: `conic-gradient(var(--color-chilli) ${left}, var(--color-cream) ${left})` }}>
      <p className="grid size-15 place-content-center rounded-full bg-white text-center font-display leading-none font-extrabold text-maroon-deep">
        <span className="text-3xl leading-none">{minutes}</span>
        <span className="text-sm leading-none">min</span>
      </p>
    </div>
  );
}

/** Reminds staff that customers cannot order, for as long as that lasts. */
export default function PauseNote() {
  const { status, busy, failure, resume } = usePause();
  const paused = status?.pausedUntil;
  const short = paused && onShortBreak(status);
  return (
    <>
      <p role="status" className="sr-only">{paused && 'New orders are paused.'}</p>
      {paused && (
        <section aria-labelledby="pause" className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl bg-turmeric p-4 sm:px-6">
          {short && <BreakPlate until={paused} />}
          <div className="min-w-0 flex-1 basis-64">
            <h2 id="pause" className="text-2xl leading-tight font-extrabold">New orders are paused</h2>
            <p className="leading-snug">
              {status.nextOpening
                ? `Customers can order again from ${short ? formatClock(status.nextOpening) : formatDateTime(status.nextOpening)}. This happens by itself.`
                : 'No next opening is planned. Check your opening hours.'}
            </p>
            {failure && <p role="alert" className="mt-2 w-fit rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
          </div>
          <button type="button" aria-disabled={busy} onClick={resume} className={SAVE}><Play aria-hidden="true" className="size-5 shrink-0" /> Take orders again now</button>
        </section>
      )}
    </>
  );
}
