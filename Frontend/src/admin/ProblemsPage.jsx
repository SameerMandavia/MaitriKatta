import { Check } from 'lucide-react';
import { useState } from 'react';
import ErrorNotice from '../components/ErrorNotice.jsx';
import More from '../components/More.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { GREEN, PINK, YELLOW } from '../lib/colours.js';
import { formatStamp } from '../lib/format.js';
import { Body } from './Band.jsx';
import { SOLID } from './buttons.js';
import { Loading } from './parts.jsx';
import { SettingsBand } from './SettingsFrame.jsx';

const URL = '/api/admin/problems';

function Problem({ problem, refresh }) {
  const { busy, failure, run } = useRequest();
  const { bg, ink } = problem.source === 'SERVER' ? YELLOW : PINK;
  const solve = async () => {
    await run(() => api.delete(`${URL}/${problem.id}`));
    await refresh();
  };
  return (
    <li style={{ backgroundColor: bg, color: ink }} className="min-w-0 rounded-[2rem] p-6">
      <h2 className="text-2xl leading-tight font-extrabold wrap-anywhere">{problem.source === 'SERVER' ? 'On the server' : 'In somebody’s browser'}</h2>
      <p className="mt-1 font-semibold wrap-anywhere">{problem.summary}</p>
      <p className="mt-2">
        {problem.times === 1 ? 'Once' : `${problem.times} times`}, {problem.times > 1 && 'the last '}on {formatStamp(problem.lastSeen)}. Page: <span className="wrap-anywhere">{problem.place}</span>
      </p>
      <More label="Details for the developer"><pre className="mt-2 max-h-72 overflow-auto rounded-2xl bg-white p-4 text-base leading-snug whitespace-pre-wrap text-maroon-deep wrap-anywhere">{problem.details}</pre></More>
      {failure && <p role="alert" className="mt-3 rounded-2xl bg-white px-3 py-2 font-semibold text-chilli">{failure}</p>}
      <button type="button" aria-disabled={busy} onClick={solve} className={`${SOLID} mt-4`}><Check aria-hidden="true" className="size-5 shrink-0" /> It is solved</button>
    </li>
  );
}

export default function ProblemsPage() {
  const [page, setPage] = useState(0);
  const { data, error, loading, refresh } = useLive(`${URL}?size=20&page=${page}`);
  const total = data?.totalItems;
  return (
    <>
      <PageMeta title="Problems" description="What went wrong on the website and the server." />
      <SettingsBand title={!data ? 'Problems' : total === 0 ? 'Everything works' : total === 1 ? '1 thing went wrong' : `${total} things went wrong`} theme={total ? YELLOW : GREEN}>
        <p className="mt-3 max-w-2xl text-xl">{total ? 'Pass these on to your developer. A solved one comes back by itself if it happens again.' : 'Errors on the website and the server are listed here for 30 days.'}</p>
      </SettingsBand>
      <Body>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {loading && <Loading />}
        {total === 0 && <p className="py-6 text-center text-xl">Nothing to do here.</p>}
        {total > 0 && (
          <>
            <ul aria-label="Problems" className="grid items-start gap-5 lg:grid-cols-2">{data.items.map((problem) => <Problem key={problem.id} problem={problem} refresh={refresh} />)}</ul>
            {data.totalPages > 1 && <Pager page={page} data={data} noun="problem" back="Back" next="More" onChange={setPage} />}
          </>
        )}
      </Body>
    </>
  );
}
