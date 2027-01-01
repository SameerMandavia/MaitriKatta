import { Minus, Plus, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ConsentBox from '../components/ConsentBox.jsx';
import { DishPlate } from '../components/DishPlate.jsx';
import Field from '../components/Field.jsx';
import VegMark from '../components/VegMark.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';
import { loadAll } from '../lib/menu.js';
import { searchDishes } from '../lib/search.js';
import { LINK } from './buttons.js';
import FormDialog from './FormDialog.jsx';
import NewTotal from './NewTotal.jsx';

const PAUSE_MS = 250; // after the last tap, before the server is asked
const STEP = 'grid size-11 cursor-pointer place-items-center rounded-full hover:bg-peach';

/** `line.touched` is set once it was changed here. The button that was pressed may be gone then, so the focus goes on. */
function Line({ line, onChange }) {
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

function AddDish({ taken, onAdd }) {
  const { data, error, loading, retry } = useApi('/api/dishes', loadAll);
  const [search, setSearch] = useState('');
  const left = data?.filter((dish) => dish.inStock && !taken.includes(dish.id)) ?? [];
  const found = search.trim() ? left.filter((dish) => searchDishes(left, search).dishes.has(dish)) : left;
  return (
    <div>
      <Field
        label="Which dish?"
        type="search"
        autoFocus
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault(); // it must not save the order
          if (search.trim() && found.length) onAdd(found[0]);
        }}
      />
      {loading && <p className="mt-2">Loading the menu…</p>}
      {error && <p role="alert" className="mt-2 font-semibold text-chilli">{error.message} <button type="button" onClick={retry} className={LINK}>Try again</button></p>}
      {data && found.length === 0 && <p className="mt-2">No dish in stock has this name.</p>}
      {found.length > 0 && (
        <ul aria-label="Dishes to add" className="mt-2 max-h-56 overflow-y-auto overscroll-contain rounded-2xl border border-coal/15 p-1">
          {found.map((dish) => (
            <li key={dish.id}>
              <button type="button" onClick={() => onAdd(dish)} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-1.5 text-left font-display leading-tight font-bold hover:bg-peach">
                <span className="min-w-0 wrap-anywhere">{dish.name}</span> <span>{formatPaise(dish.pricePaise)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Takes dishes off an order, or adds some. The server says what it costs then. */
export default function ChangeDishes({ order, version, url, onSaved, onClose }) {
  const [openedWith] = useState(version); // a change by a colleague in the meantime has to be seen first
  const [lines, setLines] = useState(() => order.items.map((item) => ({ ...item, before: item.quantity })));
  const [adding, setAdding] = useState(false);
  const [price, setPrice] = useState({ for: null });
  const { values, formRef, showErrors, field, checkbox } = useForm({ reason: '', returnToStock: false });
  const { busy, failure, run } = useRequest(showErrors);

  const changed = lines.some((line) => line.quantity !== line.before);
  const fewer = lines.some((line) => line.quantity < line.before);
  const items = useMemo(() => lines.filter((line) => line.quantity).map(({ dishId, quantity }) => ({ dishId, quantity })), [lines]);
  const empty = items.length === 0;
  const known = price.for === items ? price : null;

  useEffect(() => {
    if (!changed || empty) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.post(`${url}/dishes/preview`, { items }, { signal: controller.signal }).then(
        ({ totalPaise }) => setPrice({ for: items, totalPaise }),
        (error) => controller.signal.aborted || setPrice({ for: items, problem: Object.values(error.fieldErrors ?? {})[0] ?? error.message }),
      );
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [changed, empty, items, url]);

  const setQuantity = (dishId, quantity) => setLines((old) => old.map((line) => (line.dishId === dishId ? { ...line, quantity, touched: true } : line)));
  const addDish = (dish) => {
    setLines((old) => [...old, { dishId: dish.id, name: dish.name, veg: dish.veg, unitPricePaise: dish.pricePaise, quantity: 1, before: 0, touched: true }]);
    setAdding(false);
  };
  const problem = empty ? 'Leave at least one dish. To take everything off, cancel the order instead.' : known?.problem;

  const submit = async (event) => {
    event.preventDefault();
    const ready = showErrors(values.reason.trim() ? {} : { reason: 'Say why the dishes change.' });
    if (!ready || !changed || known?.totalPaise === undefined) return;
    const body = { items, reason: values.reason, returnToStock: fewer && values.returnToStock, expectedTotalPaise: known.totalPaise, version: openedWith };
    if (await run(() => api.put(`${url}/dishes`, body))) onSaved();
  };

  return (
    <FormDialog title="Change dishes" yes="Save changes" busy={busy || !changed || known?.totalPaise === undefined} failure={failure} formRef={formRef} onSubmit={submit} onClose={onClose}>
      <ul className="divide-y-2 divide-dashed divide-coal/15">
        {lines.map((line) => <Line key={line.dishId} line={line} onChange={(quantity) => setQuantity(line.dishId, quantity)} />)}
      </ul>
      {adding ? <AddDish taken={lines.map((line) => line.dishId)} onAdd={addDish} /> : <button type="button" onClick={() => setAdding(true)} className={LINK}><Plus aria-hidden="true" className="size-5 shrink-0" /> Add a dish</button>}
      <Field label="Reason (the customer will see this)" autoComplete="off" maxLength={300} {...field('reason')} />
      {fewer && <ConsentBox {...checkbox('returnToStock')}>Put what you took off back into stock. Leave this empty if it has run out.</ConsentBox>}
      {problem ? <p role="alert" className="rounded-3xl bg-peach px-5 py-3 font-semibold text-chilli">{problem}</p> : <NewTotal was={order.totalPaise} now={changed ? known?.totalPaise ?? null : order.totalPaise} />}
    </FormDialog>
  );
}
