import { useEffect, useLayoutEffect, useRef } from 'react';

const GAP = 8;
const EDGE = 8;
const LEAST = 160;

/**
 * A panel next to the control `anchor`, above everything else on the page.
 * `whole` shows all of it, over the control if need be; otherwise it scrolls in the room there is.
 * `onClose(back)` is called with true if the control should get the focus back.
 */
export default function Popup({ anchor, onClose, whole = false, className = '', children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const popup = ref.current;
    popup.showPopover?.(); // puts it above anything that would cut it off
    const place = (event) => {
      if (event?.type === 'scroll' && popup.contains(event.target)) return;
      const box = anchor.current.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      const scrolled = popup.scrollTop;
      popup.style.minWidth = `${Math.min(box.width, clientWidth - 2 * EDGE)}px`;
      popup.style.maxWidth = `${clientWidth - 2 * EDGE}px`;
      popup.style.maxHeight = '';
      const below = clientHeight - box.bottom - GAP - EDGE;
      const above = box.top - GAP - EDGE;
      const up = popup.offsetHeight > below && above > below;
      const room = whole ? clientHeight - 2 * EDGE : Math.max(up ? above : below, LEAST);
      if (popup.offsetHeight > room) popup.style.maxHeight = `${room}px`;
      const top = up ? box.top - GAP - popup.offsetHeight : box.bottom + GAP;
      popup.style.top = `${whole ? Math.max(EDGE, Math.min(top, clientHeight - EDGE - popup.offsetHeight)) : top}px`;
      popup.style.left = `${Math.max(EDGE, Math.min(box.left, clientWidth - EDGE - popup.offsetWidth))}px`;
      popup.style.transformOrigin = up ? 'bottom' : 'top';
      popup.scrollTop = scrolled;
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [anchor, whole]);

  useEffect(() => {
    const leave = ({ target }) => {
      if (!ref.current?.contains(target) && !anchor.current?.contains(target)) onClose(false);
    };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
    };
    document.addEventListener('pointerdown', leave, true);
    document.addEventListener('focusin', leave);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', leave, true);
      document.removeEventListener('focusin', leave);
      document.removeEventListener('keydown', escape, true);
    };
  }, [anchor, onClose]);

  return (
    <div
      ref={ref}
      popover="manual"
      className={`pop-in fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-3xl border-3 border-maroon-deep bg-white p-2 font-sans text-lg font-normal text-ink shadow-soft ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
