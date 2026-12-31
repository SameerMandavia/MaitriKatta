import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { useDishColours } from '../../hooks/useDishColours.js';
import { dishTheme } from '../../lib/dishThemes.js';
import { HERO_SIZES } from '../../lib/early.js';
import { formatPaise } from '../../lib/format.js';
import { photoOf } from '../../lib/menu.js';
import AddToCartButton from '../AddToCartButton.jsx';
import ButtonLink from '../ButtonLink.jsx';
import Photo from '../Photo.jsx';
import VegMark from '../VegMark.jsx';

const TAGLINE = 'Hot Indian food, delivered to your door';
const SWIPE_PX = 45;
const ARROW = 'grid size-14 cursor-pointer place-items-center rounded-full bg-white text-maroon-deep shadow-soft transition-transform duration-200 hover:scale-110 active:scale-95';
/** Shown when there are no dishes to turn: the wheel still has food on it. */
const PLACEHOLDERS = ['chicken-biryani', 'paneer-tikka', 'gulab-jamun', 'dal-makhani'].map((name) => ({
  imageUrl: `/images/dishes/${name}.jpg`,
}));

/** "Samosa (2 pcs)" becomes ["Samosa", "(2 pcs)"], so that the portion can be set smaller. */
const splitPortion = (name) => name.match(/^(.*?)\s*(\([^)]*\))?$/).slice(1);

function DishName({ name }) {
  const [main, portion] = splitPortion(name);
  const words = main.split(' ');
  let i = 0;
  return (
    <h2 className="min-h-[1.9em] content-end text-[clamp(2.75rem,6.3vw,6.25rem)] leading-[0.95] font-extrabold tracking-tight">
      <span className="sr-only">{name}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={w}>
            {/* Two words fill two lines, so the text below stays put as the dishes change */}
            {w > 0 && (words.length === 2 ? <br /> : ' ')}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, l) => (
                <span key={l} className="letter-drop" style={{ '--i': i++ }}>{letter}</span>
              ))}
            </span>
          </span>
        ))}
        {portion && <span className={`text-[0.4em] tracking-normal ${words.length === 1 ? 'mt-2 block' : 'ml-3 inline-block'}`}>{portion}</span>}
      </span>
    </h2>
  );
}

/**
 * A turntable of the popular dishes. The dish at the top of the wheel sets the colours of the page's top. Its photo
 * gets the connection to itself; the other ones follow once it is `largeLoaded`.
 */
export default function Hero({ dishes, loading, largeLoaded, onLargeLoaded }) {
  // Counts turns without wrapping, so that the wheel never spins back the long way round
  const [at, setAt] = useState(0);
  const photoRef = useRef(null);
  const touchX = useRef(null);

  const plates = dishes.length > 0 ? dishes : PLACEHOLDERS;
  const indexOf = (slot) => ((slot % plates.length) + plates.length) % plates.length;
  const dish = dishes[indexOf(at)];
  useDishColours(dishTheme(indexOf(at)));

  const turn = (step) => setAt((n) => n + step);
  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') turn(1);
    if (event.key === 'ArrowLeft') turn(-1);
  };
  const onTouchEnd = (event) => {
    const moved = event.changedTouches[0].clientX - touchX.current;
    if (dish && Math.abs(moved) > SWIPE_PX) turn(moved < 0 ? 1 : -1);
  };

  return (
    <section
      aria-label="Popular dishes on a turntable"
      onKeyDown={dish && onKeyDown}
      onTouchStart={(event) => (touchX.current = event.touches[0].clientX)}
      onTouchEnd={onTouchEnd}
      className="dish-colours relative overflow-hidden lg:h-[calc(100dvh-7.5rem)] lg:max-h-[52rem] lg:min-h-[38rem]"
    >
      <div className="relative z-10 mx-auto h-full max-w-7xl px-4 pt-5 sm:px-6 lg:pt-[4vh]">
        <div className="lg:w-[46%]">
          {loading && (
            <div aria-busy="true">
              <h1 className="text-xl leading-tight font-bold sm:text-2xl">{TAGLINE}</h1>
              <div className="mt-6 h-32 w-4/5 animate-pulse rounded-3xl bg-white/35 lg:h-44" />
              <div className="mt-6 h-32 w-3/5 animate-pulse rounded-3xl bg-white/35" />
            </div>
          )}
          {dish && (
            <>
              <h1 className="text-xl leading-tight font-bold sm:text-2xl">{TAGLINE}</h1>
              <div aria-live="polite" className="mt-3">
                <DishName key={at} name={dish.name} />
                <p className="mt-4 min-h-[3.2em] max-w-md text-lg leading-snug lg:text-xl">{dish.description}</p>
                <p className="mt-3 flex items-center gap-3 font-display text-4xl leading-none font-extrabold">
                  {formatPaise(dish.pricePaise)}
                  <VegMark veg={dish.veg} className="mb-1.5" />
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <AddToCartButton
                  dish={dish}
                  label="Add to cart"
                  getImage={() => photoRef.current}
                  className="bg-(--dish-ink) text-(--dish-bg)"
                />
                <ButtonLink to="/menu" variant="outline">View Menu</ButtonLink>
              </div>
            </>
          )}
          {!dish && !loading && (
            <>
              <h1 className="text-[clamp(2.75rem,6vw,5.75rem)] leading-[0.95] font-extrabold tracking-tight">{TAGLINE}</h1>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/menu">Order Now</ButtonLink>
                <ButtonLink to="/menu" variant="outline">View Menu</ButtonLink>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="relative mt-6 h-[min(84vw,30rem)] lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-auto lg:w-[54%]">
        <div className="wheel" style={{ '--at': at }}>
          <div className="wheel-rim" />
          {[-2, -1, 0, 1, 2].map((offset) => {
            const slot = at + offset;
            const plate = plates[indexOf(slot)];
            return (
              // Plates are a shortcut for the pointer; the arrow buttons do the same for everyone
              <div
                key={slot}
                aria-hidden="true"
                onClick={dish && offset ? () => turn(offset) : undefined}
                className={`wheel-plate ${dish && offset ? 'cursor-pointer' : ''}`}
                style={{ '--slot': slot, '--size': offset ? 0.52 : 1 }}
              >
                <Photo
                  ref={offset ? undefined : photoRef}
                  url={loading || (offset && !largeLoaded) ? undefined : photoOf(plate)}
                  onLoad={offset ? undefined : onLargeLoaded}
                  onError={offset ? undefined : onLargeLoaded}
                  sizes={offset ? '(min-width: 64rem) 20vw, 38vw' : HERO_SIZES}
                  fetchPriority={offset ? 'low' : 'high'}
                  draggable="false"
                  className="plate size-full bg-white"
                />
              </div>
            );
          })}
        </div>
      </div>

      {dish && dishes.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 lg:bottom-8">
          <div className="mx-auto flex max-w-7xl justify-between gap-3 px-4 *:pointer-events-auto sm:px-6 lg:justify-start">
            <button type="button" aria-label="Previous dish" onClick={() => turn(-1)} className={ARROW}>
              <ChevronLeft aria-hidden="true" strokeWidth={3} />
            </button>
            <button type="button" aria-label="Next dish" onClick={() => turn(1)} className={ARROW}>
              <ChevronRight aria-hidden="true" strokeWidth={3} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
