import { ExternalLink } from 'lucide-react';
import { useId, useState } from 'react';
import Field from '../components/Field.jsx';
import More from '../components/More.jsx';
import { indiaDay, isDay } from '../lib/indiaDays.js';
import { LOOKS, suggestedDays, whenShown } from '../lib/looks.js';
import { LINK } from './buttons.js';
import { Failure } from './parts.jsx';
import Switch from './Switch.jsx';

/** What is wrong with the days of a look, or null. */
const problemOf = ({ on, from, to }) => (!on ? null : !isDay(from) || !isDay(to) ? 'Choose both days.' : to < from ? 'The last day is before the first.' : null);

function Look({ id, entry, onChange }) {
  const { name, greeting } = LOOKS[id];
  const problemId = useId();
  const problem = problemOf(entry);
  const today = indiaDay();
  const day = (part, label) => (
    <Field type="date" label={label} aria-label={`${label} of ${name}`} aria-invalid={Boolean(problem)} aria-describedby={problem ? problemId : undefined} clearable={false} min={part === 'to' ? entry.from : undefined} value={entry[part]} onChange={(event) => onChange({ [part]: event.target.value })} />
  );
  const turn = (on) => {
    const [from, to] = on && (!entry.to || entry.to < today) ? suggestedDays(id, today) : [entry.from, entry.to];
    onChange({ on, from, to });
  };
  return (
    <li className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-3 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-5">
      <img src={`/images/looks/${id}.webp`} alt="" width="320" height="200" loading="lazy" className="aspect-[8/5] w-full rounded-xl object-cover" />
      <div className="min-w-0">
        <Switch on={entry.on} onChange={turn}>{name}</Switch>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <p className="text-ink-soft">{whenShown(entry, today)}</p>
          <a href={`/?look=${id}`} target="_blank" rel="noreferrer" aria-label={`Preview ${name}`} className={LINK}><ExternalLink aria-hidden="true" className="size-5 shrink-0" /> Preview</a>
        </div>
        {entry.on && (
          <div className="mt-3 grid items-start max-sm:-ml-[6.5rem] gap-x-5 gap-y-3 sm:grid-cols-2">
            {day('from', 'First day')}
            {day('to', 'Last day')}
            {problem && <p id={problemId} className="font-semibold text-chilli sm:col-span-2">{problem}</p>}
            <div className="sm:col-span-2"><Field label="Greeting" aria-label={`Greeting of ${name}`} placeholder={greeting} maxLength={70} value={entry.greeting} onChange={(event) => onChange({ greeting: event.target.value })} /></div>
          </div>
        )}
      </div>
    </li>
  );
}

const SOON = 5; // as many are in sight, besides those that are on

/** The looks in the order in which their days come, those with unknown days last, as `[in sight, the others]`. */
function inOrder(entryOf) {
  const today = indiaDay();
  const starts = (id) => {
    const { on, from, to } = entryOf(id);
    return (on && to >= today ? from : suggestedDays(id, today)[0]) || 'unknown';
  };
  const ids = Object.keys(LOOKS).sort((a, b) => starts(a).localeCompare(starts(b)));
  const inSight = (id) => ids.indexOf(id) < SOON || entryOf(id).on;
  return [ids.filter(inSight), ids.filter((id) => !inSight(id))];
}

/** The looks for festivals and seasons, which change the top of the homepage for some days. `value` is the setting as JSON, with only those that staff used. */
export default function Looks({ value, onChange, error }) {
  const entries = JSON.parse(value);
  const entryOf = (id) => entries.find(({ look }) => look === id) ?? { look: id, on: false, from: '', to: '', greeting: LOOKS[id].greeting };
  const set = (id, change) => onChange({ target: { value: JSON.stringify([...entries.filter(({ look }) => look !== id), { ...entryOf(id), ...change }]) } });
  const [[soon, later]] = useState(() => inOrder(entryOf)); // stays as it is while they are switched on and off
  const list = (ids) => <ul className="divide-y divide-coal/12">{ids.map((id) => <Look key={id} id={id} entry={entryOf(id)} onChange={(change) => set(id, change)} />)}</ul>;
  return (
    <>
      <p className="-mt-2 leading-snug">They change the top of the homepage on the days that you choose, and your orange comes back by itself. A festival goes before a season. The greeting takes the place of the line above the turntable. A preview shows what you have saved.</p>
      {list(soon)}
      <More label={`${later.length} more looks`}>{list(later)}</More>
      <Failure>{error}</Failure>
    </>
  );
}
