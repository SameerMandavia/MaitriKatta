import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef } from 'react';
import { OUTLINE, SAVE } from './buttons.js';

/** A form over the page. On phones it comes up from the bottom. */
export default function FormDialog({ title, text, yes, busy, failure, formRef, onSubmit, onClose, children }) {
  const id = useId();
  const ref = useRef(null);
  const titleRef = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
    titleRef.current.focus(); // not a field: on phones the keyboard would cover half of this
    return () => dialog.close?.(); // gives the focus back
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="sheet-in mt-auto mb-0 max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white p-5 pb-8 text-coal shadow-soft backdrop:bg-coal/60 sm:m-auto sm:w-[36rem] sm:rounded-[2rem] sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 ref={titleRef} id={id} tabIndex={-1} className="pt-1.5 text-3xl leading-none font-extrabold outline-none">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mt-1 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-peach"><X aria-hidden="true" className="size-6" /></button>
      </div>
      {text && <p className="mt-1 leading-snug">{text}</p>}
      <form ref={formRef} noValidate onSubmit={onSubmit} className="mt-4 space-y-4">
        {children}
        {failure && <p role="alert" className="font-semibold text-chilli">{failure}</p>}
        <div className="flex flex-wrap gap-3 pt-1">
          <button type="submit" aria-disabled={busy} className={SAVE}>{yes}</button>
          <button type="button" onClick={onClose} className={OUTLINE}>Keep as it is</button>
        </div>
      </form>
    </dialog>
  );
}
