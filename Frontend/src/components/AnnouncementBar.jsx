import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSite } from '../context/SiteContext.jsx';

const STORAGE_KEY = 'mk_dismissed_announcement';
const LAST_KEY = 'mk_last_announcement';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage can be blocked by the browser
  }
}

/**
 * Remembers which text was dismissed, so a new announcement shows up again. Until the text has loaded, the bar shows
 * the last one, or keeps its place empty on a first visit, so that the page does not jump.
 */
export default function AnnouncementBar() {
  const { settings, error } = useSite();
  const [last] = useState(() => read(LAST_KEY));
  const [dismissed, setDismissed] = useState(() => read(STORAGE_KEY));
  const current = settings && (settings.announcementText ?? '');
  useEffect(() => {
    if (current == null) return;
    try {
      localStorage.setItem(LAST_KEY, current);
    } catch {
      // The place is kept empty again on the next visit
    }
  }, [current]);

  const text = current ?? last;
  const waiting = text === null && !error;
  if (!waiting && (!text || text === dismissed)) return null;

  const dismiss = () => {
    setDismissed(text);
    try {
      localStorage.setItem(STORAGE_KEY, text);
    } catch {
      // Dismissed for this visit only
    }
  };

  if (waiting) return <div aria-hidden="true" className="h-14 bg-peach group-data-look/site:bg-transparent sm:h-12" />;
  return (
    <section aria-label="Announcement" className="bg-peach text-coal group-data-look/site:bg-transparent group-data-look/site:text-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 min-h-14 px-4 py-1 sm:min-h-12 sm:px-6">
        <p className="flex-1 text-base leading-snug font-semibold">{text}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-black/10"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
    </section>
  );
}
