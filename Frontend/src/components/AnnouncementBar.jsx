import { X } from 'lucide-react';
import { useState } from 'react';
import { useSite } from '../context/SiteContext.jsx';

const STORAGE_KEY = 'mk_dismissed_announcement';

function readDismissed() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage can be blocked by the browser
  }
}

/** Remembers which text was dismissed, so a new announcement shows up again. */
export default function AnnouncementBar() {
  const text = useSite().settings?.announcementText;
  const [dismissed, setDismissed] = useState(readDismissed);
  if (!text || text === dismissed) return null;

  const dismiss = () => {
    setDismissed(text);
    try {
      localStorage.setItem(STORAGE_KEY, text);
    } catch {
      // Dismissed for this visit only
    }
  };

  return (
    <section aria-label="Announcement" className="bg-maroon-deep text-cream">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1 sm:px-6">
        <p className="flex-1 text-base font-semibold">{text}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/10"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
    </section>
  );
}
