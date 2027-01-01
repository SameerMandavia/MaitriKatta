import { Star } from 'lucide-react';

/** On dishes that were sold most in the last weeks, which the server counts. */
export default function Bestseller({ className = '' }) {
  return (
    <p className={`flex w-fit items-center gap-1 rounded-full bg-amber px-2.5 py-0.5 font-display text-base leading-tight font-bold text-coal ${className}`}>
      <Star aria-hidden="true" fill="currentColor" className="size-3.5 shrink-0" /> Bestseller
    </p>
  );
}
