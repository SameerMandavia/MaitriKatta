import { useRef } from 'react';
import { dishTheme } from '../../lib/dishThemes.js';
import { formatPaise } from '../../lib/format.js';
import { photoOf } from '../../lib/menu.js';
import ButtonLink from '../ButtonLink.jsx';
import ErrorNotice from '../ErrorNotice.jsx';
import Photo from '../Photo.jsx';
import QuantityControl from '../QuantityControl.jsx';
import VegMark from '../VegMark.jsx';
import Section from './Section.jsx';

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(max(8rem,40%),1fr))] gap-3 sm:gap-4 md:grid-cols-4';
const PLATE = 'mx-auto w-30 lg:w-40';

/** A white card with a plate on the edge of a coloured cloth. */
function DishTile({ dish, index, showPhoto }) {
  const photoRef = useRef(null);
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-3xl border border-maroon-deep/15 bg-white px-3 pt-4 pb-4 text-center lg:px-5">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-22 lg:h-28" style={{ backgroundColor: dishTheme(index).bg }} />
      <div className={`roll-in relative ${PLATE}`}>
        <Photo
          ref={photoRef}
          url={showPhoto ? photoOf(dish) : undefined}
          sizes="10rem"
          loading="lazy"
          className={`plate w-full bg-white transition-transform duration-700 ease-bounce group-hover:scale-105 group-hover:rotate-45 ${dish.inStock ? '' : 'grayscale'}`}
        />
      </div>
      <h3 className="mt-3 mb-3 text-lg leading-tight font-bold sm:text-xl">{dish.name}</h3>
      <div className="mt-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-3 lg:justify-between">
        <p className="flex items-center gap-2 font-display text-2xl leading-none font-extrabold max-lg:w-full max-lg:justify-center">
          <VegMark veg={dish.veg} className="mb-1" />
          {formatPaise(dish.pricePaise)}
        </p>
        <QuantityControl dish={dish} getImage={() => photoRef.current} />
      </div>
    </li>
  );
}

export default function PopularDishes({ dishes, loading, error, retry, showPhotos }) {
  if (!loading && !error && dishes.length === 0) return null;
  return (
    <Section id="popular" title="Popular right now" action={<ButtonLink to="/menu" variant="outline">See the full menu</ButtonLink>}>
      {error ? (
        <ErrorNotice message={error.message} onRetry={retry} />
      ) : (
        <ul aria-busy={loading} className={GRID}>
          {loading
            ? Array.from({ length: 8 }, (_, i) => <li key={i} className="h-72 animate-pulse rounded-3xl bg-turmeric-soft" />)
            : dishes.map((dish, i) => <DishTile key={dish.id} dish={dish} index={i} showPhoto={showPhotos} />)}
        </ul>
      )}
    </Section>
  );
}
