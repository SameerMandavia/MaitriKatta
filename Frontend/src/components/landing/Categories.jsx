import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { groupByCategory, loadAll, photoOf } from '../../lib/menu.js';
import Photo from '../Photo.jsx';
import Section from './Section.jsx';

const LIST = 'grid grid-cols-3 gap-x-2 gap-y-5 sm:gap-x-5 lg:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]';
const PLATE = 'w-24 max-w-full sm:w-32 lg:w-34';

/** The way into the menu. Waits until `ready`, so that the large photo above comes first. */
export default function Categories({ ready }) {
  const { data, error } = useApi(ready ? '/api/dishes' : null, loadAll);
  const categories = groupByCategory(data ?? []);
  if (error || (data && categories.length === 0)) return null;
  return (
    <Section id="categories" title="What are you hungry for?">
      <ul aria-busy={!data} className={LIST}>
        {!data && Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="grid animate-pulse justify-items-center gap-2"><div className={`plate bg-turmeric-soft ${PLATE}`} /><div className="h-6 w-20 rounded-full bg-turmeric-soft" /></li>
        ))}
        {categories.map(({ slug, name, imageUrl }) => (
          <li key={slug}>
            <Link to={`/menu?category=${slug}`} className="group grid justify-items-center gap-2 text-center font-display leading-tight font-bold sm:text-xl">
              <Photo url={photoOf({ imageUrl })} sizes="(min-width: 40rem) 8.5rem, 6rem" loading="lazy" className={`plate bg-white transition-transform duration-700 ease-bounce group-hover:scale-105 group-hover:rotate-45 ${PLATE}`} />
              <span className="underline-offset-4 group-hover:underline">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
