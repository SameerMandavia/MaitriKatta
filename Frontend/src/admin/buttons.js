import { buttonClass } from '../components/ButtonLink.jsx';

const BUSY = 'cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60';

export const SAVE = `${buttonClass()} ${BUSY}`;
export const LINK = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-1.5 py-1 font-display font-bold underline underline-offset-4';
/** Moves something up or down in a list. */
export const ARROW = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-turmeric-soft disabled:cursor-default disabled:bg-transparent disabled:opacity-30';

export const OUTLINE = `${buttonClass('outline')} ${BUSY}`;

/** A few choices next to each other, of which one is on. */
export const SEGMENTS = 'flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-maroon-deep/8 p-1';
export const SEGMENT = 'flex min-h-11 cursor-pointer items-center rounded-full px-4 max-sm:px-3 font-display font-bold hover:bg-white/60 aria-[current=page]:bg-white aria-[current=page]:shadow-sm aria-pressed:bg-white aria-pressed:shadow-sm';

/** A white panel on the page. */
export const CARD = 'rounded-3xl border border-maroon-deep/12 bg-white';
