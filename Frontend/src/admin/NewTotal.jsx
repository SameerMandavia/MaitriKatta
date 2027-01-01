import { formatPaise } from '../lib/format.js';

/** What the customer pays after a change, next to what it was. `now` is null while it is being worked out. */
export default function NewTotal({ was, now, children }) {
  return (
    <div role="status" className="rounded-3xl bg-peach px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 font-display font-bold">
        <span className="text-xl">{now === was ? 'Total' : 'New total'}</span>
        <span className="flex items-center gap-3">
          {now !== null && now !== was && <s className="text-xl"><span className="sr-only">It was </span>{formatPaise(was)}</s>}
          <span className="text-3xl font-extrabold">{now === null ? '…' : formatPaise(now)}</span>
        </span>
      </div>
      {children}
    </div>
  );
}
