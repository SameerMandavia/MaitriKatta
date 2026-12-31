import { useSite } from '../context/SiteContext.jsx';
import { formatClock, formatDateTime } from '../lib/format.js';

/** Whether new orders are paused for a moment, rather than for the rest of the day. */
export const onShortBreak = (status) => Boolean(status.pausedUntil) && status.nextOpening === status.pausedUntil;

/** "Open now", or "Closed" with the next opening time. Renders nothing while unknown. */
export default function OpenStatus({ detailed = false }) {
  const { status } = useSite();
  if (!status) return null;
  const pause = onShortBreak(status);
  const next = status.nextOpening && (pause ? `. Order again from ${formatClock(status.nextOpening)}` : `. Opens ${formatDateTime(status.nextOpening)}`);
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <span
        aria-hidden="true"
        className={`size-3.5 shrink-0 rounded-full border-2 border-white ${status.open ? 'bg-[#1fa35b]' : 'bg-chilli'}`}
      />
      <span>
        {status.open ? 'Open now' : pause ? 'On a short break' : 'Closed'}
        {detailed && next}
      </span>
    </span>
  );
}
