import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import CartBar from '../components/CartBar.jsx';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import SearchField from '../components/SearchField.jsx';
import VegMark from '../components/VegMark.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDishColours } from '../hooks/useDishColours.js';
import { dishTheme } from '../lib/dishThemes.js';
import { formatPaise } from '../lib/format.js';
import { groupByCategory, loadMenu, matches, photoOf } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';

const CONTROL = 'min-h-12 w-full rounded-full bg-white px-5 text-ink';
const GRID = 'grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3';
const MAX_PRICES = [100, 200, 300];

function DishCard({ dish, colour }) {
  const photoRef = useRef(null);
  return (
    // On phones the plate is on the right, with the button on its rim
    <li
      className="group grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[1fr_auto] gap-x-3 rounded-[2rem] p-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-4"
      style={{ backgroundColor: `color-mix(in srgb, ${colour} 16%, white)` }}
    >
      <Photo
        ref={photoRef}
        url={photoOf(dish)}
        sizes="7.5rem"
        loading="lazy"
        className={`plate size-24 justify-self-center bg-white transition-transform duration-700 ease-bounce group-hover:scale-110 group-hover:rotate-45 max-sm:col-start-2 max-sm:row-start-1 sm:row-span-2 sm:size-30 ${dish.inStock ? '' : 'grayscale'}`}
      />
      <div className="min-w-0 max-sm:col-start-1 max-sm:row-start-1">
        <h3 className="flex items-start justify-between gap-2 text-xl leading-tight font-bold wrap-anywhere">
          {dish.name}
          <VegMark veg={dish.veg} />
        </h3>
        <p className="mt-1 mb-2 text-base leading-snug sm:mb-3">{dish.description}</p>
      </div>
      <div className="contents flex-wrap items-center justify-between gap-2 sm:flex">
        <p className="self-center font-display text-2xl leading-none font-extrabold">{formatPaise(dish.pricePaise)}</p>
        <div className="relative justify-self-center max-sm:-mt-4">
          <QuantityControl dish={dish} getImage={() => photoRef.current} />
        </div>
      </div>
    </li>
  );
}

function CategoryButton({ name, imageUrl, selected, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`group flex shrink-0 cursor-pointer items-center font-display font-bold max-md:gap-2 max-md:rounded-full max-md:p-1 max-md:pr-4 max-md:whitespace-nowrap md:w-28 md:flex-col md:rounded-3xl md:pb-1 md:text-center md:leading-tight ${selected ? 'max-md:bg-(--dish-ink) max-md:text-(--dish-bg)' : ''}`}
    >
      <Photo
        url={photoOf({ imageUrl })}
        sizes="(min-width: 48rem) 7rem, 2.5rem"
        className={`plate bg-white transition-all duration-700 ease-bounce max-md:size-10 max-md:border-[3px]! ${selected ? 'rotate-[360deg] md:mb-2 md:size-28' : 'md:my-2 md:size-24 md:group-hover:rotate-45'}`}
      />
      <span className={selected ? 'decoration-3 underline-offset-4 md:underline' : ''}>{name}</span>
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

/** The categories. On phones the row stays under the navigation, with a way back to the search. */
function Categories({ categories, chosen, loading, searchRef, onChoose }) {
  const searchGone = useGone(searchRef);
  if (!loading && categories.length === 0) return null;
  return (
    <div data-categories className="dish-colours z-30 max-md:sticky max-md:top-[calc(4rem-1px)] md:pb-3">
      <div className="mx-auto flex max-w-7xl items-center md:px-2">
        {searchGone && (
          <button
            type="button"
            aria-label="Go to the search"
            onClick={() => searchRef.current.querySelector('input').focus()}
            className="ml-3 grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-maroon-deep md:hidden"
          >
            <Search aria-hidden="true" className="size-5" />
          </button>
        )}
        <div role="group" aria-label="Category" aria-busy={loading} className="flex min-w-0 flex-1 items-start gap-1 overflow-x-auto px-3 py-2 max-md:[scrollbar-width:none] md:min-h-46 md:gap-4 md:px-4">
          {loading && Array.from({ length: 7 }, (_, i) => <span key={i} aria-hidden="true" className="h-12 w-32 shrink-0 animate-pulse rounded-full bg-white/35 md:my-2 md:size-24" />)}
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
  const { data, error, loading, retry } = useApi('/api/dishes', loadMenu);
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
      <PageHeader title={chosen?.name ?? 'Menu'} className="pb-3" aside={<p className="min-h-7 text-xl"><OpenStatus detailed /></p>}>
        <div ref={searchRef} role="search" className="mt-4 md:mt-6 grid grid-cols-2 gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="col-span-2 md:col-span-1">
            <SearchField aria-label="Search the menu" placeholder="Search for a dish" value={params.get('q') ?? ''} onChange={(event) => setFilter('q', event.target.value)} className={CONTROL} />
          </div>
          <Dropdown aria-label="Veg or non-veg" options={[['', 'All dishes'], ['veg', 'Veg only'], ['nonveg', 'Non-veg only']]} value={filters.diet} onChange={(event) => setFilter('diet', event.target.value)} className={`${CONTROL} md:w-48`} />
          <Dropdown aria-label="Price" options={[['', 'Any price'], ...MAX_PRICES.map((price) => [price, `Up to ₹${price}`])]} value={filters.maxPrice} onChange={(event) => setFilter('max', event.target.value)} className={`${CONTROL} md:w-44`} />
        </div>
      </PageHeader>
      <Categories categories={categories} chosen={chosen} loading={loading} searchRef={searchRef} onChoose={choose} />

      <div ref={listRef} className="mx-auto max-w-7xl px-4 pt-6 pb-10 text-maroon-deep sm:px-6 md:pt-10">
        {error && <ErrorNotice message={error.message} onRetry={retry} />}
        {loading && (
          <ul aria-busy="true" aria-label="Loading the menu" className={GRID}>
            {Array.from({ length: 9 }, (_, i) => <li key={i} className="h-40 animate-pulse rounded-[2rem] bg-turmeric-soft" />)}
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
          <section key={group.slug} aria-labelledby={`category-${group.slug}`} className="mb-9 md:mb-12">
            <h2 id={`category-${group.slug}`} className="mb-3 text-[min(2.25rem,18vw)] wrap-break-word md:mb-5 leading-none font-extrabold">{group.name}</h2>
            <ul className={GRID}>
              {group.dishes.map((dish) => <DishCard key={dish.id} dish={dish} colour={dishTheme(group.index).bg} />)}
            </ul>
          </section>
        ))}
      </div>
      {data && <CartBar dishes={data} />}
    </>
  );
}
