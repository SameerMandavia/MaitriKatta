import { useApi } from '../../hooks/useApi.js';
import { Stars } from '../Stars.jsx';
import Section from './Section.jsx';

/** Left out completely until an admin has approved at least one testimonial. */
export default function Testimonials() {
  const { data } = useApi('/api/testimonials');
  if (!data?.items.length) return null;
  return (
    <Section id="testimonials" title="What people say">
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((testimonial) => (
          <li key={testimonial.id} className="rounded-3xl border border-maroon-deep/15 bg-white p-6">
            <figure className="flex h-full flex-col gap-3">
              {testimonial.rating && <span className="text-leaf"><Stars rating={testimonial.rating} /></span>}
              <blockquote className="font-display text-xl leading-snug font-medium wrap-break-word">“{testimonial.content}”</blockquote>
              <figcaption className="mt-auto text-ink-soft">{testimonial.authorName}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
