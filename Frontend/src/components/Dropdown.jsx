import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import PickerButton, { popupName } from './PickerButton.jsx';
import Popup from './Popup.jsx';

const TYPING_MS = 700;
const PAGE = 8;

/** Chooses one of `options`, which are [value, label] pairs. `onChange` gets an event-like object, as from an input. */
export default function Dropdown({ options, value, onChange, ...props }) {
  const ownId = useId();
  const id = props.id ?? ownId;
  const listId = `${ownId}-list`;
  const anchor = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const [active, setActive] = useState(null); // the highlighted option, or null while closed
  const open = active !== null;
  const chosen = Math.max(0, options.findIndex(([option]) => String(option) === String(value ?? '')));
  const last = options.length - 1;

  const close = useCallback((back) => {
    setActive(null);
    if (back) anchor.current?.focus();
  }, []);
  const choose = (index) => {
    close(true);
    if (index !== chosen) onChange({ target: { value: String(options[index][0]) } });
  };

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, listId]);

  /** Goes to the next option that starts with what was typed. */
  const findTyped = (key) => {
    const now = Date.now();
    const text = (now - typed.current.at < TYPING_MS ? typed.current.text : '') + key.toLowerCase();
    typed.current = { text, at: now };
    const from = (active ?? chosen) + (text.length === 1 ? 1 : 0);
    const order = options.map((_, i) => (from + i) % options.length);
    setActive(order.find((i) => options[i][1].toLowerCase().startsWith(text)) ?? active ?? chosen);
  };

  const onKeyDown = (event) => {
    const { key } = event;
    if (event.ctrlKey || event.metaKey) return;
    if (key === 'Tab') {
      if (open) choose(active);
      return;
    }
    const isTyping = typed.current.text && Date.now() - typed.current.at < TYPING_MS;
    const at = active ?? chosen;
    if (key.length === 1 && (key !== ' ' || isTyping)) findTyped(key);
    else if (key === 'Enter' || key === ' ') open ? choose(active) : setActive(chosen);
    else if (key === 'ArrowUp' && event.altKey && open) choose(active);
    else if (key === 'ArrowDown') setActive(open ? Math.min(at + 1, last) : chosen);
    else if (key === 'ArrowUp') setActive(open ? Math.max(at - 1, 0) : chosen);
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(last);
    else if (key === 'PageDown' && open) setActive(Math.min(at + PAGE, last));
    else if (key === 'PageUp' && open) setActive(Math.max(at - PAGE, 0));
    else return;
    event.preventDefault();
  };

  return (
    <>
      <PickerButton
        {...props}
        ref={anchor}
        id={id}
        icon={ChevronDown}
        turn="rotate-180"
        popup="listbox"
        popupId={listId}
        open={open}
        text={options[chosen]?.[1]}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => event.key === ' ' && event.preventDefault()} // Firefox would click again
        onClick={() => {
          anchor.current.focus(); // Safari does not focus a button that is clicked
          setActive(open ? null : chosen);
        }}
      />
      {open && (
        <Popup anchor={anchor} onClose={close} id={listId} role="listbox" {...popupName(id, props)} className="max-h-96">
          {options.map(([option, label], i) => (
            <div
              key={option}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === chosen}
              onPointerMove={() => i !== active && setActive(i)}
              onMouseDown={(event) => event.preventDefault()} // the focus stays on the control
              onClick={() => choose(i)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-1.5 font-display leading-tight font-bold ${i === active ? 'bg-turmeric text-maroon-deep' : ''}`}
            >
              <span className="min-w-0 break-words">{label}</span>
              {i === chosen && <span aria-hidden="true" className="-mr-1 grid size-7 shrink-0 place-items-center rounded-full bg-maroon-deep text-cream"><Check className="size-4" strokeWidth={3} /></span>}
            </div>
          ))}
        </Popup>
      )}
    </>
  );
}
