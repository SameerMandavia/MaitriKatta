import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { LINK } from './buttons.js';
import { AddDish, DishLine } from './DishLines.jsx';
import FormDialog from './FormDialog.jsx';
import NewTotal from './NewTotal.jsx';

const PAUSE_MS = 250; // after the last tap, before the server is asked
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
        {lines.map((line) => <DishLine key={line.dishId} line={line} onChange={(quantity) => setQuantity(line.dishId, quantity)} />)}
      </ul>
      {adding ? <AddDish autoFocus taken={lines.map((line) => line.dishId)} onAdd={addDish} /> : <button type="button" onClick={() => setAdding(true)} className={LINK}><Plus aria-hidden="true" className="size-5 shrink-0" /> Add a dish</button>}
      <Field label="Reason (the customer will see this)" autoComplete="off" maxLength={300} {...field('reason')} />
      {fewer && <ConsentBox {...checkbox('returnToStock')}>Put what you took off back into stock. Leave this empty if it has run out.</ConsentBox>}
      {problem ? <p role="alert" className="rounded-3xl bg-peach px-5 py-3 font-semibold text-chilli">{problem}</p> : <NewTotal was={order.totalPaise} now={changed ? known?.totalPaise ?? null : order.totalPaise} />}
    </FormDialog>
  );
}
