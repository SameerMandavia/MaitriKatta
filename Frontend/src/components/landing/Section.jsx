import { useSite } from '../../context/SiteContext.jsx';
import { wordsOf } from '../../lib/website.js';

/** A part of the homepage. Staff choose the words of its heading. `action` goes next to the heading. */
export default function Section({ id, action, className = 'text-coal', children }) {
  const title = wordsOf(useSite().settings, `${id}Title`);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={className}>
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:pt-14">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mb-6">
          <h2 id={`${id}-title`} className="text-3xl leading-none font-extrabold sm:text-4xl lg:text-5xl">{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
