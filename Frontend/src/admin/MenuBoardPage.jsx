import { Eye, EyeOff, History, LayoutList, PackagePlus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import VegMark from '../components/VegMark.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';
import Photo from '../components/Photo.jsx';
import { loadMenu, photoOf } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';
import { Band, Body } from './Band.jsx';
import { SOLID } from './buttons.js';
import Pills from './Pills.jsx';
import { portions, STOCK_STATES, stockState } from './stock.js';

const never = () => false;
const LINK = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 py-1 font-display font-bold underline underline-offset-4';
const QUICK = [10, 20, 50];

/** The most urgent thing about the stock. Hidden dishes do not count. */
function headline(dishes) {
  if (!dishes) return ['Menu', 'OK'];
  const count = (state) => dishes.filter((dish) => stockState(dish) === state).length;
  const say = (number, what) => `${number} ${number === 1 ? 'dish is' : 'dishes are'} ${what}`;
  if (count('OUT')) return [say(count('OUT'), 'sold out'), 'OUT'];
  if (count('LOW')) return [say(count('LOW'), 'running low'), 'LOW'];
  return [dishes.length ? 'Everything is in stock' : 'The menu is empty', 'OK'];
}

function AddStock({ dish, run, busy, onDone }) {
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState(null);
  const submit = async (event) => {
    event.preventDefault();
    const change = portions(quantity);
    setError(change > 0 ? null : 'Enter how many portions.');
    if (change > 0) await run(() => api.post(`/api/admin/dishes/${dish.id}/stock`, { type: 'RESTOCK', change }), onDone);
  };
  return (
    <form noValidate onSubmit={submit} className="mt-3 rounded-3xl bg-white p-4 text-maroon-deep">
      <Field label="Portions that arrived" inputMode="numeric" autoFocus autoComplete="off" maxLength={6} value={quantity} error={error} onChange={(event) => setQuantity(event.target.value)} />
      <div className="mt-2 flex gap-2">
        {QUICK.map((number) => (
          <button key={number} type="button" onClick={() => setQuantity(String(number))} className="min-h-10 flex-1 cursor-pointer rounded-full bg-turmeric-soft font-display font-bold hover:bg-turmeric">{number}</button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <button type="submit" aria-disabled={busy} className={`${SOLID} bg-maroon! text-white!`}>Add</button>
        <button type="button" onClick={onDone} className={LINK}>Close</button>
      </div>
    </form>
  );
}

function DishTile({ dish, refresh }) {
  const [adding, setAdding] = useState(false);
  const { busy, failure, run } = useRequest();
  const state = stockState(dish);
  const { theme, label } = STOCK_STATES[state];
  const change = async (request, onDone) => {
    if (!(await run(request))) return;
    await refresh();
    onDone?.();
  };
  return (
    <li style={{ backgroundColor: theme.bg, color: theme.ink }} className="flex flex-col rounded-[2rem] px-5 pb-5 transition-colors duration-700">
      <div className="flex items-end justify-between gap-3">
        <Photo url={photoOf(dish)} sizes="7rem" loading="lazy" className={`plate -mt-8 size-28 bg-white ${['OUT', 'HIDDEN'].includes(state) ? 'grayscale' : ''}`} />
        <p className="pt-4 text-right font-display leading-none font-bold">
          <span key={dish.stockQuantity} className="bump block text-5xl font-extrabold">{dish.stockQuantity}</span>
          {label}
        </p>
      </div>
      <h3 className="mt-3 text-2xl leading-tight font-bold">
        <Link to={`/admin/menu/${dish.id}`} className="-my-1 inline-block py-2 underline underline-offset-4">{dish.name}</Link>
      </h3>
      <p className="mt-1 flex items-center gap-2 text-xl font-semibold"><VegMark veg={dish.veg} /> {formatPaise(dish.pricePaise)}{dish.popular && ', popular'}</p>
      {failure && <p role="alert" className="mt-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{failure}</p>}
      {adding ? (
        <AddStock dish={dish} run={change} busy={busy} onDone={() => setAdding(false)} />
      ) : (
        <div className="mt-auto flex flex-wrap justify-between gap-x-4 pt-3">
          <button type="button" aria-label={`Add stock: ${dish.name}`} onClick={() => setAdding(true)} className={LINK}><PackagePlus aria-hidden="true" className="size-5" /> Add stock</button>
          <button
            type="button"
            aria-label={`${dish.active ? 'Hide' : 'Show'}: ${dish.name}`}
            aria-disabled={busy}
            onClick={() => change(() => api.patch(`/api/admin/dishes/${dish.id}/active`, { active: !dish.active }))}
            className={LINK}
          >
            {dish.active ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />} {dish.active ? 'Hide' : 'Show'}
          </button>
        </div>
      )}
    </li>
  );
}

export default function MenuBoardPage() {
  const message = useLocation().state?.message;
  const { data: dishes, error, loading, refresh } = useLive('/api/admin/dishes', never, loadMenu);
  const { data: categoryPage, error: categoryError, refresh: refreshCategories } = useLive('/api/admin/categories');
  const [show, setShow] = useState('');
  const [search, setSearch] = useState('');
  const [title, mood] = headline(dishes);
  const problem = error ?? categoryError;

  const words = search.trim();
  const named = searchDishes(dishes ?? [], words).dishes;
  const shown = dishes?.filter((dish) => (!show || stockState(dish) === show) && named.has(dish)) ?? [];
  const filtering = Boolean(show || words);
  const count = (state) => dishes?.filter((dish) => stockState(dish) === state).length ?? 0;
  const groups = (categoryPage?.items ?? [])
    .map((category) => ({ category, dishes: shown.filter((dish) => dish.category.id === category.id) }))
    .filter((group) => !filtering || group.dishes.length > 0);

  return (
    <>
      <PageMeta title="Menu and stock" description="Dishes, prices and stock." />
      <Band theme={STOCK_STATES[mood].theme}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">{title}</h1>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/admin/menu/new" variant="light"><Plus aria-hidden="true" /> Add a dish</ButtonLink>
            <ButtonLink to="/admin/menu/categories" variant="outline"><LayoutList aria-hidden="true" className="size-5 shrink-0" /> Categories</ButtonLink>
            <ButtonLink to="/admin/menu/stock" variant="outline"><History aria-hidden="true" className="size-5 shrink-0" /> Stock history</ButtonLink>
          </div>
        </div>
        <div role="search" className="mt-7 grid items-end gap-5 lg:grid-cols-[1fr_24rem]">
          <Pills
            label="Stock"
            value={show}
            onChange={setShow}
            options={[['', `All ${dishes?.length ?? ''}`], ...Object.entries(STOCK_STATES).map(([state, { label }]) => [state, `${label} ${count(state)}`])]}
          />
          <Field label="Find a dish" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </Band>
      <Body>
        {message && <p role="status" className="mb-6 rounded-3xl bg-turmeric-soft px-5 py-3 text-xl font-semibold">{message}</p>}
        {problem && <div className="mb-6"><ErrorNotice message={dishes ? `${problem.message} The stock below may be out of date.` : problem.message} onRetry={() => { refresh(); refreshCategories(); }} /></div>}
        {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
        {dishes && categoryPage && groups.length === 0 && (
          <p className="py-10 text-center text-xl">{filtering ? 'No dish matches.' : 'Start by adding a category, then add dishes to it.'}</p>
        )}
        {dishes && groups.map(({ category, dishes: own }) => (
          <section key={category.id} aria-labelledby={`category-${category.id}`} className="mb-12">
            <h2 id={`category-${category.id}`} className="border-b-3 border-dashed border-maroon-deep/40 pb-2 text-4xl leading-none font-extrabold">
              {category.name}
            </h2>
            {!category.active && <p className="mt-2 font-semibold">This category is hidden, so customers see none of its dishes.</p>}
            {own.length === 0 && (
              <p className="mt-3">No dishes yet. <Link to={`/admin/menu/new?category=${category.id}`} className="font-bold underline underline-offset-4">Add the first one</Link></p>
            )}
            <ul className="mt-14 grid has-[form]:items-start gap-x-5 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {own.map((dish) => <DishTile key={dish.id} dish={dish} refresh={refresh} />)}
            </ul>
          </section>
        ))}
      </Body>
    </>
  );
}
