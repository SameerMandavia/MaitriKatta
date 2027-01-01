import { ArrowLeft, Camera, PhoneCall, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ButtonLink, { buttonClass } from '../components/ButtonLink.jsx';
import { useRequest } from '../hooks/useRequest.js';
import { OUTLINE, SAVE } from './buttons.js';

export const BackLink = ({ to, children }) => (
  <p className="mb-3"><Link to={to} className="inline-flex min-h-11 items-center gap-1.5 font-bold underline underline-offset-4"><ArrowLeft aria-hidden="true" className="size-5 shrink-0" /> {children}</Link></p>
);

export const Failure = ({ children }) => children && <p role="alert" className="font-semibold text-chilli">{children}</p>;

export const Loading = () => <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-[2rem] bg-peach" />;

/** What just happened on the page the user came from. */
export const Message = ({ children }) => children && <p role="status" className="mb-6 rounded-3xl bg-peach px-5 py-3 text-xl font-semibold">{children}</p>;

export const NewPhoneOrder = () => <ButtonLink to="/admin/orders/new"><PhoneCall aria-hidden="true" className="size-5 shrink-0" /> New phone order</ButtonLink>;

export const PhotoButton = ({ hasPhoto, onChange }) => (
  <label className={`${buttonClass('outline')} cursor-pointer has-focus-visible:outline-3`}>
    <Camera aria-hidden="true" className="size-5" /> {hasPhoto ? 'Change photo' : 'Add a photo'}
    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onChange} className="sr-only" />
  </label>
);

/** Deletes only after a second press. `onDelete` sends the request and leaves the page. */
export function DeleteBox({ title, note, name, onDelete, className }) {
  const [asking, setAsking] = useState(false);
  const { busy, failure, run } = useRequest();
  return (
    <section aria-labelledby="delete" className={className}>
      <h2 id="delete" className="mb-1 text-2xl leading-tight font-extrabold">{title}</h2>
      <p>{note}</p>
      <Failure>{failure}</Failure>
      <div className="mt-3 flex flex-wrap gap-3">
        {asking ? (
          <>
            <button type="button" autoFocus aria-disabled={busy} onClick={() => run(onDelete)} className={`${SAVE} bg-chilli!`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete {name}</button>
            <button type="button" onClick={() => setAsking(false)} className={OUTLINE}>Keep it</button>
          </>
        ) : (
          <button type="button" onClick={() => setAsking(true)} className={`${OUTLINE} text-chilli!`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete…</button>
        )}
      </div>
    </section>
  );
}
