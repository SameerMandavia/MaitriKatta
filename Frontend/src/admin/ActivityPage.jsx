import { MessageCircle, ReceiptText, RotateCcw, Settings, Tag, Users, UtensilsCrossed } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import More from '../components/More.jsx';
import PageMeta from '../components/PageMeta.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { useRequest } from '../hooks/useRequest.js';
import { api } from '../lib/api.js';
import { ask } from '../lib/ask.js';
import { formatClock, formatDay } from '../lib/format.js';
import { indiaDay } from '../lib/indiaDays.js';
import { showToast } from '../lib/toast.js';
import { canRestore, changes, describe, groupOf, GROUPS } from './activity.js';
import { CARD, LINK } from './buttons.js';
import Pages from '../components/Pages.jsx';
import { Failure, Loading } from './parts.jsx';
import Pills from './Pills.jsx';
import { SettingsFrame } from './SettingsFrame.jsx';

const ICONS = { orders: ReceiptText, menu: UtensilsCrossed, offers: Tag, customers: MessageCircle, settings: Settings, staff: Users };
const MOST_LINES = 6;

const Lines = ({ label, lines }) => lines.length > 0 && (
  <div className="min-w-0">
    {label && <dt className="font-display font-bold">{label}</dt>}
    {lines.map((line, i) => <dd key={i} className="leading-snug break-words">{line}</dd>)}
  </div>
);

function Details({ entry }) {
  const { was, now } = changes(entry);
  if (!was.length && !now.length) return null;
  const both = was.length > 0 && now.length > 0;
  const list = <dl className="mt-1 grid max-w-4xl gap-x-8 gap-y-2 text-base sm:grid-cols-2"><Lines label={(both || !now.length) && 'Before'} lines={was} /><Lines label={both && 'After'} lines={now} /></dl>;
  if (was.length + now.length <= MOST_LINES && [...was, ...now].join('').length < 400) return list;
  return <More label="Show the details">{list}</More>;
}

function BringBack({ entry, refresh }) {
  const { retry } = useSite();
  const { busy, failure, run } = useRequest();
  const { name } = describe(entry);
  const restore = async () => {
    const agreed = await ask({ title: 'Bring back the old value?', text: `${name} goes back to what it was before this change. Customers see it at once.`, yes: 'Bring it back', no: 'Leave it' });
    if (!agreed || !(await run(() => api.post(`/api/admin/settings/history/${entry.id}/restore`)))) return;
    showToast({ text: `${name}: the old value is back.` });
    retry();
    await refresh();
  };
  return (
    <>
      <button type="button" aria-disabled={busy} aria-label={`Bring this back: ${name}, ${formatClock(entry.createdAt)}`} onClick={restore} className={LINK}><RotateCcw aria-hidden="true" className="size-5 shrink-0" /> Bring this back</button>
      <Failure>{failure}</Failure>
    </>
  );
}

function Entry({ entry, refresh }) {
  const { before, name, after, to } = describe(entry);
  const group = groupOf(entry.action) ?? 'settings';
  const { bg, ink } = GROUPS[group].theme;
  const Icon = ICONS[group];
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 py-3 sm:grid-cols-[auto_1fr_auto] sm:px-3">
      <span aria-hidden="true" style={{ backgroundColor: bg, color: ink }} className="plate grid size-11 place-items-center border-[3px]!"><Icon className="size-5" /></span>
      <div className="min-w-0 self-center">
        <p className="leading-snug break-words">
          <strong className="font-display font-bold">{entry.actorName}</strong> {before} {to ? <Link to={to} className="font-semibold underline underline-offset-4">{name}</Link> : <span className="font-semibold">{name}</span>} {after}
        </p>
        <Details entry={entry} />
        {canRestore(entry) && <BringBack entry={entry} refresh={refresh} />}
      </div>
      <p className="text-ink-soft max-sm:col-start-2 sm:pt-2"><time dateTime={entry.createdAt}>{formatClock(entry.createdAt)}</time></p>
    </li>
  );
}

/** The entries under the day on which they happened. */
function byDay(entries) {
  const days = [];
  for (const entry of entries) {
    const day = indiaDay(entry.createdAt);
    if (days.at(-1)?.day !== day) days.push({ day, entries: [] });
    days.at(-1).entries.push(entry);
  }
  return days;
}

export default function ActivityPage() {
  const [params, setParams] = useSearchParams();
  const about = GROUPS[params.get('about')] ? params.get('about') : '';
  const page = Number(params.get('page')) || 0;
  const staff = useApi('/api/admin/staff');
  const query = new URLSearchParams({ page, size: 25 });
  if (about) GROUPS[about].actions.forEach((action) => query.append('action', action));
  if (params.get('who')) query.set('actorId', params.get('who'));
  for (const name of ['from', 'to']) if (params.get(name)) query.set(name, params.get(name));
  const { data: fresh, error, loading, refresh } = useLive(`/api/admin/audit-logs?${query}`);
  const data = useLastData(fresh);

  const setParam = (name, value) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (name !== 'page') next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  }, { replace: name !== 'page' });
  const filter = (name) => ({ value: params.get(name) ?? '', onChange: (event) => setParam(name, event.target.value) });
  const today = indiaDay();

  return (
    <>
      <PageMeta title="Activity log" description="Who changed what." />
      <SettingsFrame title="Activity log" text="Who changed what, and when. Nobody can edit or delete what is written here.">
        <div role="search" className={`${CARD} mb-5 p-5`}>
          <Pills label="About" options={[['', 'Everything'], ...Object.entries(GROUPS).map(([key, { label }]) => [key, label])]} value={about} onChange={(next) => setParam('about', next)} />
          <div className="mt-4 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-3">
            <div className="col-span-2 md:col-span-1">
              <Field label="Who" as={Dropdown} options={[['', 'Anybody'], ...(staff.data ?? []).map(({ id, name }) => [id, name])]} {...filter('who')} />
            </div>
            <Field label="From" type="date" max={params.get('to') || today} {...filter('from')} />
            <Field label="To" type="date" min={params.get('from')} max={today} {...filter('to')} />
          </div>
        </div>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {!data && loading && <Loading />}
        {data && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {data.totalItems === 0 ? <p className="py-10 text-center text-xl">Nothing was changed.</p> : (
              <>
                {byDay(data.items).map(({ day, entries }) => (
                  <section key={day} aria-labelledby={`day-${day}`} className={`${CARD} mb-5 p-5`}>
                    <h2 id={`day-${day}`} className="mb-1 text-2xl leading-tight font-extrabold">{day === today ? 'Today' : formatDay(day)}</h2>
                    <ul className="divide-y divide-coal/12">
                      {entries.map((entry) => <Entry key={entry.id} entry={entry} refresh={refresh} />)}
                    </ul>
                  </section>
                ))}
                <Pages data={data} noun="change" onChange={(next) => setParam('page', next)} />
              </>
            )}
          </div>
        )}
      </SettingsFrame>
    </>
  );
}
