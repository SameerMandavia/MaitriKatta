import { useApi } from '../../hooks/useApi.js';
import Section from './Section.jsx';

/** Left out completely until an admin has approved at least one testimonial. */
export default function Testimonials() {
  const { data } = useApi('/api/testimonials');
  if (!data?.items.length) return null;
  return (
    <Section id="testimonials" title="What people say" className="text-maroon-deep">
      <ul className="grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((testimonial) => (
          <li key={testimonial.id}>
            <figure>
              <blockquote className="font-display text-2xl leading-snug font-medium">“{testimonial.content}”</blockquote>
              <figcaption className="mt-3 font-display font-bold">
                {testimonial.authorName}
                {testimonial.rating && (
                  <span className="font-normal">, {testimonial.rating} out of 5 stars</span>
                )}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
