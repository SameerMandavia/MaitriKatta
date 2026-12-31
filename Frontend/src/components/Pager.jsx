import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buttonClass } from './ButtonLink.jsx';

const BUTTON = `${buttonClass('outline')} cursor-pointer disabled:invisible`;

/** Steps through pages of a list. `back` and `next` name the buttons; they fit a list with the newest first. `page` starts at 0. */
export default function Pager({ page, data, noun = 'order', back = 'Newer', next = 'Older', onChange }) {
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
      <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)} className={BUTTON}><ChevronLeft aria-hidden="true" className="size-5 shrink-0" /> {back}</button>
      <p>Page {page + 1} of {data.totalPages}, {data.totalItems} {noun}{data.totalItems === 1 ? '' : 's'}</p>
      <button type="button" disabled={page + 1 >= data.totalPages} onClick={() => onChange(page + 1)} className={BUTTON}>{next} <ChevronRight aria-hidden="true" className="size-5 shrink-0" /></button>
    </nav>
  );
}
