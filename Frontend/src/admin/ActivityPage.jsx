import { MessageCircle, ReceiptText, Settings, Tag, Users, UtensilsCrossed } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Dropdown from '../components/Dropdown.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Field from '../components/Field.jsx';
import More from '../components/More.jsx';
import PageMeta from '../components/PageMeta.jsx';
import Pager from '../components/Pager.jsx';
import { useApi } from '../hooks/useApi.js';
import { useLastData } from '../hooks/useLastData.js';
import { useLive } from '../hooks/useLive.js';
import { formatClock, formatDay } from '../lib/format.js';
import { indiaDay } from '../lib/indiaDays.js';
import { changes, describe, groupOf, GROUPS } from './activity.js';
import { Body } from './Band.jsx';
import { Loading } from './parts.jsx';
import Pills from './Pills.jsx';
import { SettingsBand } from './SettingsFrame.jsx';

const PINK = { bg: '#f7a3b5', ink: '#5a0c26' };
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

function Entry({ entry }) {
  const { before, name, after, to } = describe(entry);
  const group = groupOf(entry.action) ?? 'settings';
  const { bg, ink } = GROUPS[group].theme;
  const Icon = ICONS[group];
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 py-3 sm:grid-cols-[auto_1fr_auto] sm:px-3">
      <span aria-hidden="true" style={{ backgroundColor: bg, color: ink }} className="plate grid size-14 place-items-center border-[3px]!"><Icon className="size-6" /></span>
      <div className="min-w-0 self-center">
        <p className="text-xl leading-snug break-words">
          <strong className="font-display font-bold">{entry.actorName}</strong> {before} {to ? <Link to={to} className="font-semibold underline underline-offset-4">{name}</Link> : <span className="font-semibold">{name}</span>} {after}
        </p>
        <Details entry={entry} />
      </div>
      <p className="text-ink-soft max-sm:col-start-2 sm:pt-3"><time dateTime={entry.createdAt}>{formatClock(entry.createdAt)}</time></p>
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
      <SettingsBand title="Activity log" theme={about ? GROUPS[about].theme : PINK}>
        <p className="mt-3 max-w-2xl text-xl">Who changed what, and when. Nobody can edit or delete what is written here.</p>
        <div role="search" className="mt-6">
          <Pills label="About" options={[['', 'Everything'], ...Object.entries(GROUPS).map(([key, { label }]) => [key, label])]} value={about} onChange={(next) => setParam('about', next)} />
          <div className="mt-5 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-3">
            <div className="col-span-2 md:col-span-1">
              <Field label="Who" as={Dropdown} options={[['', 'Anybody'], ...(staff.data ?? []).map(({ id, name }) => [id, name])]} {...filter('who')} />
            </div>
            <Field label="From" type="date" max={params.get('to') || today} {...filter('from')} />
            <Field label="To" type="date" min={params.get('from')} max={today} {...filter('to')} />
          </div>
        </div>
      </SettingsBand>
      <Body>
        {error && <div className="mb-6"><ErrorNotice message={error.message} onRetry={() => refresh()} /></div>}
        {!data && loading && <Loading />}
        {data && (
          <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {data.items.length === 0 ? <p className="py-10 text-center text-xl">Nothing was changed.</p> : (
              <>
                {byDay(data.items).map(({ day, entries }) => (
                  <section key={day} aria-labelledby={`day-${day}`} className="mb-10">
                    <h2 id={`day-${day}`} className="mb-2 text-3xl leading-none font-extrabold">{day === today ? 'Today' : formatDay(day)}</h2>
                    <ul className="divide-y-3 divide-dashed divide-maroon-deep/20">
                      {entries.map((entry) => <Entry key={entry.id} entry={entry} />)}
                    </ul>
                  </section>
                ))}
                <Pager page={data.page} data={data} noun="change" onChange={(next) => setParam('page', next)} />
              </>
            )}
          </div>
        )}
      </Body>
    </>
  );
}
