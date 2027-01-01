import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useReducer, useRef, useState } from 'react';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { Stars } from '../components/Stars.jsx';
import { useForm } from '../hooks/useForm.js';
import { useGlide } from '../hooks/useGlide.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { ARROW, CARD, LINK, OUTLINE, SAVE } from './buttons.js';
import { Failure, Loading } from './parts.jsx';
import RowMenu, { ITEM } from '../components/RowMenu.jsx';
import { ReviewTabs } from './Tabs.jsx';
import Top from './Top.jsx';

const URL = '/api/admin/testimonials';
const ON_HOMEPAGE = 6; // as many as the homepage asks for

/** `countUnsaved` gets 1 when something was typed, and -1 when that is saved or thrown away. */
function QuoteForm({ quote, button, onSave, onClose, countUnsaved }) {
  const { values, formRef, showErrors, field, reset, dirty } = useForm({
    content: quote?.content ?? '', authorName: quote?.authorName ?? '', rating: String(quote?.rating ?? ''),
  });
  const { busy, failure, run } = useRequest(showErrors);
  useEffect(() => {
    if (!dirty) return undefined;
    countUnsaved(1);
    return () => countUnsaved(-1);
  }, [dirty, countUnsaved]);
  const submit = async (event) => {
    event.preventDefault();
    const ok = showErrors({
      ...(!values.content.trim() && { content: 'Enter what they said.' }),
      ...(!values.authorName.trim() && { authorName: 'Enter who said it.' }),
    });
    if (!ok || !(await run(() => onSave({ ...values, rating: Number(values.rating) || null, visible: quote?.visible ?? true })))) return;
    if (onClose) onClose();
    else reset();
  };
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4">
      <Field label="What they said" as="textarea" rows={4} maxLength={1000} autoFocus={Boolean(onClose)} {...field('content')} />
      <Field label="Who said it" maxLength={100} {...field('authorName')} />
      <Field label="Stars" as={Dropdown} options={[['', 'Do not show stars'], ...[5, 4, 3, 2, 1].map((n) => [n, n === 1 ? '1 star' : `${n} stars`])]} {...field('rating')} />
      <Failure>{failure}</Failure>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" aria-disabled={busy} className={SAVE}>{button}</button>
        {onClose && <button type="button" onClick={onClose} className={LINK}>Close without saving</button>}
      </div>
    </form>
  );
}

/** `place` counts the visible quotes, from 0. */
function QuoteRow({ quote, index, place, last, move, refresh, countUnsaved }) {
  const [mode, setMode] = useState(null); // "edit" or "delete"
  const { busy, failure, run } = useRequest();
  const { id, reviewId, authorName, content, rating, visible } = quote;
  const send = (request) => run(async () => { await request(); await refresh(); });
  const save = async (changes) => {
    await api.put(`${URL}/${id}`, { authorName, content, rating, visible, ...changes });
    await refresh();
  };
  const what = `quote by ${authorName}`;
  return (
    <li data-glide={id} className="relative bg-white px-4 py-4 sm:px-5">
      {mode === 'edit' ? (
        <QuoteForm quote={quote} button="Save quote" onSave={save} onClose={() => setMode(null)} countUnsaved={countUnsaved} />
      ) : (
        <>
          <div className="flex items-start gap-1 max-sm:flex-wrap">
            <div className="min-w-0 flex-1 max-sm:basis-full">
              <h2 className="font-sans text-xl leading-snug break-words whitespace-pre-line">“{content}”</h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 font-bold">{authorName} {rating && <Stars rating={rating} />}</p>
              {!visible && <p className="text-ink-soft">Hidden</p>}
              {visible && place >= ON_HOMEPAGE && <p className="text-ink-soft">Not shown: the homepage has room for the first {ON_HOMEPAGE}.</p>}
            </div>
            <button type="button" disabled={index === 0} aria-label={`Move ${what} up`} onClick={() => move(index, -1)} className={ARROW}><ArrowUp aria-hidden="true" /></button>
            <button type="button" disabled={last} aria-label={`Move ${what} down`} onClick={() => move(index, 1)} className={ARROW}><ArrowDown aria-hidden="true" /></button>
            <RowMenu name={what} id={`quote-${id}`}>
              {(choose) => (reviewId ? (
                <button type="button" onClick={choose(() => send(() => api.put(`/api/admin/reviews/${reviewId}/status`, { status: 'HIDDEN' })))} className={ITEM}><EyeOff aria-hidden="true" className="size-5 shrink-0" /> Take off the homepage</button>
              ) : (
                <>
                  <button type="button" onClick={choose(() => setMode('edit'))} className={ITEM}><Pencil aria-hidden="true" className="size-5 shrink-0" /> Edit</button>
                  <button type="button" onClick={choose(() => run(() => save({ visible: !visible })))} className={ITEM}>{visible ? <EyeOff aria-hidden="true" className="size-5 shrink-0" /> : <Eye aria-hidden="true" className="size-5 shrink-0" />} {visible ? 'Hide' : 'Show'}</button>
                  <button type="button" onClick={choose(() => setMode('delete'))} className={`${ITEM} text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
                </>
              ))}
            </RowMenu>
          </div>
          <Failure>{failure}</Failure>
          {mode === 'delete' && (
            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" autoFocus aria-disabled={busy} onClick={() => send(() => api.delete(`${URL}/${id}`))} className={`${SAVE} bg-chilli!`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete it</button>
              <button type="button" onClick={() => setMode(null)} className={OUTLINE}>Keep it</button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

export default function QuotesPage() {
  const { data, error, loading, refresh } = useLive(URL);
  const [moved, setMoved] = useState(null); // the new order, shown while it is being saved
  const { busy, failure, run } = useRequest();
  const [unsavedForms, countUnsaved] = useReducer((forms, step) => forms + step, 0);
  useUnsaved(unsavedForms > 0);
  const listRef = useRef(null);
  useGlide(listRef);
  useEffect(() => setMoved(null), [data]);
  const quotes = moved ?? data ?? [];

  const move = async (index, step) => {
    if (busy) return;
    const next = [...quotes];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setMoved(next);
    await run(() => api.put(`${URL}/order`, { ids: next.map(({ id }) => id) }));
    await refresh();
    setMoved(null);
  };

  return (
    <>
      <PageMeta title="Homepage quotes" description="What people say, on the homepage." />
      <Top title="Homepage quotes" text={`Visitors see the first ${ON_HOMEPAGE}, in this order.`}>
        <ReviewTabs />
        {(error || failure) && <div className="mb-6"><ErrorNotice message={failure ?? error.message} onRetry={() => refresh()} /></div>}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
          {loading && <Loading />}
          {data && quotes.length === 0 && <p className="text-xl">No quotes yet. The homepage leaves this part out until there is one.</p>}
          {quotes.length > 0 && (
            <ol ref={listRef} aria-label="Quotes" className={`${CARD} min-w-0 divide-y divide-coal/12 overflow-hidden`}>
              {quotes.map((quote, index) => (
                <QuoteRow
                  key={quote.id}
                  quote={quote}
                  index={index}
                  place={quotes.slice(0, index).filter(({ visible }) => visible).length}
                  last={index === quotes.length - 1}
                  move={move}
                  refresh={refresh}
                  countUnsaved={countUnsaved}
                />
              ))}
            </ol>
          )}
          {data && (
            <section aria-labelledby="add" className={`${CARD} p-5 sm:p-6`}>
              <h2 id="add" className="text-2xl leading-tight font-extrabold">Add a quote</h2>
              <p className="mb-4 leading-snug text-ink-soft">Only real words, from someone who said you may use them.</p>
              <QuoteForm button="Add quote" countUnsaved={countUnsaved} onSave={async (body) => { await api.post(URL, body); await refresh(); }} />
            </section>
          )}
        </div>
      </Top>
    </>
  );
}
