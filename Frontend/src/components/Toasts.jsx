import { WifiOff, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { closeToast, currentToasts, onToasts } from '../lib/toast.js';
import Photo from './Photo.jsx';

const SHOWN_MS = 5000;

function Toast({ toast }) {
  const { id, text, link, imageUrl, stay, notOnPhones } = toast;
  const [held, setHeld] = useState(false);
  useEffect(() => {
    // Stays while it is pointed at or used with the keyboard
    if (stay || held) return undefined;
    const timer = setTimeout(() => closeToast(id), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [id, stay, held]);
  return (
    <li
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`toast-in pointer-events-auto flex w-full ${notOnPhones ? 'max-md:hidden' : ''} max-w-md items-center gap-3 rounded-full border-2 border-white/25 bg-maroon-deep py-1.5 pr-1.5 pl-3 text-cream shadow-soft`}
    >
      {imageUrl && <Photo url={imageUrl} sizes="4rem" className="plate -my-3 -ml-2 size-16 shrink-0 border-[3px]! bg-white" />}
      <p className="min-w-0 flex-1 leading-tight font-semibold break-words">{text}</p>
      {link && <Link to={link.to} onClick={() => closeToast(id)} className="shrink-0 rounded-full bg-turmeric px-4 py-2 font-display leading-tight font-bold text-maroon-deep hover:bg-white">{link.label}</Link>}
      <button type="button" aria-label="Close message" onClick={() => closeToast(id)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15"><X aria-hidden="true" className="size-5" /></button>
    </li>
  );
}

/** `place` puts the messages where they cover nothing important. */
export default function Toasts({ place = 'bottom-4' }) {
  const toasts = useSyncExternalStore(onToasts, currentToasts);
  return (
    <div role="status" className={`pointer-events-none fixed inset-x-0 z-50 px-4 print:hidden ${place}`}>
      <ul className="grid justify-items-center gap-3">{toasts.map((toast) => <Toast key={toast.id} toast={toast} />)}</ul>
    </div>
  );
}

const watchConnection = (listener) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

/** A bar at the top while the phone has no connection. */
export function OfflineBar() {
  const online = useSyncExternalStore(watchConnection, () => navigator.onLine);
  return (
    <div role="status" className="print:hidden">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-chilli px-4 py-2 text-center leading-tight font-semibold text-white">
          <WifiOff aria-hidden="true" className="size-5 shrink-0" /> You are offline. What you see may be out of date.
        </p>
      )}
    </div>
  );
}
