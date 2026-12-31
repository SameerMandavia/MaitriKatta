import { Play } from 'lucide-react';
import { useState } from 'react';
import { onShortBreak } from '../components/OpenStatus.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatClock, formatDateTime } from '../lib/format.js';
import { OUTLINE, SOLID } from './buttons.js';

const PATH = '/api/admin/ordering-pause';
const HALF_HOUR = 30;

/** Stops new orders and starts them again. `open` tells whether the choice of how long is on show. */
export function usePause() {
  const { status, setStatus } = useSite();
  const { busy, failure, run } = useRequest();
  const [open, setOpen] = useState(false);
  const send = async (request) => {
    if (await run(async () => setStatus(await request()))) setOpen(false);
  };
  return {
    status, busy, failure, open, setOpen,
    pause: (length) => send(() => api.put(PATH, { length })),
    resume: () => send(() => api.delete(PATH)),
  };
}

/** A plate that empties as the break runs out. */
function BreakPlate({ until }) {
  const minutes = Math.max(1, Math.ceil((new Date(until) - Date.now()) / 60_000));
  const left = `${Math.min(100, (minutes / HALF_HOUR) * 100)}%`;
  return (
    <div className="plate plate-in grid size-32 shrink-0 place-items-center sm:size-40" style={{ background: `conic-gradient(var(--color-turmeric) ${left}, var(--color-cream) ${left})` }}>
      <p className="grid size-20 place-content-center rounded-full bg-white text-center font-display leading-none font-extrabold text-maroon-deep sm:size-26">
        <span className="text-4xl sm:text-5xl">{minutes}</span>
        <span className="text-base">min left</span>
      </p>
    </div>
  );
}

function ClosedPlate() {
  return (
    <p className="plate plate-in grid size-32 shrink-0 place-items-center bg-chilli text-center font-display text-2xl leading-none font-extrabold text-cream sm:size-40 sm:text-3xl">
      Closed today
    </p>
  );
}

function Choice({ title, text, onClick, busy, className }) {
  return (
    <button type="button" aria-disabled={busy} onClick={onClick} className="group flex cursor-pointer items-center gap-4 text-left aria-disabled:cursor-wait aria-disabled:opacity-60">
      <span className={`plate plate-in grid size-28 shrink-0 place-items-center text-center font-display text-2xl leading-none font-extrabold transition-transform duration-500 ease-bounce group-hover:rotate-12 sm:size-32 sm:text-3xl ${className}`}>{title}</span>
      <span className="max-w-52 leading-snug font-semibold">{text}</span>
    </button>
  );
}

/** Shows the running pause, or the choice of how long to pause. Nothing at other times. */
function Panel({ control }) {
  const { status, busy, failure, open, pause, resume, setOpen } = control;
  const paused = status?.pausedUntil;
  if (!paused && !open) return null;
  const short = paused && onShortBreak(status);
  return (
    <section aria-labelledby="pause" className="mt-6 rounded-[2rem] bg-maroon-deep p-5 text-cream sm:p-7">
      {paused ? (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
          {short ? <BreakPlate until={paused} /> : <ClosedPlate />}
          <div className="min-w-0 flex-1 basis-64">
            <h2 id="pause" className="text-3xl leading-none font-extrabold sm:text-5xl">New orders are paused</h2>
            <p className="mt-2 text-xl leading-snug">
              {status.nextOpening
                ? `Customers can order again from ${short ? formatClock(status.nextOpening) : formatDateTime(status.nextOpening)}. This happens by itself.`
                : 'No next opening is planned. Check your opening hours.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" aria-disabled={busy} onClick={resume} className={SOLID}><Play aria-hidden="true" className="size-5 shrink-0" /> Take orders again now</button>
              {short && <button type="button" aria-disabled={busy} onClick={() => pause('HALF_HOUR')} className={OUTLINE}>30 minutes from now</button>}
              {short && <button type="button" aria-disabled={busy} onClick={() => pause('TODAY')} className={OUTLINE}>Close for today</button>}
            </div>
          </div>
        </div>
      ) : (
        <>
          <h2 id="pause" className="text-3xl leading-none font-extrabold">Stop new orders for how long?</h2>
          <p className="mt-2 text-lg">The orders you already have stay as they are.</p>
          <div className="mt-5 flex flex-wrap gap-x-10 gap-y-5">
            {status?.open && <Choice title="30 min" text="A short break. Orders start again by themselves." busy={busy} onClick={() => pause('HALF_HOUR')} className="bg-turmeric text-maroon-deep" />}
            <Choice title="Today" text="Closed for the rest of today. Orders start again at your next opening time." busy={busy} onClick={() => pause('TODAY')} className="bg-chilli text-cream" />
          </div>
          <button type="button" onClick={() => setOpen(false)} className={`${OUTLINE} mt-5`}>Keep taking orders</button>
        </>
      )}
      {failure && <p role="alert" className="mt-4 w-fit rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
    </section>
  );
}

export default function PausePanel({ control }) {
  return (
    <>
      <p role="status" className="sr-only">{control.status?.pausedUntil && 'New orders are paused.'}</p>
      <Panel control={control} />
    </>
  );
}
