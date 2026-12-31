import { Check, Phone, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ErrorNotice from '../components/ErrorNotice.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { GREEN, PINK } from '../lib/colours.js';
import { formatPhone, formatStamp } from '../lib/format.js';
import { Band, Body } from './Band.jsx';
import { LINK, SOLID } from './buttons.js';
import { Loading, Title } from './parts.jsx';
import Pills from './Pills.jsx';

const FILTERS = [['false', 'Waiting'], ['true', 'Answered'], ['', 'All']];
const EMPTY = { false: 'No message is waiting for an answer.', true: 'No answered messages.', '': 'No messages yet. They come from the contact form on your homepage.' };

function MessageTile({ message, refresh }) {
  const { busy, failure, run } = useRequest();
  const [deleting, setDeleting] = useState(false);
  const { bg, ink } = message.handledAt ? GREEN : PINK;
  const path = `/api/admin/contact-messages/${message.id}`;
  const send = async (request) => {
    await run(request);
    await refresh(); // after a failure too, because somebody else may have dealt with it
  };
  return (
    <li style={{ backgroundColor: bg, color: ink }} className="flex flex-col rounded-[2rem] p-6">
      <h2 className="text-3xl leading-none font-extrabold break-words">{message.name}</h2>
      <p>{formatStamp(message.createdAt)}</p>
      <p className="mt-3 mb-5 text-xl leading-snug break-words whitespace-pre-line">{message.message}</p>
      {message.handledAt && <p className="mb-3 font-semibold">Answered {formatStamp(message.handledAt)}{message.handledBy && ` by ${message.handledBy}`}</p>}
      {failure && <p role="alert" className="mb-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{failure}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2">
        {deleting ? (
          <>
            <button type="button" autoFocus aria-disabled={busy} onClick={() => send(() => api.delete(path))} className={`${SOLID} text-chilli`}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Yes, delete it</button>
            <button type="button" onClick={() => setDeleting(false)} className={LINK}>Keep it</button>
          </>
        ) : (
          <>
            <a href={`tel:${message.phone}`} className={`${SOLID} whitespace-nowrap`}><Phone aria-hidden="true" className="size-5" /> {formatPhone(message.phone)}</a>
            <button type="button" aria-disabled={busy} onClick={() => send(() => api.put(`${path}/handled`, { handled: !message.handledAt }))} className={LINK}>
              {message.handledAt ? <Undo2 aria-hidden="true" className="size-5 shrink-0" /> : <Check aria-hidden="true" className="size-5 shrink-0" />}
              {message.handledAt ? 'Not answered yet' : 'Mark as answered'}
            </button>
            <button type="button" aria-label={`Delete the message from ${message.name}`} onClick={() => setDeleting(true)} className={LINK}><Trash2 aria-hidden="true" className="size-5 shrink-0" /> Delete</button>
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
  const { data, error, loading, refresh } = useLive(`/api/admin/contact-messages?size=12&page=${page}${handled && `&handled=${handled}`}`);
  const refreshAll = () => Promise.all([refresh(), waiting.refresh()]);
  const count = waiting.data?.totalItems;

  return (
    <>
      <PageMeta title="Messages" description="From the contact form." />
      <Band theme={count === 0 ? GREEN : PINK}>
        <Title>{count === undefined ? 'Messages' : count === 0 ? 'Every message is answered' : count === 1 ? '1 message is waiting' : `${count} messages are waiting`}</Title>
        <div className="mt-7">
          <Pills label="Messages" options={FILTERS} value={handled} onChange={(next) => { setPage(0); setParams({ handled: next }, { replace: true }); }} />
        </div>
      </Band>
      <Body>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={refreshAll} /></div>}
        {loading && <Loading />}
        {data && data.items.length === 0 && (
          page > 0
            ? <p className="py-10 text-center text-xl"><button type="button" onClick={() => setPage(0)} className={LINK}>Back to the newest messages</button></p>
            : <p className="py-10 text-center text-xl">{EMPTY[handled]}</p>
        )}
        {data && data.items.length > 0 && (
          <>
            <ul aria-label="Messages" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((message) => <MessageTile key={message.id} message={message} refresh={refreshAll} />)}
            </ul>
            <Pager page={page} data={data} noun="message" onChange={setPage} />
          </>
        )}
      </Body>
    </>
  );
}
