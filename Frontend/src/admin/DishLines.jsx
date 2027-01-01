import { Minus, Plus, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { DishPlate } from '../components/DishPlate.jsx';
import Field from '../components/Field.jsx';
import VegMark from '../components/VegMark.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatPaise } from '../lib/format.js';
import { loadAll } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';
import { LINK } from './buttons.js';

const STEP = 'grid size-11 cursor-pointer place-items-center rounded-full hover:bg-peach';

/** `line.touched` is set once it was changed here. The button that was pressed may be gone then, so the focus goes on. */
export function DishLine({ line, onChange }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <DishPlate dish={line} className="size-14" />
      <div className="min-w-0 flex-1">
        <p className={`font-display text-xl leading-tight font-bold wrap-anywhere ${line.quantity ? '' : 'line-through'}`}>{line.name} <VegMark veg={line.veg} className="ml-1 inline-grid align-middle" /></p>
        <p className="text-base leading-snug">{line.quantity ? `${formatPaise(line.unitPricePaise)} each` : 'Taken off the order'}</p>
      </div>
      {line.quantity ? (
        <div role="group" aria-label={`Quantity of ${line.name}`} className="flex shrink-0 items-center rounded-full border-2 border-coal">
          <button type="button" aria-label={`One less ${line.name}`} onClick={() => onChange(line.quantity - 1)} className={STEP}><Minus aria-hidden="true" className="size-5" /></button>
          <span aria-live="polite" className="min-w-6 text-center font-display text-xl leading-none font-bold">{line.quantity}</span>
          <button type="button" autoFocus={line.touched} aria-label={`One more ${line.name}`} onClick={() => onChange(line.quantity + 1)} className={STEP}><Plus aria-hidden="true" className="size-5" /></button>
        </div>
      ) : (
        <button type="button" autoFocus aria-label={`Put back ${line.name}`} onClick={() => onChange(line.before || 1)} className={`${LINK} shrink-0`}><Undo2 aria-hidden="true" className="size-5 shrink-0" /> Put back</button>
      )}
    </li>
  );
}

/** Finds a dish to add. `taken` are the ids of those that are already there. `soldOutToo` offers dishes that are out of stock. */
export function AddDish({ taken, onAdd, autoFocus = false, soldOutToo = false }) {
  const { data, error, loading, retry } = useApi('/api/dishes', loadAll);
  const [search, setSearch] = useState('');
  const left = data?.filter((dish) => (soldOutToo || dish.inStock) && !taken.includes(dish.id)) ?? [];
  const found = search.trim() ? left.filter((dish) => searchDishes(left, search).dishes.has(dish)) : left;
  const add = (dish) => {
    setSearch('');
    onAdd(dish);
  };
  return (
    <div>
      <Field
        label="Which dish?"
        type="search"
        autoFocus={autoFocus}
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault(); // it must not save the order
          if (search.trim() && found.length) add(found[0]);
        }}
      />
      {loading && <p className="mt-2">Loading the menu…</p>}
      {error && <p role="alert" className="mt-2 font-semibold text-chilli">{error.message} <button type="button" onClick={retry} className={LINK}>Try again</button></p>}
      {data && found.length === 0 && <p className="mt-2">No {soldOutToo ? 'other dish' : 'dish in stock'} has this name.</p>}
      {found.length > 0 && (
        <ul aria-label="Dishes to add" className="mt-2 max-h-56 overflow-y-auto overscroll-contain rounded-2xl border border-coal/15 p-1">
          {found.map((dish) => (
            <li key={dish.id}>
              <button type="button" onClick={() => add(dish)} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-1.5 text-left font-display leading-tight font-bold hover:bg-peach">
                <span className="min-w-0 wrap-anywhere">{dish.name}</span> <span>{formatPaise(dish.pricePaise)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
