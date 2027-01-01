import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '../components/ButtonLink.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useForm } from '../hooks/useForm.js';
import { useGlide } from '../hooks/useGlide.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { ARROW, CARD, LINK, OUTLINE, SAVE } from './buttons.js';
import { MenuTabs } from './Tabs.jsx';
import { Loading } from './parts.jsx';
import RowMenu, { ITEM } from '../components/RowMenu.jsx';
import Top from './Top.jsx';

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
  const { id, name, displayOrder, active } = category;
  const save = async (changes) => {
    await api.put(`${URL}/${id}`, { name, displayOrder, active, ...changes });
    await refresh();
  };
  const close = () => setMode(null);
  return (
    <li data-glide={id} className="relative bg-white px-4 py-3 sm:px-5">
      <div className="flex items-center gap-1">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <h2 className="text-xl leading-tight font-bold break-words">{name}</h2>
          {!active && <p className="text-ink-soft">Hidden, with all of its dishes</p>}
        </div>
        <button type="button" disabled={index === 0} aria-label={`Move ${name} up`} onClick={() => move(index, -1)} className={ARROW}><ArrowUp aria-hidden="true" /></button>
        <button type="button" disabled={last} aria-label={`Move ${name} down`} onClick={() => move(index, 1)} className={ARROW}><ArrowDown aria-hidden="true" /></button>
        <RowMenu name={name} id={`category-${id}`}>
          {(choose) => (
            <>
              <button type="button" onClick={choose(() => setMode('rename'))} className={ITEM}><Pencil aria-hidden="true" className="size-5 shrink-0" /> Rename</button>
              <button type="button" onClick={choose(() => run(() => save({ active: !active })))} className={ITEM}>{active ? <EyeOff aria-hidden="true" className="size-5 shrink-0" /> : <Eye aria-hidden="true" className="size-5 shrink-0" />} {active ? 'Hide from the menu' : 'Show on the menu'}</button>
              <button type="button" onClick={choose(() => setMode('delete'))} className={`${ITEM} text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
            </>
          )}
        </RowMenu>
      </div>
      {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
      {mode === 'rename' && (
        <div className="mt-3 max-w-xl pb-2"><NameForm label="New name" initial={name} button="Save name" onSave={(value) => save({ name: value })} onClose={close} /></div>
      )}
      {mode === 'delete' && (
        <div className="mt-2 flex flex-wrap gap-3 pb-2">
          <button
            type="button"
            autoFocus
            aria-disabled={busy}
            onClick={async () => {
              await run(async () => { await api.delete(`${URL}/${id}`); await refresh(); });
              close();
            }}
            className={`${SAVE} bg-chilli!`}
          >
            Yes, delete {name}
          </button>
          <button type="button" onClick={close} className={OUTLINE}>Keep it</button>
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
      <Top title="Categories" text="Customers see them in this order.">
        <MenuTabs />
        {(error || failure) && <div className="mb-6"><ErrorNotice message={failure ?? error.message} onRetry={() => refresh()} /></div>}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
          {loading && <Loading />}
          {data && (
            <ol ref={listRef} aria-label="Categories" className={`${CARD} divide-y divide-coal/12 overflow-hidden`}>
              {categories.map((category, index) => (
                <CategoryRow key={category.id} category={category} index={index} last={index === categories.length - 1} move={move} refresh={refresh} />
              ))}
            </ol>
          )}
          {data && (
            <section aria-label="Add a category" className={`${CARD} p-5 sm:p-6`}>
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
      </Top>
    </>
  );
}
