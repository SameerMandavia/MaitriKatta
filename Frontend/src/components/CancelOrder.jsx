import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { buttonClass } from './ButtonLink.jsx';

const BUTTON = 'cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60';

/**
 * Lets customers cancel while the kitchen has not started. It stays on the page after that, because the kitchen may
 * start while they are deciding, and then it has to say why cancelling did not work.
 */
export default function CancelOrder({ order, refresh, onCancelled }) {
  const [asking, setAsking] = useState(false);
  const { busy, failure, run } = useRequest();
  const questionRef = useRef(null);
  const buttonRef = useRef(null);
  const failureRef = useRef(null);
  useEffect(() => {
    if (asking) questionRef.current?.focus();
  }, [asking]);
  useEffect(() => {
    if (failure) failureRef.current?.focus();
  }, [failure]);

  const keep = () => {
    flushSync(() => setAsking(false));
    buttonRef.current?.focus();
  };

  const cancel = async () => {
    if (await run(() => api.post(`/api/orders/${encodeURIComponent(order.orderNumber)}/cancel`))) onCancelled();
    await refresh();
    setAsking(false);
  };

  return (
    <div className="empty:hidden">
      {failure && <p ref={failureRef} tabIndex={-1} role="alert" className="mb-3 w-fit outline-none rounded-2xl border-2 border-chilli bg-white px-4 py-2 font-semibold text-chilli">{failure}</p>}
      {order.status === 'PLACED' && (asking ? (
        <div role="group" aria-labelledby="cancel-question" onKeyDown={(event) => event.key === 'Escape' && !busy && keep()} className="rounded-[2rem] bg-turmeric-soft p-6 text-maroon-deep">
          <h2 id="cancel-question" ref={questionRef} tabIndex={-1} className="text-2xl leading-tight font-extrabold outline-none">Cancel this order?</h2>
          <p className="mt-1 mb-4">We have not started on it yet, so there is nothing to pay.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" aria-disabled={busy} onClick={cancel} className={`${buttonClass()} ${BUTTON} bg-chilli!`}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</button>
            <button type="button" onClick={keep} className={`${buttonClass('outline')} cursor-pointer`}>Keep my order</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button ref={buttonRef} type="button" onClick={() => setAsking(true)} className={`${buttonClass('outline')} cursor-pointer`}><X aria-hidden="true" className="size-5 shrink-0" /> Cancel order</button>
          <p>Free until we start preparing it.</p>
        </div>
      ))}
    </div>
  );
}
