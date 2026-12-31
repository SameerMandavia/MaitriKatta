import { Ellipsis } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import Popup from '../components/Popup.jsx';

/** What the links and buttons in a RowMenu look like. */
export const ITEM = 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-1.5 text-left font-display leading-tight font-bold hover:bg-turmeric';

/** A "⋯" button for what is needed less often. `children(choose)` gets a function that closes the menu and then runs an action. */
export default function RowMenu({ name, id, children }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const close = useCallback((back) => {
    setOpen(false);
    if (back) button.current?.focus();
  }, []);
  const choose = (action) => () => {
    close(true);
    action();
  };
  return (
    <>
      <button ref={button} type="button" aria-label={`More for ${name}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-turmeric-soft">
        <Ellipsis aria-hidden="true" />
      </button>
      {open && <Popup anchor={button} onClose={close} id={id} role="group" aria-label={`More for ${name}`} className="w-64">{children(choose)}</Popup>}
    </>
  );
}
