import { useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PageMeta from '../components/PageMeta.jsx';
import QuantityControl from '../components/QuantityControl.jsx';
import SearchField from '../components/SearchField.jsx';
import VegMark from '../components/VegMark.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDishColours } from '../hooks/useDishColours.js';
import { dishTheme } from '../lib/dishThemes.js';
import { formatPaise } from '../lib/format.js';
import { groupByCategory, loadMenu, matches, photoOf } from '../lib/menu.js';

const CONTROL = 'min-h-12 w-full rounded-full bg-white px-5 text-ink';
const GRID = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3';
const MAX_PRICES = [100, 200, 300];

function DishCard({ dish, colour }) {
  const photoRef = useRef(null);
  return (
    <li
      className="group flex gap-4 rounded-[2rem] p-4"
      style={{ backgroundColor: `color-mix(in srgb, ${colour} 16%, white)` }}
    >
      <img
        ref={photoRef}
        src={photoOf(dish)}
        alt=""
        width="800"
        height="800"
        loading="lazy"
        className={`plate size-24 shrink-0 bg-white transition-transform duration-700 ease-bounce group-hover:scale-110 group-hover:rotate-45 sm:size-30 ${dish.inStock ? '' : 'grayscale'}`}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="flex items-start justify-between gap-2 text-xl leading-tight font-bold">
          {dish.name}
          <VegMark veg={dish.veg} />
        </h3>
        <p className="mt-1 mb-3 text-base leading-snug">{dish.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-2xl leading-none font-extrabold">{formatPaise(dish.pricePaise)}</p>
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
      className="group flex w-24 shrink-0 cursor-pointer flex-col items-center rounded-3xl pb-1 text-center font-display leading-tight font-bold sm:w-28"
    >
      <img
        src={photoOf({ imageUrl })}
        alt=""
        width="800"
        height="800"
        className={`plate bg-white transition-all duration-700 ease-bounce ${selected ? 'mb-2 size-24 rotate-[360deg] sm:size-28' : 'my-2 size-20 group-hover:rotate-45 sm:size-24'}`}
      />
      <span className={selected ? 'underline decoration-3 underline-offset-4' : ''}>{name}</span>
    </button>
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

  const groups = (chosen ? [chosen] : categories)
    .map((group) => ({ ...group, dishes: group.dishes.filter((dish) => matches(dish, filters)) }))
    .filter((group) => group.dishes.length > 0);
  const found = groups.reduce((sum, group) => sum + group.dishes.length, 0);

  return (
    <>
      <PageMeta title="Menu" description="Starters, curries, breads, biryani, desserts and drinks. Choose your dishes and pay in cash on delivery." />
      <PageHeader title={chosen?.name ?? 'Menu'}>
        <p className="mt-2 text-xl"><OpenStatus detailed /></p>
        {categories.length > 0 && (
          <div role="group" aria-label="Category" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pt-1 pb-3 sm:-mx-6 sm:gap-4 sm:px-6">
            <CategoryButton name="All" imageUrl="/images/dishes/paneer-butter-masala.jpg" selected={!chosen} onClick={() => setFilter('category', null)} />
            {categories.map(({ slug, name, imageUrl }) => (
              <CategoryButton key={slug} name={name} imageUrl={imageUrl} selected={slug === chosen?.slug} onClick={() => setFilter('category', slug)} />
            ))}
          </div>
        )}
        <div role="search" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="col-span-2 md:col-span-1">
            <SearchField aria-label="Search the menu" placeholder="Search for a dish" value={params.get('q') ?? ''} onChange={(event) => setFilter('q', event.target.value)} className={CONTROL} />
          </div>
          <Dropdown aria-label="Veg or non-veg" options={[['', 'All dishes'], ['veg', 'Veg only'], ['nonveg', 'Non-veg only']]} value={filters.diet} onChange={(event) => setFilter('diet', event.target.value)} className={`${CONTROL} md:w-48`} />
          <Dropdown aria-label="Price" options={[['', 'Any price'], ...MAX_PRICES.map((price) => [price, `Up to ₹${price}`])]} value={filters.maxPrice} onChange={(event) => setFilter('max', event.target.value)} className={`${CONTROL} md:w-44`} />
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-10 text-maroon-deep sm:px-6">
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
        {groups.map((group) => (
          <section key={group.slug} aria-labelledby={`category-${group.slug}`} className="mb-12">
            <h2 id={`category-${group.slug}`} className="mb-5 text-4xl leading-none font-extrabold">{group.name}</h2>
            <ul className={GRID}>
              {group.dishes.map((dish) => <DishCard key={dish.id} dish={dish} colour={dishTheme(group.index).bg} />)}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
