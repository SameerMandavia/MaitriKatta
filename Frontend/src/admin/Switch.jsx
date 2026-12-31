/** Something that is on or off. The words are its name; give `aria-label` when they are not shown. */
export default function Switch({ on, onChange, busy = false, children, ...props }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-disabled={busy} onClick={() => !busy && onChange(!on)} className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-left font-display text-xl font-bold aria-disabled:cursor-wait aria-disabled:opacity-60" {...props}>
      <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${on ? 'bg-leaf' : 'bg-ink-soft'}`}>
        <span className={`size-5 rounded-full bg-white transition-transform duration-300 ease-bounce ${on ? 'translate-x-5' : ''}`} />
      </span>
      {children}
    </button>
  );
}
