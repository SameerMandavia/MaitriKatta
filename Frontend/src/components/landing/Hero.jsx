import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext.jsx';
import { HERO_SIZES } from '../../lib/early.js';
import { formatPaise } from '../../lib/format.js';
import { photoOf } from '../../lib/menu.js';
import { wordsOf } from '../../lib/website.js';
import AddToCartButton from '../AddToCartButton.jsx';
import ButtonLink from '../ButtonLink.jsx';
import Ring from '../looks/Ring.jsx';
import Photo from '../Photo.jsx';
import VegMark from '../VegMark.jsx';

const SWIPE_PX = 45;
const COLD = ['desserts', 'beverages'];
const ARROW = 'grid size-12 lg:size-14 cursor-pointer place-items-center rounded-full border border-white/80 glass text-coal shadow-soft transition-transform duration-200 hover:scale-110 active:scale-95';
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
    // Next to the plate there is little room on phones, so long words are set smaller there
    <h2
      style={{ '--longest': Math.max(...words.map((word) => word.length)) }}
      className="text-[min(3.5rem,calc((50vw-1rem)/var(--longest)/0.56))] leading-[0.95] font-extrabold tracking-tight lg:min-h-[1.9em] lg:content-end lg:text-[clamp(2.75rem,6.3vw,6.25rem)]"
    >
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
 * gets the connection to itself; the other ones follow once it is `largeLoaded`. A festival `look` brings its own greeting,
 * and things that move for as long as the page is open, so there is a button that keeps them `still`.
 */
export default function Hero({ dishes, loading, largeLoaded, onLargeLoaded, look, still, onStill }) {
  const { settings, error } = useSite();
  const tagline = look ? look.greeting : settings || error ? wordsOf(settings, 'tagline') : '\u00a0'; // keeps its line until the words are known
  // Counts turns without wrapping, so that the wheel never spins back the long way round
  const [at, setAt] = useState(0);
  const photoRef = useRef(null);
  const touchX = useRef(null);

  const plates = dishes.length > 0 ? dishes : PLACEHOLDERS;
  const indexOf = (slot) => ((slot % plates.length) + plates.length) % plates.length;
  const dish = dishes[indexOf(at)];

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
      className="band glow relative min-h-116 overflow-hidden pb-14 group-data-look/site:overflow-visible group-data-look/site:[clip-path:inset(-3rem_0_0)] sm:min-h-120 lg:h-[calc(100dvh-7.5rem)] lg:max-h-[52rem] lg:min-h-[40rem]"
    >
      <div className="relative z-10 mx-auto h-full max-w-7xl px-4 pt-5 sm:px-6 lg:pt-[4vh]">
        <div className="w-[52%] lg:w-[46%]">
          {loading && (
            <div aria-busy="true">
              <h1 className="text-button leading-tight font-bold sm:text-2xl lg:max-xl:text-xl">{tagline}</h1>
              <div className="mt-6 h-32 w-4/5 animate-pulse rounded-3xl bg-white/35 lg:h-44" />
              <div className="mt-6 h-32 w-3/5 animate-pulse rounded-3xl bg-white/35" />
            </div>
          )}
          {dish && (
            <>
              <h1 className="text-button leading-tight font-bold sm:text-2xl lg:max-xl:text-xl">{tagline}</h1>
              <div aria-live="polite" className="mt-3">
                <DishName key={at} name={dish.name} />
                <p className="mt-4 min-h-[3.2em] max-w-md max-lg:hidden text-xl leading-snug font-bold">{dish.description}</p>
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
                  className="bg-(--button) text-(--button-ink) enabled:max-sm:px-4 disabled:bg-transparent disabled:px-0 disabled:text-white"
                />
                <ButtonLink to="/menu" variant="outline" className="max-lg:hidden">View Menu</ButtonLink>
              </div>
            </>
          )}
          {!dish && !loading && (
            <>
              <h1 className="text-[clamp(2rem,6vw,5.75rem)] leading-[0.95] font-extrabold tracking-tight">{tagline}</h1>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/menu">Order Now</ButtonLink>
                <ButtonLink to="/menu" variant="outline">View Menu</ButtonLink>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="absolute inset-y-0 right-0 w-1/2 lg:w-[54%]">
        <div className="wheel" style={{ '--at': at }}>
          <div className="wheel-rim group-data-look/site:hidden" />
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
                {!offset && largeLoaded && look && <Ring colour={look.line} still={still} />}
                <Photo
                  ref={offset ? undefined : photoRef}
                  url={loading || (offset && !largeLoaded) ? undefined : photoOf(plate)}
                  onLoad={offset ? undefined : onLargeLoaded}
                  onError={offset ? undefined : onLargeLoaded}
                  sizes={offset ? '(min-width: 64rem) 20vw, 38vw' : HERO_SIZES}
                  fetchPriority={offset ? 'low' : 'high'}
                  draggable="false"
                  className="plate relative size-full bg-white"
                />
                {!offset && largeLoaded && !look && <span className="plate-ring" />}
                {!offset && largeLoaded && dish && !COLD.includes(dish.category?.slug) && <span className="steam"><i /><i /><i /></span>}
              </div>
            );
          })}
        </div>
      </div>

      {dish && dishes.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 z-10 lg:bottom-18">
          <div className="mx-auto flex max-w-7xl gap-3 px-4 *:pointer-events-auto sm:px-6">
            <button type="button" aria-label="Previous dish" onClick={() => turn(-1)} className={ARROW}>
              <ChevronLeft aria-hidden="true" strokeWidth={3} />
            </button>
            <button type="button" aria-label="Next dish" onClick={() => turn(1)} className={ARROW}>
              <ChevronRight aria-hidden="true" strokeWidth={3} />
            </button>
            {look && (
              <button type="button" aria-pressed={still} aria-label="Keep the decorations still" onClick={() => onStill(!still)} className={`${ARROW} motion-reduce:hidden`}>
                {still ? <Play aria-hidden="true" strokeWidth={3} className="size-5" /> : <Pause aria-hidden="true" strokeWidth={3} className="size-5" />}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
