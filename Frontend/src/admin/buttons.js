import { buttonClass } from '../components/ButtonLink.jsx';

const BUSY = 'cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60';

export const SAVE = `${buttonClass()} ${BUSY}`;
export const LINK = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-1.5 py-1 font-display font-bold underline underline-offset-4';
export const ARROW = 'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-maroon-deep disabled:cursor-default disabled:opacity-40';

/** Buttons that stand out on every status colour. */
export const SOLID = `${buttonClass('light')} ${BUSY}`;
export const OUTLINE = `${buttonClass('outline')} ${BUSY}`;
