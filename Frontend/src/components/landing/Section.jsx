/**
 * A full-width band. `className` sets its colours. With `intro`, wide screens show the heading and intro
 * on the left and the content on the right.
 */
export default function Section({ id, title, intro, className = '', children }) {
  const heading = (
    <h2 id={`${id}-title`} className="mb-6 text-4xl leading-none font-extrabold sm:text-5xl lg:text-6xl">
      {title}
    </h2>
  );
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={className}>
      <div className={`mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20 ${intro ? 'lg:grid lg:grid-cols-[5fr_7fr] lg:gap-16' : ''}`}>
        {intro ? (
          <div className="mb-8 text-xl lg:mb-0">
            {heading}
            {intro}
          </div>
        ) : (
          heading
        )}
        {intro ? <div>{children}</div> : children}
      </div>
    </section>
  );
}
