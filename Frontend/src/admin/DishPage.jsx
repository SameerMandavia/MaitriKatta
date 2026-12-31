import { PackagePlus, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import VegMark from '../components/VegMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { usePhoto } from '../hooks/usePhoto.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/format.js';
import { photoOf } from '../lib/menu.js';
import { paise, rupees } from '../lib/money.js';
import { Band, Body } from './Band.jsx';
import { SAVE } from './buttons.js';
import { BackLink, DeleteBox, Failure, Loading, PhotoButton } from './parts.jsx';
import { portions, STOCK_STATES, stockState } from './stock.js';
import StockHistory from './StockHistory.jsx';

function validate(values, isNew) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Enter a name.';
  if (!values.categoryId) errors.categoryId = 'Choose a category.';
  if (!(paise(values.price) > 0)) errors.price = 'Enter a price in rupees, such as 249 or 249.50.';
  if (!values.diet) errors.diet = 'Choose veg or non-veg.';
  if (isNew && Number.isNaN(portions(values.stock))) errors.stock = 'Enter a number, 0 or more.';
  if (Number.isNaN(portions(values.lowStockThreshold))) errors.lowStockThreshold = 'Enter a number, 0 or more.';
  return errors;
}

/** The server's field names, as the form calls them. */
const toFormErrors = ({ pricePaise, veg, initialStock, ...same } = {}) => ({ ...same, price: pricePaise, diet: veg, stock: initialStock });

function StockPanel({ dish, onChanged, onDirty }) {
  const arrived = useForm({ change: '' });
  const counted = useForm({ actual: '', note: '' });
  const adding = useRequest(arrived.showErrors);
  const correcting = useRequest((errors = {}) => counted.showErrors({ actual: errors.change, note: errors.note }));
  const dirty = arrived.dirty || counted.dirty;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const send = async (body) => onChanged(await api.post(`/api/admin/dishes/${dish.id}/stock`, body));

  const add = async (event) => {
    event.preventDefault();
    const change = portions(arrived.values.change);
    if (!arrived.showErrors(change > 0 ? {} : { change: 'Enter how many portions.' })) return;
    if (await adding.run(() => send({ type: 'RESTOCK', change }))) arrived.reset();
  };
  const correct = async (event) => {
    event.preventDefault();
    const { actual, note } = counted.values;
    // Sent as a difference, so an order that comes in meanwhile is still taken off
    const change = portions(actual) - dish.stockQuantity;
    const ok = counted.showErrors({
      ...(Number.isNaN(change) && { actual: 'Enter a number, 0 or more.' }),
      ...(change === 0 && { actual: 'That is the count we already have.' }),
      ...(!note.trim() && { note: 'Say why, such as spoiled or miscounted.' }),
    });
    if (ok && (await correcting.run(() => send({ type: 'ADJUSTMENT', change, note })))) counted.reset();
  };

  const { theme, label } = STOCK_STATES[stockState(dish)];
  return (
    <section aria-labelledby="stock" className="rounded-[2rem] p-6 transition-colors duration-700" style={{ backgroundColor: theme.bg, color: theme.ink }}>
      <h2 id="stock" className="text-3xl leading-none font-extrabold">Stock</h2>
      <p role="status" className="mt-2 mb-4 flex items-baseline gap-3 font-display font-bold">
        <span key={dish.stockQuantity} className="bump text-7xl leading-none font-extrabold">{dish.stockQuantity}</span> {label}
      </p>
      <div className="grid gap-4 text-maroon-deep">
        <form ref={arrived.formRef} noValidate onSubmit={add} className="grid gap-3 rounded-3xl bg-white p-4">
          <Field label="New portions arrived" inputMode="numeric" autoComplete="off" maxLength={6} {...arrived.field('change')} />
          <Failure>{adding.failure}</Failure>
          <button type="submit" aria-disabled={adding.busy} className={SAVE}><PackagePlus aria-hidden="true" className="size-5 shrink-0" /> Add to stock</button>
        </form>
        <form ref={counted.formRef} noValidate onSubmit={correct} className="grid gap-3 rounded-3xl bg-white p-4">
          <Field label="Wrong count? Portions you really have" inputMode="numeric" autoComplete="off" maxLength={6} {...counted.field('actual')} />
          <Field label="Why is it different?" maxLength={300} {...counted.field('note')} />
          <Failure>{correcting.failure}</Failure>
          <button type="submit" aria-disabled={correcting.busy} className={`${buttonClass('outline')} cursor-pointer`}>Correct the count</button>
        </form>
      </div>
    </section>
  );
}

function DishEditor({ dish, categories, onChanged }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const photoProblem = useLocation().state?.photoProblem;
  const isNew = !dish;
  const { values, formRef, showErrors, field, checkbox, dirty, markSaved } = useForm({
    name: dish?.name ?? '',
    categoryId: String(dish?.category.id ?? params.get('category') ?? ''),
    price: dish ? rupees(dish.pricePaise) : '',
    diet: dish ? (dish.veg ? 'veg' : 'nonveg') : '',
    description: dish?.description ?? '',
    stock: '',
    lowStockThreshold: String(dish?.lowStockThreshold ?? 5),
    popular: dish?.popular ?? false,
    active: dish?.active ?? true,
  });
  const { busy, failure, run } = useRequest((errors) => showErrors(toFormErrors(errors)));
  const photo = usePhoto(photoProblem);
  const [stockDirty, setStockDirty] = useState(false);
  const leave = useUnsaved(dirty || stockDirty || Boolean(photo.url));
  const [saved, setSaved] = useState(false);
  const [stockChanges, setStockChanges] = useState(0);

  const submit = async (event) => {
    event.preventDefault();
    setSaved(false);
    if (!showErrors(validate(values, isNew))) return;
    const body = {
      name: values.name,
      categoryId: Number(values.categoryId),
      pricePaise: paise(values.price),
      veg: values.diet === 'veg',
      description: values.description,
      lowStockThreshold: portions(values.lowStockThreshold),
      popular: values.popular,
      active: values.active,
      ...(isNew && { initialStock: portions(values.stock) }),
    };
    await run(async () => {
      if (isNew) {
        const created = await api.post('/api/admin/dishes', body);
        const problem = await photo.upload(`/api/admin/dishes/${created.id}/image`);
        // The dish exists now. Staying here would create it a second time
        leave();
        if (problem) navigate(`/admin/menu/${created.id}`, { replace: true, state: { photoProblem: problem } });
        else navigate('/admin/menu', { state: { message: `${created.name} was added.` } });
        return;
      }
      onChanged(await api.put(`/api/admin/dishes/${dish.id}`, body));
      markSaved();
      setSaved(!(await photo.upload(`/api/admin/dishes/${dish.id}/image`, onChanged)));
    });
  };

  const price = paise(values.price);
  const theme = dish ? STOCK_STATES[stockState(dish)].theme : STOCK_STATES.LOW.theme;
  const url = photo.url ?? photoOf(dish ?? {});
  return (
    <>
      <Band theme={theme}>
        <BackLink to="/admin/menu">Back to the menu</BackLink>
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <h1 className="text-5xl leading-none font-extrabold tracking-tight break-words sm:text-7xl">{values.name.trim() || (isNew ? 'New dish' : dish.name)}</h1>
            <p className="mt-3 max-w-xl text-xl leading-snug break-words">{values.description}</p>
            <p className="mt-3 flex min-h-10 items-center gap-3 font-display text-4xl leading-none font-extrabold">
              {price > 0 && formatPaise(price)} {values.diet && <VegMark veg={values.diet === 'veg'} className="mb-1.5" />}
            </p>
          </div>
          <div className="grid justify-items-center gap-3">
            <img key={url} src={url} alt={isNew || photo.url ? 'Preview' : dish.name} width="800" height="800" className="plate plate-in size-56 bg-white sm:size-72" />
            <PhotoButton hasPhoto={dish?.imageUrl || photo.url} onChange={(event) => { setSaved(false); photo.choose(event); }} />
            {photo.url && <p className="font-semibold">Not saved yet</p>}
          </div>
        </div>
        {photo.error && <p role="alert" className="mt-4 max-w-xl rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{photo.error}</p>}
      </Band>
      <Body>
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_26rem] lg:gap-14">
          <div>
            <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Name" maxLength={120} {...field('name')} /></div>
              <Field label="Category" as={Dropdown} options={[['', 'Choose…'], ...categories.map(({ id, name }) => [id, name])]} {...field('categoryId')} />
              <Field label="Price in ₹" inputMode="decimal" autoComplete="off" maxLength={9} {...field('price')} />
              <div className="sm:col-span-2"><Field label="Description" as="textarea" rows={3} maxLength={500} {...field('description')} /></div>
              <Field label="Veg or non-veg" as={Dropdown} options={[['', 'Choose…'], ['veg', 'Veg'], ['nonveg', 'Non-veg']]} {...field('diet')} />
              {isNew && <Field label="Portions in stock" inputMode="numeric" autoComplete="off" maxLength={6} {...field('stock')} />}
              <Field label="Warn me when this many are left" inputMode="numeric" autoComplete="off" maxLength={6} {...field('lowStockThreshold')} />
              <div className="grid gap-3 sm:col-span-2">
                <ConsentBox {...checkbox('active')}>Show on the menu</ConsentBox>
                <ConsentBox {...checkbox('popular')}>Popular: show it on the homepage</ConsentBox>
              </div>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button type="submit" aria-disabled={busy} className={SAVE}><Save aria-hidden="true" className="size-5 shrink-0" /> {busy ? 'Saving…' : isNew ? 'Add dish' : 'Save dish'}</button>
                <p role="status" className="font-semibold">{saved && 'Saved.'}</p>
                <Failure>{failure}</Failure>
              </div>
            </form>
            {dish && (
              <DeleteBox
                title="Delete this dish"
                note="Past orders keep it. To take it off the menu for a while, untick “Show on the menu” instead."
                name={dish.name}
                onDelete={async () => {
                  await api.delete(`/api/admin/dishes/${dish.id}`);
                  leave();
                  navigate('/admin/menu', { state: { message: `${dish.name} was deleted.` } });
                }}
              />
            )}
          </div>
          {dish && (
            <div className="grid gap-8">
              <StockPanel dish={dish} onDirty={setStockDirty} onChanged={(changed) => { onChanged(changed); setStockChanges((n) => n + 1); }} />
              <section aria-labelledby="history">
                <h2 id="history" className="mb-2 text-3xl leading-none font-extrabold">Stock history</h2>
                <StockHistory key={stockChanges} dishId={dish.id} />
              </section>
            </div>
          )}
        </div>
      </Body>
    </>
  );
}

export default function DishPage() {
  const { dishId } = useParams();
  const { sessionEnded } = useAuth();
  const dish = useApi(dishId ? `/api/admin/dishes/${encodeURIComponent(dishId)}` : null);
  const categories = useApi('/api/admin/categories');
  const [changed, setChanged] = useState(null);
  const error = dish.error ?? categories.error;
  useEffect(() => {
    if (error?.status === 401) sessionEnded();
  }, [error, sessionEnded]);

  const current = changed ?? dish.data;
  const ready = categories.data && (current || !dishId);
  return (
    <>
      <PageMeta title={current?.name ?? 'New dish'} description="One dish." />
      {ready ? (
        <DishEditor dish={current} categories={categories.data.items} onChanged={setChanged} />
      ) : (
        <Body>
          <BackLink to="/admin/menu">Back to the menu</BackLink>
          {error ? (
            <ErrorNotice message={error.message} onRetry={() => { if (dish.error) dish.retry(); if (categories.error) categories.retry(); }} />
          ) : (
            <Loading />
          )}
        </Body>
      )}
    </>
  );
}
