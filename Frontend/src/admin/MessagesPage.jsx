import { Check, Phone, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { formatPhone, formatStamp } from '../lib/format.js';
import { CARD, LINK, OUTLINE, SAVE } from './buttons.js';
import Pages from '../components/Pages.jsx';
import { Failure, Loading } from './parts.jsx';
import Pills from './Pills.jsx';
import RowMenu, { ITEM } from '../components/RowMenu.jsx';
import Top from './Top.jsx';

const FILTERS = [['false', 'Waiting'], ['true', 'Answered'], ['', 'All']];
const EMPTY = { false: 'No message is waiting for an answer.', true: 'No answered messages.', '': 'No messages yet. They come from the contact form on your homepage.' };

function MessageCard({ message, refresh }) {
  const { busy, failure, run } = useRequest();
  const [deleting, setDeleting] = useState(false);
  const path = `/api/admin/contact-messages/${message.id}`;
  const send = async (request) => {
    await run(request);
    await refresh(); // after a failure too, because somebody else may have dealt with it
  };
  const setHandled = (handled) => send(() => api.put(`${path}/handled`, { handled }));
  return (
    <li className={`${CARD} flex flex-col p-5`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl leading-tight font-bold break-words">{message.name}</h2>
          <p className="text-base text-ink-soft">{formatStamp(message.createdAt)}</p>
        </div>
        <RowMenu name={message.name} id={`message-${message.id}`}>
          {(choose) => (
            <>
              {message.handledAt && <button type="button" onClick={choose(() => setHandled(false))} className={ITEM}><Undo2 aria-hidden="true" className="size-5 shrink-0" /> Not answered yet</button>}
              <button type="button" onClick={choose(() => setDeleting(true))} className={`${ITEM} text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
            </>
          )}
        </RowMenu>
      </div>
      <p className="mt-2 mb-4 leading-snug break-words whitespace-pre-line">{message.message}</p>
      {message.handledAt && <p className="mb-3 flex items-center gap-2 leading-snug font-semibold text-leaf"><Check aria-hidden="true" className="size-5 shrink-0" /> Answered {formatStamp(message.handledAt)}{message.handledBy && ` by ${message.handledBy}`}</p>}
      <Failure>{failure}</Failure>
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1">
        {deleting ? (
          <>
            <button type="button" autoFocus aria-disabled={busy} onClick={() => send(() => api.delete(path))} className={`${SAVE} bg-chilli!`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete it</button>
            <button type="button" onClick={() => setDeleting(false)} className={LINK}>Keep it</button>
          </>
        ) : (
          <>
            <a href={`tel:${message.phone}`} className={`${OUTLINE} whitespace-nowrap`}><Phone aria-hidden="true" className="size-5" /> {formatPhone(message.phone)}</a>
            {!message.handledAt && <button type="button" aria-disabled={busy} onClick={() => setHandled(true)} className={LINK}><Check aria-hidden="true" className="size-5 shrink-0" /> Mark as answered</button>}
          </>
        )}
      </div>
    </li>
  );
}

export default function MessagesPage() {
  const [params, setParams] = useSearchParams();
  const handled = params.get('handled') ?? 'false';
  const [page, setPage] = useState(0);
  const waiting = useLive('/api/admin/contact-messages?handled=false&size=1');
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/contact-messages?size=12&page=${page}${handled && `&handled=${handled}`}`);
  const data = useLastData(fresh);
  const refreshAll = () => Promise.all([refresh(), waiting.refresh()]);
  const count = waiting.data?.totalItems;

  return (
    <>
      <PageMeta title="Messages" description="From the contact form." />
      <Top title={count === undefined ? 'Messages' : count === 0 ? 'Every message is answered' : count === 1 ? '1 message is waiting' : `${count} messages are waiting`}>
        <div className="mb-5"><Pills label="Messages" options={FILTERS} value={handled} onChange={(next) => { setPage(0); setParams({ handled: next }, { replace: true }); }} /></div>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={refreshAll} /></div>}
        {!data && loading && <Loading />}
        {data && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {data.totalItems === 0 && <p className="py-10 text-center text-xl">{EMPTY[handled]}</p>}
            {data.items.length > 0 && (
              <ul aria-label="Messages" className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {data.items.map((message) => <MessageCard key={message.id} message={message} refresh={refreshAll} />)}
              </ul>
            )}
            <Pages data={data} noun="message" onChange={setPage} />
          </div>
        )}
      </Top>
    </>
  );
}
