import { useRef } from 'react';
import { useSite } from '../../context/SiteContext.jsx';
import { dishTheme } from '../../lib/dishThemes.js';
import { formatPaise } from '../../lib/format.js';
import { photoOf } from '../../lib/menu.js';
import AddToCartButton from '../AddToCartButton.jsx';
import ButtonLink from '../ButtonLink.jsx';
import ErrorNotice from '../ErrorNotice.jsx';
import VegMark from '../VegMark.jsx';
import Photo from '../Photo.jsx';
import Section from './Section.jsx';

const GRID = 'mt-24 grid grid-cols-[repeat(auto-fit,minmax(max(8rem,40%),1fr))] gap-x-3 gap-y-20 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-24';
const TILE = 'flex flex-col rounded-3xl px-3 pb-4 text-center sm:rounded-[2rem] sm:px-5 sm:pb-6';
const PLATE = 'mx-auto -mt-14 w-[84%] sm:-mt-18';

function DishTile({ dish, index, showPhoto }) {
  const photoRef = useRef(null);
  const { bg, ink } = dishTheme(index);
  return (
    <li className={`group ${TILE}`} style={{ backgroundColor: bg, color: ink }}>
      <div className={`roll-in ${PLATE}`}>
        <Photo
          ref={photoRef}
          url={showPhoto ? photoOf(dish) : undefined}
          sizes="(min-width: 64rem) 15rem, 38vw"
          loading="lazy"
          className={`plate w-full bg-white transition-transform duration-700 ease-bounce group-hover:scale-105 group-hover:rotate-45 ${dish.inStock ? '' : 'grayscale'}`}
        />
      </div>
      <h3 className="mt-4 mb-3 text-xl leading-tight font-bold sm:text-2xl">{dish.name}</h3>
      <div className="mt-auto flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="flex items-center gap-2 font-display text-2xl leading-none font-extrabold">
          <VegMark veg={dish.veg} className="mb-1" />
          {formatPaise(dish.pricePaise)}
        </p>
        <AddToCartButton dish={dish} getImage={() => photoRef.current} className="bg-white text-maroon-deep sm:px-5" />
      </div>
    </li>
  );
}

export default function PopularDishes({ dishes, loading, error, retry, showPhotos }) {
  const { settings } = useSite();
  if (!loading && !error && dishes.length === 0) return null;
  return (
    <Section id="popular" title="Popular right now" className="text-maroon-deep">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-xl">
          Pay in cash when your food arrives.
          {settings && ` Usually about ${settings.estimatedDeliveryMinutes} minutes, with free delivery within ${settings.freeDeliveryRadiusKm} km.`}
        </p>
        <ButtonLink to="/menu" variant="outline">See the full menu</ButtonLink>
      </div>
      {error ? (
        <div className="mt-8"><ErrorNotice message={error.message} onRetry={retry} /></div>
      ) : (
        <ul aria-busy={loading} className={GRID}>
          {loading
            ? Array.from({ length: 8 }, (_, i) => (
                <li key={i} className={`${TILE} h-64 animate-pulse bg-turmeric-soft`}>
                  <div className={`plate bg-turmeric-soft ${PLATE}`} />
                </li>
              ))
            : dishes.map((dish, i) => <DishTile key={dish.id} dish={dish} index={i} showPhoto={showPhotos} />)}
        </ul>
      )}
    </Section>
  );
}
