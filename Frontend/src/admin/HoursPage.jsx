import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass } from '../components/ButtonLink.jsx';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import TimeField from '../components/TimeField.jsx';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { formatDate } from '../lib/format.js';
import { indiaDay, isDay } from '../lib/indiaDays.js';
import { dayName, DAYS, describeSlots, todayInIndia, upcomingClosedDays } from '../lib/openingHours.js';
import { LINK } from './buttons.js';
import { Panel, SaveBar, SettingsPage } from './SettingsFrame.jsx';
import Switch from './Switch.jsx';
import { useSaveSettings } from './useSettingsForm.js';

const ALL_DAY = [{ open: '11:00', close: '23:00' }];
const TIME = 'w-36 max-sm:w-33 max-sm:px-3 rounded-2xl border-2 border-ink-soft/60 bg-white px-4 py-2 text-ink aria-invalid:border-chilli';

/** What is wrong with a day's times, or null. Closing earlier than opening means after midnight. */
function problemOf(slots) {
  if (slots.some(({ open, close }) => !open || !close)) return 'Fill in every time.';
  if (slots.some(({ open, close }) => open === close)) return 'Opening and closing time are the same.';
  const clash = slots.some(({ open }, i) => i > 0 && (open < slots[i - 1].close || slots[i - 1].close < slots[i - 1].open));
  return clash ? 'These times overlap.' : null;
}

function DayRow({ day, slots, onChange }) {
  const name = dayName(day);
  const problemId = useId();
  const problem = problemOf(slots);
  const set = (index, part, value) => onChange(slots.map((slot, i) => (i === index ? { ...slot, [part]: value } : slot)));
  const time = (index, part, label) => (
    <TimeField aria-label={`${name}, ${label}`} aria-invalid={Boolean(problem)} aria-describedby={problem ? problemId : undefined} value={slots[index][part]} onChange={(event) => set(index, part, event.target.value)} className={TIME} />
  );
  return (
    <li className="grid items-start gap-x-6 gap-y-1 py-3 sm:grid-cols-[11rem_1fr]">
      <Switch on={slots.length > 0} onChange={(open) => onChange(open ? ALL_DAY : [])}>{name}</Switch>
      {slots.length === 0 ? (
        <p className="flex min-h-11 items-center text-ink-soft">Closed</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {slots.map((slot, i) => (
            <span key={i} className="flex flex-wrap items-center gap-2">
              {time(i, 'open', i ? 'opens again' : 'opens')} to {time(i, 'close', slots.length > 1 && i === 0 ? 'closes for the break' : 'closes')}
              {slot.close && slot.close < slot.open && ' (after midnight)'}
            </span>
          ))}
          {slots.length === 1 ? (
            <button type="button" aria-label={`Add a break on ${name}`} onClick={() => onChange([{ ...slots[0], close: '15:00' }, { open: '18:00', close: slots[0].close }])} className={LINK}>Add a break</button>
          ) : (
            <button type="button" aria-label={`Remove the break on ${name}`} onClick={() => onChange([{ open: slots[0].open, close: slots.at(-1).close }])} className={LINK}>Remove the break</button>
          )}
          {problem && <p id={problemId} className="w-full font-semibold text-chilli">{problem}</p>}
        </div>
      )}
    </li>
  );
}

function HoursForm({ settings }) {
  const [values, setValues] = useState(() => ({
    openingHours: settings.openingHours,
    closedDays: upcomingClosedDays(settings.closedDays),
    scheduledOrdersEnabled: settings.scheduledOrdersEnabled,
  }));
  const [savedValues, setSavedValues] = useState(values);
  const [first] = useState(values);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [dateError, setDateError] = useState(null);
  const [problem, setProblem] = useState(null);
  const { busy, failure, save } = useSaveSettings();
  const dirty = Boolean(date) || JSON.stringify(values) !== JSON.stringify(savedValues);
  useUnsaved(dirty);

  const { openingHours, closedDays } = values;
  const change = (part) => { setProblem(null); setValues((old) => ({ ...old, ...part })); };
  const setDay = (day, slots) => change({ openingHours: { ...openingHours, [day]: slots } });

  /** The values with the closed day that is typed in, or null when that day is no good. */
  const withTypedDay = () => {
    const wrong = !isDay(date) ? 'Choose a day.' : date < indiaDay() ? 'This day is over.' : null;
    setDateError(wrong);
    if (wrong) return null;
    const days = [...closedDays.filter((one) => one.date !== date), { date, reason: reason.trim() }];
    const next = { ...values, closedDays: days.sort((a, b) => a.date.localeCompare(b.date)) };
    setValues(next);
    setDate('');
    setReason('');
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    const wrongDay = DAYS.find((day) => problemOf(openingHours[day]));
    if (wrongDay) {
      setProblem(`Check the times of ${dayName(wrongDay)}.`);
      return;
    }
    const next = date ? withTypedDay() : values; // a day that was typed but not added yet is meant too
    if (next && (await save(next))) setSavedValues({ ...next });
  };

  const today = todayInIndia();
  const closedToday = closedDays.some((one) => one.date === indiaDay());
  const slots = closedToday ? [] : openingHours[today];
  const title = slots.length === 0 ? 'Closed today' : 'Open today';
  return (
        <form noValidate onSubmit={submit}>
          <div className="grid items-start gap-5 min-[100rem]:grid-cols-[minmax(0,1fr)_26rem]">
            <Panel title="Every week">
              <div className="-mt-3 flex flex-wrap items-center justify-between gap-x-3">
                <p>{title}{slots.length > 0 && !problemOf(slots) && `, ${describeSlots(slots)}`}</p>
                <button type="button" onClick={() => change({ openingHours: Object.fromEntries(DAYS.map((day) => [day, openingHours.MONDAY])) })} className={LINK}>Use Monday’s hours for every day</button>
              </div>
              <ul className="mt-2 divide-y divide-maroon-deep/12">
                {DAYS.map((day) => <DayRow key={day} day={day} slots={openingHours[day]} onChange={(next) => setDay(day, next)} />)}
              </ul>
            </Panel>
            <div className="grid gap-5">
              <Panel title="Days you are closed">
                <p className="-mt-3">Holidays and days off. Visitors see them next to your opening hours.</p>
                <ul className="my-4 grid gap-2">
                  {closedDays.map((one) => (
                    <li key={one.date} className="flex items-center gap-3 rounded-2xl bg-linen py-1 pr-1 pl-4">
                      <span className="min-w-0 flex-1 break-words"><strong>{formatDate(one.date)}</strong> {one.date.slice(0, 4)}{one.reason && `, ${one.reason}`}</span>
                      <button type="button" aria-label={`Remove ${formatDate(one.date)}`} onClick={() => change({ closedDays: closedDays.filter((other) => other !== one) })} className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-black/8"><X aria-hidden="true" className="size-5" /></button>
                    </li>
                  ))}
                </ul>
                <div
                  className="grid gap-3"
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return;
                    event.preventDefault(); // adds the day instead of saving the page
                    withTypedDay();
                  }}
                >
                  <Field label="Day" type="date" min={indiaDay()} value={date} error={dateError} onChange={(event) => { setDate(event.target.value); setDateError(null); }} />
                  <Field label="Reason (optional)" hint="Such as Diwali." maxLength={100} value={reason} onChange={(event) => setReason(event.target.value)} />
                  <button type="button" onClick={withTypedDay} className={`${buttonClass('outline')} w-fit cursor-pointer`}><Plus aria-hidden="true" /> Add this day</button>
                </div>
              </Panel>
              <Panel title="Orders for later">
                <ConsentBox checked={values.scheduledOrdersEnabled} onChange={(event) => change({ scheduledOrdersEnabled: event.target.checked })}>
                  Let customers choose a delivery time up to 3 days ahead, also while you are closed
                </ConsentBox>
              </Panel>
            </div>
          </div>
          <SaveBar dirty={dirty} busy={busy} failure={problem ?? failure} saved={savedValues !== first} />
        </form>
  );
}

export default function HoursPage() {
  return <SettingsPage title="Opening hours" form={HoursForm} />;
}
