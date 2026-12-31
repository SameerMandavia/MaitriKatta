import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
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
import { GREY, PINK } from '../lib/colours.js';
import { dishTheme } from '../lib/dishThemes.js';
import { Band, Body } from './Band.jsx';
import { ARROW, LINK, SAVE } from './buttons.js';
import { BackLink, Failure, Loading, Title } from './parts.jsx';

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
  const { bg, ink } = visible ? dishTheme(index) : GREY;
  const send = (request) => run(async () => { await request(); await refresh(); });
  const save = async (changes) => {
    await api.put(`${URL}/${id}`, { authorName, content, rating, visible, ...changes });
    await refresh();
  };
  const what = `quote by ${authorName}`;
  return (
    <li data-glide={id} style={{ backgroundColor: bg, color: ink }} className="relative rounded-[2rem] p-5">
      {mode === 'edit' ? (
        <div className="rounded-3xl bg-white p-4 text-maroon-deep"><QuoteForm quote={quote} button="Save quote" onSave={save} onClose={() => setMode(null)} countUnsaved={countUnsaved} /></div>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl leading-snug font-medium break-words whitespace-pre-line">“{content}”</h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 font-bold">{authorName} {rating && <Stars rating={rating} />}</p>
              {!visible && <p>Hidden</p>}
              {visible && place >= ON_HOMEPAGE && <p>Not shown: the homepage has room for the first {ON_HOMEPAGE}.</p>}
            </div>
            <button type="button" disabled={index === 0} aria-label={`Move ${what} up`} onClick={() => move(index, -1)} className={ARROW}><ArrowUp aria-hidden="true" /></button>
            <button type="button" disabled={last} aria-label={`Move ${what} down`} onClick={() => move(index, 1)} className={ARROW}><ArrowDown aria-hidden="true" /></button>
          </div>
          {failure && <p role="alert" className="mt-3 rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
          <div className="mt-2 flex flex-wrap gap-x-5">
            {reviewId && <button type="button" aria-label={`Take off the homepage: ${what}`} aria-disabled={busy} onClick={() => send(() => api.put(`/api/admin/reviews/${reviewId}/status`, { status: 'HIDDEN' }))} className={LINK}>Take off the homepage</button>}
            {!reviewId && mode === 'delete' && (
              <>
                <button type="button" autoFocus aria-disabled={busy} onClick={() => send(() => api.delete(`${URL}/${id}`))} className={LINK}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete it</button>
                <button type="button" onClick={() => setMode(null)} className={LINK}>Keep it</button>
              </>
            )}
            {!reviewId && !mode && (
              <>
                <button type="button" aria-label={`Edit: ${what}`} onClick={() => setMode('edit')} className={LINK}>Edit</button>
                <button type="button" aria-label={`${visible ? 'Hide' : 'Show'}: ${what}`} aria-disabled={busy} onClick={() => run(() => save({ visible: !visible }))} className={LINK}>{visible ? 'Hide' : 'Show'}</button>
                <button type="button" aria-label={`Delete: ${what}`} onClick={() => setMode('delete')} className={LINK}>Delete</button>
              </>
            )}
          </div>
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
      <Band theme={PINK}>
        <BackLink to="/admin/reviews">Back to the reviews</BackLink>
        <Title>Homepage quotes</Title>
        <p className="mt-3 text-xl">Visitors see the first {ON_HOMEPAGE}, in this order.</p>
      </Band>
      <Body>
        {(error || failure) && <div className="mb-6"><ErrorNotice message={failure ?? error.message} onRetry={() => refresh()} /></div>}
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
          {loading && <Loading />}
          {data && quotes.length === 0 && <p className="text-xl">No quotes yet. The homepage leaves this part out until there is one.</p>}
          {quotes.length > 0 && (
            <ol ref={listRef} aria-label="Quotes" className="grid min-w-0 gap-4">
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
            <section aria-labelledby="add" className="rounded-[2rem] bg-turmeric-soft p-6">
              <h2 id="add" className="text-3xl leading-none font-extrabold">Add a quote</h2>
              <p className="mt-2 mb-4">Only real words, from someone who said you may use them.</p>
              <QuoteForm button="Add quote" countUnsaved={countUnsaved} onSave={async (body) => { await api.post(URL, body); await refresh(); }} />
            </section>
          )}
        </div>
      </Body>
    </>
  );
}
