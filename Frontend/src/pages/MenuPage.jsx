import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Bestseller from '../components/Bestseller.jsx';
import { buttonClass } from '../components/ButtonLink.jsx';
import CartBar from '../components/CartBar.jsx';
import DishPopup from '../components/DishPopup.jsx';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import OrderPanel from '../components/OrderPanel.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import SearchField from '../components/SearchField.jsx';
import StockNote from '../components/StockNote.jsx';
import VegMark from '../components/VegMark.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useWide } from '../hooks/useWide.js';
import { formatPaise } from '../lib/format.js';
import { motionOff } from '../lib/motion.js';
import { groupByCategory, loadAll, matches, photoOf, soldOutLast } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';

const CONTROL = 'min-h-12 w-full rounded-full bg-white px-5 text-ink';
const GRID = 'grid sm:grid-cols-[repeat(auto-fill,minmax(15.5rem,1fr))] sm:gap-5';
// A row with a large round plate on phones, a card with the photo on top elsewhere
const CARD = 'grid grid-cols-[minmax(0,1fr)_min(9.75rem,42vw)] gap-x-4 border-b border-coal/15 py-5 sm:flex sm:flex-col sm:rounded-3xl sm:border sm:py-0 sm:transition-shadow sm:duration-300 sm:hover:shadow-soft';
const MAX_PRICES = [100, 200, 300];
const SWIPE_PX = 60;
const DIETS = [['veg', 'Veg', true], ['nonveg', 'Non-veg', false]];

/** `slide` is how it comes in, each dish a little after the one before it. `onOpen` gets the dish and its photo. */
function DishCard({ dish, index, slide, onOpen }) {
  const photoRef = useRef(null);
  return (
    <li style={{ '--i': Math.min(index, 8) }} className={`group relative ${CARD} ${slide}`}>
      <div className="flex min-w-0 flex-1 flex-col sm:px-4.5 sm:pt-3.5 sm:pb-4">
        <h3 className="flex items-start gap-2 text-xl leading-tight font-bold wrap-anywhere">
          <VegMark veg={dish.veg} />
          {/* Its `after` covers the whole card, so that a press anywhere but on Add opens the dish */}
          <button type="button" aria-haspopup="dialog" onClick={() => onOpen(dish, photoRef.current)} className="cursor-pointer text-left after:absolute after:inset-0 after:z-1">{dish.name}</button>
        </h3>
        {dish.bestseller && <Bestseller className="order-first mb-1.5 sm:absolute sm:top-3.5 sm:left-3.5" />}
        <p className="mt-1.5 mb-3 line-clamp-2 text-base leading-snug text-ink-soft">{dish.description}</p>
        <StockNote dish={dish} className="mb-3" />
        <p className="mt-auto flex items-center font-display text-2xl leading-none font-extrabold sm:min-h-12">{formatPaise(dish.pricePaise)}</p>
      </div>
      <div className="flex flex-col items-center sm:order-first">
        <div className="w-full sm:overflow-hidden sm:rounded-t-[1.4rem]">
          <Photo
            ref={photoRef}
            url={photoOf(dish)}
            sizes="(min-width: 40rem) 20rem, 9.75rem"
            loading="lazy"
            className={`bg-white transition-transform duration-700 max-sm:plate max-sm:w-full max-sm:ease-bounce max-sm:group-hover:rotate-45 sm:h-50 sm:w-full sm:object-cover sm:group-hover:scale-105 ${dish.inStock ? '' : 'grayscale'}`}
          />
        </div>
        <div className="relative z-2 -mt-8 rounded-full bg-white ring-4 ring-white sm:absolute sm:right-4 sm:bottom-4 sm:mt-0 sm:ring-0">
          <QuantityControl cartShown dish={dish} getImage={() => photoRef.current} />
        </div>
      </div>
    </li>
  );
}

/** Veg, non-veg, or both when neither is pressed. */
function DietButtons({ diet, onChange }) {
  return (
    <div role="group" aria-label="Veg or non-veg" className="flex gap-1.5 sm:gap-2">
      {DIETS.map(([value, label, veg]) => {
        const on = diet === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? null : value)}
            className={`flex min-h-12 cursor-pointer items-center gap-1 rounded-full border-2 px-2 font-display text-base font-bold whitespace-nowrap text-coal transition-colors duration-200 sm:gap-2 sm:px-4 sm:text-lg ${on ? 'border-orange bg-peach' : 'border-coal/20 bg-white hover:bg-cream'}`}
          >
            <span aria-hidden="true" className="contents"><VegMark veg={veg} /></span>
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** A category: a large photo above its name, or a slim pill in the `slim` row. What marks the chosen one is a `data-marker`, which glides. */
function CategoryButton({ name, imageUrl, selected, slim, onClick }) {
  const look = slim
    ? `relative items-center gap-2 p-1 pr-4 whitespace-nowrap transition-colors duration-300 ${selected ? 'text-white' : 'hover:bg-peach'}`
    : 'group w-max max-w-24 min-w-20 flex-col items-center gap-1.5 text-center leading-[1.1] sm:max-w-48 sm:min-w-24';
  const plate = slim ? 'size-10 border-[3px]! border-white' : `size-18 border-4! sm:size-21 ${selected ? '' : 'group-hover:scale-105'}`;
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`flex shrink-0 cursor-pointer rounded-full font-display text-button font-bold ${look}`}>
      <span className={`shrink-0 ${slim ? '' : 'relative'}`}>
        <Photo url={photoOf({ imageUrl })} sizes="5.25rem" className={`plate bg-white transition-transform duration-700 ease-bounce ${plate} ${selected ? 'rotate-[360deg]' : ''}`} />
        {selected && <span data-marker className={`absolute inset-0 rounded-full ${slim ? '-z-10 bg-orange' : 'z-10 border-4 border-orange'}`} />}
      </span>
      <span className={slim ? '' : `line-clamp-2 wrap-break-word sm:line-clamp-1 ${selected ? 'underline decoration-orange decoration-3 underline-offset-4' : ''}`}>{name}</span>
    </button>
  );
}

/** Whether the element has scrolled out of the window at the top. */
function usePassed(ref) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return passed;
}

/**
 * The categories as a shelf of plates. It scrolls away until only the height of the slim row is left of it. There the
 * slim row takes its place and stays under the navigation, so the dishes below never jump.
 */
function Categories({ categories, chosen, loading, searchRef, onChoose }) {
  const markRef = useRef(null);
  const rowRef = useRef(null);
  const slim = usePassed(markRef);
  const marked = useRef(null);
  // The chosen one stays in sight on phones, where the row is wider than the screen
  useLayoutEffect(() => {
    const row = rowRef.current;
    const button = row?.querySelector('[aria-pressed=true]');
    if (button) row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;

    const marker = row?.querySelector('[data-marker]');
    const old = marked.current;
    marked.current = null;
    if (!marker) return;
    const { left: edge, width } = marker.getBoundingClientRect();
    const left = edge - row.getBoundingClientRect().left + row.scrollLeft;
    marked.current = { slim, left, width };
    if (old?.slim !== slim || old.left === left || !marker.animate || motionOff()) return;
    marker.animate(
      [{ left: `${old.left - left}px`, width: `${old.width}px` }, { left: 0, width: `${width}px` }],
      { duration: 450, easing: 'cubic-bezier(0.3, 1.2, 0.45, 1)' },
    );
  }, [slim, chosen]);

  const none = !loading && categories.length === 0;
  return (
    <>
      <div className="relative"><span ref={markRef} className="absolute top-[calc(var(--shelf)-var(--categories)-var(--nav))] h-px w-px" /></div>
      {!none && (
        <div
          data-categories
          className={`z-30 border-b border-coal/15 text-coal ${slim ? 'glass sticky top-[calc(var(--nav)-1px)] mb-[calc(var(--shelf)-var(--categories))] h-(--categories)' : 'h-(--shelf) bg-white'}`}
        >
          <div className="mx-auto flex h-full max-w-7xl items-center">
            {slim && (
              <button
                type="button"
                aria-label="Go to the search"
                onClick={() => searchRef.current.querySelector('input').focus()}
                className="ml-3 grid size-12 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-peach sm:ml-5"
              >
                <Search aria-hidden="true" className="size-5" />
              </button>
            )}
            <div ref={rowRef} role="group" aria-label="Category" aria-busy={loading} className={`relative flex h-full min-w-0 flex-1 overflow-x-auto px-3 [scrollbar-width:none] sm:px-5 lg:justify-center-safe ${slim ? 'items-center gap-1 sm:gap-2' : 'items-start gap-2 pt-3.5 sm:gap-5'}`}>
              {loading && Array.from({ length: 6 }, (_, i) => <span key={i} aria-hidden="true" className={`shrink-0 animate-pulse rounded-full bg-peach ${slim ? 'h-12 w-32' : 'mx-1 size-18 sm:mx-1.5 sm:size-21'}`} />)}
              {categories.map(({ slug, name, imageUrl }) => (
                <CategoryButton key={slug} name={name} imageUrl={imageUrl} slim={slim} selected={slug === chosen?.slug} onClick={() => onChoose(slug)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Goes one category on or back. At either end of the menu it stays, switched off, so that the other one keeps its place. */
function Arrow({ icon: Icon, label, to, onChoose }) {
  return (
    <button
      type="button"
      aria-disabled={!to}
      aria-label={to ? `${label} category: ${to.name}` : `${label} category`}
      onClick={() => to && onChoose(to.slug)}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-coal/20 hover:bg-peach aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:opacity-40"
    >
      <Icon aria-hidden="true" strokeWidth={3} className="size-5" />
    </button>
  );
}

/** One category at a time. A search or a price looks through the whole menu instead. */
export default function MenuPage() {
  const { data, error, loading, retry } = useApi('/api/dishes', loadAll);
  const { status } = useSite();
  const wide = useWide();
  // Filters live in the address, so that they survive a reload and can be shared
  const [params, setParams] = useSearchParams();
  const filters = { search: (params.get('q') ?? '').trim(), diet: params.get('diet'), maxPrice: Number(params.get('max')) || null };
  const setFilter = (name, value) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const categories = useMemo(() => groupByCategory(data ?? []), [data]);
  const everywhere = Boolean(filters.search || filters.maxPrice);
  const current = categories.find(({ slug }) => slug === params.get('category')) ?? categories[0];
  const chosen = everywhere ? undefined : current;

  const { dishes: named, guessed } = useMemo(() => searchDishes(data ?? [], filters.search), [data, filters.search]);
  const filled = categories
    .map((group) => ({ ...group, dishes: soldOutLast(group.dishes.filter((dish) => named.has(dish) && matches(dish, filters))) }))
    .filter((group) => group.dishes.length > 0);
  const groups = chosen ? filled.filter(({ slug }) => slug === chosen.slug) : filled;
  const found = groups.reduce((sum, group) => sum + group.dishes.length, 0);
  // Categories without a dish for the chosen diet are passed over
  const before = chosen && filled.findLast(({ index }) => index < chosen.index);
  const after = chosen && filled.find(({ index }) => index > chosen.index);

  const searchRef = useRef(null);
  const listRef = useRef(null);
  const headingRef = useRef(null);
  const touch = useRef(null);
  const [opened, setOpened] = useState(null); // the dish in the pop-up
  const [slide, setSlide] = useState(''); // where the dishes come in from, once a category was chosen
  const choose = (slug) => {
    const to = categories.find((category) => category.slug === slug);
    setSlide(!chosen || to.index === chosen.index ? '' : to.index > chosen.index ? 'slide-in' : 'slide-in-back');
    // The dishes start at the top again when some have scrolled away
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    if (listRef.current.getBoundingClientRect().top < top) listRef.current.scrollIntoView({ behavior: 'instant' });
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        next.set('category', slug);
        next.delete('q');
        next.delete('max');
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const goOn = () => {
    choose(after.slug);
    headingRef.current?.focus({ preventScroll: true }); // the dishes are read from their heading on
  };
  const onTouchStart = ({ touches }) => (touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null);
  const onTouchEnd = ({ changedTouches: [end] }) => {
    if (!touch.current) return;
    const x = end.clientX - touch.current.x;
    const to = x < 0 ? after : before;
    if (to && Math.abs(x) > SWIPE_PX && Math.abs(x) > 2 * Math.abs(end.clientY - touch.current.y)) choose(to.slug);
  };
  const dietName = DIETS.find(([value]) => value === filters.diet)?.[1].toLowerCase();

  return (
    <>
      <PageMeta title="Menu" description="Starters, curries, breads, biryani, desserts and drinks. Choose your dishes and pay in cash on delivery." />
      <header className="band">
        <div ref={searchRef} role="search" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 pt-3 pb-5 sm:px-6 lg:pt-5 lg:pb-7">
          <h1 className="text-4xl leading-none font-extrabold tracking-tight wrap-break-word sm:text-5xl">Menu</h1>
          {status && !status.open && <p className="text-xl leading-tight max-lg:w-full lg:order-1"><OpenStatus detailed /></p>}
          <div className="min-w-0 flex-[1_1_18rem]">
            <SearchField aria-label="Search the menu" placeholder="Find a dish" value={params.get('q') ?? ''} onChange={(event) => setFilter('q', event.target.value)} className={CONTROL} />
          </div>
        </div>
      </header>
      <Categories categories={categories} chosen={chosen} loading={loading} searchRef={searchRef} onChoose={choose} />

      <div className="mx-auto flex max-w-7xl gap-8 px-4 pt-6 pb-10 text-coal sm:px-6 md:pt-8">
        <div ref={listRef} className="min-w-0 flex-1">
        {!error && (
          <div role="group" aria-label="Filters" className="mb-5 flex flex-wrap gap-1.5 sm:gap-2 md:mb-7">
            <DietButtons diet={filters.diet} onChange={(diet) => setFilter('diet', diet)} />
            <Dropdown aria-label="Price" options={[['', 'Any price'], ...MAX_PRICES.map((price) => [price, `Up to ₹${price}`])]} value={filters.maxPrice} onChange={(event) => setFilter('max', event.target.value)} className={`min-h-12 max-w-40 min-w-32 flex-1 rounded-full border-2 bg-white px-3 text-base sm:min-w-40 sm:px-4 sm:text-lg ${filters.maxPrice ? 'border-orange bg-peach' : 'border-coal/20'}`} />
          </div>
        )}
        {error && <ErrorNotice message={error.message} onRetry={retry} />}
        {loading && (
          <ul aria-busy="true" aria-label="Loading the menu" className={GRID}>
            {Array.from({ length: 9 }, (_, i) => <li key={i} className="h-48 animate-pulse rounded-3xl bg-peach max-sm:mb-3 sm:h-92" />)}
          </ul>
        )}
        <p role="status" className="sr-only">{data && `${found} ${found === 1 ? 'dish' : 'dishes'} shown${chosen ? ` in ${chosen.name}` : ''}`}</p>
        {data && found === 0 && (
          <div className="py-10 text-center">
            <h2 className="text-3xl font-extrabold">{!data.length ? 'The menu is being prepared' : chosen ? `No ${dietName} dishes in ${chosen.name}` : 'No dish matches'}</h2>
            <p className="mt-2 mb-6 text-xl">{!data.length ? 'Please look in again soon.' : chosen ? 'Choose another category, or see all dishes here.' : 'Try another word, or clear the filters.'}</p>
            {data.length > 0 && (
              <button type="button" onClick={() => setParams({ category: current.slug }, { replace: true, preventScrollReset: true })} className={`${buttonClass()} cursor-pointer`}>{chosen ? `See all ${chosen.name}` : 'Clear filters'}</button>
            )}
          </div>
        )}
        {everywhere && found > 0 && (
          <p className="mb-5 flex flex-wrap items-center gap-x-4 text-xl">
            {found} {found === 1 ? 'dish' : 'dishes'} found in the whole menu
            <button type="button" onClick={() => choose(current.slug)} className="min-h-11 cursor-pointer font-display text-lg font-bold underline underline-offset-4">Back to {current.name}</button>
          </p>
        )}
        {guessed && found > 0 && <p className="mb-6 text-xl">We have no “{filters.search}”. Did you mean one of these?</p>}
        {/* Without `touch-pan-y` a swipe to the right would also go back in the browser */}
        <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="touch-pan-y touch-pinch-zoom">
          {groups.map((group) => (
            // The one category keeps its heading and arrows in place, and with them the focus
            <section key={chosen ? 'chosen' : group.slug} aria-labelledby={`category-${group.slug}`} className="mb-8 md:mb-10">
              <div className="flex items-center gap-2 sm:mb-4">
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                  <h2 ref={headingRef} tabIndex={-1} id={`category-${group.slug}`} className="text-[min(2rem,18vw)] leading-none font-extrabold wrap-break-word outline-none">{group.name}</h2>
                  <p className="text-base text-ink-soft">{group.dishes.length} {group.dishes.length === 1 ? 'dish' : 'dishes'}</p>
                </div>
                {chosen && <Arrow icon={ChevronLeft} label="Previous" to={before} onChoose={choose} />}
                {chosen && <Arrow icon={ChevronRight} label="Next" to={after} onChoose={choose} />}
              </div>
              <ul key={group.slug} className={GRID}>
                {group.dishes.map((dish, index) => <DishCard key={dish.id} dish={dish} index={index} slide={chosen ? slide : ''} onOpen={(opening, image) => setOpened({ dish: opening, image })} />)}
              </ul>
              {after && <button type="button" onClick={goOn} className={`${buttonClass()} mt-6 cursor-pointer`}>Next: {after.name} <ChevronRight aria-hidden="true" strokeWidth={3} className="size-5 shrink-0" /></button>}
            </section>
          ))}
        </div>
        </div>
        {data && wide && <OrderPanel dishes={data} />}
      </div>
      {data && <CartBar dishes={data} />}
      {opened && <DishPopup dish={opened.dish} dishes={data} getImage={() => opened.image} onClose={() => setOpened(null)} />}
    </>
  );
}
