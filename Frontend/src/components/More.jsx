import { ChevronDown } from 'lucide-react';

/** Something that is shown after a press on `label`. */
export default function More({ label, className = '', children }) {
  return (
    <details className={`group ${className}`}>
      <summary className="flex w-fit cursor-pointer items-center gap-2 rounded-full py-1.5 pr-3 font-display font-bold">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-turmeric text-maroon-deep transition-transform duration-500 ease-bounce group-open:rotate-180"><ChevronDown className="size-5" /></span>
        <span className="underline underline-offset-4">{label}</span>
      </summary>
      {children}
    </details>
  );
}
