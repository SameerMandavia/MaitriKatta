import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { currentQuestion, onQuestion } from '../lib/ask.js';
import { buttonClass } from './ButtonLink.jsx';

function Question({ question }) {
  const { title, text, yes, no, answer } = question;
  const id = useId();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
  }, []);
  const settle = (agreed) => {
    ref.current.close?.(); // gives the focus back
    answer(agreed);
  };
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      aria-describedby={`${id}-text`}
      onCancel={(event) => {
        event.preventDefault();
        settle(false);
      }}
      className="pop-in m-auto w-[min(28rem,calc(100%-2rem))] overflow-visible rounded-[2rem] bg-turmeric p-6 pt-24 text-center text-maroon-deep shadow-soft backdrop:bg-maroon-deep/70"
    >
      <img src="/images/empty-plate.svg" alt="" width="150" height="150" className="plate plate-in absolute -top-16 left-1/2 -ml-18 size-36 bg-white" />
      <h2 id={id} className="text-4xl leading-none font-extrabold">{title}</h2>
      <p id={`${id}-text`} className="mt-3 text-xl leading-snug">{text}</p>
      <div className="mt-6 grid gap-3">
        <button type="button" autoFocus onClick={() => settle(false)} className={`${buttonClass()} cursor-pointer justify-center`}>{no}</button>
        <button type="button" onClick={() => settle(true)} className={`${buttonClass('outline')} cursor-pointer justify-center`}>{yes}</button>
      </div>
    </dialog>
  );
}

/** Shows what `ask()` asks. */
export default function AskDialog() {
  const question = useSyncExternalStore(onQuestion, currentQuestion);
  return question && <Question question={question} />;
}
