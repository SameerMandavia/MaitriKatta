import { buttonClass } from './ButtonLink.jsx';

export default function ErrorNotice({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-3xl bg-turmeric-soft p-6 text-ink">
      <p className="mb-4">{message}</p>
      <button type="button" onClick={onRetry} className={`${buttonClass()} cursor-pointer`}>
        Try again
      </button>
    </div>
  );
}
