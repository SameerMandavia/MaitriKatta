import { StickyNote } from 'lucide-react';
import Field from '../components/Field.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatStamp } from '../lib/format.js';
import { CARD, OUTLINE } from './buttons.js';

/** What staff tell each other about an order. */
export default function StaffNotes({ notes = [], url, refresh }) {
  const { values, formRef, showErrors, field, reset } = useForm({ text: '' });
  const { busy, failure, run } = useRequest(showErrors);
  const submit = async (event) => {
    event.preventDefault();
    if (!showErrors(values.text.trim() ? {} : { text: 'Write something first.' })) return;
    if (!(await run(() => api.post(`${url}/notes`, { text: values.text })))) return;
    reset();
    refresh();
  };
  return (
    <section aria-labelledby="staff-notes" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="staff-notes" className="text-2xl leading-tight font-extrabold">Staff notes</h2>
      <p className="mb-3 text-base leading-snug">Only staff can see these.</p>
      <ul aria-label="Notes" className="space-y-2.5 not-empty:mb-4">
        {notes.map((note) => (
          <li key={note.id} className="rounded-2xl bg-linen px-4 py-3 leading-snug">
            <p className="font-semibold break-words whitespace-pre-line">{note.text}</p>
            <p className="mt-1 text-base">{note.by && `${note.by}, `}{formatStamp(note.at)}</p>
          </li>
        ))}
      </ul>
      <form ref={formRef} noValidate onSubmit={submit} className="space-y-3">
        <Field label="New note" as="textarea" rows={2} maxLength={500} {...field('text')} />
        {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
        <button type="submit" aria-disabled={busy} className={OUTLINE}><StickyNote aria-hidden="true" className="size-5 shrink-0" /> Add note</button>
      </form>
    </section>
  );
}
