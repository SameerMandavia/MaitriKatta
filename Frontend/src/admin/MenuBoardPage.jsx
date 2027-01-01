import { PackagePlus, Plus } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Photo from '../components/Photo.jsx';
import Popup from '../components/Popup.jsx';
import VegMark from '../components/VegMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';
import { loadAll, photoOf } from '../lib/menu.js';
import { isOffice } from '../lib/roles.js';
import { paginate } from '../lib/paginate.js';
import { searchDishes } from '../lib/search.js';
import { CARD, SAVE } from './buttons.js';
import { MenuTabs } from './Tabs.jsx';
import Pages from '../components/Pages.jsx';
import { Failure, Loading, Message } from './parts.jsx';
import Pills from './Pills.jsx';
import { portions, STOCK_STATES, stockState } from './stock.js';
import StockBadge from './StockBadge.jsx';
import Switch from './Switch.jsx';
import Top from './Top.jsx';

const never = () => false;
const SIZE = 20;
const QUICK = [10, 20, 50];
const NAME = 'inline-block py-0.5 font-display text-xl leading-tight font-bold break-words';
const CELL = 'px-2 py-2.5 sm:px-3';

/** The most urgent thing about the stock. Hidden dishes do not count. */
function headline(dishes) {
  if (!dishes) return 'Menu';
  const count = (state) => dishes.filter((dish) => stockState(dish) === state).length;
  const say = (number, what) => `${number} ${number === 1 ? 'dish is' : 'dishes are'} ${what}`;
  if (count('OUT')) return say(count('OUT'), 'sold out');
  if (count('LOW')) return say(count('LOW'), 'running low');
  return dishes.length ? 'Everything is in stock' : 'The menu is empty';
}

function AddStock({ dish, refresh }) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState(null);
  const { busy, failure, run } = useRequest();
  const button = useRef(null);
  const close = useCallback((back) => {
    setOpen(false);
    setQuantity('');
    setError(null);
    if (back) button.current?.focus();
  }, []);
  const submit = async (event) => {
    event.preventDefault();
    const change = portions(quantity);
    setError(change > 0 ? null : 'Enter how many portions.');
    if (!(change > 0) || !(await run(() => api.post(`/api/admin/dishes/${dish.id}/stock`, { type: 'RESTOCK', change })))) return;
    close(true);
    await refresh();
  };
  const id = `stock-${dish.id}`;
  return (
    <>
      <button ref={button} type="button" aria-label={`Add stock: ${dish.name}`} aria-expanded={open} aria-controls={id} onClick={() => (open ? close() : setOpen(true))} className="ml-auto flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full font-display font-bold whitespace-nowrap hover:bg-peach md:px-4 md:ring-2 md:ring-coal/25">
        <PackagePlus aria-hidden="true" className="size-5 shrink-0" /> <span className="max-md:sr-only">Add stock</span>
      </button>
      {open && (
        <Popup anchor={button} onClose={close} id={id} role="group" aria-label={`Add stock: ${dish.name}`} className="w-80">
          <form noValidate onSubmit={submit} className="grid gap-3 p-2">
            <Field label="Portions that arrived" inputMode="numeric" autoFocus autoComplete="off" maxLength={6} value={quantity} error={error} onChange={(event) => setQuantity(event.target.value)} />
            <div className="flex gap-2">
              {QUICK.map((number) => (
                <button key={number} type="button" onClick={() => setQuantity(String(number))} className="min-h-11 flex-1 cursor-pointer rounded-full bg-peach font-display font-bold hover:bg-apricot">{number}</button>
              ))}
            </div>
            <Failure>{failure}</Failure>
            <button type="submit" aria-disabled={busy} className={SAVE}>Add</button>
          </form>
        </Popup>
      )}
    </>
  );
}

function DishRow({ dish, office, refresh }) {
  const { busy, failure, run } = useRequest();
  const state = stockState(dish);
  const show = async (active) => {
    if (await run(() => api.patch(`/api/admin/dishes/${dish.id}/active`, { active }))) await refresh();
  };
  return (
    <tr className="border-t border-coal/12">
      <th scope="row" className={`${CELL} text-left font-normal`}>
        <div className="flex items-center gap-3">
          <Photo url={photoOf(dish)} sizes="4rem" loading="lazy" className={`plate size-14 shrink-0 border-[3px]! bg-white max-sm:size-12 ${['OUT', 'HIDDEN'].includes(state) ? 'grayscale' : ''}`} />
          <div className="min-w-0">
            {office ? <Link to={`/admin/menu/${dish.id}`} className={`${NAME} underline-offset-4 hover:underline`}>{dish.name}</Link> : <span className={NAME}>{dish.name}</span>}
            <p className="flex flex-wrap items-center gap-x-2 leading-snug">
              <VegMark veg={dish.veg} />
              <span className="md:hidden">{formatPaise(dish.pricePaise)}, {dish.stockQuantity} left</span>
              {dish.popular && <span className="text-ink-soft max-md:hidden">Popular</span>}
              {state !== 'OK' && <StockBadge dish={dish} className="md:hidden" />}
            </p>
            {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
          </div>
        </div>
      </th>
      <td className={`${CELL} font-display text-xl font-bold max-md:hidden`}>{formatPaise(dish.pricePaise)}</td>
      <td className={`${CELL} max-md:hidden`}>
        <span className="flex items-center gap-3">
          <strong key={dish.stockQuantity} className="bump min-w-10 font-display text-2xl leading-none font-extrabold">{dish.stockQuantity}</strong>
          <StockBadge dish={dish} />
        </span>
      </td>
      <td className={CELL}><Switch on={dish.active} busy={busy} onChange={show} aria-label={`On the menu: ${dish.name}`} /></td>
      <td className={CELL}><AddStock dish={dish} refresh={refresh} /></td>
    </tr>
  );
}

export default function MenuBoardPage() {
  const office = isOffice(useAuth().user);
  const message = useLocation().state?.message;
  const { data: dishes, error, loading, refresh } = useLive('/api/admin/dishes', never, loadAll);
  const { data: categoryPage, error: categoryError, refresh: refreshCategories } = useLive('/api/admin/categories');
  const [show, setShow] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const problem = error ?? categoryError;

  const words = search.trim();
  const named = searchDishes(dishes ?? [], words).dishes;
  const shown = dishes?.filter((dish) => (!show || stockState(dish) === show) && named.has(dish)) ?? [];
  const filtering = Boolean(show || words);
  const count = (state) => dishes?.filter((dish) => stockState(dish) === state).length ?? 0;
  const groups = (categoryPage?.items ?? [])
    .map((category) => ({ category, dishes: shown.filter((dish) => dish.category.id === category.id) }))
    .filter((group) => !filtering || group.dishes.length > 0);
  const part = paginate(groups.flatMap((group) => group.dishes), page, SIZE);
  const onPage = new Set(part.items);
  let before = 0;
  const visible = groups.filter((group) => {
    before += group.dishes.length;
    // A category without dishes stays with the dishes before it
    return group.dishes.length ? group.dishes.some((dish) => onPage.has(dish)) : Math.floor(Math.max(0, before - 1) / SIZE) === part.page;
  });

  return (
    <>
      <PageMeta title="Menu and stock" description="Dishes, prices and stock." />
      <Top title={headline(dishes)} actions={office && <ButtonLink to="/admin/menu/new"><Plus aria-hidden="true" /> Add a dish</ButtonLink>}>
        {office && <MenuTabs />}
        <Message>{message}</Message>
        <div role="search" className={`${CARD} mb-5 flex flex-wrap items-end justify-between gap-4 p-5`}>
          <Pills
            label="Stock"
            value={show}
            onChange={(next) => { setShow(next); setPage(0); }}
            options={[['', `All ${dishes?.length ?? ''}`], ...Object.entries(STOCK_STATES).map(([state, { label }]) => [state, `${label} ${count(state)}`])]}
          />
          <div className="w-full lg:w-80"><Field label="Find a dish" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} /></div>
        </div>
        {problem && <div className="mb-6"><ErrorNotice message={dishes ? `${problem.message} The stock below may be out of date.` : problem.message} onRetry={() => { refresh(); refreshCategories(); }} /></div>}
        {loading && <Loading />}
        {dishes && categoryPage && groups.length === 0 && (
          <p className="py-10 text-center text-xl">{filtering ? 'No dish matches.' : 'Start by adding a category, then add dishes to it.'}</p>
        )}
        {dishes && groups.length > 0 && (
          <div>
          <div className={`${CARD} overflow-hidden`}>
            <table className="w-full">
              <caption className="sr-only">Dishes and their stock</caption>
              <thead className="font-display max-md:sr-only">
                <tr className="text-left text-ink-soft">
                  <th scope="col" className={CELL}>Dish</th>
                  <th scope="col" className={CELL}>Price</th>
                  <th scope="col" className={CELL}>Stock</th>
                  <th scope="col" className={CELL}>On the menu</th>
                  <th scope="col" className={CELL}><span className="sr-only">Add stock</span></th>
                </tr>
              </thead>
              {visible.map(({ category, dishes: own }) => (
                <tbody key={category.id}>
                  <tr className="border-t border-coal/12 bg-linen">
                    <th scope="rowgroup" colSpan={5} className="px-4 py-2 text-left font-normal">
                      <h2 className="text-xl leading-tight font-extrabold">{category.name}</h2>
                      {!category.active && <p className="font-semibold">This category is hidden, so customers see none of its dishes.</p>}
                      {own.length === 0 && (
                        <p>No dishes yet. {office && <Link to={`/admin/menu/new?category=${category.id}`} className="font-bold underline underline-offset-4">Add the first one</Link>}</p>
                      )}
                    </th>
                  </tr>
                  {own.filter((dish) => onPage.has(dish)).map((dish) => <DishRow key={dish.id} dish={dish} office={office} refresh={refresh} />)}
                </tbody>
              ))}
            </table>
          </div>
          <Pages data={part} noun="dish" plural="dishes" onChange={setPage} />
          </div>
        )}
      </Top>
    </>
  );
}
