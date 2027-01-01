import { buttonClass } from '../ButtonLink.jsx';

export const CARD = 'rounded-3xl border border-coal/12 bg-white';
export const TITLE = 'text-2xl leading-tight font-extrabold sm:text-3xl';
export const BUTTON = `${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`;
export const OUTLINE = `${buttonClass('outline')} cursor-pointer`;

export const Round = ({ icon: Icon }) => <span className="grid size-11 shrink-0 place-items-center rounded-full bg-peach"><Icon aria-hidden="true" className="size-5" /></span>;
export const Failure = ({ children }) => children && <p role="alert" className="font-semibold text-chilli">{children}</p>;
