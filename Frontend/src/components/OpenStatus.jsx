import { useSite } from '../context/SiteContext.jsx';
import { formatClock, formatDateTime } from '../lib/format.js';
import { closingTime } from '../lib/openingHours.js';

/** Whether new orders are paused for a moment, rather than for the rest of the day. */
export const onShortBreak = (status) => Boolean(status.pausedUntil) && status.nextOpening === status.pausedUntil;

/** "Open until 11 pm", or "Closed" with the next opening time. Renders nothing while unknown. */
export default function OpenStatus({ detailed = false }) {
  const { status, settings } = useSite();
  if (!status) return null;
  const pause = onShortBreak(status);
  const next = status.nextOpening && (pause ? `. Order again from ${formatClock(status.nextOpening)}` : `. Opens ${formatDateTime(status.nextOpening)}`);
  const closing = status.open && settings && closingTime(settings.openingHours);
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <span
        aria-hidden="true"
        className={`size-3.5 shrink-0 rounded-full border-2 border-white ${status.open ? 'bg-fresh' : 'bg-chilli'}`}
      />
      <span>
        {status.open ? (closing ? <>Open until <span className="whitespace-nowrap">{closing}</span></> : 'Open now') : pause ? 'On a short break' : 'Closed'}
        {detailed && next}
      </span>
    </span>
  );
}
