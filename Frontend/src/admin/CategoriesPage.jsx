import { ArrowDown, ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClass } from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useForm } from '../hooks/useForm.js';
import { useGlide } from '../hooks/useGlide.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { dishTheme } from '../lib/dishThemes.js';
import { Band, Body } from './Band.jsx';
import { ARROW, LINK } from './buttons.js';
import { STOCK_STATES } from './stock.js';

const URL = '/api/admin/categories';
const nameError = (name) => (name.trim() ? {} : { name: 'Enter a name.' });

function NameForm({ label, initial = '', button, onSave, onClose }) {
  const { values, formRef, showErrors, field, reset } = useForm({ name: initial });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(nameError(values.name)) || !(await run(() => onSave(values.name)))) return;
    if (onClose) onClose();
    else reset();
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-3">
      <Field label={label} autoFocus={Boolean(onClose)} maxLength={80} {...field('name')} />
      {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" aria-disabled={busy} className={`${buttonClass()} cursor-pointer aria-disabled:opacity-60`}>{button}</button>
        {onClose && <button type="button" onClick={onClose} className={LINK}>Close without saving</button>}
      </div>
    </form>
  );
}

function CategoryRow({ category, index, last, move, refresh }) {
  const [mode, setMode] = useState(null); // "rename" or "delete"
  const { busy, failure, run } = useRequest();
  const { bg, ink } = category.active ? dishTheme(index) : STOCK_STATES.HIDDEN.theme;
  const { id, name, displayOrder, active } = category;
  const save = async (changes) => {
    await api.put(`${URL}/${id}`, { name, displayOrder, active, ...changes });
    await refresh();
  };
  const close = () => setMode(null);
  return (
    <li data-glide={id} style={{ backgroundColor: bg, color: ink }} className="relative rounded-[2rem] p-5">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-3xl leading-none font-extrabold break-words">{name}</h2>
          {!active && <p className="mt-1 font-semibold">Hidden, with all of its dishes</p>}
        </div>
        <button type="button" disabled={index === 0} aria-label={`Move ${name} up`} onClick={() => move(index, -1)} className={ARROW}><ArrowUp aria-hidden="true" /></button>
        <button type="button" disabled={last} aria-label={`Move ${name} down`} onClick={() => move(index, 1)} className={ARROW}><ArrowDown aria-hidden="true" /></button>
      </div>
      {failure && <p role="alert" className="mt-3 rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
      {mode === 'rename' ? (
        <div className="mt-4 rounded-3xl bg-white p-4 text-maroon-deep">
          <NameForm label="New name" initial={name} button="Save name" onSave={(value) => save({ name: value })} onClose={close} />
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-x-5">
          {mode === 'delete' ? (
            <>
              <button
                type="button"
                autoFocus
                aria-disabled={busy}
                onClick={async () => {
                  await run(async () => { await api.delete(`${URL}/${id}`); await refresh(); });
                  close();
                }}
                className={LINK}
              >
                Yes, delete {name}
              </button>
              <button type="button" onClick={close} className={LINK}>Keep it</button>
            </>
          ) : (
            <>
              <button type="button" aria-label={`Rename: ${name}`} onClick={() => setMode('rename')} className={LINK}>Rename</button>
              <button type="button" aria-label={`${active ? 'Hide' : 'Show'}: ${name}`} aria-disabled={busy} onClick={() => run(() => save({ active: !active }))} className={LINK}>{active ? 'Hide' : 'Show'}</button>
              <button type="button" aria-label={`Delete: ${name}`} onClick={() => setMode('delete')} className={LINK}>Delete</button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

export default function CategoriesPage() {
  const { data, error, loading, refresh } = useLive(URL);
  const [moved, setMoved] = useState(null); // the new order, shown while it is being saved
  const { busy, failure, run } = useRequest();
  const listRef = useRef(null);
  useGlide(listRef);
  useEffect(() => setMoved(null), [data]);
  const categories = moved ?? data?.items ?? [];

  const move = async (index, step) => {
    if (busy) return;
    const next = [...categories];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setMoved(next);
    await run(async () => {
      for (const [position, { id, name, active, displayOrder }] of next.entries()) {
        if (displayOrder !== position + 1) await api.put(`${URL}/${id}`, { name, active, displayOrder: position + 1 });
      }
    });
    await refresh();
    setMoved(null);
  };

  return (
    <>
      <PageMeta title="Categories" description="The parts of the menu." />
      <Band theme={STOCK_STATES.LOW.theme}>
        <p className="mb-3"><Link to="/admin/menu" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Back to the menu</Link></p>
        <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">Categories</h1>
        <p className="mt-3 text-xl">Customers see them in this order.</p>
      </Band>
      <Body>
        {(error || failure) && <div className="mb-6"><ErrorNotice message={failure ?? error.message} onRetry={() => refresh()} /></div>}
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
          {loading && <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-turmeric-soft" />}
          {data && (
            <ol ref={listRef} aria-label="Categories" className="grid gap-4">
              {categories.map((category, index) => (
                <CategoryRow key={category.id} category={category} index={index} last={index === categories.length - 1} move={move} refresh={refresh} />
              ))}
            </ol>
          )}
          {data && (
            <section aria-label="Add a category" className="rounded-[2rem] bg-turmeric-soft p-6">
              <NameForm
                label="New category"
                button="Add category"
                onSave={async (name) => {
                  await api.post(URL, { name, active: true, displayOrder: Math.max(0, ...data.items.map((category) => category.displayOrder)) + 1 });
                  await refresh();
                }}
              />
            </section>
          )}
        </div>
      </Body>
    </>
  );
}
