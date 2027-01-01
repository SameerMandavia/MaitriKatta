import { ChevronDown, DoorClosed, Pause, Play, Store } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { onShortBreak } from '../components/OpenStatus.jsx';
import Popup from '../components/Popup.jsx';
import { formatClock } from '../lib/format.js';
import { OUTLINE } from './buttons.js';
import { usePause } from './usePause.js';

const CHOICE = 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-1.5 text-left font-display leading-tight font-bold hover:bg-apricot aria-disabled:cursor-wait aria-disabled:opacity-60';

function describe(status) {
  if (status.websiteClosed) return ['Website is closed', 'bg-chilli'];
  if (status.open) return ['Taking orders', 'bg-fresh'];
  if (onShortBreak(status)) return [`Paused until ${formatClock(status.pausedUntil)}`, 'bg-amber'];
  return [status.pausedUntil ? 'Closed for today' : 'Closed now', 'bg-chilli'];
}

/** Says whether customers can order, and stops or starts new orders. */
export default function OrderingSwitch() {
  const { status, busy, failure, pause, resume } = usePause();
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const close = useCallback((back) => {
    setOpen(false);
    if (back) button.current?.focus();
  }, []);
  if (!status) return null;
  const [text, dot] = describe(status);
  const choose = (action) => async () => {
    if (await action()) close(true);
  };
  const paused = Boolean(status.pausedUntil);
  const canPause = status.open || (paused && onShortBreak(status));
  return (
    <>
      <button ref={button} type="button" aria-expanded={open} aria-controls="ordering" onClick={() => setOpen(!open)} className={`${OUTLINE} bg-white`}>
        <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${dot}`} />
        {text}
        <ChevronDown aria-hidden="true" className={`size-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <Popup anchor={button} onClose={close} id="ordering" role="group" aria-label="New orders" className="w-80">
          {paused && <button type="button" aria-disabled={busy} onClick={choose(resume)} className={CHOICE}><Play aria-hidden="true" className="size-5 shrink-0" /> Take orders again</button>}
          {canPause && <button type="button" aria-disabled={busy} onClick={choose(() => pause('HALF_HOUR'))} className={CHOICE}><Pause aria-hidden="true" className="size-5 shrink-0" /> {paused ? 'Pause 30 minutes from now' : 'Pause for 30 minutes'}</button>}
          {(!paused || canPause) && !status.websiteClosed && <button type="button" aria-disabled={busy} onClick={choose(() => pause('TODAY'))} className={CHOICE}><Store aria-hidden="true" className="size-5 shrink-0" /> Close for today</button>}
          <Link to="/admin/settings/closed" onClick={() => close(false)} className={CHOICE}><DoorClosed aria-hidden="true" className="size-5 shrink-0" /> {status.websiteClosed ? 'Open the website…' : 'Close the whole website…'}</Link>
          <p className="px-4 pt-1 pb-2 text-base leading-snug text-ink-soft">The orders you already have stay as they are.</p>
          {failure && <p role="alert" className="px-4 pb-2 leading-snug font-semibold text-chilli">{failure}</p>}
        </Popup>
      )}
    </>
  );
}
