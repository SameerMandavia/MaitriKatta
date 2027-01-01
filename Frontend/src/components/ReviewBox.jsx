import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { buttonClass } from './ButtonLink.jsx';
import Field from './Field.jsx';
import { StarPicker, Stars } from './Stars.jsx';

function ReviewForm({ order, onSaved, onCancel }) {
  const { sessionEnded } = useAuth();
  const [rating, setRating] = useState(order.review?.rating ?? 0);
  const [comment, setComment] = useState(order.review?.comment ?? '');
  const [failure, setFailure] = useState(null);
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!rating) {
      setFailure('Choose 1 to 5 stars.');
      return;
    }
    setSending(true);
    setFailure(null);
    try {
      await api.put(`/api/orders/${encodeURIComponent(order.orderNumber)}/review`, { rating, comment });
      await onSaved();
    } catch (error) {
      if (error.status === 401) sessionEnded();
      setFailure(error.message);
    }
    setSending(false);
  };

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <StarPicker rating={rating} error={failure} onChange={(star) => { setRating(star); setFailure(null); }} />
      <Field label="Tell us more (optional)" as="textarea" rows={3} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
      <p>We may show your words on our homepage, with your first name only.</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={sending} className={`${buttonClass()} cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60`}>
          {sending ? 'Sending…' : 'Send rating'}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className={`${buttonClass('outline')} cursor-pointer`}>Keep as it was</button>}
      </div>
    </form>
  );
}

/** Asks how a delivered order was, and shows the answer once there is one. `refresh` reloads the order. */
export default function ReviewBox({ order, refresh }) {
  const [editing, setEditing] = useState(false);
  const { review } = order;
  return (
    <section aria-labelledby="review" className="mb-5 rounded-[2rem] bg-apricot p-6 text-coal sm:p-8">
      <h2 id="review" className="mb-3 text-3xl leading-none font-extrabold">{review ? 'Thank you for your rating' : 'How was it?'}</h2>
      {review && !editing ? (
        <div role="status">
          <Stars rating={review.rating} className="size-9" />
          {review.comment && <p className="mt-2 max-w-2xl font-display text-2xl leading-snug font-medium break-words whitespace-pre-line">“{review.comment}”</p>}
          <button type="button" onClick={() => setEditing(true)} className="mt-3 inline-flex cursor-pointer items-center gap-1.5 py-1 font-bold underline underline-offset-4"><Pencil aria-hidden="true" className="size-4 shrink-0" /> Change my rating</button>
        </div>
      ) : (
        <ReviewForm
          order={order}
          onSaved={async () => { await refresh(); setEditing(false); }}
          onCancel={review && (() => setEditing(false))}
        />
      )}
    </section>
  );
}
