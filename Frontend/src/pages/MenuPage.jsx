import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import CartBar from '../components/CartBar.jsx';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import OrderPanel from '../components/OrderPanel.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import SearchField from '../components/SearchField.jsx';
import VegMark from '../components/VegMark.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDishColours } from '../hooks/useDishColours.js';
import { useWide } from '../hooks/useWide.js';
import { dishTheme } from '../lib/dishThemes.js';
import { formatPaise } from '../lib/format.js';
import { groupByCategory, loadAll, matches, photoOf } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';

const CONTROL = 'min-h-12 w-full rounded-full bg-white px-5 text-ink';
const GRID = 'grid sm:gap-4 md:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))]';
const CARD = 'grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-4 border-b border-maroon-deep/15 py-5 sm:rounded-3xl sm:border sm:p-5';
const MAX_PRICES = [100, 200, 300];
const DIETS = [['veg', 'Veg', true], ['nonveg', 'Non-veg', false]];

function DishCard({ dish }) {
  const photoRef = useRef(null);
  return (
    <li className={`group ${CARD}`}>
      <div className="flex min-w-0 flex-col">
        <h3 className="flex items-start gap-2 text-xl leading-tight font-bold wrap-anywhere">
          <VegMark veg={dish.veg} />
          {dish.name}
        </h3>
        <p className="mt-1.5 mb-3 text-base leading-snug text-ink-soft">{dish.description}</p>
        <p className="mt-auto font-display text-2xl leading-none font-extrabold">{formatPaise(dish.pricePaise)}</p>
      </div>
      <div className="flex flex-col items-center gap-2.5">
        <Photo
          ref={photoRef}
          url={photoOf(dish)}
          sizes="7.5rem"
          loading="lazy"
          className={`plate size-28 bg-white transition-transform duration-700 ease-bounce group-hover:scale-105 group-hover:rotate-45 sm:size-30 ${dish.inStock ? '' : 'grayscale'}`}
        />
        <QuantityControl cartShown dish={dish} getImage={() => photoRef.current} />
      </div>
    </li>
  );
}

/** Veg, non-veg, or both when neither is pressed. */
function DietButtons({ diet, onChange }) {
  return (
    <div role="group" aria-label="Veg or non-veg" className="flex gap-2">
      {DIETS.map(([value, label, veg]) => {
        const on = diet === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? null : value)}
            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-4 font-display font-bold whitespace-nowrap transition-colors duration-200 ${on ? 'bg-maroon-deep text-white' : 'bg-white text-maroon-deep hover:bg-cream'}`}
          >
            <span aria-hidden="true" className="contents"><VegMark veg={veg} /></span>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function CategoryButton({ name, imageUrl, selected, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full p-1 pr-4 font-display font-bold whitespace-nowrap transition-colors duration-300 ${selected ? 'bg-(--dish-ink) text-(--dish-bg)' : 'hover:bg-black/10'}`}
    >
      <Photo url={photoOf({ imageUrl })} sizes="2.5rem" className={`plate size-10 border-[3px]! bg-white transition-transform duration-700 ease-bounce ${selected ? 'rotate-[360deg]' : ''}`} />
      {name}
    </button>
  );
}

/** Whether the element has scrolled away under the navigation. */
function useGone(ref) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver(([entry]) => setGone(!entry.isIntersecting), { rootMargin: '-64px 0px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return gone;
}

/** The categories. The row stays under the navigation, with a way back to the search. */
function Categories({ categories, chosen, loading, searchRef, onChoose }) {
  const searchGone = useGone(searchRef);
  if (!loading && categories.length === 0) return null;
  return (
    <div data-categories className="dish-colours sticky top-[calc(var(--nav)-1px)] z-30">
      <div className="mx-auto flex max-w-7xl items-center">
        {searchGone && (
          <button
            type="button"
            aria-label="Go to the search"
            onClick={() => searchRef.current.querySelector('input').focus()}
            className="ml-3 grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-maroon-deep sm:ml-6"
          >
            <Search aria-hidden="true" className="size-5" />
          </button>
        )}
        <div role="group" aria-label="Category" aria-busy={loading} className="flex min-h-(--categories) min-w-0 flex-1 items-center gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:gap-2 sm:px-5">
          {loading && Array.from({ length: 7 }, (_, i) => <span key={i} aria-hidden="true" className="h-12 w-32 shrink-0 animate-pulse rounded-full bg-white/35" />)}
          {categories.length > 0 && <CategoryButton name="All" imageUrl="/images/dishes/paneer-butter-masala.jpg" selected={!chosen} onClick={() => onChoose(null, searchGone)} />}
          {categories.map(({ slug, name, imageUrl }) => (
            <CategoryButton key={slug} name={name} imageUrl={imageUrl} selected={slug === chosen?.slug} onClick={() => onChoose(slug, searchGone)} />
          ))}
        </div>
      </div>
    </div>
  );
}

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
  const chosen = categories.find(({ slug }) => slug === params.get('category'));
  useDishColours(dishTheme(chosen ? chosen.index : 1));

  const searchRef = useRef(null);
  const listRef = useRef(null);
  const jump = useRef(false);
  const choose = (slug, scrolled) => {
    jump.current = scrolled; // the chosen dishes start higher up the page
    setFilter('category', slug);
  };
  useEffect(() => {
    if (jump.current) listRef.current.scrollIntoView();
    jump.current = false;
  }, [chosen]);

  const { dishes: named, guessed } = useMemo(() => searchDishes(data ?? [], filters.search), [data, filters.search]);
  const groups = (chosen ? [chosen] : categories)
    .map((group) => ({ ...group, dishes: group.dishes.filter((dish) => named.has(dish) && matches(dish, filters)) }))
    .filter((group) => group.dishes.length > 0);
  const found = groups.reduce((sum, group) => sum + group.dishes.length, 0);

  return (
    <>
      <PageMeta title="Menu" description="Starters, curries, breads, biryani, desserts and drinks. Choose your dishes and pay in cash on delivery." />
      <header className="dish-colours">
        <div ref={searchRef} role="search" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-4 pt-3 pb-2 sm:px-6 lg:pt-5">
          <h1 className="text-4xl leading-none font-extrabold tracking-tight wrap-break-word sm:text-5xl">{chosen?.name ?? 'Menu'}</h1>
          {status && !status.open && <p className="text-xl leading-tight max-lg:w-full lg:order-1"><OpenStatus detailed /></p>}
          <div className="max-lg:ml-auto"><DietButtons diet={filters.diet} onChange={(diet) => setFilter('diet', diet)} /></div>
          <div className="flex min-w-0 flex-[1_1_18rem] gap-2 sm:gap-5">
            <div className="min-w-0 flex-1">
              <SearchField aria-label="Search the menu" placeholder="Find a dish" value={params.get('q') ?? ''} onChange={(event) => setFilter('q', event.target.value)} className={CONTROL} />
            </div>
            <Dropdown aria-label="Price" options={[['', 'Any price'], ...MAX_PRICES.map((price) => [price, `Up to ₹${price}`])]} value={filters.maxPrice} onChange={(event) => setFilter('max', event.target.value)} className={`${CONTROL} w-36! shrink-0 px-4! sm:w-40!`} />
          </div>
        </div>
      </header>
      <Categories categories={categories} chosen={chosen} loading={loading} searchRef={searchRef} onChoose={choose} />

      <div className="mx-auto flex max-w-7xl gap-8 px-4 pt-6 pb-10 text-maroon-deep sm:px-6 md:pt-8">
        <div ref={listRef} className="min-w-0 flex-1">
        {error && <ErrorNotice message={error.message} onRetry={retry} />}
        {loading && (
          <ul aria-busy="true" aria-label="Loading the menu" className={GRID}>
            {Array.from({ length: 9 }, (_, i) => <li key={i} className="h-48 animate-pulse rounded-3xl bg-turmeric-soft max-sm:mb-3" />)}
          </ul>
        )}
        <p role="status" className="sr-only">{data && `${found} ${found === 1 ? 'dish' : 'dishes'} shown`}</p>
        {data && found === 0 && (
          <div className="py-10 text-center">
            <h2 className="text-3xl font-extrabold">{data.length ? 'No dish matches' : 'The menu is being prepared'}</h2>
            <p className="mt-2 mb-6 text-xl">{data.length ? 'Try another word, or clear the filters.' : 'Please look in again soon.'}</p>
            {data.length > 0 && (
              <button type="button" onClick={() => setParams({}, { replace: true })} className={`${buttonClass()} cursor-pointer`}>Clear filters</button>
            )}
          </div>
        )}
        {guessed && found > 0 && <p className="mb-6 text-xl">We have no “{filters.search}”. Did you mean one of these?</p>}
        {groups.map((group) => (
          <section key={group.slug} aria-labelledby={`category-${group.slug}`} className="mb-8 md:mb-10">
            <h2 id={`category-${group.slug}`} className="text-[min(2rem,18vw)] leading-none font-extrabold wrap-break-word sm:mb-4">{group.name}</h2>
            <ul className={GRID}>
              {group.dishes.map((dish) => <DishCard key={dish.id} dish={dish} />)}
            </ul>
          </section>
        ))}
        </div>
        {data && wide && <OrderPanel dishes={data} />}
      </div>
      {data && <CartBar dishes={data} />}
    </>
  );
}
