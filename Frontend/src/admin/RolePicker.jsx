import { useId } from 'react';
import { ROLES } from '../lib/roles.js';

/** What somebody does here, each with what they can do then. Takes what `field()` of a form gives. */
export default function RolePicker({ value, error, onChange, name = 'role' }) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? id : undefined} className="min-w-0">
      <legend className="mb-2 font-display font-bold">What does this person do?</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {Object.entries(ROLES).map(([role, { label, text }]) => (
          <label key={role} className="grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 rounded-2xl border-2 border-coal/20 bg-white p-3 has-checked:border-orange has-checked:bg-peach has-focus-visible:outline-3">
            <input type="radio" name={name} value={role} checked={value === role} aria-invalid={Boolean(error)} onChange={onChange} className="peer sr-only" />
            <span aria-hidden="true" className="mt-0.5 grid size-5 place-items-center rounded-full border-2 border-ink-soft peer-checked:border-orange peer-checked:[&>span]:bg-orange"><span className="size-2.5 rounded-full" /></span>
            <span className="min-w-0"><span className="block font-display text-lg leading-tight font-bold">{label}</span><span className="block text-base leading-snug">{text}</span></span>
          </label>
        ))}
      </div>
      {error && <p id={id} className="mt-1 font-semibold text-chilli">{error}</p>}
    </fieldset>
  );
}
