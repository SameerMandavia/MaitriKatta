import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { formatDay } from '../lib/format.js';
import { addDays, addMonths, indiaDay, isDay, weekday } from '../lib/indiaDays.js';
import PickerButton, { popupName } from './PickerButton.jsx';
import Popup from './Popup.jsx';

const WEEKDAYS = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ROUND = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-turmeric-soft aria-disabled:cursor-not-allowed aria-disabled:opacity-30';
const FOOT = 'min-h-11 cursor-pointer px-3 font-display font-bold underline underline-offset-4';

const monthOf = (day) => day.slice(0, 7);
const monthName = (day) => MONTHS[Number(day.slice(5, 7)) - 1];
const longDay = (day) => `${WEEKDAYS[weekday(day)][1]} ${Number(day.slice(8))} ${monthName(day)} ${day.slice(0, 4)}`;

function Calendar({ value, min, max, clearable, onChoose }) {
  const today = indiaDay();
  const keep = (day) => (day < min ? min : day > max ? max : day);
  const [day, setDay] = useState(() => keep(isDay(value) ? value : today)); // the day the keyboard is on
  const [byMonth, setByMonth] = useState(false);
  const titleId = useId();
  const body = useRef(null);
  const moveFocus = useRef(true);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    body.current.querySelector('[data-current]')?.focus({ preventScroll: true });
  });

  const go = (next) => {
    moveFocus.current = true;
    setDay(keep(next));
  };
  const onKeyDown = (event) => {
    const months = event.shiftKey ? 12 : 1;
    const next = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday(day)),
      End: () => addDays(day, 6 - weekday(day)),
      PageUp: () => addMonths(day, -months),
      PageDown: () => addMonths(day, months),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    go(next());
  };

  const unit = byMonth ? 'year' : 'month';
  const length = byMonth ? 4 : 7; // of "2027" and "2027-01"
  const isFirst = day.slice(0, length) <= min.slice(0, length);
  const isLast = day.slice(0, length) >= max.slice(0, length);
  const step = (months) => setDay(keep(addMonths(day, byMonth ? months * 12 : months)));

  const first = `${monthOf(day)}-01`;
  const weeks = Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, i) => addDays(first, week * 7 + i - weekday(first))));
  return (
    <>
      <div className="flex items-center justify-between gap-1">
        <button type="button" aria-label={`Previous ${unit}`} aria-disabled={isFirst} onClick={() => !isFirst && step(-1)} className={ROUND}><ChevronLeft aria-hidden="true" /></button>
        <button type="button" id={titleId} aria-expanded={byMonth} aria-live="polite" onClick={() => setByMonth(!byMonth)} className="min-h-11 cursor-pointer rounded-full px-4 font-display text-xl font-extrabold underline decoration-dashed decoration-2 underline-offset-4 hover:bg-turmeric-soft">
          {byMonth ? day.slice(0, 4) : `${monthName(day)} ${day.slice(0, 4)}`}
        </button>
        <button type="button" aria-label={`Next ${unit}`} aria-disabled={isLast} onClick={() => !isLast && step(1)} className={ROUND}><ChevronRight aria-hidden="true" /></button>
      </div>
      <div ref={body}>
        {byMonth ? (
          <div role="group" aria-label="Month" className="grid h-76 grid-cols-3 gap-2 p-1">
            {MONTHS.map((name, i) => {
              const month = `${day.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
              const current = month === monthOf(day);
              const out = month < monthOf(min) || month > monthOf(max);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={current}
                  aria-disabled={out}
                  data-current={current || undefined}
                  onClick={() => {
                    if (out) return;
                    setByMonth(false);
                    go(addMonths(day, i + 1 - Number(day.slice(5, 7))));
                  }}
                  className="cursor-pointer rounded-2xl font-display font-bold hover:bg-turmeric-soft aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-pressed:bg-maroon-deep aria-pressed:text-cream"
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
        ) : (
          <table role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} className="w-full table-fixed text-center">
            <thead>
              <tr>{WEEKDAYS.map(([short, name]) => <th key={name} scope="col" abbr={name} className="h-10 text-base font-semibold text-ink-soft">{short}</th>)}</tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week[0]}>
                  {week.map((one) => {
                    if (monthOf(one) !== monthOf(day)) return <td key={one} className="h-11" />;
                    const out = one < min || one > max;
                    return (
                      <td key={one} role="gridcell" aria-selected={one === value} className="h-11 p-0.5">
                        <button
                          type="button"
                          aria-label={longDay(one)}
                          aria-current={one === today ? 'date' : undefined}
                          aria-disabled={out}
                          data-current={one === day || undefined}
                          tabIndex={one === day ? 0 : -1}
                          onClick={() => !out && onChoose(one)}
                          className={`mx-auto grid size-10 max-w-full place-items-center rounded-full border-3 font-display leading-none font-bold transition-transform duration-300 ease-bounce -outline-offset-2! ${
                            one === value ? 'scale-105 border-turmeric bg-maroon-deep text-cream' : `${one === today ? 'border-dashed border-maroon-deep/60' : 'border-transparent'} ${out ? '' : 'hover:bg-turmeric'}`
                          } ${out ? 'cursor-not-allowed text-ink-soft/50 line-through' : 'cursor-pointer'}`}
                        >
                          {Number(one.slice(8))}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="flex min-h-11 justify-between">
        {today >= min && today <= max ? <button type="button" onClick={() => onChoose(today)} className={FOOT}>Today</button> : <span />}
        {clearable && value && <button type="button" onClick={() => onChoose('')} className={FOOT}>Clear</button>}
      </div>
    </>
  );
}

/** Chooses a day such as "2027-01-26". `onChange` gets an event-like object, as from an input. */
export default function DateField({ value, onChange, min, max, clearable = true, ...props }) {
  const ownId = useId();
  const id = props.id ?? ownId;
  const popupId = `${ownId}-calendar`;
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback((back) => {
    setOpen(false);
    if (back) anchor.current?.focus();
  }, []);
  return (
    <>
      <PickerButton
        {...props}
        ref={anchor}
        id={id}
        icon={CalendarDays}
        turn="rotate-[360deg]"
        popup="dialog"
        popupId={popupId}
        open={open}
        text={isDay(value) ? formatDay(value) : ''}
        placeholder="Choose a day"
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          setOpen(true);
        }}
      />
      {open && (
        <Popup whole anchor={anchor} onClose={close} id={popupId} role="dialog" {...popupName(id, props)} className="w-86">
          <Calendar value={value} min={isDay(min) ? min : '2000-01-01'} max={isDay(max) ? max : '2099-12-31'} clearable={clearable} onChoose={(day) => { close(true); if (day !== value) onChange({ target: { value: day } }); }} />
        </Popup>
      )}
    </>
  );
}
