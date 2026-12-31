import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';

/** What a real restaurant must have filled in. Search engines, customers and the law all look for these. */
export const missing = (settings, policies) => [
  [!settings.restaurantAddress, 'Your address', '/admin/settings/restaurant'],
  [settings.restaurantLatitude === null, 'Your place on the map, or nobody can order', '/admin/settings/restaurant'],
  [!settings.restaurantPhone, 'A phone number for customers', '/admin/settings/restaurant'],
  [!settings.fssaiNumber, 'Your FSSAI licence number', '/admin/settings/restaurant'],
  [policies?.some((policy) => policy.needsReview), 'Policy pages: read and correct the example text', '/admin/settings/policies'],
].filter(([isMissing]) => isMissing);

/** Shown until everything is there. */
export default function BeforeOpening() {
  const { settings } = useSite();
  const { data: policies } = useApi('/api/policies');
  const todo = settings ? missing(settings, policies) : [];
  if (todo.length === 0) return null;
  return (
    <section aria-labelledby="before-opening" className="mb-10 rounded-[2rem] bg-rose p-6 text-wine sm:p-8">
      <h2 id="before-opening" className="mb-3 text-3xl leading-none font-extrabold">Before you open</h2>
      <ul className="grid gap-x-8 text-xl sm:grid-cols-2">
        {todo.map(([, label, to]) => <li key={label}><Link to={to} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{label}</Link></li>)}
      </ul>
    </section>
  );
}
