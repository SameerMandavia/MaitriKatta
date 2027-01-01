import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { pageNumbers } from '../lib/paginate.js';

const BUTTON = 'grid size-11 cursor-pointer place-items-center rounded-full font-display text-button font-bold max-sm:size-10 hover:bg-peach aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:opacity-30 aria-[current=page]:bg-orange aria-[current=page]:text-white';

/** Under a list: which part of it is shown, and buttons to the other pages. `data` is a page from the server or from `paginate`. */
export default function Pages({ data, noun, plural = `${noun}s`, onChange }) {
  const { page, size, totalItems, totalPages } = data;
  const nav = useRef(null);
  const pastEnd = totalPages > 0 && page >= totalPages; // the last one on this page was just dealt with
  useEffect(() => {
    if (pastEnd) onChange(totalPages - 1);
  }, [pastEnd, totalPages, onChange]);
  if (totalItems === 0 || pastEnd) return null;

  const go = (next) => {
    if (next < 0 || next >= totalPages || next === page) return;
    onChange(next);
    const list = nav.current.parentElement;
    if (list.getBoundingClientRect().top < 0) list.scrollIntoView?.({ behavior: 'instant' });
  };
  const first = page * size + 1;
  const last = Math.min(totalItems, first + size - 1);
  return (
    <nav ref={nav} aria-label={`Pages of ${plural}`} className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
      <p role="status" className="text-ink-soft">
        {totalPages > 1 ? `${first} to ${last} of ${totalItems} ${plural}` : `${totalItems} ${totalItems === 1 ? noun : plural}`}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous page" aria-disabled={page === 0} onClick={() => go(page - 1)} className={BUTTON}><ChevronLeft aria-hidden="true" /></button>
          {pageNumbers(page, totalPages).map((n, i) => (n === null
            ? <span key={`gap-${i}`} aria-hidden="true" className="w-5 text-center">…</span>
            : (
              <button key={n} type="button" aria-label={`Page ${n + 1}`} aria-current={n === page ? 'page' : undefined} onClick={() => go(n)} className={`${BUTTON} ${totalPages > 5 && Math.abs(n - page) === 1 && n > 0 && n < totalPages - 1 ? 'max-sm:hidden' : ''}`}>{n + 1}</button>
            )))}
          <button type="button" aria-label="Next page" aria-disabled={page === totalPages - 1} onClick={() => go(page + 1)} className={BUTTON}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
    </nav>
  );
}
