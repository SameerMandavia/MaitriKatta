import { Clock } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { formatTime } from '../lib/format.js';
import { buttonClass } from './ButtonLink.jsx';
import PickerButton, { popupName } from './PickerButton.jsx';
import Popup from './Popup.jsx';

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const FIVES = Array.from({ length: 12 }, (_, i) => i * 5);
const two = (number) => String(number).padStart(2, '0');

function Choice({ checked, className = '', children, ...props }) {
  return (
    <label className={`relative grid cursor-pointer place-items-center rounded-full font-display leading-none font-bold transition-colors hover:bg-turmeric has-checked:bg-maroon-deep has-checked:text-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${className}`} style={props.style}>
      <input type="radio" name={props.name} checked={checked} onChange={props.onChange} aria-label={props['aria-label']} className="sr-only" />
      {children}
    </label>
  );
}

/** The hours lie around a plate, as on a clock. */
function ClockPlate({ value, onChange, onDone }) {
  const id = useId();
  const body = useRef(null);
  const [hours, minutes] = (value || '12:00').split(':').map(Number);
  const [listed] = useState(() => (FIVES.includes(minutes) ? FIVES : [...FIVES, minutes].sort((a, b) => a - b))); // such as 11:59 pm
  const pm = hours >= 12;
  const set = (hour, minute, afternoon) => onChange({ target: { value: `${two((hour % 12) + (afternoon ? 12 : 0))}:${two(minute)}` } });
  useEffect(() => (body.current.querySelector(':checked') ?? body.current.querySelector('input')).focus({ preventScroll: true }), []);
  return (
    <div
      ref={body}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault(); // would send the form
        onDone();
      }}
    >
      <div className="plate relative mx-auto size-64 border-turmeric! bg-turmeric-soft">
        <div role="radiogroup" aria-label="Hour">
          {HOURS.map((hour, i) => (
            <Choice
              key={hour}
              name={`${id}-hour`}
              aria-label={`${hour} o’clock`}
              checked={Boolean(value) && (hours % 12 || 12) === hour}
              onChange={() => set(hour, minutes, pm)}
              className="absolute! size-11 -translate-1/2 text-xl"
              style={{ left: `${50 + 39 * Math.sin((i * Math.PI) / 6)}%`, top: `${50 - 39 * Math.cos((i * Math.PI) / 6)}%` }}
            >
              {hour}
            </Choice>
          ))}
        </div>
        <div role="radiogroup" aria-label="Morning or afternoon" className="absolute top-1/2 left-1/2 flex -translate-1/2 rounded-full bg-white p-1">
          {[['am', false], ['pm', true]].map(([name, afternoon]) => (
            <Choice key={name} name={`${id}-half`} checked={Boolean(value) && pm === afternoon} onChange={() => set(hours, minutes, afternoon)} className="size-11">{name}</Choice>
          ))}
        </div>
      </div>
      <div role="radiogroup" aria-label="Minutes" className="mt-3 grid grid-cols-6 justify-items-center gap-y-1">
        {listed.map((minute) => (
          <Choice key={minute} name={`${id}-minute`} aria-label={`${minute} minutes`} checked={Boolean(value) && minutes === minute} onChange={() => set(hours, minute, pm)} className="size-11">{two(minute)}</Choice>
        ))}
      </div>
      <button type="button" onClick={onDone} className={`${buttonClass()} mt-2 w-full cursor-pointer justify-center`}>Done</button>
    </div>
  );
}

/** Chooses a time such as "18:30". `onChange` gets an event-like object, as from an input. */
export default function TimeField({ value, onChange, ...props }) {
  const ownId = useId();
  const id = props.id ?? ownId;
  const popupId = `${ownId}-clock`;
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
        icon={Clock}
        turn="rotate-[360deg]"
        popup="dialog"
        popupId={popupId}
        open={open}
        text={value && formatTime(value)}
        placeholder="Choose a time"
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          setOpen(true);
        }}
      />
      {open && (
        <Popup whole anchor={anchor} onClose={close} id={popupId} role="dialog" {...popupName(id, props)} className="w-80">
          <ClockPlate value={value} onChange={onChange} onDone={() => close(true)} />
        </Popup>
      )}
    </>
  );
}
